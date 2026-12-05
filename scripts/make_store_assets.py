"""Generate Google Play graphics: 512x512 app icon and 1024x500 feature graphics (ru/en/ro).

Usage: python3 scripts/make_store_assets.py store/graphics   (needs Pillow and Noto Sans fonts)
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

from make_icons import BG_BOTTOM, BG_TOP, draw_vane, fit_center

FONT_BOLD = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
FONT_REGULAR = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"

# Title and two lines of subtitle for each store language
FEATURE_TEXTS = {
    "ru": ("Флюгер", "Простой прогноз погоды", "Без рекламы"),
    "en": ("Flyuger", "Simple weather forecast", "No ads"),
    "ro": ("Flyuger", "Prognoza meteo simplă", "Fără reclame"),
}


def gradient(width, height):
    """Vertical gradient between the icon colors."""
    img = Image.new("RGB", (width, height))
    d = ImageDraw.Draw(img)
    for y in range(height):
        t = y / (height - 1)
        c = tuple(round(a + (b - a) * t) for a, b in zip(BG_TOP, BG_BOTTOM))
        d.line([(0, y), (width, y)], fill=c)
    return img


def play_icon():
    """512x512 PNG with alpha. Google Play rounds the corners itself, so the background
    fills the whole square, and the vane can be larger than in the round launcher icon."""
    icon = gradient(1024, 1024).convert("RGBA")
    icon.alpha_composite(fit_center(draw_vane(), 600))
    return icon.resize((512, 512), Image.LANCZOS)


def feature_graphic(title, line1, line2):
    """1024x500 PNG without alpha: vane on the left, texts on the right."""
    img = gradient(1024, 500).convert("RGBA")
    vane = fit_center(draw_vane(), 900).resize((420, 420), Image.LANCZOS)
    img.alpha_composite(vane, (40, 40))

    d = ImageDraw.Draw(img)
    x = 470
    d.text((x, 120), title, font=ImageFont.truetype(FONT_BOLD, 96), fill="white")
    sub = ImageFont.truetype(FONT_REGULAR, 40)
    d.text((x, 270), line1, font=sub, fill="white")
    d.text((x, 325), line2, font=sub, fill=(255, 255, 255, 200))
    return img.convert("RGB")


def main(out):
    os.makedirs(out, exist_ok=True)
    play_icon().save(f"{out}/icon-512.png")
    for lang, texts in FEATURE_TEXTS.items():
        feature_graphic(*texts).save(f"{out}/feature-graphic-{lang}.png")


if __name__ == "__main__":
    main(sys.argv[1])
