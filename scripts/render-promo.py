"""Render the unified Promo + Live App Demo Tamil reel featuring:
  - Animated Amma & Son conversational characters (multi-pose swaps, breathing bob,
    speaker hop bounce, slide-up speech bubbles, and pulsing typing indicator)
  - REAL live interactive app recordings for all 15 feature scenes inside a
    golden-rimmed phone frame (with subtle golden tap ripples!)
  - Fresh live Home screen poster and Google Play Store Android-only closing CTA

Run with Python, Playwright, Chrome and imageio-ffmpeg:
    npm run build:web
    uv run --with playwright --with imageio-ffmpeg python scripts/render-promo.py dist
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
BEAT_2_SECONDS = 4.6
HOME_SECONDS = 5.0
CLOSING_SECONDS = 6.0

# Phone viewport for live interactive demo recordings (exact 1:1 match with record_video_size -> zero gray padding)
DEMO_W, DEMO_H = 390, 694
REC_W, REC_H = 390, 694
# Composite box on the 1080x1920 canvas (centered right beneath dialogue strip)
PHONE_W, PHONE_H = 576, 1024
PHONE_X, PHONE_Y = (1080 - PHONE_W) // 2, 650

TAP_HELPER_JS = """
window.__tapRipple = (x, y) => {
  const el = document.createElement('div');
  el.style.cssText = [
    'position:fixed',
    `left:${x - 20}px`,
    `top:${y - 20}px`,
    'width:40px',
    'height:40px',
    'border-radius:50%',
    'border:3px solid #CC4B0F',
    'background:rgba(255, 212, 121, 0.45)',
    'pointer-events:none',
    'z-index:999999',
    'transform:scale(0.55)',
    'opacity:1',
    'transition:transform 0.42s ease-out, opacity 0.42s ease-out',
  ].join(';');
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.transform = 'scale(1.45)';
    el.style.opacity = '0';
  });
  setTimeout(() => el.remove(), 460);
};
"""

# 15 unified feature scenes: (id, title, son_question, amma_answer)
SCENES = [
    ("howto", "எப்படிப் பயன்படுத்துவது?",
     "அம்மா, இந்த ஆப் பாக்க கஷ்டமா இருக்குமா?",
     "ச்சே, ரொம்ப ஈஸிப்பா! நம்ம ஊரைத் தட்டுனா போதும், எல்லாம் தானா வந்துடும்."),
    ("nalla-neram", "இன்றைய நல்ல நேரம்",
     "இன்னைக்கு வெளில கிளம்ப நல்ல நேரம் எப்போமா?",
     "இரு, இதுல பாப்போம் — நல்ல நேரம், ராகு காலம் எல்லாம் ஒரே பார்வையில தெரியுது பாரு!"),
    ("festivals", "திருவிழா பூஜை நேரங்கள்",
     "பொங்கல், தீபாவளி பூஜை நேரமெல்லாம் இதுல வருமா?",
     "ஆமாம்பா! காலண்டர்ல சேவ் பண்ணி குடும்பத்துக்கு WhatsApp-ல அனுப்பலாம்."),
    ("nalla-naal", "நல்ல நாள் & காலண்டர்",
     "புது வேலை, ஊருக்குப் போக நல்ல நாள் எதுமா?",
     "நல்ல நாள்ல பாரு — லிஸ்ட்டும் இருக்கு, காலண்டரும் இருக்கு. உடனே புரிஞ்சிடும்!"),
    ("viratham", "விரதம் & விடுமுறைகள்",
     "ஏகாதசி, பிரதோஷம் நான் அடிக்கடி மறந்துடுறேன்மா…",
     "கவலையே படாதே! நெட் இல்லாமலும் காலையில தானா அலர்ட் வந்துடும்."),
    ("rasi-palan", "இன்றைய இராசி பலன்",
     "இன்னைக்கு என் ராசிக்கு எப்படி இருக்குமா?",
     "12 ராசிக்கும் பலன் இருக்கு, சந்திராஷ்டமம்னா கோளறு பதிகமும் உடனே காட்டும்!"),
    ("family", "குடும்பத்தினர் சுயவிவரம்",
     "அப்பா, அக்கா எல்லாருக்கும் தனித்தனியா பாக்கலாமா?",
     "கண்டிப்பா! எல்லார் பேரையும் சேவ் பண்ணி வச்சா ஒரே தட்டுல மாத்திப் பாக்கலாம்."),
    ("porutham", "திருமணப் பொருத்தம்",
     "மாமா பொண்ணுக்குப் பொருத்தம் பாக்கணும்னு சொன்னியே?",
     "ஆமாம்பா, ரெண்டு நட்சத்திரத்தையும் தட்டுனா 10 பொருத்தமும் உடனே வந்துடும்!"),
    ("vastu", "வீட்டு வாஸ்து வழிகாட்டி",
     "புது வீட்ல சமையலறை எந்தப் பக்கம் வச்சா நல்லதுமா?",
     "போன்லயே வாஸ்து காம்பஸ் இருக்கு பாரு, எந்த அறை எங்க வரணும்னு தெளிவா காட்டும்!"),
    ("entrance", "தலைவாசல் உச்சம் / நீச்சம்",
     "வாசல் எந்தத் திசையில வச்சா நல்லதுன்னு இதுல தெரியுமா?",
     "தெரியுமே! வீடு பாக்குற திசையைத் தொட்டா உச்ச வாசல் எதுன்னு உடனே சொல்லிடும்."),
    ("manaiyadi", "மனையடி சாஸ்திரம்",
     "ரூம் அளவெல்லாம் சரியா இருக்கான்னு செக் பண்ணலாமா?",
     "தாராளமா! நீளம், அகலம் போட்டா மனையடி பலன் உடனே காட்டிடும்."),
    ("vastu-days", "வாஸ்து நாள் & மனை வழிகாட்டி",
     "வீடு கட்ட ஆரம்பிக்க நல்ல வாஸ்து நாள் எப்போமா?",
     "நம்ம ஊர் நேரப்படியே முழு வருஷ நாளும் பாத்து ரிமைண்டர் வச்சுக்கலாம்!"),
    ("birth-star", "ஜன்ம நட்சத்திரம் & தமிழ் தேதி",
     "பாப்பாவுக்குப் பேர் வைக்க நட்சத்திரம் பாக்கணுமே?",
     "பிறந்த தேதி, நேரம் போட்டா நட்சத்திரம், பேர் எழுத்து, தமிழ் பிறந்தநாளும் வந்துடும்!"),
    ("numerology", "எண் கணிதம் & வாகன எண்",
     "புது வண்டி நம்பர், பேர் நம்பரெல்லாம் இதுல செக் பண்ணலாமா?",
     "ஆமாம்பா! வண்டி நம்பர் போட்டா நம்ம கால்டியன் முறையில உடனே பொருத்தம் காட்டும்!"),
    ("padhigam", "தினசரிப் பதிகங்கள்",
     "தேவாரம், திருவாசகம் எல்லாம் இதுலயே படிக்கலாமா?",
     "படிக்கவும் செய்யலாம், அர்த்தமும் பாத்துக்கலாம் — வேணும்னா ஆடியோவா கேட்கவும் செய்யலாம்!"),
]


def data_url(path, media_type):
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{media_type};base64,{encoded}"


def ffmpeg(*args):
    subprocess.run([FFMPEG, "-loglevel", "error", "-y", *map(str, args)], check=True)


def make_rect(box):
    return (round(box["x"]), round(box["y"]), round(box["width"]), round(box["height"]))


def smooth_scroll(page, delta_y, steps=18, pause_ms=42):
    per_step = delta_y / steps
    for _ in range(steps):
        page.mouse.wheel(0, per_step)
        page.wait_for_timeout(pause_ms)


def tap_locator(page, locator, wait_ms=650):
    locator.scroll_into_view_if_needed(timeout=2500)
    box = locator.bounding_box(timeout=2500)
    if box:
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        page.evaluate(f"window.__tapRipple && window.__tapRipple({cx:.1f}, {cy:.1f})")
        page.wait_for_timeout(160)
    locator.click(timeout=3000)
    page.wait_for_timeout(wait_ms)


def try_tap_text(page, text, exact=False, wait_ms=650, index=0):
    try:
        loc = page.get_by_text(text, exact=exact).nth(index)
        loc.wait_for(state="visible", timeout=2500)
        tap_locator(page, loc, wait_ms=wait_ms)
        return True
    except Exception:
        return False


def open_all_tools_and_tap(page, label, exact=False):
    """Navigate cleanly from Home -> All Tools -> target destination.
    Uses `.last` so React Navigation's stacked AllToolsScreen row is clicked rather than Home's hidden copy.
    """
    try_tap_text(page, "கருவிகள்", exact=True, wait_ms=600)
    for _ in range(5):
        try:
            loc = page.get_by_text(label, exact=exact).last
            loc.scroll_into_view_if_needed(timeout=1200)
            loc.click(timeout=2000)
            page.wait_for_timeout(650)
            return True
        except Exception:
            smooth_scroll(page, 380, steps=8, pause_ms=25)
    return False


def prepare_scene_screen(page, scene_id):
    """Navigate cleanly to the target feature BEFORE marking the video trim start `t0`."""
    if scene_id == "howto":
        return
    elif scene_id == "nalla-neram":
        try_tap_text(page, "விவரம்", exact=False, wait_ms=550)
    elif scene_id == "festivals":
        try_tap_text(page, "விவரம்", exact=False, wait_ms=450)
        try_tap_text(page, "திருவிழா நேரம்", exact=False, wait_ms=650)
    elif scene_id == "nalla-naal":
        try_tap_text(page, "நல்ல நாள்", exact=True, wait_ms=650)
    elif scene_id == "viratham":
        try_tap_text(page, "விரத நாட்கள்", exact=True, wait_ms=650)
    elif scene_id == "rasi-palan":
        try_tap_text(page, "இராசி பலன்", exact=True, wait_ms=600)
    elif scene_id == "family":
        try:
            page.get_by_label("அமைப்புகள்").first.click(timeout=2500)
            page.wait_for_timeout(500)
        except Exception:
            pass
        if not try_tap_text(page, "குடும்பத்தினர்", exact=False, wait_ms=650):
            try_tap_text(page, "சுயவிவரம்", exact=False, wait_ms=650)
    elif scene_id == "porutham":
        open_all_tools_and_tap(page, "திருமணப் பொருத்தம்")
    elif scene_id == "vastu":
        open_all_tools_and_tap(page, "வாஸ்து", exact=True)
        try_tap_text(page, "வழிகாட்டி", exact=True, wait_ms=650)
    elif scene_id == "entrance":
        open_all_tools_and_tap(page, "உச்ச வாசல்")
    elif scene_id == "manaiyadi":
        open_all_tools_and_tap(page, "மனையடி சாஸ்திரம்")
    elif scene_id == "vastu-days":
        open_all_tools_and_tap(page, "மனை வடிவம்")
    elif scene_id == "birth-star":
        open_all_tools_and_tap(page, "நட்சத்திர / திதி நாள்")
    elif scene_id == "numerology":
        open_all_tools_and_tap(page, "எண் கணிதம்")
    elif scene_id == "padhigam":
        try_tap_text(page, "பதிகங்கள்", exact=True, wait_ms=650)


def run_scene_choreography(page, scene_id):
    """Drive the live app for a single feature scene (~7.2s of natural motion)."""
    page.evaluate(TAP_HELPER_JS)
    page.wait_for_timeout(300)

    if scene_id == "howto":
        try_tap_text(page, "சென்னை", exact=False, wait_ms=700)
        try_tap_text(page, "கோயம்புத்தூர்", exact=False, wait_ms=700)
        smooth_scroll(page, 420, steps=22, pause_ms=55)
        page.wait_for_timeout(900)
        smooth_scroll(page, -320, steps=18, pause_ms=45)
        page.wait_for_timeout(600)

    elif scene_id == "nalla-neram":
        page.wait_for_timeout(400)
        smooth_scroll(page, 520, steps=24, pause_ms=55)
        page.wait_for_timeout(800)
        smooth_scroll(page, 460, steps=22, pause_ms=55)
        page.wait_for_timeout(700)

    elif scene_id == "festivals":
        page.wait_for_timeout(400)
        smooth_scroll(page, 360, steps=20, pause_ms=60)
        page.wait_for_timeout(1200)
        smooth_scroll(page, 360, steps=20, pause_ms=60)
        page.wait_for_timeout(900)

    elif scene_id == "nalla-naal":
        smooth_scroll(page, 380, steps=18, pause_ms=50)
        page.wait_for_timeout(600)
        smooth_scroll(page, -380, steps=14, pause_ms=35)
        try_tap_text(page, "நாட்காட்டி", exact=False, wait_ms=900)
        smooth_scroll(page, 240, steps=16, pause_ms=55)
        page.wait_for_timeout(800)

    elif scene_id == "viratham":
        smooth_scroll(page, 420, steps=22, pause_ms=55)
        page.wait_for_timeout(800)
        smooth_scroll(page, -420, steps=14, pause_ms=35)
        try_tap_text(page, "விடுமுறை", exact=False, wait_ms=900)
        page.wait_for_timeout(900)

    elif scene_id == "rasi-palan":
        try_tap_text(page, "ரிஷபம்", exact=False, wait_ms=750)
        smooth_scroll(page, 380, steps=22, pause_ms=55)
        page.wait_for_timeout(900)
        smooth_scroll(page, 280, steps=18, pause_ms=55)
        page.wait_for_timeout(700)

    elif scene_id == "family":
        smooth_scroll(page, 320, steps=20, pause_ms=55)
        page.wait_for_timeout(1200)
        smooth_scroll(page, -220, steps=16, pause_ms=50)
        page.wait_for_timeout(800)

    elif scene_id == "porutham":
        try_tap_text(page, "மணமகள்", exact=False, wait_ms=500)
        try_tap_text(page, "ரோகிணி", exact=False, wait_ms=550)
        try_tap_text(page, "மணமகன்", exact=False, wait_ms=500)
        try_tap_text(page, "ஹஸ்தம்", exact=False, wait_ms=550)
        try_tap_text(page, "சரிபார்க்க", exact=False, wait_ms=800)
        smooth_scroll(page, 420, steps=22, pause_ms=55)
        page.wait_for_timeout(900)

    elif scene_id == "vastu":
        page.wait_for_timeout(400)
        smooth_scroll(page, 440, steps=24, pause_ms=55)
        page.wait_for_timeout(900)
        smooth_scroll(page, 440, steps=22, pause_ms=55)
        page.wait_for_timeout(800)

    elif scene_id == "entrance":
        page.wait_for_timeout(400)
        try_tap_text(page, "வடக்கு", exact=False, wait_ms=700)
        smooth_scroll(page, 340, steps=20, pause_ms=55)
        page.wait_for_timeout(900)
        try_tap_text(page, "கிழக்கு", exact=False, wait_ms=700)
        page.wait_for_timeout(700)

    elif scene_id == "manaiyadi":
        page.wait_for_timeout(400)
        smooth_scroll(page, 420, steps=22, pause_ms=55)
        page.wait_for_timeout(900)
        smooth_scroll(page, 420, steps=22, pause_ms=55)
        page.wait_for_timeout(800)

    elif scene_id == "vastu-days":
        page.wait_for_timeout(400)
        smooth_scroll(page, 420, steps=22, pause_ms=55)
        page.wait_for_timeout(900)
        smooth_scroll(page, 420, steps=22, pause_ms=55)
        page.wait_for_timeout(800)

    elif scene_id == "birth-star":
        page.wait_for_timeout(400)
        try_tap_text(page, "திதி", exact=True, wait_ms=800)
        smooth_scroll(page, 260, steps=16, pause_ms=50)
        page.wait_for_timeout(700)
        smooth_scroll(page, -260, steps=12, pause_ms=35)
        try_tap_text(page, "தேதி மாற்றி", exact=False, wait_ms=800)
        page.wait_for_timeout(900)

    elif scene_id == "numerology":
        try:
            inp = page.locator("input").first
            tap_locator(page, inp, wait_ms=250)
            inp.type("SUN", delay=110)
            page.wait_for_timeout(1000)
        except Exception:
            pass
        try_tap_text(page, "வாகன எண்", exact=True, wait_ms=500)
        try:
            inp = page.locator("input").first
            tap_locator(page, inp, wait_ms=250)
            inp.type("TN 09 AB 1234", delay=75)
            page.wait_for_timeout(900)
        except Exception:
            pass
        smooth_scroll(page, 300, steps=18, pause_ms=50)
        page.wait_for_timeout(900)

    elif scene_id == "padhigam":
        if not try_tap_text(page, "விநாயகர் அகவல்", exact=False, wait_ms=800):
            try_tap_text(page, "கந்த சஷ்டி", exact=False, wait_ms=800)
        smooth_scroll(page, 460, steps=24, pause_ms=55)
        page.wait_for_timeout(900)
        smooth_scroll(page, 460, steps=22, pause_ms=55)
        page.wait_for_timeout(700)


def record_demo_clip(browser, url, scene_id, work):
    """Record a crisp live interactive WebM clip of the given feature scene."""
    vid_dir = work / f"rec-{scene_id}"
    vid_dir.mkdir(parents=True, exist_ok=True)
    context = browser.new_context(
        viewport={"width": DEMO_W, "height": DEMO_H},
        device_scale_factor=1,
        locale="ta-IN",
        timezone_id="Asia/Kolkata",
        record_video_dir=str(vid_dir),
        record_video_size={"width": REC_W, "height": REC_H},
    )
    page = context.new_page()
    try:
        page.goto(url)
        page.get_by_text("தவிர்க்க", exact=True).click()
        page.get_by_text("மொழி & ஊர் தேர்வு", exact=True).wait_for(state="hidden")
        page.get_by_text("இன்று", exact=True).first.wait_for()
        page.evaluate("document.fonts.ready")
        prepare_scene_screen(page, scene_id)
        t0 = page.evaluate("performance.now()") / 1000.0
        run_scene_choreography(page, scene_id)
        t1 = page.evaluate("performance.now()") / 1000.0
    finally:
        video = page.video
        context.close()
    raw_webm = Path(video.path())
    return raw_webm, max(0.0, t0 + 0.15), max(4.0, t1 - t0)


def render_layers_and_demos(export, work):
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=export))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel="chrome")

            # 1. Capture crisp Home poster screenshot
            app = browser.new_page(viewport={"width": 390, "height": 1250}, device_scale_factor=2,
                                   locale="ta-IN", timezone_id="Asia/Kolkata")
            app.goto(url)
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
            app.close()

            # 2. Record all 15 live interactive demo clips
            demos = {}
            for scene_id, title, _, _ in SCENES:
                webm, trim_start, rec_dur = record_demo_clip(browser, url, scene_id, work)
                demos[scene_id] = (webm, trim_start, rec_dur)
                print(f"  Recorded live demo [{scene_id}]: trim={trim_start:.2f}s, active={rec_dur:.2f}s", flush=True)

            # 3. Export high-res PNG layers (intro, closing, avatars, bubbles, phone bezel, backgrounds)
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
                main {{ margin: 54px 62px; height: 1812px; border-block: 2px solid #d49a6a; padding-top: 40px;
                    display: flex; flex-direction: column; }}
                header {{ text-align: center; margin-inline: -8px; margin-bottom: 14px; }}
                h1 {{ font-size: 54px; margin: 0; line-height: 1.25; }}
                p {{ font-size: 32px; line-height: 1.45; margin: 0; }}
                header p {{ color: #ffd479; margin: 14px 0 8px; font-size: 31px; }}

                .chat {{ display: flex; flex-direction: column; gap: 16px; margin: 4px 0 18px; }}
                .chat-row {{ display: flex; align-items: center; gap: 18px; min-height: 120px; }}
                .chat-row.right {{ justify-content: flex-end; }}
                .avatar-slot {{ flex-shrink: 0; width: 120px; height: 120px; }}
                .avatar-wrap {{ display: inline-flex; padding: 18px; }}
                .avatar {{ width: 120px; height: 120px; border-radius: 50%; overflow: hidden;
                    background: #fff5e6; border: 4px solid rgba(255, 212, 121, 0.48);
                    box-shadow: 0 8px 20px rgba(40, 8, 8, 0.35); }}
                .avatar.active {{ border-color: #ffd479;
                    box-shadow: 0 0 0 6px rgba(255, 212, 121, 0.32), 0 0 20px rgba(255, 212, 121, 0.45), 0 10px 24px rgba(40, 8, 8, 0.42); }}
                .avatar.idle {{ opacity: 0.9; filter: saturate(0.92); }}
                .avatar img {{ width: 100%; height: 100%; object-fit: cover; object-position: top center; }}
                .bubble-pad {{ display: inline-flex; padding: 14px 16px 20px; }}
                .bubble {{ position: relative; max-width: 790px; padding: 16px 24px; border-radius: 26px;
                    font-size: 28px; line-height: 1.36; box-shadow: 0 10px 22px rgba(40, 8, 8, 0.28); }}
                .bubble.son {{ background: #fffdf7; color: #2b1b10; border-bottom-left-radius: 8px; }}
                .bubble.amma {{ background: #ffe7a8; color: #4a1212; border-bottom-right-radius: 8px; border: 2px solid #ffd479; }}
                .bubble.placeholder {{ background: rgba(255, 231, 168, 0.16); color: rgba(255, 231, 168, 0.85);
                    border: 2px dashed rgba(255, 212, 121, 0.48); padding: 12px 30px; box-shadow: none; font-size: 32px; letter-spacing: 4px; }}
                .invisible {{ visibility: hidden; }}

                .phone {{ display: block; width: {home_width}px; margin: 20px auto 0; border: 13px solid #2b1b10;
                    border-radius: 46px; outline: 3px solid #ffd479; box-shadow: 0 20px 45px #3a0c0ca0; }}

                /* Golden phone bezel overlay around live video */
                .bezel-wrap {{
                    position: fixed;
                    left: {PHONE_X - 16}px;
                    top: {PHONE_Y - 16}px;
                    width: {PHONE_W + 32}px;
                    height: {PHONE_H + 32}px;
                    border-radius: 42px;
                    border: 16px solid #2b1b10;
                    outline: 3px solid #ffd479;
                    box-shadow: 0 22px 48px rgba(40, 8, 8, 0.55);
                    background: transparent;
                }}
                .live-badge {{
                    position: fixed;
                    left: {PHONE_X + PHONE_W - 156}px;
                    top: {PHONE_Y + 14}px;
                    background: rgba(124, 25, 25, 0.86);
                    color: #ffd479;
                    border: 1.5px solid #ffd479;
                    border-radius: 999px;
                    padding: 4px 14px;
                    font-size: 18px;
                    letter-spacing: 0.5px;
                }}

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
                return path

            # Reusable phone bezel overlay PNG (full 1080x1920 transparent with razor-sharp frame)
            bezel_path = work / "phone-bezel.png"
            frame.set_content(
                f'<!doctype html><html lang="ta"><meta charset="utf-8"><style>{css}</style>'
                f'<body class="transparent"><div class="bezel-wrap"></div></body></html>'
            )
            frame.evaluate("document.fonts.ready")
            frame.screenshot(path=bezel_path, omit_background=True)

            # 4 character pose sprites + typing indicator
            avatars = {}
            for key, img_src, state in [
                ("son_active", son_ask_img, "active"),
                ("son_idle", son_listen_img, "idle"),
                ("amma_idle", amma_listen_img, "idle"),
                ("amma_active", amma_explain_img, "active"),
            ]:
                avatars[key] = shoot_sprite(
                    f"avatar-{key}",
                    f'<div id="sprite" class="avatar-wrap"><div class="avatar {state}">'
                    f'<img src="{img_src}" alt=""></div></div>',
                )

            typing_path = shoot_sprite(
                "typing-dots",
                '<div id="sprite" class="bubble-pad"><div class="bubble amma placeholder">•••</div></div>',
            )

            segments = []

            # Opening poster scene (razor-sharp live Home screen)
            intro_path = shoot(
                "intro",
                "<header><h1>நல்ல நேரம்</h1><p>உடனடி நேர நிலை, பகல் நேரக் காட்சி, நல்ல நாள், இராசி, வாஸ்து, எண் கணிதம் — ஒரே இடத்தில்</p></header>"
                f'<img class="phone" src="{data_url(home, "image/png")}" alt="முகப்புத் திரை">',
            )
            segments.append(("single", intro_path, HOME_SECONDS))

            # 15 Unified Live-Demo + Dialogue scenes
            for idx, (scene_id, title, son_line, amma_line) in enumerate(SCENES):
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
                """
                bg_path = shoot(f"s{idx}-bg", bg_html)

                son_slot = make_rect(frame.locator("#son-slot").bounding_box())
                amma_slot = make_rect(frame.locator("#amma-slot").bounding_box())
                son_b_box = make_rect(frame.locator("#son-bubble").bounding_box())
                amma_b_box = make_rect(frame.locator("#amma-bubble").bounding_box())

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

                webm, trim_start, rec_dur = demos[scene_id]
                scene_dur = max(BEAT_1_SECONDS + BEAT_2_SECONDS, min(8.2, rec_dur))

                meta = {
                    "scene_id": scene_id,
                    "bg": bg_path,
                    "demo_webm": webm,
                    "demo_trim": trim_start,
                    "son_b": son_b_path,
                    "amma_b": amma_b_path,
                    "son_av_xy": (son_slot[0] - 18, son_slot[1] - 18),
                    "amma_av_xy": (amma_slot[0] - 18, amma_slot[1] - 18),
                    "son_b_xy": (son_b_box[0] - 16, son_b_box[1] - 14),
                    "amma_b_xy": (amma_b_box[0] - 16, amma_b_box[1] - 14),
                    "typing_xy": (amma_slot[0] - 18 - 118, amma_slot[1] + 10),
                }
                segments.append(("unified", meta, (BEAT_1_SECONDS, scene_dur - BEAT_1_SECONDS)))

            # Closing duo scene with Google Play Store Android-only CTA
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
            return intro_path, avatars, typing_path, bezel_path, segments
    finally:
        server.shutdown()


def render_unified_scene(meta, avatars, typing_path, bezel_path, d1, d2, out_path):
    """Composite live app demo video + golden phone bezel + animated Amma & Son dialogue."""
    dur = d1 + d2
    sx, sy = meta["son_av_xy"]
    ax, ay = meta["amma_av_xy"]
    sbx, sby = meta["son_b_xy"]
    abx, aby = meta["amma_b_xy"]
    tx, ty = meta["typing_xy"]

    son_y_expr = (
        f"{sy}+4*sin(2*PI*t/2.4)"
        f"-if(lt(t,0.34),11*sin(PI*t/0.34),0)"
    )
    amma_y_expr = (
        f"{ay}+4*sin(2*PI*t/2.4+1.3)"
        f"-if(between(t,{d1:.2f},{d1+0.34:.2f}),11*sin(PI*(t-{d1:.2f})/0.34),0)"
    )
    son_b_y_expr = f"{sby}+if(lt(t,0.36),26*pow(1-t/0.36,2),0)"
    amma_b_y_expr = (
        f"{aby}+if(lt(t,{d1:.2f}),26,"
        f"if(lt(t,{d1+0.36:.2f}),26*pow(1-(t-{d1:.2f})/0.36,2),0))"
    )

    # Inputs:
    # 0: bg, 1: demo_webm, 2: bezel, 3: son_act, 4: son_idl, 5: amma_idl, 6: amma_act, 7: son_b, 8: amma_b, 9: typing
    filter_complex = (
        f"[1:v]fps={FPS},scale={PHONE_W}:{PHONE_H}:force_original_aspect_ratio=increase,"
        f"crop={PHONE_W}:{PHONE_H},tpad=stop_mode=clone:stop_duration=4[demo];"
        f"[0:v][demo]overlay=x={PHONE_X}:y={PHONE_Y}:shortest=0[v_demo];"
        f"[v_demo][2:v]overlay=0:0:format=auto[v_phone];"
        f"[3:v]format=rgba,fade=t=out:st={d1:.2f}:d=0.18:alpha=1[son_act];"
        f"[4:v]format=rgba,fade=t=in:st={d1:.2f}:d=0.18:alpha=1[son_idl];"
        f"[5:v]format=rgba,fade=t=out:st={d1:.2f}:d=0.18:alpha=1[amma_idl];"
        f"[6:v]format=rgba,fade=t=in:st={d1:.2f}:d=0.18:alpha=1[amma_act];"
        f"[7:v]format=rgba,fade=t=in:st=0.05:d=0.28:alpha=1[son_b];"
        f"[8:v]format=rgba,fade=t=in:st={d1:.2f}:d=0.28:alpha=1[amma_b];"
        f"[9:v]format=rgba,fade=t=in:st=0.30:d=0.20:alpha=1,fade=t=out:st={d1-0.22:.2f}:d=0.18:alpha=1[typing];"
        f"[v_phone][son_idl]overlay=x={sx}:y='{son_y_expr}':format=auto[v1];"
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
        "-ss", f"{meta['demo_trim']:.2f}", "-i", meta["demo_webm"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", bezel_path,
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", avatars["son_active"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", avatars["son_idle"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", avatars["amma_idle"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", avatars["amma_active"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", meta["son_b"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", meta["amma_b"],
        "-loop", 1, "-framerate", FPS, "-t", f"{dur:.2f}", "-i", typing_path,
        "-filter_complex", filter_complex,
        "-map", "[vout]", "-t", f"{dur:.2f}", "-an",
        "-c:v", "libx264", "-preset", "medium", "-crf", 24, "-pix_fmt", "yuv420p", out_path,
    )


def main(export):
    with tempfile.TemporaryDirectory() as directory:
        work = Path(directory)
        source = Path(os.environ["PROMO_SOURCE"]) if "PROMO_SOURCE" in os.environ else work / "soundtrack.mp4"
        if "PROMO_SOURCE" not in os.environ:
            with source.open("wb") as video:
                subprocess.run(["git", "show", f"{SOUNDTRACK_COMMIT}:public/{OUTPUT.name}"],
                               cwd=ROOT, stdout=video, check=True)

        intro_path, avatars, typing_path, bezel_path, segments = render_layers_and_demos(export, work)
        clips = []
        total_duration = 0.0
        for idx, (kind, payload, dur) in enumerate(segments):
            clip = work / f"scene-{idx}.mp4"
            if kind == "single":
                ffmpeg("-loop", 1, "-framerate", FPS, "-i", payload,
                       "-vf", f"fade=t=in:d=0.18,fade=t=out:st={dur - 0.18:.2f}:d=0.18",
                       "-t", f"{dur:.2f}", "-an", "-c:v", "libx264", "-preset", "medium",
                       "-crf", 24, "-pix_fmt", "yuv420p", clip)
                total_duration += dur
            else:
                d1, d2 = dur
                render_unified_scene(payload, avatars, typing_path, bezel_path, d1, d2, clip)
                total_duration += d1 + d2
            clips.append(clip)

        # Save sample frame from Numerology live demo (scene 14 = index 14 in clips, Beat 2)
        preview = work / "dialogue_sample.jpg"
        ffmpeg("-ss", "5.2", "-i", clips[14], "-frames:v", 1, "-q:v", 2, preview)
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
            f"Rendered {len(segments)} unified promo+demo scenes, "
            f"total duration {total_duration:.1f}s, size {len(data) / 1024 / 1024:.2f} MB"
        )


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
