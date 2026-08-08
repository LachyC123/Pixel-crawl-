/**
 * Render whole maps to PNGs, for judging layout while authoring.
 *
 * Usage: node tools/mapshot.mjs outdir [map:spawn ...]
 */
import { chromium } from 'playwright';
import { existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

function findChromium() {
  const root = '/opt/pw-browsers';
  if (!existsSync(root)) return undefined;
  for (const dir of readdirSync(root)) {
    for (const c of [`${root}/${dir}/chrome-linux/chrome`, `${root}/${dir}/chrome-linux64/chrome`]) {
      if (existsSync(c)) return c;
    }
  }
  return undefined;
}

const [outDir, ...maps] = process.argv.slice(2);
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
mkdirSync(resolve(outDir), { recursive: true });

const browser = await chromium.launch({ executablePath: findChromium() });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${url}#skip`, { waitUntil: 'load' });
await page.waitForFunction(() => document.getElementById('boot')?.classList.contains('hidden'), { timeout: 30000 });
await page.waitForFunction(() => Boolean(window.__game), { timeout: 10000 });

for (const spec of maps.length ? maps : ['village:start']) {
  const [map, spawn = 'start'] = spec.split(':');
  const dataUrl = await page.evaluate(([m, s]) => {
    window.__game.enter(m, s);
    return window.__game.snapshot();
  }, [map, spawn]);
  const out = resolve(outDir, `${map}.png`);
  writeFileSync(out, Buffer.from(dataUrl.split(',')[1], 'base64'));
  console.log(`wrote ${out}`);
}

await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
