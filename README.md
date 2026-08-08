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
npm run dev      # then open http://localhost:5173
```

Requires Node 20+. Python 3 with Pillow is only needed to regenerate assets.

> **The game must be served over http.** Opening `index.html` by double-clicking
> it will not work — browsers block `file://` module scripts as cross-origin, so
> nothing runs. The page now says so instead of sitting on a loading message,
> but the fix is always `npm run dev` (or `npm run serve` for the built copy).

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck and produce a static bundle in `dist/` |
| `npm run serve` | Build, then serve `dist/` over http to check the real bundle |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run assets` | Rebuild the sprite manifest from `public/assets/` |
| `npm run props` | Re-extract prop rects and the `docs/props/` previews |
| `npm run shot -- out.png` | Headless screenshot of the running game |
| `npm run playthrough` | Reachability sweep + drive the whole Prologue headlessly |
| `npm run mapshot -- dir map...` | Render whole maps to PNGs for judging layout |
| `npm run standalone` | Bundle everything into one self-contained HTML file |
| `npm run mobiletest` | Emulated iPhone: layout, controls and touch movement |

## Playing on a phone

The game detects a touch device and adds on-screen controls: a floating stick
(drag anywhere on the left half — it appears under your thumb) and buttons on
the right. Attack buttons only appear once Rook's training unlocks each style.
**Landscape fills far more of the screen** and is the better way to play.

To get it onto a phone, either enable GitHub Pages (Settings → Pages → Source:
"GitHub Actions"; `.github/workflows/pages.yml` deploys `main` on every push),
or build the single-file version and open it anywhere:

```bash
npm run standalone   # dist-standalone/emberwake.html — one file, no server
```

That file inlines the bundle and all 181 PNGs as data URIs, so it runs with
zero network requests.

### Controls

| Key | Touch | Action |
|---|---|---|
| `WASD` / arrows | Left-side stick | Move (analog on touch) |
| `Shift` | `RUN` | Run |
| `E` / `Space` | `E` | Interact, advance dialogue |
| `J` / `K` / `L` | `J` / `K` / `L` | Slice / Pierce / Crush (after training) |
| `Tab` | — | Page the debug contact sheet |

### Debug views

- `#anims` — contact sheet of all 78 animation clips on a shared ground line.
- `#skip` — straight into a new run, bypassing the title screen.

### If it will not load

The loading screen reports what went wrong rather than hanging:

| What you see | Cause |
|---|---|
| "has to be served over http" | The page was opened from disk. Run `npm run dev`. |
| "The game script did not start" | The module never ran — check the browser console. |
| "N art file(s) could not be loaded" | `public/assets/pixelcrawler/` is not being served; the missing paths are listed. |
| `LOADING BRIARHOLLOW… 55/181` | Working normally — that is the asset count. |

The built `dist/` uses relative URLs, so it can be served from a sub-path
(GitHub Pages, itch.io) as well as from a domain root.

## Architecture

Zero game-engine dependency: TypeScript, a Canvas2D renderer and a fixed 60Hz
timestep. Everything is drawn into a 480×270 buffer and blitted at an integer
scale, which is what keeps the pixel art crisp.

```
src/
  core/      loop, input, touch controls, math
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

- **M0 — Asset import.** Done. 181 PNGs imported, frame sizes and ground anchors
  derived from the art, pixel-perfect camera, terrain autotiler, and a contact
  sheet verifying all 78 clips land on one ground line.
- **M1 — Player foundation.** Done. Movement, run, tile collision with wall
  sliding, interaction, carry state, the three attack profiles, and the collect
  / water / fish chore animations.
- **M2 — Tavern + farm vertical slice.** Playable. Title → New Game → the whole
  Prologue across six hand-authored maps (tavern upstairs, tavern, back room,
  square, south farm, river ford), with Nella, Bram, Mara and Rook, a dialogue
  system that varies by chapter state, the quest state machine, carried items
  drawn in the player's hands, an on-screen objective pointer, and
  autosave/continue.
  `npm run playthrough` asserts every exit and interactable is reachable, then
  that all nine steps complete in order.
- **M3 — Combat tutorial + raid.** Next: Rook's training, wooden weapons, and
  the Orc raid on the south field.

### Known gaps

- Enemies and the craft stations are unused until M3; the combat HUD only
  appears once Rook's training unlocks it.
- The player is the pack's unclothed body layer until an outfit overlay exists,
  as the plan anticipated.

## Licence

Game code is this project's own. The art in `public/assets/pixelcrawler/` is
Anokolisa's, used under the pack's terms (see `Terms.txt` there): free to use in
a project, commercial or otherwise, but not to be resold as an asset pack.
