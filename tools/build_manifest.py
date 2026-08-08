#!/usr/bin/env python3
"""Scan the extracted Pixel Crawler assets and emit a typed sprite manifest.

The master plan warns that sheets do not share a universal frame count, so every
frame size here is derived from the real PNG dimensions rather than assumed.
Run: python3 tools/build_manifest.py
"""
from __future__ import annotations

import json
import struct
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "public" / "assets" / "pixelcrawler"
OUT_TS = ROOT / "src" / "gfx" / "manifest.generated.ts"
OUT_JSON = ROOT / "public" / "assets" / "manifest.json"

# A few sheets in the pack are laid out as grids rather than single horizontal
# strips, so their cell size cannot be inferred from the sheet dimensions alone.
# Anything not listed here is a horizontal strip and is measured automatically.
CELL_OVERRIDES: dict[str, tuple[int, int]] = {
    "Environment/Structures/Stations/Bonfire/Fire_01-Sheet.png": (32, 48),
    "Environment/Structures/Stations/Bonfire/Fire_02-Sheet.png": (32, 48),
    "Environment/Structures/Stations/Bonfire/Smoke-Sheet.png": (32, 48),
}


def png_size(path: Path) -> tuple[int, int]:
    with path.open("rb") as fh:
        fh.read(16)
        w, h = struct.unpack(">II", fh.read(8))
    return w, h


def cell_size(rel: str, w: int, h: int) -> tuple[int, int]:
    """Work out the frame cell for an animation sheet.

    Character and mob sheets in this pack are single horizontal strips, so the
    cell height equals the sheet height and the cell width is the largest square
    that divides the sheet evenly.  Player sheets are 64px tall; mob idle strips
    are 32px tall while their run/death strips are 64px tall.
    """
    if rel in CELL_OVERRIDES:
        return CELL_OVERRIDES[rel]
    if h and w % h == 0:
        return h, h
    # Non-square cells: fall back to the widest divisor <= h that fits evenly.
    for cw in range(h, 0, -1):
        if w % cw == 0:
            return cw, h
    return w, h


def anchor_of(path: Path, cw: int, ch: int) -> tuple[int, int]:
    """Ground anchor for a sheet, measured from frame 0's opaque pixels.

    The pack does not use one convention: the player and citizen sheets sit in a
    64px cell with their feet at y=48, while mob idle strips are 32px cells with
    feet on the cell floor and mob run strips are 64px cells with feet at y=64.
    Measuring frame 0 instead of assuming keeps every actor standing on the same
    ground line.
    """
    alpha = Image.open(path).convert("RGBA").split()[3]
    box = alpha.crop((0, 0, cw, ch)).getbbox()
    if box is None:
        return cw // 2, ch
    return cw // 2, box[3]


def scan_animations() -> dict:
    sheets: dict[str, dict] = {}
    for path in sorted(ASSETS.rglob("*-Sheet.png")):
        rel = path.relative_to(ASSETS).as_posix()
        w, h = png_size(path)
        cw, ch = cell_size(rel, w, h)
        ax, ay = anchor_of(path, cw, ch)
        sheets[rel] = {
            "path": f"assets/pixelcrawler/{rel}",
            "w": w,
            "h": h,
            "frameW": cw,
            "frameH": ch,
            "frames": w // cw,
            "anchorX": ax,
            "anchorY": ay,
        }
    return sheets


def scan_images() -> dict:
    images: dict[str, dict] = {}
    for path in sorted(ASSETS.rglob("*.png")):
        rel = path.relative_to(ASSETS).as_posix()
        if rel.endswith("-Sheet.png"):
            continue
        w, h = png_size(path)
        images[rel] = {"path": f"assets/pixelcrawler/{rel}", "w": w, "h": h}
    return images


def main() -> None:
    sheets = scan_animations()
    images = scan_images()
    payload = {"sheets": sheets, "images": images}
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, indent=1))

    lines = [
        "// GENERATED FILE - do not edit by hand.",
        "// Produced by tools/build_manifest.py from the real PNG dimensions.",
        "",
        "export interface SheetInfo {",
        "  path: string;",
        "  w: number;",
        "  h: number;",
        "  frameW: number;",
        "  frameH: number;",
        "  frames: number;",
        "  anchorX: number;",
        "  anchorY: number;",
        "}",
        "",
        "export interface ImageInfo {",
        "  path: string;",
        "  w: number;",
        "  h: number;",
        "}",
        "",
        "export const SHEETS: Record<string, SheetInfo> = " + json.dumps(sheets, indent=2) + ";",
        "",
        "export const IMAGES: Record<string, ImageInfo> = " + json.dumps(images, indent=2) + ";",
        "",
    ]
    OUT_TS.parent.mkdir(parents=True, exist_ok=True)
    OUT_TS.write_text("\n".join(lines))
    print(f"{len(sheets)} animation sheets, {len(images)} images")
    counts: dict[int, int] = {}
    for info in sheets.values():
        counts[info["frames"]] = counts.get(info["frames"], 0) + 1
    print("frame-count histogram:", dict(sorted(counts.items())))


if __name__ == "__main__":
    main()
