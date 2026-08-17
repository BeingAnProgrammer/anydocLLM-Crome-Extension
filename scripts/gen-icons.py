"""One-off icon generator — run manually, not part of the build.
Renders the web app's brand mark (orange square, '#' glyph) at each icon size.
"""
from PIL import Image, ImageDraw, ImageFont

ACCENT = (227, 108, 61, 255)  # --color-accent
GLYPH = (243, 242, 242, 255)  # --color-bg
FONT_PATH = "/System/Library/Fonts/Supplemental/Courier New Bold.ttf"
SIZES = (16, 32, 48, 128)

for size in SIZES:
    img = Image.new("RGBA", (size, size), ACCENT)
    draw = ImageDraw.Draw(img)
    font = ImageFont.truetype(FONT_PATH, int(size * 0.62))
    bbox = draw.textbbox((0, 0), "#", font=font)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text(((size - w) / 2 - bbox[0], (size - h) / 2 - bbox[1]), "#", font=font, fill=GLYPH)
    out = f"public/icons/icon{size}.png"
    img.save(out)
    print("wrote", out)
