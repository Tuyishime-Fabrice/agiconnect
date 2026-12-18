// Renders the logo files from tools/logo/mark.mjs: node tools/logo/render.mjs (needs Playwright with Chromium).
// Writes docs/design/logo/* (mark and lock-ups) and apps/web/public/* (favicon and app icons).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { C, markShapes, markSvg } from './mark.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = new URL('../../', import.meta.url).pathname;
const font = (f) => `data:font/woff2;base64,${readFileSync(root + 'apps/web/src/fonts/' + f).toString('base64')}`;
const css = `@font-face{font-family:U;src:url(${font('unbounded-latin-wght-normal.woff2')});font-weight:200 900}
@font-face{font-family:M;src:url(${font('montserrat-latin-wght-normal.woff2')});font-weight:100 900}
*{margin:0;box-sizing:border-box}body{background:transparent}`;

const square = (bg, inset) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 168 168"><rect width="168" height="168" fill="${bg}"/><g transform="translate(${inset} ${inset}) scale(${(168 - 2 * inset) / 168})">${markShapes()}</g></svg>`;

const lockup = (dark, stacked) => `<div style="display:flex;${stacked ? 'flex-direction:column;text-align:center;' : ''}align-items:center;gap:${stacked ? 28 : 40}px;padding:48px 56px;background:${dark ? C.forest : C.white}">
  ${markSvg(stacked ? 260 : 240)}
  <div><div style="font:800 ${stacked ? 84 : 96}px/1 U;letter-spacing:-0.02em;color:${dark ? C.white : C.forest}">AGI <span style="color:${dark ? C.terracotta : C.green};font-weight:700">Community</span></div>
  <div style="margin-top:18px;font:500 32px/1.3 M;color:${dark ? 'rgba(255,255,255,.8)' : '#4A5F57'}">African Growth Insight Ltd.</div>
  <div style="margin-top:8px;font:italic 500 28px/1.3 M;color:${dark ? C.terracotta : '#B0452A'}">Connecting Minds. Unlocking Opportunities. Advancing Africa.</div></div></div>`;

const browser = await chromium.launch();
const page = await browser.newPage();
async function shot(html, out, w, h) {
  await page.setViewportSize({ width: w ?? 1600, height: h ?? 1000 });
  await page.setContent(`<style>${css}</style><div id=x style="display:inline-block">${html}</div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#x').screenshot({ path: out, omitBackground: true });
}
const D = root + 'docs/design/logo/', P = root + 'apps/web/public/';
mkdirSync(D, { recursive: true });
writeFileSync(D + 'agi-mark.svg', markSvg().replace(/ width="168" height="168"/, ''));
writeFileSync(P + 'mark.svg', markSvg().replace(/ width="168" height="168"/, ''));
await shot(markSvg(1024), D + 'agi-mark-1024.png');
await shot(lockup(false, false), D + 'agi-logo-horizontal.png');
await shot(lockup(true, false), D + 'agi-logo-horizontal-dark.png');
await shot(lockup(false, true), D + 'agi-logo-stacked.png');
await shot(lockup(true, true), D + 'agi-logo-stacked-dark.png');
// App icons: the mark on a forest square. Maskable keeps the mark inside the 80% safe zone.
for (const [file, size, inset] of [['icon-192.png', 192, 6], ['icon-512.png', 512, 6], ['icon-maskable-512.png', 512, 26], ['apple-touch-icon.png', 180, 14]])
  await shot(square(C.forest, inset).replace('<svg ', `<svg width="${size}" height="${size}" `), P + file);
await browser.close();
console.log('Logo files written.');
