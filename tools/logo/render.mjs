// Renders the logo files from tools/logo/mark.mjs: node tools/logo/render.mjs (needs Playwright with Chromium).
// Writes docs/design/logo/* (mark, app icons and lock-ups) and apps/web/public/* (favicon and app icons).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { C, markSvg, iconSvg } from './mark.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = new URL('../../', import.meta.url).pathname;
const font = (f) => `data:font/woff2;base64,${readFileSync(root + 'apps/web/src/fonts/' + f).toString('base64')}`;
const css = `@font-face{font-family:U;src:url(${font('unbounded-latin-wght-normal.woff2')});font-weight:200 900}
@font-face{font-family:M;src:url(${font('montserrat-latin-wght-normal.woff2')});font-weight:100 900}
*{margin:0;box-sizing:border-box}body{background:transparent}`;

const bare = (svg) => svg.replace(/ width="\d+" height="\d+"/, '');
const onDark = { shape: C.cream, dot: C.terracotta };
const onLight = { shape: C.forest, dot: C.terracotta };
const mark = (size, dark) => markSvg(size, (dark ? onDark : onLight).shape, C.terracotta);

const lockup = (dark, stacked) => `<div style="display:flex;${stacked ? 'flex-direction:column;text-align:center;' : ''}align-items:center;gap:${stacked ? 36 : 44}px;padding:56px 64px;background:${dark ? C.forest : C.white}">
  ${mark(stacked ? 220 : 200, dark)}
  <div><div style="font:800 ${stacked ? 84 : 96}px/1 U;letter-spacing:-0.02em;color:${dark ? C.white : C.forest}">AGI <span style="color:${dark ? C.terracotta : C.green};font-weight:700">Community</span></div>
  <div style="margin-top:18px;font:500 32px/1.3 M;color:${dark ? 'rgba(255,255,255,.8)' : '#4A5F57'}">African Growth Insight Ltd.</div>
  <div style="margin-top:8px;font:italic 500 28px/1.3 M;color:${dark ? C.terracotta : '#B0452A'}">Connecting Minds. Unlocking Opportunities. Advancing Africa.</div></div></div>`;

const browser = await chromium.launch();
const page = await browser.newPage();
async function shot(html, out, w, h) {
  await page.setViewportSize({ width: w ?? 1700, height: h ?? 1100 });
  await page.setContent(`<style>${css}</style><div id=x style="display:inline-block;line-height:0">${html}</div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#x').screenshot({ path: out, omitBackground: true });
}
const D = root + 'docs/design/logo/', P = root + 'apps/web/public/';
mkdirSync(D, { recursive: true });
const terracottaIcon = { bg: C.terracotta, shape: C.forest, dot: C.cream };
// Vector files.
writeFileSync(D + 'agi-mark.svg', bare(mark(178, false)));
writeFileSync(D + 'agi-mark-on-dark.svg', bare(mark(178, true)));
writeFileSync(D + 'agi-icon-dark.svg', iconSvg());
writeFileSync(D + 'agi-icon-terracotta.svg', iconSvg(terracottaIcon));
// The favicon is the dark app icon: it reads on both light and dark browser tabs.
writeFileSync(P + 'mark.svg', iconSvg());
// Pictures.
await shot(mark(1024, false), D + 'agi-mark-1024.png');
await shot(mark(1024, true), D + 'agi-mark-on-dark-1024.png');
await shot(iconSvg({ size: 1024 }), D + 'agi-icon-dark-1024.png');
await shot(iconSvg({ ...terracottaIcon, size: 1024 }), D + 'agi-icon-terracotta-1024.png');
await shot(lockup(false, false), D + 'agi-logo-horizontal.png');
await shot(lockup(true, false), D + 'agi-logo-horizontal-dark.png');
await shot(lockup(false, true), D + 'agi-logo-stacked.png');
await shot(lockup(true, true), D + 'agi-logo-stacked-dark.png');
// App icons. "any" icons keep the rounded corners; Apple and maskable icons are full squares
// (the phone rounds or crops them), and the mark stays well inside the maskable 80% safe zone.
for (const [file, size, radius] of [['icon-192.png', 192, 70], ['icon-512.png', 512, 70], ['icon-maskable-512.png', 512, 0], ['apple-touch-icon.png', 180, 0]])
  await shot(iconSvg({ size, radius }), P + file);
await browser.close();
console.log('Logo files written.');
