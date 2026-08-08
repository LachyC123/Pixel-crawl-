# EMBERWAKE

A top-down, story-driven action RPG built on the **Pixel Crawler Free Pack 2.11**
art by [Anokolisa](https://www.patreon.com/Anokolisa).

Briarhollow is a small settlement built around an ancient stone ward. On the
morning the game begins you are not a chosen hero — you are an apprentice running
errands. Then orcs hit the south fields, and hours later the dead start rising
from graves *inside* the village boundary, somewhere the orcs could never have
reached.

The design is in [`docs/MASTER_PLAN.md`](docs/MASTER_PLAN.md) (mirrored from the
`.docx` in the repo root). The short version: this is a complete, hand-authored
3–4 hour Chapter One, not an open sandbox.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
```

Requires Node 20+. Python 3 with Pillow is only needed to regenerate assets.

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck and produce a static bundle in `dist/` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run assets` | Rebuild the sprite manifest from `public/assets/` |
| `npm run shot -- out.png` | Headless screenshot of the running game |

### Controls

| Key | Action |
|---|---|
| `WASD` / arrows | Move |
| `Shift` | Run |
| `E` / `Space` | Interact, advance dialogue |
| `J` / `K` / `L` | Slice / Pierce / Crush (once training unlocks them) |
| `Tab` | Page the debug contact sheet |

### Debug views

- `#anims` — contact sheet of all 78 animation clips on a shared ground line.

## Architecture

Zero game-engine dependency: TypeScript, a Canvas2D renderer and a fixed 60Hz
timestep. Everything is drawn into a 480×270 buffer and blitted at an integer
scale, which is what keeps the pixel art crisp.

```
src/
  core/      loop, input, math
  gfx/       asset cache, animation, camera, pixel renderer
  world/     tilesets, tilemap, map-authoring builder
  game/      actors, player controller, animation sets
  content/   hand-authored maps
  debug/     verification scenes
tools/       asset pipeline and the headless screenshot harness
```

Two rules from the plan drive the structure:

- **Hand-authored, never generated.** `MapBuilder` is an authoring helper, not a
  level generator — it handles terrain blending and collision while every road,
  room and prop stays deliberately placed in code.
- **The art is the source of truth.** Frame sizes and ground anchors are measured
  off the PNGs by `tools/build_manifest.py`; no placeholder shapes anywhere.

See [`docs/ASSETS.md`](docs/ASSETS.md) for what the pack actually contains and
the tile layouts that were reverse-engineered from it.

## Status

Built against the plan's milestone order.

- **M0 — Asset import.** Done. 181 PNGs imported, frame sizes and anchors derived
  from the art, pixel-perfect camera, terrain autotiler, contact sheet verifying
  all 78 clips.
- **M1 — Player foundation.** In progress.

## Licence

Game code is this project's own. The art in `public/assets/pixelcrawler/` is
Anokolisa's, used under the pack's terms (see `Terms.txt` there): free to use in
a project, commercial or otherwise, but not to be resold as an asset pack.
