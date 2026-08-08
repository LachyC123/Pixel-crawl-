/**
 * Headless playthrough of the Prologue.
 *
 * Drives the real game object through every quest step in order - talking to
 * NPCs, firing world interactions and walking through portals - and asserts the
 * objective advances each time. This is the automated half of the plan's hard
 * milestone rule: a new player must be able to start from the title screen and
 * complete the opening without developer intervention.
 *
 * Usage: node tools/playthrough.mjs [--url=http://127.0.0.1:5173/]
 */
import { chromium } from 'playwright';
import { existsSync, readdirSync } from 'node:fs';

function findChromium() {
  const root = '/opt/pw-browsers';
  if (!existsSync(root)) return undefined;
  for (const dir of readdirSync(root)) {
    for (const candidate of [`${root}/${dir}/chrome-linux/chrome`, `${root}/${dir}/chrome-linux64/chrome`]) {
      if (existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

const args = process.argv.slice(2);
const url = (args.find((a) => a.startsWith('--url=')) ?? '--url=http://127.0.0.1:5173/').slice(6);

const browser = await chromium.launch({ executablePath: findChromium() });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text());
});

await page.goto(`${url}#skip`, { waitUntil: 'load' });
await page.waitForFunction(() => document.getElementById('boot')?.classList.contains('hidden'), {
  timeout: 30000,
});
await page.waitForFunction(() => Boolean(window.__game), { timeout: 10000 });

// Test helpers injected into the page: they use only the game's public surface.
await page.evaluate(() => {
  const g = window.__game;
  window.__t = {
    objective: () => g.quests.objective(g.state),
    carrying: () => ({ state: g.state.carrying, player: g.player.carrying, sprite: !!g.player.carriedSprite }),
    step: () => {
      const q = g.quests.current(g.state);
      return q ? `${q.id}:${q.steps[g.state.stepIndex]?.id ?? 'end'}` : 'none';
    },
    goto: (map, spawn) => g.enter(map, spawn),
    /** Exhaust a conversation with a named NPC. */
    talk: (id) => {
      const npc = g.scene.npc(id);
      if (!npc) throw new Error(`no npc ${id} on ${g.state.mapId}`);
      const d = npc.def.talk(g.state);
      if (!d) throw new Error(`${id} has nothing to say`);
      g.say(d);
      for (let i = 0; i < 64 && g.dialogue.active; i++) g.dialogue.advance(g.state);
      // The real game runs this after every conversation; going straight to
      // quests.update would skip the carried-item sync and hide bugs in it.
      g.afterStoryBeat();
      return true;
    },
    /**
     * Flood-fill the walkable tiles from where the player is standing and
     * report anything the player could never actually reach.
     *
     * Hand-authored maps make this easy to get wrong: a prop footprint or a
     * building's solid rect can sit on top of a doorway, leaving a portal or an
     * interactable that exists but can never be triggered.
     */
    reachability: () => {
      const map = g.scene.map;
      const seen = new Uint8Array(map.w * map.h);
      const startX = Math.floor(g.player.x / 16);
      const startY = Math.floor(g.player.y / 16);
      // The player's *body box* is what collides, not the ground point. A spawn
      // whose box clips a prop leaves the player unable to move in any
      // direction, which no amount of tile-centre checking would reveal.
      if (map.isSolid(startX, startY) || g.player.collides(map, g.scene.npcs)) {
        return { spawnInsideWall: true, portals: [], items: [] };
      }
      const queue = [[startX, startY]];
      seen[startY * map.w + startX] = 1;
      while (queue.length) {
        const [x, y] = queue.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h) continue;
          if (seen[ny * map.w + nx] || map.isSolid(nx, ny)) continue;
          seen[ny * map.w + nx] = 1;
          queue.push([nx, ny]);
        }
      }
      const free = (x, y) => x >= 0 && y >= 0 && x < map.w && y < map.h && seen[y * map.w + x] === 1;
      // A rect is reachable if any tile it covers is walkable and connected.
      const rectReachable = (r, pad) => {
        const x0 = Math.floor(r.x / 16) - pad;
        const y0 = Math.floor(r.y / 16) - pad;
        const x1 = Math.floor((r.x + r.w - 1) / 16) + pad;
        const y1 = Math.floor((r.y + r.h - 1) / 16) + pad;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (free(x, y)) return true;
        return false;
      };
      return {
        spawnInsideWall: false,
        portals: g.scene.portals.filter((p) => !rectReachable(p, 0)).map((p) => p.toMap),
        // Interactables are triggered from an adjacent tile, so allow one tile of slack.
        items: g.scene.interactables.filter((i) => !rectReachable(i, 1)).map((i) => i.id),
      };
    },
    /**
     * Every named spawn on the current map, checked against the player's body
     * box. Spawns are authored by hand and are easy to drop a pixel inside a
     * bed or a counter.
     */
    spawnCheck: () => {
      const bad = [];
      for (const id of Object.keys(g.scene.spawns)) {
        const s = g.scene.spawn(id);
        g.player.x = s.x;
        g.player.y = s.y;
        if (g.player.collides(g.scene.map, g.scene.npcs)) bad.push(id);
      }
      return bad;
    },
    /** Can the player actually walk out of the spawn point? */
    canMove: () => {
      const start = g.player.x;
      const map = g.scene.map;
      for (const [dx, dy] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) {
        const ox = g.player.x;
        const oy = g.player.y;
        g.player.moveAndCollide(map, dx, dy, g.scene.npcs);
        const moved = g.player.x !== ox || g.player.y !== oy;
        g.player.x = ox;
        g.player.y = oy;
        if (moved) return true;
      }
      void start;
      return false;
    },
    /** Fire a world interactable by id, skipping its chore animation. */
    use: (id) => {
      const item = g.scene.interactables.find((i) => i.id === id);
      if (!item) throw new Error(`no interactable ${id} on ${g.state.mapId}`);
      if (!item.label(g.state)) throw new Error(`${id} is not available yet`);
      let after = null;
      item.onInteract({
        state: g.state,
        player: g.player,
        scene: g.scene,
        say: (d) => {
          g.say(d);
          for (let i = 0; i < 64 && g.dialogue.active; i++) g.dialogue.advance(g.state);
        },
        perform: (_action, cb) => {
          after = cb;
        },
        travel: (m, s) => g.enter(m, s),
        carry: (i) => {
          g.state.carrying = i;
          g.player.carrying = i;
          g.player.carriedSprite = g.__carriedSprite ? g.__carriedSprite(i) : g.player.carriedSprite;
        },
        toast: () => {},
      });
      if (after) after();
      g.afterStoryBeat();
      return true;
    },
  };
});

const script = [
  ['step', 'prologue:find-nella'],
  // The chapter opens upstairs; going down is the player's first action.
  ['goto', 'tavern', 'fromStairs'],
  ['talk', 'nella'],
  ['step', 'prologue:fetch-grain'],
  ['goto', 'tavernStore', 'fromTavern'],
  ['use', 'grain-sack'],
  ['carrying', 'sack of flour'],
  ['step', 'prologue:deliver-grain'],
  ['goto', 'tavern', 'fromStore'],
  ['talk', 'bram'],
  // Handing the sack over must actually empty the player's hands.
  ['carrying', null],
  ['step', 'prologue:go-to-mara'],
  ['goto', 'village', 'fromTavern'],
  ['goto', 'farm', 'fromVillage'],
  ['talk', 'mara'],
  ['step', 'prologue:water-rows'],
  ['use', 'crop-row-0'],
  ['use', 'crop-row-1'],
  ['use', 'crop-row-2'],
  ['step', 'prologue:collect-produce'],
  ['use', 'produce-patch'],
  ['step', 'prologue:fish'],
  ['goto', 'river', 'fromVillage'],
  ['use', 'fishing-spot'],
  ['step', 'prologue:return-produce'],
  ['goto', 'tavern', 'fromSquare'],
  ['talk', 'bram'],
  ['step', 'prologue:see-rook'],
  ['goto', 'village', 'fromTavern'],
  ['talk', 'rook'],
  ['step', 'none'],
];

let failures = 0;

// Reachability sweep first: a map where the door is walled in fails every
// later step for a reason the step output would not explain.
for (const [map, spawn] of [
  ['tavernUpstairs', 'start'],
  ['tavern', 'fromStairs'],
  ['tavernStore', 'fromTavern'],
  ['village', 'fromTavern'],
  ['farm', 'fromVillage'],
  ['river', 'fromVillage'],
]) {
  const r = await page.evaluate(([m, s]) => {
    window.__t.goto(m, s);
    return window.__t.reachability();
  }, [map, spawn]);
  const bad = await page.evaluate(() => window.__t.spawnCheck());
  const mobile = await page.evaluate(() => window.__t.canMove());
  const problems = [];
  if (r.spawnInsideWall) problems.push('spawn overlaps something solid');
  if (bad.length) problems.push(`spawns stuck in geometry: ${bad.join(', ')}`);
  if (!mobile) problems.push('player cannot move from spawn');
  if (r.portals.length) problems.push(`unreachable exits: ${r.portals.join(', ')}`);
  if (r.items.length) problems.push(`unreachable interactables: ${r.items.join(', ')}`);
  if (problems.length) failures++;
  console.log(`${problems.length ? 'FAIL' : 'ok  '}  reach ${map}${problems.length ? '  ' + problems.join('; ') : ''}`);
}
console.log('');

for (const [action, a, b] of script) {
  if (action === 'carrying') {
    const c = await page.evaluate(() => window.__t.carrying());
    const want = a;
    const ok = c.state === want && c.player === want && (want === null || c.sprite);
    if (!ok) failures++;
    console.log(
      `${ok ? 'ok  ' : 'FAIL'}  carrying ${JSON.stringify(c.state)}` +
        (ok ? (want ? ' (with art)' : '') : ` (expected ${JSON.stringify(want)}, player=${JSON.stringify(c.player)}, sprite=${c.sprite})`),
    );
    continue;
  }
  if (action === 'step') {
    const actual = await page.evaluate(() => window.__t.step());
    const ok = actual === a;
    if (!ok) failures++;
    console.log(`${ok ? 'ok  ' : 'FAIL'}  step is ${actual}${ok ? '' : ` (expected ${a})`}`);
    continue;
  }
  try {
    if (action === 'goto') await page.evaluate(([m, s]) => window.__t.goto(m, s), [a, b]);
    else await page.evaluate(([act, id]) => window.__t[act](id), [action, a]);
    const objective = await page.evaluate(() => window.__t.objective());
    console.log(`ok    ${action} ${a}${b ? ` ${b}` : ''}  ->  ${objective ?? '(chapter complete)'}`);
  } catch (err) {
    failures++;
    console.log(`FAIL  ${action} ${a}: ${String(err).split('\n')[0]}`);
  }
}

await browser.close();

if (errors.length) {
  console.error(`\npage errors:\n${errors.join('\n')}`);
  failures += errors.length;
}
console.log(failures === 0 ? '\nPrologue playthrough passed.' : `\n${failures} failure(s).`);
process.exitCode = failures === 0 ? 0 : 1;
