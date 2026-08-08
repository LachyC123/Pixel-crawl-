/**
 * Bundle the whole game into one self-contained HTML file.
 *
 * Inlines the JS and every PNG as a data URI, so the result runs with no
 * network requests and no server-relative paths. That makes it hostable
 * anywhere that takes a single file - including sandboxed pages with a strict
 * content-security policy, which is how it gets onto a phone.
 *
 * Usage: node tools/build_standalone.mjs [out.html]
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, resolve, relative, dirname } from 'node:path';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const OUT = resolve(process.argv[2] ?? join(ROOT, 'dist-standalone', 'emberwake.html'));

console.log('building…');
execSync('npx vite build', { cwd: ROOT, stdio: 'inherit' });

const dist = join(ROOT, 'dist');
const html = readFileSync(join(dist, 'index.html'), 'utf8');

// Locate the emitted bundle.
const jsName = readdirSync(join(dist, 'assets')).find((f) => f.endsWith('.js'));
if (!jsName) throw new Error('no bundle found in dist/assets');
const js = readFileSync(join(dist, 'assets', jsName), 'utf8');

// Every PNG, keyed by the runtime path the manifest asks for.
const assetRoot = join(dist, 'assets', 'pixelcrawler');
const embedded = {};
let bytes = 0;
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    if (!entry.toLowerCase().endsWith('.png')) continue;
    const buf = readFileSync(full);
    bytes += buf.length;
    const key = `assets/pixelcrawler/${relative(assetRoot, full).split('\\').join('/')}`;
    embedded[key] = `data:image/png;base64,${buf.toString('base64')}`;
  }
};
walk(assetRoot);

const count = Object.keys(embedded).length;
console.log(`inlining ${count} images (${(bytes / 1024 / 1024).toFixed(2)} MB raw)`);

// Swap the module tag for the inlined payload.
//
// Index arithmetic rather than String.replace: the bundle contains `$&`-style
// sequences that a replacement *string* would interpret as capture references.
const TAG_RE = /<script type="module"[^>]*><\/script>/;
const tag = html.match(TAG_RE);
if (!tag || tag.index === undefined) throw new Error('could not find the module script tag');
const payload =
  `<script>window.__EMBEDDED_ASSETS=${JSON.stringify(embedded)};</script>\n` +
  `<script type="module">${js}</script>`;

let out;
if (process.argv.includes('--fragment')) {
  // Body content only, for hosts that supply their own document skeleton.
  //
  // The payload cannot simply be spliced in place: Vite emits the module tag
  // inside <head>, so slicing the body out afterwards would drop the entire
  // bundle. The fragment is composed instead - style, the real body content,
  // then the payload appended so it still runs.
  const style = sliceBetween(html, '<style>', '</style>', true);
  const body = sliceBetween(html, '<body>', '</body>', false).replace(TAG_RE, '').trim();
  // The <style> block paints the page's own background. A game committed to one
  // dark palette has to do that explicitly rather than inherit the host ground.
  out = `${style}\n${body}\n${payload}\n`;
} else {
  out = html.slice(0, tag.index) + payload + html.slice(tag.index + tag[0].length);
}

function sliceBetween(text, open, close, keepTags) {
  const a = text.indexOf(open);
  const b = text.lastIndexOf(close);
  if (a < 0 || b < 0) throw new Error(`could not find ${open}…${close}`);
  return keepTags ? text.slice(a, b + close.length) : text.slice(a + open.length, b);
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, out);
const mb = (Buffer.byteLength(out) / 1024 / 1024).toFixed(2);
console.log(`wrote ${OUT}  (${mb} MB)`);
