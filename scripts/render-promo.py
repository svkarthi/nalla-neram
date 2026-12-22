"""Render the Tamil promo from a current Expo web export.

Run with Python, Playwright, Chrome and imageio-ffmpeg:
    npm run build:web
    python scripts/render-promo.py dist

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
OUTPUT = PUBLIC / "nalla-neram-promo-reel.mp4"
SOUNDTRACK_COMMIT = "d9be0eb372c15af1b705b851d4a7ddc9c168662a"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SCENE_SECONDS = 5

SCENES = [
    ("நல்ல நேரம் · தினசரிப் பஞ்சாங்கம்", "ஊருக்கு ஏற்ற திருக்கணித நேரங்கள்", [
        ("நல்ல நேரமும் ஹோரையும்", "கௌரி நல்ல நேரம், ராகு காலம், எமகண்டம், குளிகை மற்றும் இப்போதைய ஹோரையைப் பாருங்கள்."),
        ("திருவிழா பூஜை நேரங்கள்", "பூஜை நேரத்தைத் தேர்ந்தெடுத்து நாட்காட்டியில் சேருங்கள். நாள் மற்றும் நேரத்தைப் பகிருங்கள்."),
        ("தேடலும் விருப்பக் கருவிகளும்", "திருவிழா நாட்களையும் கருவிகளையும் தேடுங்கள். அடிக்கடி பயன்படுத்தும் கருவிகளை முகப்பில் சேருங்கள்."),
    ]),
    ("நாளைத் திட்டமிடுங்கள்", "நல்ல நாள், விரதம் மற்றும் விடுமுறைகள்", [
        ("நல்ல நாளைத் தேடுங்கள்", "நிகழ்ச்சியைத் தேர்ந்தெடுத்து ஏற்ற நாட்களைப் பட்டியலிலும் நாட்காட்டியிலும் பாருங்கள்."),
        ("விரதம் மற்றும் விடுமுறைகள்", "பிரதோஷம், பௌர்ணமி, ஏகாதசி மற்றும் அரசு, வங்கி விடுமுறைகளைத் தனியாகப் பாருங்கள்."),
        ("நினைவூட்டல்கள்", "விரத நாட்களுக்கும் உங்களுக்கு ஏற்ற நேரத்தில் காலைச் சுருக்கத்திற்கும் நினைவூட்டல் அமைக்கலாம்."),
    ]),
    ("இராசி பலன்", "சந்திர சஞ்சாரத்தின் அடிப்படையில்", [
        ("பன்னிரண்டு இராசிகள்", "தினசரிப் பலன்களையும் சந்திராஷ்டமத்தையும் பாருங்கள்."),
        ("தனிப்பட்ட வழிகாட்டல்", "உங்கள் இராசி, பிறப்பு நட்சத்திரம் மூலம் சந்திரபலம், தாராபலம் அறியுங்கள்."),
        ("குடும்பச் சுயவிவரங்கள்", "குடும்ப உறுப்பினர்களைச் சேமித்து ஒரே தட்டில் அவர்களின் இராசி பலன், நல்ல நாள் ஆகியவற்றை மாற்றிப் பாருங்கள்."),
    ]),
    ("ஜன்ம நட்சத்திரம்", "பிறப்பு நட்சத்திரம், பாதம், இராசி", [
        ("பிறப்பு விவரங்கள்", "பிறந்த தேதி, உள்ளூர் நேரம், ஊர் ஆகியவற்றை உள்ளிடுங்கள்."),
        ("பெயர் தொடங்கும் ஒலி", "உங்கள் பாதத்திற்கான ஒலியைப் பாருங்கள். நான்கு பாதங்களையும் ஒப்பிடலாம்."),
        ("மரபுத் தகவல்கள்", "நட்சத்திர அதிபதி, அதிதேவதை, நிறம், நவரத்தினம் ஆகியவற்றை அறியுங்கள்."),
    ]),
    ("திருமணப் பொருத்தம்", "திருக்கணிதப் பஞ்சாங்க முகூர்த்தம்", [
        ("பத்துப் பொருத்தங்கள்", "மணமக்களின் பொருத்தம் பார்க்கலாம். பொருந்தும் நட்சத்திரங்களையும் தேடலாம்."),
        ("முகூர்த்த நாளும் நேரமும்", "பொதுவான நேரங்களைப் பாருங்கள் அல்லது இருவருக்கும் ஏற்ற நேரத்தைத் தேடுங்கள்."),
        ("அடிப்படை மற்றும் விரிவான முறைகள்", "நட்சத்திரம், இராசி மூலம் பார்க்கலாம். பிறப்பு நேரம் தந்தால் லக்னத்தையும் சரிபார்க்கலாம்."),
    ]),
    ("வீட்டு வாஸ்து", "வீடு, மனை, அறைகளுக்கான வழிகாட்டி", [
        ("திசையும் அறை அமைப்பும்", "திசைகாட்டியைப் பயன்படுத்தி அறைகளை வரைபடத்தில் வைத்து அறிக்கையைப் பகிருங்கள்."),
        ("முழுமையான மனையடி சாஸ்திரம்", "அறை அளவுகள், அளவுகோல் வழிகாட்டி, விரிவான பலன்கள் மற்றும் தலைவாசலுக்கான 32 பகுதிகளைப் பாருங்கள்."),
        ("மனை மற்றும் வீடு", "மனை வடிவம், வீதி சூலை, வீடு பார்க்கும் சரிபார்ப்புப் பட்டியல் ஆகியவற்றைப் பயன்படுத்துங்கள்."),
    ]),
    ("வாஸ்து நாள் · பூமி பூஜை", "ஊருக்கு ஏற்ற நாள் மற்றும் நேரம்", [
        ("தேதியைத் தேர்ந்தெடுங்கள்", "வரவிருக்கும் நாட்களையோ ஆண்டு முழுவதையோ பாருங்கள்."),
        ("நேரக் கணக்கு", "உள்ளூர் சூரிய உதயம் அல்லது மரபு நேர அட்டவணையைத் தேர்வு செய்யுங்கள்."),
        ("நினைவூட்டல்", "கைபேசியில் ஒரு நாள் முன்பு, ஒரு மணி நேரம் முன்பு அல்லது இரண்டையும் அமைக்கலாம்."),
    ]),
    ("நட்சத்திர / திதி நாள்", "தமிழ் நாள் தேடலும் தேதி மாற்றமும்", [
        ("பிறந்த நட்சத்திர நாள்", "தமிழ் மாதம், நட்சத்திரம் தேர்ந்தெடுத்து ஆண்டில் வரும் பிறந்த நாட்களைக் கண்டறியுங்கள்."),
        ("திதி நாள்", "பட்சம், திதி அடிப்படையில் ஆண்டின் திதி நாட்களையும் அவை தொடங்கி முடியும் நேரங்களையும் பாருங்கள்."),
        ("தமிழ் தேதி மாற்றி", "ஆங்கிலத் தேதியைத் தமிழ் வருடம், மாதம், தேதி, திதி, நட்சத்திரம் ஆகியவற்றுடன் அறிந்து பகிருங்கள்."),
    ]),
    ("பதிகங்களும் பாராயணமும்", "தமிழ் வேதத் திரட்டு", [
        ("தேடிப் படியுங்கள்", "தெய்வம், அருளாளர், வேண்டுதல் அடிப்படையில் பதிகங்களைத் தேடுங்கள்."),
        ("பொருளும் ஒலியும்", "பொருளைப் படியுங்கள். ஆதரிக்கும் சாதனங்களில் பாடலைக் கேளுங்கள்."),
        ("அடையாளமிட்டுச் சேமியுங்கள்", "பதிகங்களைச் சேமித்து, அன்றைய பாராயணத்தைப் பதிவு செய்யுங்கள்."),
    ]),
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
            app.get_by_text("தவிர்", exact=True).click()
            app.get_by_text("மொழி & ஊர் தேர்வு", exact=True).wait_for(state="hidden")
            app.get_by_text("தேடல்", exact=True).wait_for()
            app.get_by_text("அனைத்துக் கருவிகள்", exact=True).wait_for()
            app.evaluate("document.fonts.ready")
            home = work / "home.png"
            # Stop after the daily tools so the next row is never cut in half.
            section = app.get_by_text("மேலும் கருவிகள்", exact=True).bounding_box()
            height = round(section["y"]) - 8
            app.screenshot(path=home, animations="disabled",
                           clip={"x": 0, "y": 0, "width": 390, "height": height})
            phone_width = min(670, round(1390 * 390 / height) + 26)

            frame = browser.new_page(viewport={"width": 1080, "height": 1920})
            font = data_url(next(export.rglob("NotoSansTamil_700Bold*.ttf")), "font/ttf")
            icon = data_url(PUBLIC / "promo-icon.png", "image/png")
            css = f"""
                @font-face {{ font-family: Tamil; src: url('{font}'); }}
                * {{ box-sizing: border-box; }}
                body {{ margin: 0; height: 1920px; color: #fffdf7; font-family: Tamil, sans-serif;
                    background: radial-gradient(ellipse at 48% 44%, #c23b22, #7c1919 78%); }}
                main {{ margin: 68px 75px; height: 1784px; border-block: 2px solid #d49a6a; padding-top: 70px; }}
                header {{ text-align: center; margin-inline: -18px; }}
                h1 {{ font-size: 64px; margin: 0; line-height: 1.33; }}
                p {{ font-size: 37px; line-height: 1.55; margin: 0; }}
                header p {{ color: #ffd479; margin: 24px 0 36px; }}
                .phone {{ display: block; width: {phone_width}px; margin: 37px auto 0; border: 13px solid #2b1b10;
                    border-radius: 46px; outline: 3px solid #ffd479; box-shadow: 0 20px 45px #3a0c0ca0; }}
                .cards {{ display: flex; flex-direction: column; justify-content: center; gap: 38px; height: 1250px; }}
                article {{ border: 2px solid #e0a67c; background: #fffdf718; border-radius: 32px; padding: 40px 51px; }}
                h2 {{ margin: 0 0 20px; font-size: 44px; color: #ffd479; line-height: 1.33; }}
                .closing {{ text-align: center; padding-top: 375px; }}
                .closing img {{ width: 218px; border-radius: 48px; margin-bottom: 56px; }}
                .closing h1 {{ font-size: 100px; }}
                .closing p {{ margin-top: 44px; }}
                .url {{ color: #ffd479; font: 36px system-ui; }}
            """

            home_content = (
                "<header><h1>நல்ல நேரம்</h1><p>தினசரி நேரங்களும் தமிழ்ப் பஞ்சாங்கமும்</p></header>"
                f'<img class="phone" src="{data_url(home, "image/png")}" alt="முகப்புத் திரை">'
            )
            contents = [home_content]
            for title, subtitle, rows in SCENES:
                cards = "".join(f"<article><h2>{escape(heading)}</h2><p>{escape(detail)}</p></article>"
                                for heading, detail in rows)
                contents.append(f"<header><h1>{escape(title)}</h1><p>{escape(subtitle)}</p></header>"
                                f'<div class="cards">{cards}</div>')
            contents.append(f'<div class="closing"><img src="{icon}" alt=""><h1>நல்ல நேரம்</h1>'
                            "<p>இலவசம் · விளம்பரமில்லை · இணையமின்றியும் பயன்படுத்தலாம்</p>"
                            "<p>பகல் · இரவு · சாதனம் · பெரிய எழுத்து முறை</p>"
                            "<p>தமிழ் · ஆங்கிலம் · உங்கள் ஊருக்கு ஏற்ற நேரங்கள்</p>"
                            '<p>இப்போதே பயன்படுத்துங்கள்</p><p class="url">svkarthi.github.io/nalla-neram</p></div>')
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
        # Fade only the clip endpoints; overlapping loop fades silence the whole soundtrack.
        ffmpeg("-f", "concat", "-safe", 0, "-i", playlist, "-stream_loop", -1, "-i", source,
               "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
               "-af", f"afade=t=in:st=0:d=0.25,afade=t=out:st={duration - 1}:d=1",
               "-t", duration, "-movflags", "+faststart", result)
        ffmpeg("-i", frames[0], "-frames:v", 1, "-q:v", 2, PUBLIC / "promo-poster.jpg")
        data = result.read_bytes()
        OUTPUT.write_bytes(data)
        (ROOT / "assets/store" / OUTPUT.name).write_bytes(data)


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
