#!/usr/bin/env python3
"""Blow up individual props from an extracted sheet so they can be identified.

The docs/props/ contact sheets are fine for locating a prop but too small to
tell a flour sack from a rock. This renders a chosen index range at large scale
on a labelled grid.

Usage: python3 tools/show_props.py <sheet> [first] [last] [scale]
   eg: python3 tools/show_props.py farm 0 40 6
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "public" / "assets" / "pixelcrawler"
GENERATED = ROOT / "src" / "world" / "props.generated.ts"
OUT_DIR = ROOT / "docs" / "props"


def load_sheets() -> dict:
    text = GENERATED.read_text()
    start = text.index("export const PROP_SHEETS = ") + len("export const PROP_SHEETS = ")
    end = text.index(" as unknown as Record<string, PropSheet>;", start)
    return json.loads(text[start:end])


def main() -> None:
    sheets = load_sheets()
    name = sys.argv[1]
    if name not in sheets:
        raise SystemExit(f"unknown sheet {name}; have {', '.join(sorted(sheets))}")
    first = int(sys.argv[2]) if len(sys.argv) > 2 else 0
    last = int(sys.argv[3]) if len(sys.argv) > 3 else min(len(sheets[name]["rects"]) - 1, first + 39)
    scale = int(sys.argv[4]) if len(sys.argv) > 4 else 6

    src = Image.open(ASSETS / sheets[name]["image"]).convert("RGBA")
    rects = sheets[name]["rects"][first : last + 1]

    # Each prop is scaled to fill its own cell. Scaling everything by the same
    # factor makes a sheet with one big object render all the small ones as
    # unreadable specks, which defeats the point.
    cols = 8
    cell = 16 * scale + 12
    rows = (len(rects) + cols - 1) // cols
    canvas = Image.new("RGBA", (cols * cell, rows * (cell + 12)), (18, 16, 24, 255))
    draw = ImageDraw.Draw(canvas)

    for i, (x, y, w, h) in enumerate(rects):
        fit = max(1, min((cell - 14) // max(w, 1), (cell - 14) // max(h, 1)))
        crop = src.crop((x, y, x + w, y + h)).resize((w * fit, h * fit), Image.NEAREST)
        cx = (i % cols) * cell
        cy = (i // cols) * (cell + 12)
        draw.rectangle([cx, cy, cx + cell - 2, cy + cell - 2], outline=(60, 52, 74))
        canvas.alpha_composite(crop, (cx + (cell - crop.width) // 2, cy + (cell - crop.height) // 2))
        draw.text((cx + 3, cy + cell - 1), f"{first + i}  {w}x{h}", fill=(255, 226, 120))

    out = OUT_DIR / f"zoom-{name}-{first}-{last}.png"
    canvas.save(out)
    print(f"wrote {out.relative_to(ROOT)}  ({len(rects)} props)")


if __name__ == "__main__":
    main()
