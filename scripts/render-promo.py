"""Render the 1.10 promo. Requires Pillow and imageio-ffmpeg.
Run from the repository root with python scripts/render-promo.py.
"""
from pathlib import Path
import subprocess
import tempfile
import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
FF = imageio_ffmpeg.get_ffmpeg_exe()
W, H = 1080, 1920
BG, MAROON, GOLD = "#FCF8F2", "#7A1F1F", "#F5C469"
INK, MUTED, GREEN = "#2B1B10", "#6E5449", "#2E7D32"
FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"
BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"

def font(size, bold=False):
    return ImageFont.truetype(BOLD if bold else FONT, size)

def render(index, title, subtitle, rows, label):
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    def box(bounds, fill, radius=36, outline=None, width=2):
        d.rounded_rectangle(bounds, radius=radius, fill=fill, outline=outline, width=width)
    def txt(x, y, value, size, color, bold=False):
        d.text((x, y), value, font=font(size, bold), fill=color)
    d.rectangle((0, 0, W, 530), fill=MAROON)
    d.rectangle((0, 520, W, 528), fill=GOLD)
    icon = Image.open(ROOT / "assets/icon.png").convert("RGB")
    icon = ImageOps.fit(icon, (110, 110))
    mask = Image.new("L", icon.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 109, 109), radius=24, fill=255)
    im.paste(icon, (64, 65), mask)
    txt(200, 78, "Nalla Neram", 48, "#FFF8EC", True)
    txt(200, 135, "Tamil calendar & daily guide", 28, GOLD)
    txt(64, 234, label.upper(), 28, GOLD, True)
    txt(64, 290, title, 68, "#FFF8EC", True)
    txt(64, 388, subtitle, 34, "#EDD4C6")
    y = 600
    for heading, detail, accent in rows:
        box((64, y, 1016, y + 230), "#FFFFFF", outline="#E8D9C5")
        d.ellipse((94, y + 42, 150, y + 98), fill=accent)
        txt(180, y + 32, heading, 43, INK, True)
        txt(180, y + 100, detail, 34, MUTED)
        y += 260
    txt(64, 1725, "FREE  /  OFFLINE  /  TAMIL + ENGLISH", 28, MAROON, True)
    for i in range(6):
        box((64 + i * 160, 1815, 202 + i * 160, 1828),
            MAROON if i <= index else "#E8D9C5", 6)
    return im

SCENES = [
    ("Your day at a glance", "A Tamil calendar for everyday planning",
     [("Today’s date", "Tamil and Gregorian dates", GOLD),
      ("Next good time", "Live countdown on Home", GREEN),
      ("Daily timings", "Nalla Neram and Rahu Kalam", MAROON)], "01 / Home"),
    ("Panchangam", "Find the timing you need quickly",
     [("Morning & evening", "Clear Nalla Neram windows", GREEN),
      ("Avoid timings", "Rahu Kalam, Yamagandam, Kuligai", MAROON),
      ("More details", "Expand the full Panchangam", GOLD)], "02 / Daily timings"),
    ("Find a good day", "Plan events with Nalla Naal",
     [("Upcoming dates", "Jump to today or view earlier days", GOLD),
      ("Filter results", "Good days, Muhurtham, Viratham", GREEN),
      ("Calendar view", "Keep your preferred view", MAROON)], "03 / Planner"),
    ("Viratha Naatkal", "Follow upcoming observances",
     [("Observance dates", "Ekadashi, Pradosham and more", GOLD),
      ("Days remaining", "See what is coming next", GREEN),
      ("Personal reminders", "Choose the days you observe", MAROON)], "04 / Observances"),
    ("Morning summary", "Choose a time that works for you",
     [("Opt-in notifications", "Set your preferred morning time", GOLD),
      ("Daily good times", "Include Rahu Kalam if you wish", GREEN),
      ("Local timings", "Based on your selected city", MAROON)], "05 / Reminders"),
    ("Share the day", "Save or share a calendar card",
     [("Calendar image", "A ready-to-share PNG", GOLD),
      ("Tamil & English", "Choose your language in Settings", GREEN),
      ("Devotional library", "Explore Padhigams and favourites", MAROON)], "06 / Nalla Neram"),
]

def main():
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        clips = []
        for i, scene in enumerate(SCENES):
            frame = render(i, *scene)
            png, clip = tmp / f"{i}.png", tmp / f"{i}.mp4"
            frame.save(png)
            # Gentle zoom and fades keep the typography within the safe area.
            vf = ("scale=2160:3840,zoompan=z='min(zoom+0.00015,1.018)':"
                  "x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=120:s=1080x1920:fps=30,"
                  "fade=t=in:st=0:d=0.22,fade=t=out:st=3.8:d=0.2,format=yuv420p")
            subprocess.run([FF, "-loglevel", "error", "-y", "-i", str(png), "-vf", vf,
                            "-frames:v", "120", "-an", "-c:v", "libx264", "-preset", "fast",
                            "-crf", "20", str(clip)], check=True)
            clips.append(clip)
        listing = tmp / "clips.txt"
        listing.write_text("".join(f"file '{p}'\n" for p in clips))
        original = PUBLIC / "nalla-neram-promo-reel.mp4"
        output = tmp / "final.mp4"
        subprocess.run([FF, "-loglevel", "error", "-y", "-f", "concat", "-safe", "0",
                        "-i", str(listing), "-i", str(original), "-map", "0:v:0", "-map", "1:a:0",
                        "-c:v", "copy", "-c:a", "copy", "-t", "24", "-movflags", "+faststart",
                        str(output)], check=True)
        original.write_bytes(output.read_bytes())
        render(0, *SCENES[0]).save(PUBLIC / "promo-poster.jpg", quality=92)
        (ROOT / "assets/store/nalla-neram-promo-reel.mp4").write_bytes(original.read_bytes())

if __name__ == "__main__":
    main()
