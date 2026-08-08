#!/usr/bin/env python3
"""Mirror the master-plan .docx into Markdown so the design is diffable.

The source of truth stays the .docx in the repo root; this just keeps a readable
copy next to the code. Run: python3 tools/docx_to_md.py
"""
from __future__ import annotations

import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "Pixel_Crawler_Free_Pack_Story_Game_Master_Plan.docx"
OUT = ROOT / "docs" / "MASTER_PLAN.md"

# `<w:t ...>` must not also match `<w:tcPr>` / `<w:tbl>`, hence the explicit
# "end of tag or whitespace" after the name.
TEXT_RE = re.compile(r"<w:t(?:\s[^>]*)?>(.*?)</w:t>", re.S)
BLOCK_RE = re.compile(r"<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>|<w:p/>", re.S)
ROW_RE = re.compile(r"<w:tr[ >].*?</w:tr>", re.S)
CELL_RE = re.compile(r"<w:tc>.*?</w:tc>", re.S)
STYLE_RE = re.compile(r'w:pStyle w:val="([^"]+)"')

ENTITIES = [
    ("&amp;", "&"), ("&lt;", "<"), ("&gt;", ">"), ("&quot;", '"'), ("&#39;", "'"),
    ("\u2019", "'"), ("\u2018", "'"), ("\u201c", '"'), ("\u201d", '"'),
    ("\u2014", " - "), ("\u2013", "-"), ("\u2192", "->"),
]


def text_of(node: str) -> str:
    out = "".join(TEXT_RE.findall(node))
    for a, b in ENTITIES:
        out = out.replace(a, b)
    return out.strip()


def main() -> None:
    with zipfile.ZipFile(SRC) as z:
        xml = z.read("word/document.xml").decode("utf-8")
    body = re.search(r"<w:body>(.*)</w:body>", xml, re.S).group(1)

    lines = [
        "# EMBERWAKE - Story Game Master Plan",
        "",
        "> Generated from `Pixel_Crawler_Free_Pack_Story_Game_Master_Plan.docx` by",
        "> `tools/docx_to_md.py`. The .docx remains the source of truth; this copy exists",
        "> so the design can be read and diffed alongside the code.",
        "",
    ]

    for block in BLOCK_RE.findall(body):
        if block.startswith("<w:tbl>"):
            table = [[text_of(c) for c in CELL_RE.findall(row)] for row in ROW_RE.findall(block)]
            table = [r for r in table if r]
            if not table:
                continue
            width = max(len(r) for r in table)
            table = [r + [""] * (width - len(r)) for r in table]
            esc = lambda c: c.replace("|", "\\|").replace("\n", " ")
            lines.append("| " + " | ".join(esc(c) for c in table[0]) + " |")
            lines.append("|" + "|".join(["---"] * width) + "|")
            for row in table[1:]:
                lines.append("| " + " | ".join(esc(c) for c in row) + " |")
            lines.append("")
            continue

        content = text_of(block)
        if not content:
            continue
        style_match = STYLE_RE.search(block)
        style = style_match.group(1) if style_match else ""
        if style == "Title":
            lines.append(f"## {content}\n")
        elif style == "Heading1":
            lines.append(f"\n## {content}\n")
        elif style == "Heading2":
            lines.append(f"\n### {content}\n")
        elif style == "ListBullet":
            lines.append(f"- {content}")
        elif style == "ListNumber":
            lines.append(f"1. {content}")
        elif style == "Callout":
            lines.append(f"\n> **{content}**\n")
        else:
            lines.append(f"{content}\n")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(lines) + "\n")
    print(f"wrote {OUT.relative_to(ROOT)} ({len(lines)} lines)")


if __name__ == "__main__":
    main()
