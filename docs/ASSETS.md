# Asset notes — Pixel Crawler Free Pack 2.11

Everything here was measured off the shipped PNGs, not assumed. The measurements
live in code as `tools/build_manifest.py` (frame sizes and anchors) and
`src/world/tilesets.ts` (tile layouts).

## Layout

Extracted PNGs live in `public/assets/pixelcrawler/`, mirroring the pack's own
folder structure with spaces, apostrophes and `" - "` normalised to underscores
so paths are URL-safe (`Orc - Rogue` → `Orc_Rogue`, `Npc's` → `Npcs`).

`tools/build_manifest.py` regenerates `src/gfx/manifest.generated.ts` and
`public/assets/manifest.json`. Re-run it after changing anything under
`public/assets/pixelcrawler/`.

## Frame sizes

Sheets are single horizontal strips. Cell height is the sheet height, cell width
is derived by division — the pack does **not** use one universal frame count:

| Player animation | Sheet | Frames |
|---|---|---|
| Idle, Hit, Carry_Idle | 256×64 | 4 |
| Walk, Run, Carry_Walk, Carry_Run | 384×64 | 6 |
| Slice, Pierce, Crush, Death, Collect, Watering, Fishing | 512×64 | 8 |

Mob and named-NPC sheets are inconsistent between clips of the *same* actor:
idle strips are 32×32 cells while run strips are 64×64, and death strips vary
(Skeleton Base death is 12 frames of 64px; Orc Warrior death is 8 frames of
72×80). This is why nothing is hardcoded.

### Naming gotcha

`Pierce` ships its upward strip as **`Pierce_Top-Sheet.png`**, not `Pierce_Up`.
Every other player clip uses `Down`/`Side`/`Up`.

### Ground anchors

There is no single anchor convention, so `build_manifest.py` measures frame 0's
opaque bounding box and records the anchor as (cellW/2, bboxBottom):

| Family | Cell | Feet at |
|---|---|---|
| Player, Peasant, Tavern_A/B | 64×64 | y = 48 |
| Mob/NPC idle | 32×32 | y = 32 |
| Mob/NPC run | 64×64 | y = 64 |

Drawing every actor from its measured anchor is what puts them all on one ground
line — verified by the contact sheet at `#anims`.

## Floors_Tiles.png — the terrain autotile blocks

16×16 tiles, 25×26 grid. Three overlay terrains are laid out as **5×5 blocks
with the centre cut away** — the artist drew a patch of terrain surrounding an
organic hole, and the ring supplies the transition tiles:

| Terrain | Block origin | Alt block | Fill tiles |
|---|---|---|---|
| grass | (0, 0) | (0, 5) | cols 1–3, rows 10–11 |
| stone | (5, 0) | (5, 5) | cols 6–8, rows 10–11 |
| dirt | (10, 0) | (10, 5) | cols 11–13, rows 10–11 |

Offsets within a block, confirmed by measuring the opaque fraction of all four
quadrants of every tile:

| Offset | Meaning |
|---|---|
| (2, 0) | terrain above, open below — south edge |
| (2, 4) | terrain below, open above — north edge |
| (0, 2) | terrain left, open right — east edge |
| (4, 2) | terrain right, open left — west edge |
| (1, 1) | open east + south — SE convex corner |
| (3, 1) | open west + south — SW convex corner |
| (1, 3) | open east + north — NE convex corner |
| (3, 3) | open west + north — NW convex corner |

The block's four corners are fully transparent, so the set has **no concave
corner tiles**. None are needed: a tile whose four orthogonal neighbours all
match is a plain fill even when a diagonal differs, because the diagonal
neighbour draws its own convex corner across the same seam.

Because the transition tiles are partly transparent, an overlay terrain must be
drawn over an opaque base — `MapBuilder.bakeTerrain()` writes the base terrain's
fill to the `ground` layer and the blended tile to `decor`.

Rows 12–21 hold 5×5 round ice/sand patches; rows 22–25 are extra opaque fills.

## Walls.png — building facades

Rows 11-14 are the tileable facade course: a top trim, two courses of wall and
a base, in six-column blocks (same convention as the interior sheet). Columns
1-4 of a block repeat, so `content/maps/buildings.ts` composes a facade of any
width tile by tile.

Roof sprites on `Roofs.png` have **sloped bottom edges**, not flat ones — the
brown and green gables dip ~23px at the centre and rise towards the eaves. Each
roof therefore records its own `drop` (how far it is pushed down onto the
facade) and the tile width of facade it is meant to cover. A roof whose width
does not match its walls reads as a roof floating over a fence.

| Roof | Rect | Covers | Drop |
|---|---|---|---|
| brown | (0, 6, 128, 90) | 8 tiles | 32px |
| green | (128, 6, 128, 90) | 8 tiles | 32px |
| slate | (272, 87, 96, 100) | 6 tiles | 26px |

## Prop sheets

`tools/extract_props.py` finds each prop on the static sheets by connected
component and writes `src/world/props.generated.ts`, with numbered previews in
`docs/props/` for picking indices. Two things to know:

- Several sheets carry a **`PALETTE :` swatch strip** in the top-left as a note
  to the artist. It is opaque, so it extracts as a prop and renders in-world as
  floating white text; the extractor drops mostly-monochrome components in that
  band. Changing this filter shifts every index on the affected sheets.
- A gap tolerance of 1px is enough to keep a lamp's chain attached to its lamp,
  but it also merges props that touch — the three rugs on the interior sheet
  come out as one rect, for instance. Check the preview before using an index.

## Picking props

`tools/show_props.py <sheet> [first] [last] [scale]` blows up a range of props
onto a labelled grid. The `docs/props/` contact sheets are fine for locating
something but far too small to tell a flour sack from a rock — which is how a
palette swatch ended up in the game as a sack of flour.

Useful indices found so far:

| Prop | Sheet | Index |
|---|---|---|
| Plain burlap sack (no crop icon — reads as flour) | farm | 13 |
| Shelving rack with goods | farm | 5 |
| Produce shelf | farm | 57 |
| Crate of goods | farm | 46 |
| Barrel | furniture | 45 |

## Carried items

The Carry_* animations pose the body with both arms raised but draw **nothing
in the hands**, so a carried object has to be drawn separately or the player
mimes it. `src/content/items.ts` maps each carriable to a sprite and a `lift`
(height above the feet), tuned so the object lands in the raised hands.

## Known limitations (as flagged in the master plan)

- The player is an unclothed **body layer**, not a finished hero. Mechanics are
  fully implementable on it; a tunic/hair overlay is a later art pass.
- No enemy or named-NPC **attack** animations exist — idle/run/death only. Enemy
  attacks are therefore built from code-driven lunges with visible wind-ups.
- `Tavern_A`/`Tavern_B` ship **side-facing strips only**, which is why they are
  staged behind the bar.
- No UI or audio in the pack.

## Licence

`public/assets/pixelcrawler/Terms.txt` — art by **Anokolisa**. Commercial use in
a project is permitted; the assets may not be resold as an asset product.
Credit is appreciated but not required.
