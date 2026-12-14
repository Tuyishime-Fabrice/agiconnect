// Fails when an en dash or em dash appears outside docs/reference (writing rule 5 in CLAUDE.md).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const exts = ['.md', '.ts', '.tsx', '.js', '.mjs', '.json', '.py', '.css', '.html', '.yml', '.yaml', '.prisma', '.sql'];
const skip = new Set(['node_modules', '.git', '.next', 'dist', 'coverage', 'reference', 'test-results', 'playwright-report', '.turbo']);
const bad = new RegExp('[' + String.fromCharCode(0x2013) + String.fromCharCode(0x2014) + ']');
const hits = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (exts.some((e) => name.endsWith(e)) && name !== 'pnpm-lock.yaml') {
      readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        if (bad.test(line)) hits.push(`${p}:${i + 1}`);
      });
    }
  }
}
walk('.');
if (hits.length) {
  console.error('Forbidden en or em dash found:\n' + hits.join('\n'));
  process.exit(1);
}
console.log('No forbidden dashes.');
