// Fails when any route's first-load JavaScript (gzip) is over the budget from the build prompt (170 KB).
// Run from apps/web after `next build`.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const BUDGET_KB = Number(process.env.JS_BUDGET_KB || 170);
const dir = '.next';
const manifest = JSON.parse(readFileSync(join(dir, 'app-build-manifest.json'), 'utf8')).pages;
const sizes = new Map();
const size = (f) => {
  if (!sizes.has(f)) sizes.set(f, gzipSync(readFileSync(join(dir, f))).length);
  return sizes.get(f);
};
const layout = manifest['/layout'] ?? [];
let worst = 0;
const over = [];
for (const [route, files] of Object.entries(manifest)) {
  if (!route.endsWith('/page')) continue;
  const all = new Set([...layout, ...files].filter((f) => f.endsWith('.js')));
  const kb = [...all].reduce((a, f) => a + size(f), 0) / 1024;
  worst = Math.max(worst, kb);
  if (kb > BUDGET_KB) over.push(`${route}: ${kb.toFixed(1)} KB`);
}
if (over.length) {
  console.error(`First-load JavaScript over ${BUDGET_KB} KB:\n${over.join('\n')}`);
  process.exit(1);
}
console.log(`All routes within ${BUDGET_KB} KB (largest ${worst.toFixed(1)} KB).`);
