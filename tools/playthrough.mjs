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
      g.quests.update(g.state);
      return true;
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
        toast: () => {},
      });
      if (after) after();
      g.quests.update(g.state);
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
  ['use', 'grain-sack'],
  ['step', 'prologue:deliver-grain'],
  ['talk', 'bram'],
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
for (const [action, a, b] of script) {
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
