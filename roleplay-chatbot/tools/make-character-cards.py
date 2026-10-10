"""Builds the starter character cards in characters/ (SillyTavern Character Card V2 PNGs).

The character definitions live in characters/*.json; this script renders a simple portrait
for each and embeds the definition in the PNG's "chara" text chunk, which is how
SillyTavern and most other role-play apps read character cards.

Usage: python3 tools/make-character-cards.py   (needs Pillow)
"""
import base64
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from PIL.PngImagePlugin import PngInfo

CHAR_DIR = Path(__file__).resolve().parent.parent / "characters"
WIDTH, HEIGHT = 400, 600


def portrait(name: str, top: tuple, bottom: tuple) -> Image.Image:
    img = Image.new("RGB", (WIDTH, HEIGHT))
    draw = ImageDraw.Draw(img)
    for y in range(HEIGHT):
        t = y / (HEIGHT - 1)
        draw.line([(0, y), (WIDTH, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    initial_font = ImageFont.load_default(size=220)
    name_font = ImageFont.load_default(size=40)
    draw.text((WIDTH / 2, HEIGHT * 0.42), name[0], font=initial_font, anchor="mm", fill=(255, 255, 255))
    draw.text((WIDTH / 2, HEIGHT * 0.82), name, font=name_font, anchor="mm", fill=(255, 255, 255))
    return img


def main() -> None:
    for card_path in sorted(CHAR_DIR.glob("*.json")):
        card = json.loads(card_path.read_text(encoding="utf-8"))
        colors = card["data"]["extensions"]["kit_portrait_colors"]
        img = portrait(card["data"]["name"], tuple(colors[0]), tuple(colors[1]))
        meta = PngInfo()
        meta.add_text("chara", base64.b64encode(json.dumps(card, ensure_ascii=False).encode("utf-8")).decode("ascii"))
        out = card_path.with_suffix(".png")
        img.save(out, pnginfo=meta, optimize=True)
        print(f"wrote {out.name}")


if __name__ == "__main__":
    main()
