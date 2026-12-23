"""Builds public/og-image.jpg (1200x630, under 300 KB) for link previews.

Usage:  python scripts/make-og-image.py [--logo logo.png] [--photo foto.jpg]
Needs:  pip install pillow
Without --logo / --photo it draws a gold wordmark on black, so run it again
with your real files to get the final image.
"""
import argparse, glob, os
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

W, H = 1200, 630
GOLD, GOLD_LIGHT, CREAM, MUTED = (201, 161, 91), (240, 211, 147), (232, 229, 223), (170, 164, 154)

HERE = os.path.dirname(os.path.abspath(__file__))

def font(patterns, size, weight=None):
    for pattern in patterns:
        for path in glob.glob(pattern, recursive=True):
            try:
                loaded = ImageFont.truetype(path, size)
                if weight:  # variable font (Cormorant): pick the weight
                    try:
                        loaded.set_variation_by_axes([weight])
                    except (OSError, AttributeError):
                        pass
                return loaded
            except OSError:
                pass
    raise SystemExit(f"No encontré una fuente en {patterns}")

SERIF = [os.path.join(HERE, "fonts", "Cormorant.ttf"), "C:/Windows/Fonts/georgia.ttf", "/usr/share/fonts/**/LiberationSerif-Regular.ttf", "/usr/share/fonts/**/DejaVuSerif.ttf"]
SANS = ["/usr/share/fonts/**/Inter-Regular.*", "C:/Windows/Fonts/segoeui.ttf", "/usr/share/fonts/**/LiberationSans-Regular.ttf", "/usr/share/fonts/**/DejaVuSans.ttf"]

def spaced(draw, xy, text, fnt, fill, tracking):
    x, y = xy
    for char in text:
        draw.text((x, y), char, font=fnt, fill=fill)
        x += draw.textlength(char, font=fnt) + tracking
    return x

def width_spaced(draw, text, fnt, tracking):
    return sum(draw.textlength(c, font=fnt) + tracking for c in text) - tracking

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--logo"); ap.add_argument("--photo")
    ap.add_argument("--out", default="public/og-image.jpg")
    args = ap.parse_args()

    img = Image.new("RGB", (W, H), (3, 3, 3))
    if args.photo:  # photo on the right half, faded into the black
        photo = Image.open(args.photo).convert("RGB")
        ph = H; pw = int(photo.width * ph / photo.height)
        photo = photo.resize((max(pw, 640), ph))
        left = (photo.width - 640) // 2
        photo = photo.crop((left, 0, left + 640, H))
        mask = Image.linear_gradient("L").rotate(90).resize((640, H))
        img.paste(photo, (W - 640, 0), mask.transpose(Image.FLIP_LEFT_RIGHT))
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(glow).ellipse((-260, -320, 640, 420), fill=(88, 66, 28))
    img = ImageChops.add(img, glow.filter(ImageFilter.GaussianBlur(150)))

    d = ImageDraw.Draw(img)
    d.rectangle((28, 28, W - 29, H - 29), outline=(96, 76, 40), width=1)

    if args.logo:
        logo = Image.open(args.logo).convert("RGBA")
        logo.thumbnail((190, 190))
        img.paste(logo, (80, 70), logo)
        top = 70 + logo.height + 28
    else:
        word = font(SERIF, 50, 600)
        spaced(d, (80, 70), "CYDEON", word, GOLD_LIGHT, 16)
        d.line((80, 140, 200, 140), fill=GOLD, width=1)
        top = 165

    head = font(SERIF, 104, 600)
    d.text((80, top), "100 gorras.", font=head, fill=CREAM)
    d.text((80, top + 104), "Edición limitada.", font=head, fill=GOLD_LIGHT)
    d.text((80, top + 252), "Phoenix Gold  ·  Founder Edition  ·  Numeradas", font=font(SANS, 26), fill=MUTED)
    d.text((80, H - 92), "cydeonofficial.com   ·   Venezuela y EE. UU.", font=font(SANS, 24), fill=GOLD)

    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    for quality in (90, 84, 78, 70, 60):
        img.save(args.out, "JPEG", quality=quality, optimize=True, progressive=True)
        if os.path.getsize(args.out) < 300 * 1024:
            break
    print(args.out, img.size, f"{os.path.getsize(args.out) / 1024:.0f} KB (calidad {quality})")

main()
