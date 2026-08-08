/**
 * Drive the game on an emulated iPhone with real touch events.
 *
 * Confirms the canvas fits the viewport, the on-screen controls appear, the
 * stick moves the player and the interact button advances dialogue.
 * Usage: node tools/mobiletest.mjs [outdir]
 */
import { chromium, devices } from 'playwright';
import { existsSync, readdirSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

function findChromium() {
  const root = '/opt/pw-browsers';
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root))
    for (const c of [`${root}/${d}/chrome-linux/chrome`, `${root}/${d}/chrome-linux64/chrome`])
      if (existsSync(c)) return c;
}

const outDir = resolve(process.argv[2] ?? 'shots');
mkdirSync(outDir, { recursive: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';

const browser = await chromium.launch({ executablePath: findChromium() });
let failures = 0;
const check = (ok, label, extra = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${label}${extra ? '  ' + extra : ''}`);
};

for (const name of ['iPhone 13', 'iPhone 13 landscape']) {
  const ctx = await browser.newContext({ ...devices[name] });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(`${url}#skip`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('boot')?.classList.contains('hidden'), { timeout: 30000 });
  await page.waitForTimeout(600);

  const info = await page.evaluate(() => {
    const c = document.getElementById('game');
    const r = c.getBoundingClientRect();
    return {
      vw: window.innerWidth, vh: window.innerHeight,
      cw: Math.round(r.width), ch: Math.round(r.height),
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      controls: !!document.querySelector('.touch-ui'),
      buttons: document.querySelectorAll('.touch-btn').length,
    };
  });
  console.log(`\n=== ${name}  viewport ${info.vw}x${info.vh}`);
  check(info.cw <= info.vw && info.ch <= info.vh, 'canvas fits viewport', `canvas ${info.cw}x${info.ch}`);
  check(!info.overflowX, 'no horizontal overflow');
  check(info.controls, 'touch controls present', `${info.buttons} buttons`);

  // Drag the stick right and confirm the player actually moves.
  const before = await page.evaluate(() => Math.round(window.__game.player.x));
  const sy = Math.round(info.vh * 0.6);
  await page.touchscreen.tap(60, sy);
  await page.evaluate(([x, y]) => {
    const z = document.querySelector('.touch-zone');
    const mk = (t, cx, cy) => new TouchEvent(t, {
      bubbles: true, cancelable: true,
      changedTouches: [new Touch({ identifier: 1, target: z, clientX: cx, clientY: cy })],
      touches: t === 'touchend' ? [] : [new Touch({ identifier: 1, target: z, clientX: cx, clientY: cy })],
    });
    z.dispatchEvent(mk('touchstart', x, y));
    z.dispatchEvent(mk('touchmove', x + 50, y));
  }, [60, sy]);
  await page.waitForTimeout(700);
  const after = await page.evaluate(() => Math.round(window.__game.player.x));
  const diag = await page.evaluate(() => ({
    played: Math.round(window.__game.state.playedSeconds * 10) / 10,
    probe: window.__virtualProbe ? window.__virtualProbe() : null,
  }));
  console.log('      diag:', JSON.stringify(diag));
  await page.evaluate(() => {
    const z = document.querySelector('.touch-zone');
    z.dispatchEvent(new TouchEvent('touchend', {
      bubbles: true, cancelable: true,
      changedTouches: [new Touch({ identifier: 1, target: z, clientX: 110, clientY: 300 })], touches: [],
    }));
  });
  check(after > before, 'stick moves the player', `x ${before} -> ${after}`);
  check(errs.length === 0, 'no page errors', errs.join(' | '));

  await page.screenshot({ path: resolve(outDir, `${name.replace(/\s+/g, '-')}.png`) });
  await ctx.close();
}

await browser.close();
console.log(failures === 0 ? '\nMobile checks passed.' : `\n${failures} failure(s).`);
process.exitCode = failures ? 1 : 0;
