/**
 * Headless capture harness.
 *
 * Boots the game in Chromium, waits for assets, optionally drives input and
 * runs a debug hook, then writes a PNG. This is the verification loop for the
 * pixel-art work: it is the only way to confirm tiles, anchors and animation
 * frames actually line up.
 *
 * Usage: node tools/screenshot.mjs out.png [--url=...] [--wait=ms] [--keys=KeyD:800]
 *                                          [--eval="__game.debugPose('slice')"]
 */
import { chromium } from 'playwright';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

function findChromium() {
  const root = '/opt/pw-browsers';
  if (!existsSync(root)) return undefined;
  for (const dir of readdirSync(root)) {
    for (const candidate of [
      `${root}/${dir}/chrome-linux/chrome`,
      `${root}/${dir}/chrome-linux64/chrome`,
    ]) {
      if (existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

const args = process.argv.slice(2);
const out = resolve(args.find((a) => !a.startsWith('--')) ?? 'shot.png');
const opt = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const url = opt('url', 'http://localhost:5173/');
const wait = Number(opt('wait', '1200'));
const keys = opt('keys', '');
const evalExpr = opt('eval', '');

const browser = await chromium.launch({ executablePath: findChromium() });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(url, { waitUntil: 'load' });
// The boot overlay hides itself once every sheet has decoded.
await page.waitForFunction(() => document.getElementById('boot')?.classList.contains('hidden'), {
  timeout: 30000,
});

if (evalExpr) await page.evaluate(evalExpr);

// keys format: "KeyD:800,KeyJ:200" - hold each key for N ms in sequence.
for (const spec of keys.split(',').filter(Boolean)) {
  const [code, ms] = spec.split(':');
  await page.keyboard.down(code);
  await page.waitForTimeout(Number(ms ?? 200));
  await page.keyboard.up(code);
}

await page.waitForTimeout(wait);
await page.locator('#game').screenshot({ path: out });
await browser.close();

if (errors.length) {
  console.error('page errors:\n' + errors.join('\n'));
  process.exitCode = 1;
}
console.log(`wrote ${out}`);
