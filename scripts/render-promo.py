"""Render the layman-friendly conversational Tamil promo reel featuring Amma & Son
illustrated characters with:
  - Multi-pose character swaps (asking <-> happy listening, listening <-> explaining)
  - Continuous breathing/bobbing motion + active-speaker pop bounce
  - Smooth slide-up + fade-in speech bubbles & typing indicator
  - Fresh live v1.16.5 Home capture & Play Store screenshots from assets/store/

Run with Python, Playwright, Chrome and imageio-ffmpeg:
    npm run build:web
    uv run --with playwright --with imageio-ffmpeg python scripts/render-promo.py dist

Set PROMO_SOURCE to an earlier reel with audible audio to supply its soundtrack
without Git history.
"""
import base64
from functools import partial
from html import escape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from threading import Thread

import imageio_ffmpeg
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
STORE = ROOT / "assets" / "store"
PROMO_ASSETS = ROOT / "assets" / "promo"
OUTPUT = PUBLIC / "nalla-neram-promo-reel.mp4"
SOUNDTRACK_COMMIT = "d9be0eb372c15af1b705b851d4a7ddc9c168662a"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
FPS = 30
BEAT_1_SECONDS = 2.6
BEAT_2_SECONDS = 4.4
HOME_SECONDS = 5.5
CLOSING_SECONDS = 6.0

# Each scene is:
#   (kind, title, son_question, amma_answer, payload)
#   kind == "cards": payload is [(heading, detail), ...]
#   kind == "phone": payload is Path to screenshot
SCENES = [
    ("cards", "எப்படிப் பயன்படுத்துவது?",
     "அம்மா, இந்தச் செயலியைப் பயன்படுத்துவது சுலபமா?",
     "மிக எளிது! இந்த 3 படிகள் போதும்.", [
        ("1. உங்கள் ஊரைத் தேர்வு செய்க", "தமிழ் அல்லது ஆங்கிலம் அமைத்து ஊரைத் தேர்ந்தால், அந்த ஊரின் சூரிய உதய நேரப்படி காட்டும்."),
        ("2. தேவையானதைத் தொடுங்கள்", "நல்ல நேரம், நல்ல நாள், இராசி பலன், வாஸ்து, பதிகம் — எல்லாம் ஒரே முகப்பில்."),
        ("3. குடும்ப விவரம் (விருப்பப்பட்டால்)", "குடும்பத்தாரின் நட்சத்திரம், இராசி சேர்த்தால் தனித்தனிப் பலன்களும் நினைவூட்டலும் வரும்."),
    ]),
    ("phone", "இன்றைய நல்ல நேரம்",
     "இன்று வெளியே கிளம்ப நல்ல நேரம் எப்போது?",
     "இதில பார் — உடனடி நிலையும் பகல் நேரக் காட்சியும் உடனே தெரியும்!",
     STORE / "screenshot-2-nalla-neram.png"),
    ("cards", "திருவிழா பூஜை நேரங்கள்",
     "பொங்கல், தீபாவளி பூஜை நேரமும் இதில வருமா?",
     "ஆமாம்! ஒரு தட்டில் நாட்காட்டியில சேர்க்கவும் பகிரவும் செய்யலாம்.", [
        ("பண்டிகை பூஜை நேரங்கள்", "பொங்கல், தீபாவளி, ஆயுத பூஜை, கார்த்திகை தீபம், விநாயகர் சதுர்த்தி நேரங்கள் உடனே வரும்."),
        ("நாட்காட்டியில் சேர்க்க", "ஒரு தட்டில் உங்கள் கைபேசி நாட்காட்டியில் நினைவூட்டலாகச் சேர்த்துக்கொள்ளலாம்."),
        ("குடும்பத்தாருடன் பகிர்க", "நாள் மற்றும் நேரத்தை WhatsApp மூலம் உடனே பகிரலாம்."),
    ]),
    ("phone", "நல்ல நாள் & காலண்டர்",
     "புது வேலை, பயணம் தொடங்க ஏற்ற நாள் எது?",
     "நல்ல நாளில பட்டியலும் காலண்டரும் இருக்கு — ஒரே பார்வையில் புரியும்!",
     STORE / "screenshot-3-nalla-naal.png"),
    ("cards", "விரதம் & நினைவூட்டல்",
     "ஏகாதசி, பிரதோஷம் மறக்காம இருக்க வழி இருக்கா?",
     "அடுத்த 60 நாட்களுக்கு இணையம் இல்லாமலும் காலை நினைவூட்டல் வரும்!", [
        ("விரத நாட்கள்", "பிரதோஷம், பௌர்ணமி, ஏகாதசி, அமாவாசை, சதுர்த்தி, சஷ்டி தனியாகப் பார்க்கலாம்."),
        ("அரசு & வங்கி விடுமுறைகள்", "தமிழ்நாடு அரசு மற்றும் வங்கி விடுமுறை நாட்களைக் காலண்டரிலேயே காணலாம்."),
        ("காலை நேர நினைவூட்டல்", "உங்களுக்கு வசதியான நேரத்தில் இணையமின்றி தானாக அறிவிப்பு வரும்."),
    ]),
    ("phone", "இன்றைய இராசி பலன்",
     "இன்னைக்கு என் இராசி பலன் என்ன?",
     "12 இராசிக்கும் பலன், சந்திராஷ்டமம் மற்றும் கோளறு திருப்பதிகம் இணைப்பும் இருக்கு!",
     STORE / "screenshot-4-rasi-palan.png"),
    ("cards", "குடும்பத்தினர் சுயவிவரம்",
     "அப்பா, அம்மா எல்லோருக்கும் தனித்தனியா பார்க்கலாமா?",
     "நிச்சயமா! குடும்பத்தில் உள்ள அனைவரையும் சேமித்து ஒரே தட்டில் மாற்றலாம்.", [
        ("தனித்தனிப் பலன்கள்", "அம்மா, அப்பா, துணைவர், குழந்தை என ஒவ்வொருவரின் நட்சத்திரத்தையும் சேமிக்கலாம்."),
        ("ஒரே தட்டில் மாற்றம்", "இராசி பலன் மற்றும் நல்ல நாள் திரையில் உடனே மாற்றிப் பார்க்கலாம்."),
        ("சந்திராஷ்டமம் எச்சரிக்கை", "உங்கள் இராசிக்குச் சந்திராஷ்டமம் உள்ள நாட்களை முகப்பிலேயே தெளிவாகக் காட்டும்."),
    ]),
    ("phone", "திருமணப் பொருத்தம்",
     "திருமணப் பொருத்தமும் முகூர்த்தமும் பார்க்கணுமே?",
     "10 பொருத்தம், பொருந்தும் நட்சத்திரம், முகூர்த்தம் — எல்லாம் உடனே வரும்!",
     STORE / "screenshot-5-porutham.png"),
    ("phone", "வீட்டு வாஸ்து வழிகாட்டி",
     "புது வீட்டில் சமையலறை எந்தத் திசை நல்லது?",
     "வாஸ்து வழிகாட்டியும் நேரடி திசைகாட்டியும் இதுலயே இருக்கு!",
     STORE / "screenshot-6-vastu-guide.png"),
    ("phone", "தலைவாசல் உச்சம் / நீச்சம்",
     "வீடு பார்க்கும் திசைக்கு ஏற்ற வாசல் எது?",
     "32 பாத வாஸ்து வழிகாட்டியில் தொட்டால் உடனே பதில் வரும்!",
     STORE / "screenshot-7-entrance.png"),
    ("cards", "மனையடி & வீடு சரிபார்ப்பு",
     "வீடு வாங்கும் முன் வேற எதைச் சரிபார்க்கணும்?",
     "மனையடி அளவு, மனை வடிவம், 6-அம்ச சரிபார்ப்புப் பட்டியலும் இருக்கு!", [
        ("மனையடி சாஸ்திரம்", "அறையின் நீளம், அகலம், உயரம் சரியான அளவா என்று உடனே சரிபார்க்கலாம்."),
        ("மனை வடிவம் & தெருக்குத்து", "சதுரம், செவ்வகம், மூலை வளர்ச்சி மற்றும் சாலைத் தாக்கத்தை அறியலாம்."),
        ("வீடு சரிபார்ப்புப் பட்டியல்", "வாங்க அல்லது வாடகைக்குப் பார்க்கும்போது 6 முக்கிய அம்சங்களைச் சரிபார்க்கலாம்."),
    ]),
    ("cards", "வாஸ்து நாள் & பூமி பூஜை",
     "கட்டுமானம் தொடங்க நல்ல வாஸ்து நாள் எப்போது?",
     "உள்ளூர் சூரிய உதய நேரப்படி ஆண்டு முழுதும் பார்க்கலாம், நினைவூட்டலும் வைக்கலாம்.", [
        ("ஆண்டு முழுதும் பார்க்கலாம்", "வரவிருக்கும் வாஸ்து நாட்களையும் முழு ஆண்டின் நாட்களையும் பட்டியலிடலாம்."),
        ("உங்கள் ஊர் நேரப்படி", "உள்ளூர் சூரிய உதய நேரப்படியோ அல்லது பாரம்பரிய அட்டவணைப்படியோ காணலாம்."),
        ("நினைவூட்டல் வசதி", "ஒரு நாள் முன்பு, ஒரு மணி நேரம் முன்பு அல்லது இரண்டிலும் அமைக்கலாம்."),
    ]),
    ("cards", "ஜன்ம நட்சத்திரம் & தமிழ் தேதி",
     "குழந்தைக்குப் பெயர் வைக்க நட்சத்திர எழுத்து அறியணுமா?",
     "பிறந்த தேதி, நேரம், ஊர் போட்டா நட்சத்திரம், பாதம், ராசி உடனே வரும்!", [
        ("ஜன்ம நட்சத்திரம்", "நட்சத்திரம், பாதம், இராசி, லக்னம், திதி மற்றும் பெயரின் முதல் எழுத்து உடனே வரும்."),
        ("தமிழ் பிறந்தநாள் & திதி", "தமிழ் மாதம் + நட்சத்திரம் அல்லது திதி மூலம் இந்த ஆண்டு தேதியைக் கண்டறியலாம்."),
        ("தமிழ் தேதி மாற்றி", "எந்த ஆங்கிலத் தேதியையும் தமிழ் வருடம், மாதம், தேதியாக மாற்றிப் பகிரலாம்."),
    ]),
    ("cards", "எண் கணிதம் & வாகன எண்",
     "புது வண்டி எண், பெயர் எண் பொருத்தமும் இதில பார்க்கலாமா?",
     "ஆமாம்! பெயர், வாகன எண், வீட்டு எண் — கால்டியன் முறையில உடனே காட்டும்!", [
        ("பெயர் எண் கணிதம்", "ஆங்கிலப் பெயரின் கூட்டு எண், ஒற்றை எண், ஆட்சி கிரகம் — கால்டியன் & பைதாகரஸ் முறையில்."),
        ("வாகன எண் பொருத்தம்", "TN 09 AB 1234 போன்ற எண்ணில் கடைசி இலக்கம், அனைத்து இலக்கங்கள் மற்றும் முழு எண் ஒரே பார்வையில்."),
        ("பிறந்த தேதியுடன் ஒப்பீடு", "பிறவி எண் & விதி எண்ணுடன் நட்பு / நடுநிலை / கவனம் எனத் தெளிவாகக் காட்டும் — இணையமின்றி."),
    ]),
    ("phone", "தினசரிப் பதிகங்கள்",
     "தேவாரம், திருவாசகம் இதிலயே படிக்கலாமா?",
     "ஆமாம்! பொருளுடனும் இரவு வாசிப்பு முறையுடனும் படித்துக் கேட்கலாம்.",
     STORE / "screenshot-8-padhigam.png"),
]


def data_url(path, media_type):
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{media_type};base64,{encoded}"


def ffmpeg(*args):
    subprocess.run([FFMPEG, "-loglevel", "error", "-y", *map(str, args)], check=True)


def make_rect(box):
    """Round Playwright bounding_box floats into pixel-aligned (x, y, w, h)."""
    return (round(box["x"]), round(box["y"]), round(box["width"]), round(box["height"]))


def render_layers(export, work):
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=export))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel="chrome")
            app = browser.new_page(viewport={"width": 390, "height": 1250}, device_scale_factor=2,
                                   locale="ta-IN", timezone_id="Asia/Kolkata")
            app.goto(f"http://127.0.0.1:{server.server_port}/")
            app.get_by_text("தவிர்க்க", exact=True).click()
            app.get_by_text("மொழி & ஊர் தேர்வு", exact=True).wait_for(state="hidden")
            app.get_by_text("இன்று", exact=True).first.wait_for()
            app.get_by_text("கருவிகள்", exact=True).wait_for()
            app.evaluate("document.fonts.ready")
            home = work / "home.png"
            section = app.get_by_text("மேலும் கருவிகள்", exact=True).bounding_box()
            height = round(section["y"]) - 8
            app.screenshot(path=home, animations="disabled",
                           clip={"x": 0, "y": 0, "width": 390, "height": height})
            home_width = min(670, round(1390 * 390 / height) + 26)

            frame = browser.new_page(viewport={"width": 1080, "height": 1920})
            font = data_url(next(export.rglob("NotoSansTamil_700Bold*.ttf")), "font/ttf")
            icon = data_url(PUBLIC / "promo-icon.png", "image/png")

            son_ask_path = PROMO_ASSETS / "char-son.jpg"
            son_happy_path = PROMO_ASSETS / "char-son-happy.jpg"
            amma_explain_path = PROMO_ASSETS / "char-amma.jpg"
            amma_listen_path = PROMO_ASSETS / "char-amma-listening.jpg"

            son_ask_img = data_url(son_ask_path, "image/jpeg")
            son_listen_img = data_url(son_happy_path if son_happy_path.exists() else son_ask_path, "image/jpeg")
            amma_explain_img = data_url(amma_explain_path, "image/jpeg")
            amma_listen_img = data_url(amma_listen_path if amma_listen_path.exists() else amma_explain_path, "image/jpeg")

            css = f"""
                @font-face {{ font-family: Tamil; src: url('{font}'); }}
                * {{ box-sizing: border-box; }}
                body {{ margin: 0; height: 1920px; color: #fffdf7; font-family: Tamil, sans-serif;
                    background: radial-gradient(ellipse at 48% 40%, #c23b22, #7c1919 78%); }}
                body.transparent {{ background: transparent !important; }}
                main {{ margin: 54px 62px; height: 1812px; border-block: 2px solid #d49a6a; padding-top: 44px;
                    display: flex; flex-direction: column; }}
                header {{ text-align: center; margin-inline: -8px; margin-bottom: 18px; }}
                h1 {{ font-size: 56px; margin: 0; line-height: 1.28; }}
                p {{ font-size: 32px; line-height: 1.45; margin: 0; }}
                header p {{ color: #ffd479; margin: 14px 0 8px; font-size: 31px; }}

                /* Conversational character strip */
                .chat {{ display: flex; flex-direction: column; gap: 18px; margin: 8px 0 24px; }}
                .chat-row {{ display: flex; align-items: center; gap: 18px; min-height: 122px; }}
                .chat-row.right {{ justify-content: flex-end; }}
                .avatar-slot {{ flex-shrink: 0; width: 122px; height: 122px; }}
                .avatar-wrap {{ display: inline-flex; padding: 18px; }}
                .avatar {{ width: 122px; height: 122px; border-radius: 50%; overflow: hidden;
                    background: #fff5e6; border: 4px solid rgba(255, 212, 121, 0.48);
                    box-shadow: 0 8px 20px rgba(40, 8, 8, 0.35); }}
                .avatar.active {{ border-color: #ffd479;
                    box-shadow: 0 0 0 6px rgba(255, 212, 121, 0.32), 0 0 20px rgba(255, 212, 121, 0.45), 0 10px 24px rgba(40, 8, 8, 0.42); }}
                .avatar.idle {{ opacity: 0.9; filter: saturate(0.92); }}
                .avatar img {{ width: 100%; height: 100%; object-fit: cover; object-position: top center; }}
                .bubble-pad {{ display: inline-flex; padding: 14px 16px 20px; }}
                .bubble {{ position: relative; max-width: 790px; padding: 18px 26px; border-radius: 26px;
                    font-size: 29px; line-height: 1.38; box-shadow: 0 10px 22px rgba(40, 8, 8, 0.28); }}
                .bubble.son {{ background: #fffdf7; color: #2b1b10; border-bottom-left-radius: 8px; }}
                .bubble.amma {{ background: #ffe7a8; color: #4a1212; border-bottom-right-radius: 8px; border: 2px solid #ffd479; }}
                .bubble.placeholder {{ background: rgba(255, 231, 168, 0.16); color: rgba(255, 231, 168, 0.85);
                    border: 2px dashed rgba(255, 212, 121, 0.48); padding: 12px 30px; box-shadow: none; font-size: 32px; letter-spacing: 4px; }}
                .invisible {{ visibility: hidden; }}

                .phone {{ display: block; width: {home_width}px; margin: 20px auto 0; border: 13px solid #2b1b10;
                    border-radius: 46px; outline: 3px solid #ffd479; box-shadow: 0 20px 45px #3a0c0ca0; }}
                .phone.shot {{ width: auto; max-width: 590px; max-height: 1140px; margin: 12px auto 0; }}
                .cards {{ display: flex; flex-direction: column; justify-content: center; gap: 30px; flex: 1; padding-bottom: 24px; }}
                article {{ border: 2px solid #e0a67c; background: #fffdf718; border-radius: 30px; padding: 34px 44px; }}
                h2 {{ margin: 0 0 12px; font-size: 40px; color: #ffd479; line-height: 1.3; }}
                article p {{ font-size: 31px; line-height: 1.48; }}

                .closing {{ text-align: center; padding-top: 160px; }}
                .duo {{ display: flex; justify-content: center; gap: 36px; margin-bottom: 42px; }}
                .duo .avatar {{ width: 210px; height: 210px; border-width: 6px; border-color: #ffd479; }}
                .closing-icon {{ width: 146px; border-radius: 34px; margin-bottom: 28px; border: 3px solid #ffd479; }}
                .closing h1 {{ font-size: 92px; }}
                .closing p {{ margin-top: 28px; font-size: 36px; }}
                .closing .soft {{ color: #ffe8b8; font-size: 30px; margin-top: 20px; }}
                .url {{ color: #ffd479; font: 23px system-ui; margin-top: 20px; white-space: nowrap; }}
            """

            def shoot(name, content, transparent=False):
                cls = ' class="transparent"' if transparent else ""
                frame.set_content(f'<!doctype html><html lang="ta"><meta charset="utf-8">'
                                  f"<style>{css}</style><body{cls}><main>{content}</main></body></html>")
                frame.evaluate("document.fonts.ready")
                path = work / f"{name}.png"
                frame.screenshot(path=path, omit_background=transparent)
                return path

            def shoot_sprite(name, html):
                frame.set_content(f'<!doctype html><html lang="ta"><meta charset="utf-8">'
                                  f'<style>{css}</style><body class="transparent">{html}</body></html>')
                frame.evaluate("document.fonts.ready")
                path = work / f"{name}.png"
                loc = frame.locator("#sprite")
                loc.screenshot(path=path, omit_background=True)
                box = make_rect(loc.bounding_box())
                return path, box

            # Export the 4 reusable circular character pose sprites (with generous glow padding)
            avatars = {}
            for key, img_src, state in [
                ("son_active", son_ask_img, "active"),
                ("son_idle", son_listen_img, "idle"),
                ("amma_idle", amma_listen_img, "idle"),
                ("amma_active", amma_explain_img, "active"),
            ]:
                p, _ = shoot_sprite(
                    f"avatar-{key}",
                    f'<div id="sprite" class="avatar-wrap"><div class="avatar {state}">'
                    f'<img src="{img_src}" alt=""></div></div>',
                )
                avatars[key] = p

            typing_path, _ = shoot_sprite(
                "typing-dots",
                '<div id="sprite" class="bubble-pad"><div class="bubble amma placeholder">•••</div></div>',
            )

            segments = []

            # Opening poster scene (razor-sharp v1.16.5 Home screen)
            intro_path = shoot(
                "intro",
                "<header><h1>நல்ல நேரம்</h1><p>உடனடி நேர நிலை, பகல் நேரக் காட்சி, நல்ல நாள், இராசி, வாஸ்து — ஒரே இடத்தில்</p></header>"
                f'<img class="phone" src="{data_url(home, "image/png")}" alt="முகப்புத் திரை">',
            )
            segments.append(("single", intro_path, HOME_SECONDS))

            # Animated conversational two-beat scenes
            for idx, (kind, title, son_line, amma_line, payload) in enumerate(SCENES):
                if kind == "phone":
                    body = f'<img class="phone shot" src="{data_url(payload, "image/png")}" alt="{escape(title)}">'
                else:
                    cards_html = "".join(
                        f"<article><h2>{escape(h)}</h2><p>{escape(d)}</p></article>"
                        for h, d in payload
                    )
                    body = f'<div class="cards">{cards_html}</div>'

                # Layout pass (invisible chat elements reserve exact space for this scene's bubbles)
                bg_html = f"""
                    <header><h1>{escape(title)}</h1></header>
                    <div class="chat">
                      <div class="chat-row left">
                        <div class="avatar-slot" id="son-slot"></div>
                        <div class="bubble son invisible" id="son-bubble">{escape(son_line)}</div>
                      </div>
                      <div class="chat-row right">
                        <div class="bubble amma invisible" id="amma-bubble">{escape(amma_line)}</div>
                        <div class="avatar-slot" id="amma-slot"></div>
                      </div>
                    </div>
                    {body}
                """
                bg_path = shoot(f"s{idx}-bg", bg_html)

                son_slot = make_rect(frame.locator("#son-slot").bounding_box())
                amma_slot = make_rect(frame.locator("#amma-slot").bounding_box())
                son_b_box = make_rect(frame.locator("#son-bubble").bounding_box())
                amma_b_box = make_rect(frame.locator("#amma-bubble").bounding_box())

                # Render exact transparent bubble sprites matching those bounding boxes
                son_b_path = work / f"s{idx}-son-b.png"
                amma_b_path = work / f"s{idx}-amma-b.png"
                frame.set_content(
                    f'<!doctype html><html lang="ta"><meta charset="utf-8"><style>{css}</style>'
                    f'<body class="transparent">'
                    f'<div id="sb" class="bubble-pad"><div class="bubble son">{escape(son_line)}</div></div>'
                    f'<div id="ab" class="bubble-pad"><div class="bubble amma">{escape(amma_line)}</div></div>'
                    f'</body></html>'
                )
                frame.evaluate("document.fonts.ready")
                frame.locator("#sb").screenshot(path=son_b_path, omit_background=True)
                frame.locator("#ab").screenshot(path=amma_b_path, omit_background=True)

                # Pad offsets used in .bubble-pad (14px top, 16px left) and .avatar-wrap (18px)
                meta = {
                    "bg": bg_path,
                    "son_b": son_b_path,
                    "amma_b": amma_b_path,
                    "son_av_xy": (son_slot[0] - 18, son_slot[1] - 18),
                    "amma_av_xy": (amma_slot[0] - 18, amma_slot[1] - 18),
                    "son_b_xy": (son_b_box[0] - 16, son_b_box[1] - 14),
                    "amma_b_xy": (amma_b_box[0] - 16, amma_b_box[1] - 14),
                    "typing_xy": (amma_slot[0] - 18 - 118, amma_slot[1] + 10),
                }
                segments.append(("animated", meta, (BEAT_1_SECONDS, BEAT_2_SECONDS)))

            # Closing duo scene with Google Play Store CTA
            closing_path = shoot(
                "closing",
                f'<div class="closing">'
                f'<div class="duo"><div class="avatar active"><img src="{son_listen_img}" alt=""></div>'
                f'<div class="avatar active"><img src="{amma_explain_img}" alt=""></div></div>'
                f'<img class="closing-icon" src="{icon}" alt=""><h1>நல்ல நேரம்</h1>'
                "<p>இலவசம் · விளம்பரங்கள் இல்லை</p>"
                '<p class="soft">லாகின் தேவையில்லை · இணையம் இல்லாமலும் இயங்கும்</p>'
                '<p class="soft">பகல் · இரவு · சாதனம் · பெரிய எழுத்து முறை</p>'
                '<p>Google Play Store-ல் பதிவிறக்க</p>'
                '<p class="url">play.google.com/store/apps/details?id=com.svkarthi.nallaneram</p></div>',
            )
            segments.append(("single", closing_path, CLOSING_SECONDS))

            browser.close()
            has_son_happy = son_happy_path.exists()
            return intro_path, avatars, typing_path, segments, has_son_happy
    finally:
        server.shutdown()


def render_animated_scene(meta, avatars, typing_path, d1, d2, out_path):
    """Composite a 30fps animated dialogue scene with:
      - Multi-pose swap + gold active-ring crossfade at t = d1
      - Subtle breathing vertical bob (phase-shifted between Son and Amma)
      - Gentle hop/pop bounce when each character starts speaking
      - Slide-up + fade-in speech bubbles (Son at t=0.05, Amma at t=d1)
      - Pulsing typing indicator on Amma's side while Son is asking
    """
    dur = d1 + d2
    sx, sy = meta["son_av_xy"]
    ax, ay = meta["amma_av_xy"]
    sbx, sby = meta["son_b_xy"]
    abx, aby = meta["amma_b_xy"]
    tx, ty = meta["typing_xy"]

    # Breathing bob (±4px) + gentle speaker hop bounce (-11px settling over 0.34s)
    son_y_expr = (
        f"{sy}+4*sin(2*PI*t/2.4)"
        f"-if(lt(t,0.34),11*sin(PI*t/0.34),0)"
    )
    amma_y_expr = (
        f"{ay}+4*sin(2*PI*t/2.4+1.3)"
        f"-if(between(t,{d1:.2f},{d1+0.34:.2f}),11*sin(PI*(t-{d1:.2f})/0.34),0)"
    )

    # Slide-up ease-out (26px over 0.36s)
    son_b_y_expr = f"{sby}+if(lt(t,0.36),26*pow(1-t/0.36,2),0)"
    amma_b_y_expr = (
        f"{aby}+if(lt(t,{d1:.2f}),26,"
        f"if(lt(t,{d1+0.36:.2f}),26*pow(1-(t-{d1:.2f})/0.36,2),0))"
    )

    filter_complex = (
        # Convert overlays to RGBA so alpha fades work cleanly
        f"[1:v]format=rgba,fade=t=out:st={d1:.2f}:d=0.18:alpha=1[son_act];"
        f"[2:v]format=rgba,fade=t=in:st={d1:.2f}:d=0.18:alpha=1[son_idl];"
        f"[3:v]format=rgba,fade=t=out:st={d1:.2f}:d=0.18:alpha=1[amma_idl];"
        f"[4:v]format=rgba,fade=t=in:st={d1:.2f}:d=0.18:alpha=1[amma_act];"
        f"[5:v]format=rgba,fade=t=in:st=0.05:d=0.28:alpha=1[son_b];"
        f"[6:v]format=rgba,fade=t=in:st={d1:.2f}:d=0.28:alpha=1[amma_b];"
        f"[7:v]format=rgba,fade=t=in:st=0.30:d=0.20:alpha=1,fade=t=out:st={d1-0.22:.2f}:d=0.18:alpha=1[typing];"
        # Composite onto background
        f"[0:v][son_idl]overlay=x={sx}:y='{son_y_expr}':format=auto[v1];"
        f"[v1][son_act]overlay=x={sx}:y='{son_y_expr}':format=auto[v2];"
        f"[v2][amma_idl]overlay=x={ax}:y='{amma_y_expr}':format=auto[v3];"
        f"[v3][amma_act]overlay=x={ax}:y='{amma_y_expr}':format=auto[v4];"
        f"[v4][typing]overlay=x={tx}:y='{ty}+3*sin(2*PI*t/1.1)':enable='between(t,0.28,{d1:.2f})':format=auto[v5];"
        f"[v5][son_b]overlay=x={sbx}:y='{son_b_y_expr}':format=auto[v6];"
        f"[v6][amma_b]overlay=x={abx}:y='{amma_b_y_expr}':enable='gte(t,{d1:.2f})':format=auto,"
        f"fade=t=in:d=0.14,fade=t=out:st={dur-0.14:.2f}:d=0.14[vout]"
    )

    ffmpeg(
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", meta["bg"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", avatars["son_active"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", avatars["son_idle"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", avatars["amma_idle"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", avatars["amma_active"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", meta["son_b"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", meta["amma_b"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", typing_path,
        "-filter_complex", filter_complex,
        "-map", "[vout]", "-an", "-c:v", "libx264", "-preset", "fast",
        "-crf", 22, "-pix_fmt", "yuv420p", out_path,
    )


def main(export):
    with tempfile.TemporaryDirectory() as directory:
        work = Path(directory)
        source = Path(os.environ["PROMO_SOURCE"]) if "PROMO_SOURCE" in os.environ else work / "soundtrack.mp4"
        if "PROMO_SOURCE" not in os.environ:
            with source.open("wb") as video:
                subprocess.run(["git", "show", f"{SOUNDTRACK_COMMIT}:public/{OUTPUT.name}"],
                               cwd=ROOT, stdout=video, check=True)

        intro_path, avatars, typing_path, segments, has_son_happy = render_layers(export, work)
        clips = []
        total_duration = 0.0
        for idx, (kind, payload, dur) in enumerate(segments):
            clip = work / f"scene-{idx}.mp4"
            if kind == "single":
                ffmpeg("-loop", 1, "-framerate", FPS, "-i", payload,
                       "-vf", f"fade=t=in:d=0.18,fade=t=out:st={dur - 0.18:.2f}:d=0.18",
                       "-t", f"{dur:.2f}", "-an", "-c:v", "libx264", "-preset", "fast",
                       "-crf", 22, "-pix_fmt", "yuv420p", clip)
                total_duration += dur
            else:
                d1, d2 = dur
                render_animated_scene(payload, avatars, typing_path, d1, d2, clip)
                total_duration += d1 + d2
            clips.append(clip)

        # Save mid-dialogue sample frame (Beat 2 fully settled) for visual check
        preview = work / "dialogue_sample.jpg"
        ffmpeg("-ss", "3.6", "-i", clips[2], "-frames:v", 1, "-q:v", 2, preview)
        (PROMO_ASSETS / "sample-dialogue-frame.jpg").write_bytes(preview.read_bytes())

        playlist = work / "clips.txt"
        playlist.write_text("".join(f"file '{clip.name}'\n" for clip in clips))
        result = work / "promo.mp4"
        ffmpeg("-f", "concat", "-safe", 0, "-i", playlist, "-stream_loop", -1, "-i", source,
               "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
               "-af", f"afade=t=in:st=0:d=0.25,afade=t=out:st={total_duration - 1:.2f}:d=1",
               "-t", f"{total_duration:.2f}", "-movflags", "+faststart", result)
        ffmpeg("-i", intro_path, "-frames:v", 1, "-q:v", 2, PUBLIC / "promo-poster.jpg")
        data = result.read_bytes()
        OUTPUT.write_bytes(data)
        (STORE / OUTPUT.name).write_bytes(data)
        print(
            f"Rendered {len(segments)} animated scenes (son_happy={has_son_happy}), "
            f"total duration {total_duration:.1f}s, size {len(data) / 1024 / 1024:.2f} MB"
        )


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
