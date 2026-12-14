import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { existsSync } from 'node:fs';
import type { Browser } from 'playwright-core';
import { config } from '../config';

export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Renders HTML to PDF with a headless Chromium (receipts, certificates, CPD statements). */
@Injectable()
export class PdfService implements OnModuleDestroy {
  private log = new Logger('Pdf');
  private browser: Promise<Browser> | null = null;

  private executable(): string | undefined {
    const candidates = [config().CHROMIUM_PATH, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
    for (const c of candidates) {
      if (!c) continue;
      if (existsSync(c) && !c.endsWith('pw-browsers/chromium')) return c;
      if (c.endsWith('pw-browsers/chromium') && existsSync(c)) {
        // Playwright's browser folder: find the chrome binary inside.
        const { readdirSync } = require('node:fs') as typeof import('node:fs');
        for (const d of readdirSync(c)) {
          for (const sub of ['chrome-linux/chrome', 'chrome-linux64/chrome']) {
            const p = `${c}/${d}/${sub}`;
            if (existsSync(p)) return p;
          }
        }
        if (existsSync(`${c}/chrome`)) return `${c}/chrome`;
      }
    }
    return undefined;
  }

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      const { chromium } = await import('playwright-core');
      this.browser = chromium.launch({ executablePath: this.executable(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
      this.browser.catch((e) => {
        this.log.error(`Chromium failed to start: ${e.message}`);
        this.browser = null;
      });
    }
    return this.browser;
  }

  async render(html: string, landscape = false): Promise<Buffer> {
    const browser = await this.getBrowser();
    const page = await browser.newPage();
    try {
      await page.setContent(html, { waitUntil: 'load' });
      const pdf = await page.pdf({ format: 'A4', landscape, printBackground: true, margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' } });
      return Buffer.from(pdf);
    } finally {
      await page.close();
    }
  }

  async onModuleDestroy() {
    if (this.browser) await (await this.browser).close().catch(() => undefined);
  }
}

export const PDF_BASE_CSS = `
  * { box-sizing: border-box; }
  body { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; color: #1f2933; font-size: 12px; margin: 0; }
  h1 { font-size: 20px; margin: 0 0 4px; color: #0b3d2e; }
  h2 { font-size: 14px; margin: 18px 0 6px; color: #0b3d2e; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #e4e7eb; }
  th { background: #f5f7f5; font-weight: 600; }
  .muted { color: #616e7c; }
  .right { text-align: right; }
  .brand { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0b6e4f; padding-bottom: 10px; margin-bottom: 14px; }
  .brand strong { font-size: 16px; color: #0b6e4f; }
`;
