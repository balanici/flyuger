"""Generate Flyuger (weathervane) app icons with PIL. Usage: python3 scripts/make_icons.py assets/images (needs Pillow)"""
import sys
from PIL import Image, ImageDraw

S = 4  # supersampling factor for smooth edges
N = 1024
BG_TOP = (77, 150, 214)
BG_BOTTOM = (43, 108, 176)
WHITE = (255, 255, 255, 255)


def p(*xy):
    return [v * S for v in xy]


def draw_vane(size=N, color=WHITE):
    img = Image.new("RGBA", (size * S, size * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cy = 430  # arrow line
    # pole
    d.rounded_rectangle(p(500, cy, 524, 790), radius=12 * S, fill=color)
    # base
    d.rounded_rectangle(p(430, 770, 594, 800), radius=15 * S, fill=color)
    # arrow shaft
    d.rounded_rectangle(p(300, cy - 13, 690, cy + 13), radius=13 * S, fill=color)
    # arrow head
    d.polygon(p(670, cy - 62, 800, cy, 670, cy + 62), fill=color)
    # tail feathers
    d.polygon(p(232, cy - 92, 302, cy - 92, 372, cy - 10, 302, cy - 10), fill=color)
    d.polygon(p(232, cy + 92, 302, cy + 92, 372, cy + 10, 302, cy + 10), fill=color)
    # pivot
    d.ellipse(p(512 - 34, cy - 34, 512 + 34, cy + 34), fill=color)
    return img.resize((size, size), Image.LANCZOS)


def gradient(size=N):
    img = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / (size - 1)
        c = tuple(round(a + (b - a) * t) for a, b in zip(BG_TOP, BG_BOTTOM))
        d.line([(0, y), (size, y)], fill=c + (255,))
    return img


def fit_center(img, box):
    """Crop to content and scale it to fit a box x box square in the canvas center."""
    content = img.crop(img.getbbox())
    k = box / max(content.size)
    content = content.resize((round(content.width * k), round(content.height * k)), Image.LANCZOS)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.alpha_composite(content, ((img.width - content.width) // 2, (img.height - content.height) // 2))
    return out


def main(out):
    # 440 px square inside a 1024 canvas keeps the whole vane inside the round launcher mask
    vane = fit_center(draw_vane(), 440)
    bg = gradient()

    icon = bg.copy()
    icon.alpha_composite(vane)
    icon.save(f"{out}/icon.png")

    vane.save(f"{out}/android-icon-foreground.png")
    vane.save(f"{out}/android-icon-monochrome.png")
    bg.save(f"{out}/android-icon-background.png")
    vane.save(f"{out}/splash-icon.png")
    icon.resize((48, 48), Image.LANCZOS).save(f"{out}/favicon.png")


if __name__ == "__main__":
    main(sys.argv[1])
