#!/usr/bin/env python3
"""Find the individual props packed into the pack's static sheets.

Sheets like Furniture.png, Farm.png and Roofs.png are grids of loose objects
rather than tilesets, so guessing crop rectangles by eye is error-prone. This
walks the alpha channel, groups touching opaque pixels (with a small gap
tolerance so a lamp's chain still counts as part of the lamp) and writes the
resulting rectangles to src/world/props.generated.ts.

It also renders a numbered contact sheet per source into docs/props/ so the
indices used in map files can be checked against the art.

Run: python3 tools/extract_props.py
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "public" / "assets" / "pixelcrawler"
OUT_TS = ROOT / "src" / "world" / "props.generated.ts"
OUT_DOCS = ROOT / "docs" / "props"

# name -> (relative path, gap tolerance in px)
SOURCES: dict[str, tuple[str, int]] = {
    "roofs": ("Environment/Structures/Buildings/Roofs.png", 1),
    "buildingWalls": ("Environment/Structures/Buildings/Walls.png", 1),
    "buildingProps": ("Environment/Structures/Buildings/Props.png", 1),
    "furniture": ("Environment/Props/Static/Furniture.png", 1),
    "interiorProps": ("Environment/Structures/Buildings/Interior/Interior_Props_01.png", 1),
    "farm": ("Environment/Props/Static/Farm.png", 1),
    "vegetation": ("Environment/Props/Static/Vegetation.png", 1),
    "rocks": ("Environment/Props/Static/Rocks.png", 1),
    "resources": ("Environment/Props/Static/Resources.png", 1),
    "tools": ("Environment/Props/Static/Tools.png", 1),
    "meat": ("Environment/Props/Static/Meat.png", 1),
    "dungeonProps": ("Environment/Props/Static/Dungeon_Props.png", 1),
    "esoteric": ("Environment/Props/Static/Esoteric.png", 1),
    "treeSmall": ("Environment/Props/Static/Trees/Model_02/Size_02.png", 2),
    "treeMed": ("Environment/Props/Static/Trees/Model_02/Size_04.png", 2),
    "treeLarge": ("Environment/Props/Static/Trees/Model_01/Size_05.png", 2),
    "treePine": ("Environment/Props/Static/Trees/Model_03/Size_04.png", 2),
}

MIN_AREA = 24

# Several sheets carry a "PALETTE :" swatch strip in the top-left corner as a
# note to the artist. It is opaque, so it extracts as a prop and then shows up
# in-world as floating white text. Drop anything in that band that is mostly
# monochrome, which is the label but never an actual prop.
LABEL_BAND_H = 22
LABEL_BAND_W = 200


def is_label(img: Image.Image, rect: tuple[int, int, int, int]) -> bool:
    x, y, w, h = rect
    if y + h > LABEL_BAND_H or x > LABEL_BAND_W:
        return False
    crop = img.crop((x, y, x + w, y + h)).convert("RGBA")
    pixels = [p for p in crop.getdata() if p[3] > 8]
    if not pixels:
        return False
    mono = sum(1 for r, g, b, _ in pixels if abs(r - g) < 12 and abs(g - b) < 12)
    return mono / len(pixels) > 0.6


def components(alpha, w: int, h: int, gap: int) -> list[tuple[int, int, int, int]]:
    """Flood-fill opaque pixels into groups, bridging gaps up to `gap` px."""
    px = alpha.load()
    seen = bytearray(w * h)
    rects: list[tuple[int, int, int, int]] = []
    for sy in range(h):
        for sx in range(w):
            if seen[sy * w + sx] or px[sx, sy] <= 8:
                continue
            stack = [(sx, sy)]
            seen[sy * w + sx] = 1
            x0 = x1 = sx
            y0 = y1 = sy
            while stack:
                cx, cy = stack.pop()
                if cx < x0:
                    x0 = cx
                if cx > x1:
                    x1 = cx
                if cy < y0:
                    y0 = cy
                if cy > y1:
                    y1 = cy
                for dy in range(-gap, gap + 1):
                    for dx in range(-gap, gap + 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and px[nx, ny] > 8:
                            seen[ny * w + nx] = 1
                            stack.append((nx, ny))
            rect = (x0, y0, x1 - x0 + 1, y1 - y0 + 1)
            if rect[2] * rect[3] >= MIN_AREA:
                rects.append(rect)
    # Reading order: top-to-bottom in rough bands, then left-to-right.
    rects.sort(key=lambda r: (r[1] // 16, r[0]))
    return rects


def main() -> None:
    OUT_DOCS.mkdir(parents=True, exist_ok=True)
    out: dict[str, dict] = {}
    for name, (rel, gap) in SOURCES.items():
        path = ASSETS / rel
        img = Image.open(path).convert("RGBA")
        w, h = img.size
        rects = [r for r in components(img.split()[3], w, h, gap) if not is_label(img, r)]
        out[name] = {"image": rel, "rects": [list(r) for r in rects]}

        preview = img.resize((w * 2, h * 2), Image.NEAREST)
        canvas = Image.new("RGBA", preview.size, (18, 16, 24, 255))
        canvas.alpha_composite(preview)
        draw = ImageDraw.Draw(canvas)
        for i, (x, y, rw, rh) in enumerate(rects):
            draw.rectangle([x * 2, y * 2, (x + rw) * 2 - 1, (y + rh) * 2 - 1], outline=(255, 60, 140, 160))
            draw.text((x * 2 + 1, y * 2 + 1), str(i), fill=(255, 240, 120))
        canvas.save(OUT_DOCS / f"{name}.png")
        print(f"{name:16s} {len(rects):4d} props  ({rel})")

    lines = [
        "// GENERATED FILE - do not edit by hand.",
        "// Produced by tools/extract_props.py: connected-component rects for the",
        "// pack's static prop sheets. Preview images in docs/props/.",
        "",
        "export interface PropSheet {",
        "  /** Manifest key of the source image. */",
        "  image: string;",
        "  /** [x, y, w, h] of every prop found on the sheet, in reading order. */",
        "  rects: Array<[number, number, number, number]>;",
        "}",
        "",
        "export const PROP_SHEETS = " + json.dumps(out, indent=2) + " as unknown as Record<string, PropSheet>;",
        "",
    ]
    OUT_TS.write_text("\n".join(lines))
    print(f"wrote {OUT_TS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
