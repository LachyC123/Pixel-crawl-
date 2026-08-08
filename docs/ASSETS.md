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
