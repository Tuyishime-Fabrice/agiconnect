// Renders the default link preview image (1200x630) for the web app: node tools/logo/og.mjs (needs Playwright with Chromium).
// Writes apps/web/src/app/opengraph-image.png and twitter-image.png, used by every page that has no image of its own.
import { createRequire } from 'node:module';
import { copyFileSync, readFileSync } from 'node:fs';
import { C, markSvg } from './mark.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = new URL('../../', import.meta.url).pathname;
const font = (f) => `data:font/woff2;base64,${readFileSync(root + 'apps/web/src/fonts/' + f).toString('base64')}`;
const css = `@font-face{font-family:U;src:url(${font('unbounded-latin-wght-normal.woff2')});font-weight:200 900}
@font-face{font-family:M;src:url(${font('montserrat-latin-wght-normal.woff2')});font-weight:100 900}
*{margin:0;box-sizing:border-box}`;

const html = `<div id=x style="position:relative;width:1200px;height:630px;overflow:hidden;background:${C.forest};padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between">
  <div style="position:absolute;right:-300px;bottom:-260px;width:620px;height:620px;border-radius:50%;background:${C.terracotta};opacity:.95"></div>
  <div style="position:absolute;right:-10px;bottom:-60px;width:260px;height:300px;border-radius:130px 130px 0 0;background:${C.green}"></div>
  <div style="position:relative;display:flex;align-items:center;gap:24px">
    ${markSvg(88, C.cream, C.terracotta)}
    <div style="font:800 44px/1 U;letter-spacing:-0.02em;color:#fff">AGI <span style="color:${C.terracotta};font-weight:700">Community</span></div>
  </div>
  <div style="position:relative;max-width:820px">
    <div style="font:800 60px/1.1 U;letter-spacing:-0.02em;color:#fff">Connecting minds. <span style="background:${C.terracotta};color:${C.forest};padding:0 14px;border-radius:999px">Unlocking</span> opportunities. Advancing Africa.</div>
    <div style="margin-top:28px;font:600 28px/1.3 M;color:rgba(255,255,255,.85)">Verified jobs, internships, scholarships and events.</div>
  </div>
</div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>${css}</style>${html}`);
await page.evaluate(() => document.fonts.ready);
const out = root + 'apps/web/src/app/opengraph-image.png';
await page.locator('#x').screenshot({ path: out });
copyFileSync(out, root + 'apps/web/src/app/twitter-image.png');
await browser.close();
console.log('wrote', out);
