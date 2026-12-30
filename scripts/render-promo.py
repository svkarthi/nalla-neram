"""Render the layman-friendly Tamil promo reel from a current Expo web export
plus the fresh Play Store screenshots in assets/store/.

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
OUTPUT = PUBLIC / "nalla-neram-promo-reel.mp4"
SOUNDTRACK_COMMIT = "d9be0eb372c15af1b705b851d4a7ddc9c168662a"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SCENE_SECONDS = 6

# Each scene is either:
#   ("cards", title, subtitle, [(heading, detail), ...])
#   ("phone", title, subtitle, Path_to_screenshot)
SCENES = [
    ("cards", "எப்படிப் பயன்படுத்துவது?", "மூன்று எளிய படிகள் போதும்", [
        ("1. உங்கள் ஊரைத் தேர்ந்தெடுங்கள்", "தமிழ் அல்லது ஆங்கிலம் தேர்வு செய்து ஊரை அமைத்தால், அந்த ஊரின் நேரப்படி சரியான நேரம் தானாகக் காட்டும்."),
        ("2. தேவையானதைத் தொடுங்கள்", "நல்ல நேரம், நல்ல நாள், இராசி பலன், வாஸ்து, பதிகம் — எல்லாம் ஒரே முகப்பில். மேலே தேடவும் செய்யலாம்."),
        ("3. குடும்ப விவரம் (விருப்பப்பட்டால்)", "குடும்பத்தாரின் நட்சத்திரம், இராசி சேர்த்தால் தனித்தனிப் பலன்களும் நினைவூட்டலும் கிடைக்கும். லாகின் தேவையில்லை."),
    ]),
    ("phone", "இன்றைய நல்ல நேரம்", "காலை / மாலை நல்ல நேரம், ராகு காலம், எமகண்டம் & ஹோரை", STORE / "screenshot-2-nalla-neram.png"),
    ("cards", "திருவிழா பூஜை நேரங்கள்", "எல்லா முக்கியப் பண்டிகைகளுக்கும் உகந்த நேரம்", [
        ("பண்டிகை நேரங்கள்", "பொங்கல், தீபாவளி, ஆயுத பூஜை, கார்த்திகை தீபம், விநாயகர் சதுர்த்தி ஆகியவற்றின் பூஜை நேரத்தை உடனே அறியலாம்."),
        ("நாட்காட்டியில் சேர்க்கலாம்", "ஒரு தட்டில் உங்கள் கைபேசி நாட்காட்டியில் நினைவூட்டலாகச் சேர்த்துக்கொள்ளலாம்."),
        ("எளிதாகப் பகிரலாம்", "நாள் மற்றும் நேரத்தை WhatsApp அல்லது மற்ற செயலிகளில் குடும்பத்தாருடன் உடனே பகிரலாம்."),
    ]),
    ("phone", "நல்ல நாள் & காலண்டர்", "திருமணம், புது வீடு, பயணம், தொழில் — ஏற்ற நாட்கள்", STORE / "screenshot-3-nalla-naal.png"),
    ("cards", "விரதம், விடுமுறை & நினைவூட்டல்", "முக்கிய நாட்களை ஒருபோதும் தவற விடாதீர்கள்", [
        ("விரத நாட்கள்", "பிரதோஷம், பௌர்ணமி, ஏகாதசி, அமாவாசை, சதுர்த்தி, சஷ்டி ஆகியவற்றைத் தனியாகப் பார்க்கலாம்."),
        ("அரசு & வங்கி விடுமுறைகள்", "இந்தியா மற்றும் உலகளாவிய முக்கிய விடுமுறை நாட்களைக் காலண்டரிலேயே காணலாம்."),
        ("காலை நேர நினைவூட்டல்", "இணையம் இல்லாமலும், அடுத்த 60 நாட்களுக்கு உங்களுக்கு ஏற்ற நேரத்தில் நினைவூட்டல் வரும்."),
    ]),
    ("phone", "இன்றைய இராசி பலன்", "12 இராசிகளுக்கும் இன்றைய பலன் & சந்திராஷ்டமம்", STORE / "screenshot-4-rasi-palan.png"),
    ("cards", "குடும்பத்தினர் சுயவிவரம்", "வீட்டிலுள்ள அனைவருக்கும் ஒரே செயலி", [
        ("தனித்தனிப் பலன்கள்", "அம்மா, அப்பா, துணைவர், குழந்தை என ஒவ்வொருவரின் நட்சத்திரத்தையும், இராசியையும் சேமிக்கலாம்."),
        ("ஒரே தட்டில் மாற்றம்", "இராசி பலன் மற்றும் நல்ல நாள் திரையில் குடும்ப உறுப்பினர்களை ஒரே தட்டில் மாற்றிப் பார்க்கலாம்."),
        ("தனிப்பட்ட எச்சரிக்கை", "உங்கள் இராசிக்குச் சந்திராஷ்டமம் உள்ள நாட்களை முகப்பிலேயே தெளிவாகக் காட்டும்."),
    ]),
    ("phone", "திருமணப் பொருத்தம்", "10 பொருத்தமும் பொருந்தும் நட்சத்திரங்களும் & முகூர்த்தமும்", STORE / "screenshot-5-porutham.png"),
    ("phone", "வீட்டு வாஸ்து வழிகாட்டி", "பூஜை அறை, சமையலறை, படுக்கையறை & திசைகாட்டி", STORE / "screenshot-6-vastu-guide.png"),
    ("phone", "தலைவாசல் உச்சம் / நீச்சம்", "வீடு பார்க்கும் திசைக்கு ஏற்ற வாசல் இடத்தை அறியுங்கள்", STORE / "screenshot-7-entrance.png"),
    ("cards", "மனையடி & வீடு சரிபார்ப்பு", "புது வீடு கட்டவும் வாங்கவும் எளிய உதவி", [
        ("மனையடி சாஸ்திரம்", "அறையின் நீளம், அகலம், உயரம் சரியான அளவா என்று உடனே சரிபார்க்கலாம்; நல்ல அளவுகளைப் பார்க்கலாம்."),
        ("மனை வடிவம் & தெருக்குத்து", "சதுரம், செவ்வகம், மூலை வளர்ச்சி மற்றும் வீட்டுக்கு நேரே வரும் சாலையின் தாக்கத்தை அறியலாம்."),
        ("வீடு பார்க்கும் சரிபார்ப்புப் பட்டியல்", "வீடு வாங்க அல்லது வாடகைக்குப் பார்க்கும்போது 6 முக்கிய வாஸ்து அம்சங்களை உடனே சரிபார்க்கலாம்."),
    ]),
    ("cards", "வாஸ்து நாள் & பூமி பூஜை", "கட்டுமானம் தொடங்கவும் குடிபுகவும் நல்ல நேரம்", [
        ("ஆண்டு முழுதும் பார்க்கலாம்", "வரவிருக்கும் வாஸ்து நாட்களையும், முழு ஆண்டின் நாட்களையும் எளிதாகப் பட்டியலிடலாம்."),
        ("உங்கள் ஊர் நேரப்படி", "உள்ளூர் சூரிய உதய நேரப்படியோ அல்லது பாரம்பரிய அட்டவணைப்படியோ நேரத்தைத் தேர்வு செய்யலாம்."),
        ("நினைவூட்டல் வசதி", "ஒரு நாள் முன்பு, ஒரு மணி நேரம் முன்பு அல்லது இரண்டு நேரங்களிலும் நினைவூட்டல் அமைக்கலாம்."),
    ]),
    ("cards", "நட்சத்திரம் & தமிழ் பிறந்தநாள்", "பிறந்த விவரம் முதல் வருடாந்திரத் திதி வரை", [
        ("பிறப்பு நட்சத்திரம் & பெயர் எழுத்து", "பிறந்த தேதி, நேரம், ஊர் தந்தால் நட்சத்திரம், பாதம், இராசி, பெயர் தொடங்கும் எழுத்துகளை அறியலாம்."),
        ("தமிழ் பிறந்தநாள் & திதி நாள்", "தமிழ் மாதம் + நட்சத்திரம் அல்லது திதி மூலம் இந்த ஆண்டு வரும் சரியான தேதியை உடனே கண்டறியலாம்."),
        ("தமிழ் தேதி மாற்றி", "எந்த ஆங்கிலத் தேதியையும் தமிழ் வருடம், மாதம், தேதி, திதி, நட்சத்திரத்துடன் அறிந்து பகிரலாம்."),
    ]),
    ("phone", "தினசரிப் பதிகங்கள்", "தேவாரம், திருவாசகம், கந்த சஷ்டி கவசம் — படித்துக் கேளுங்கள்", STORE / "screenshot-8-padhigam.png"),
]


def data_url(path, media_type):
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{media_type};base64,{encoded}"


def ffmpeg(*args):
    subprocess.run([FFMPEG, "-loglevel", "error", "-y", *map(str, args)], check=True)


def render_frames(export, work):
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=export))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel="chrome")
            app = browser.new_page(viewport={"width": 390, "height": 1250}, device_scale_factor=2,
                                   locale="ta-IN", timezone_id="Asia/Kolkata")
            app.goto(f"http://127.0.0.1:{server.server_port}/")
            # Capture the returning-user Home layout and fail on a stale export.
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
            css = f"""
                @font-face {{ font-family: Tamil; src: url('{font}'); }}
                * {{ box-sizing: border-box; }}
                body {{ margin: 0; height: 1920px; color: #fffdf7; font-family: Tamil, sans-serif;
                    background: radial-gradient(ellipse at 48% 44%, #c23b22, #7c1919 78%); }}
                main {{ margin: 64px 72px; height: 1792px; border-block: 2px solid #d49a6a; padding-top: 62px; }}
                header {{ text-align: center; margin-inline: -16px; }}
                h1 {{ font-size: 62px; margin: 0; line-height: 1.32; }}
                p {{ font-size: 35px; line-height: 1.5; margin: 0; }}
                header p {{ color: #ffd479; margin: 20px 0 30px; }}
                .phone {{ display: block; width: {home_width}px; margin: 26px auto 0; border: 13px solid #2b1b10;
                    border-radius: 46px; outline: 3px solid #ffd479; box-shadow: 0 20px 45px #3a0c0ca0; }}
                .phone.shot {{ width: 730px; margin-top: 24px; }}
                .cards {{ display: flex; flex-direction: column; justify-content: center; gap: 38px; height: 1270px; }}
                article {{ border: 2px solid #e0a67c; background: #fffdf718; border-radius: 32px; padding: 40px 50px; }}
                h2 {{ margin: 0 0 18px; font-size: 43px; color: #ffd479; line-height: 1.32; }}
                .closing {{ text-align: center; padding-top: 320px; }}
                .closing img {{ width: 218px; border-radius: 48px; margin-bottom: 52px; }}
                .closing h1 {{ font-size: 100px; }}
                .closing p {{ margin-top: 38px; }}
                .closing .soft {{ color: #ffe8b8; font-size: 32px; }}
                .url {{ color: #ffd479; font: 28px system-ui; margin-top: 18px; word-break: break-all; }}
            """

            contents = [
                "<header><h1>நல்ல நேரம்</h1><p>உடனடி நேர நிலை, பகல் நேரக் காட்சி, நல்ல நாள், இராசி, வாஸ்து — ஒரே இடத்தில்</p></header>"
                f'<img class="phone" src="{data_url(home, "image/png")}" alt="முகப்புத் திரை">'
            ]
            for kind, title, subtitle, payload in SCENES:
                header = f"<header><h1>{escape(title)}</h1><p>{escape(subtitle)}</p></header>"
                if kind == "phone":
                    contents.append(f'{header}<img class="phone shot" src="{data_url(payload, "image/png")}" alt="{escape(title)}">')
                else:
                    cards = "".join(f"<article><h2>{escape(heading)}</h2><p>{escape(detail)}</p></article>"
                                    for heading, detail in payload)
                    contents.append(f'{header}<div class="cards">{cards}</div>')

            contents.append(
                f'<div class="closing"><img src="{icon}" alt=""><h1>நல்ல நேரம்</h1>'
                "<p>இலவசம் · விளம்பரங்கள் இல்லை</p>"
                '<p class="soft">லாகின் தேவையில்லை · இணையம் இல்லாமலும் இயங்கும்</p>'
                '<p class="soft">பகல் · இரவு · சாதனம் · பெரிய எழுத்து முறை</p>'
                '<p>Google Play Store-ல் பதிவிறக்க</p>'
                '<p class="url">play.google.com/store/apps/details?id=com.svkarthi.nallaneram</p></div>'
            )

            paths = []
            for index, content in enumerate(contents):
                frame.set_content(f'<!doctype html><html lang="ta"><meta charset="utf-8">'
                                  f"<style>{css}</style><main>{content}</main></html>")
                frame.evaluate("document.fonts.ready")
                path = work / f"frame-{index}.png"
                frame.screenshot(path=path)
                paths.append(path)
            browser.close()
            return paths
    finally:
        server.shutdown()


def main(export):
    with tempfile.TemporaryDirectory() as directory:
        work = Path(directory)
        source = Path(os.environ["PROMO_SOURCE"]) if "PROMO_SOURCE" in os.environ else work / "soundtrack.mp4"
        if "PROMO_SOURCE" not in os.environ:
            with source.open("wb") as video:
                subprocess.run(["git", "show", f"{SOUNDTRACK_COMMIT}:public/{OUTPUT.name}"],
                               cwd=ROOT, stdout=video, check=True)

        frames = render_frames(export, work)
        clips = []
        for index, frame in enumerate(frames):
            clip = work / f"scene-{index}.mp4"
            ffmpeg("-loop", 1, "-framerate", 30, "-i", frame,
                   "-vf", f"fade=t=in:d=0.16,fade=t=out:st={SCENE_SECONDS - 0.16}:d=0.16",
                   "-t", SCENE_SECONDS, "-an", "-c:v", "libx264", "-preset", "fast",
                   "-crf", 19, "-pix_fmt", "yuv420p", clip)
            clips.append(clip)

        playlist = work / "clips.txt"
        playlist.write_text("".join(f"file '{clip.name}'\n" for clip in clips))
        result = work / "promo.mp4"
        duration = len(frames) * SCENE_SECONDS
        ffmpeg("-f", "concat", "-safe", 0, "-i", playlist, "-stream_loop", -1, "-i", source,
               "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
               "-af", f"afade=t=in:st=0:d=0.25,afade=t=out:st={duration - 1}:d=1",
               "-t", duration, "-movflags", "+faststart", result)
        ffmpeg("-i", frames[0], "-frames:v", 1, "-q:v", 2, PUBLIC / "promo-poster.jpg")
        data = result.read_bytes()
        OUTPUT.write_bytes(data)
        (STORE / OUTPUT.name).write_bytes(data)


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
