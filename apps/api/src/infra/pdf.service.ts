import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { existsSync, readdirSync, statSync } from 'node:fs';
import type { Response } from 'express';
import type { Browser } from 'playwright-core';
import { config } from '../config';
import { M } from '../i18n/messages';
import { BRAND } from '@agi/shared';

export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** A rendered document: a PDF, or the same document as a printable web page when no browser is available. */
export type RenderedDoc = { kind: 'pdf'; body: Buffer } | { kind: 'html'; body: string };

/** Sends a rendered document. The printable page gets a locked-down policy: no scripts, no outside requests. */
export function sendDocument(res: Response, name: string, doc: RenderedDoc) {
  if (doc.kind === 'pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${name}.pdf"`);
    res.send(doc.body);
    return;
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox allow-modals");
  res.setHeader('Cache-Control', 'private, no-store');
  res.send(doc.body);
}

/**
 * Renders HTML to PDF with a headless Chromium (receipts, certificates, CPD statements).
 * Hosts without a browser (for example a serverless demo) get the same document as a printable page instead of an error.
 */
@Injectable()
export class PdfService implements OnModuleDestroy {
  private log = new Logger('Pdf');
  private browser: Promise<Browser> | null = null;

  private executable(): string | undefined {
    const candidates = [config().CHROMIUM_PATH, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
    for (const c of candidates) {
      if (!c || !existsSync(c)) continue;
      if (statSync(c).isFile()) return c;
      // A Playwright browsers folder: look for the chrome binary inside.
      for (const d of readdirSync(c)) {
        for (const sub of ['chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome']) {
          const p = `${c}/${d}/${sub}`;
          if (existsSync(p) && statSync(p).isFile()) return p;
        }
      }
    }
    return undefined;
  }

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      const { chromium } = await import('playwright-core');
      this.browser = chromium.launch({ executablePath: this.executable(), args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-component-update', '--no-first-run', '--disable-background-networking'] });
      this.browser.catch((e) => {
        this.log.error(`Chromium failed to start: ${e.message}`);
        this.browser = null;
      });
    }
    return this.browser;
  }

  async render(html: string, landscape = false): Promise<RenderedDoc> {
    let browser: Browser;
    try {
      browser = await this.getBrowser();
    } catch (e) {
      this.log.warn(`No browser for PDFs, sending a printable page instead: ${(e as Error).message.split('\n')[0]}`);
      return { kind: 'html', body: printable(html, landscape) };
    }
    const page = await browser.newPage();
    try {
      await page.setContent(html, { waitUntil: 'load' });
      const pdf = await page.pdf({ format: 'A4', landscape, printBackground: true, margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' } });
      return { kind: 'pdf', body: Buffer.from(pdf) };
    } finally {
      await page.close();
    }
  }

  async onModuleDestroy() {
    if (this.browser) await (await this.browser).close().catch(() => undefined);
  }
}

/** Adds a screen-only note and print page settings to a document meant for PDF. */
function printable(html: string, landscape: boolean): string {
  const css = `<style>@page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 16mm 14mm; }
  @media screen { body { max-width: ${landscape ? '1000px' : '760px'}; margin: 24px auto; padding: 0 16px; } }
  .print-note { background: ${BRAND.cream}; color: ${BRAND.forest}; border: 1px solid ${BRAND.line}; border-radius: 8px; padding: 10px 12px; margin-bottom: 16px; font-size: 13px; }
  @media print { .print-note { display: none; } }</style>`;
  const note = `<p class="print-note">${esc(M.documents.printNote)}</p>`;
  return html.replace('</head>', `${css}</head>`).replace(/<body([^>]*)>/, `<body$1>${note}`);
}

export const PDF_BASE_CSS = `
  * { box-sizing: border-box; }
  body { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; color: ${BRAND.forest}; font-size: 12px; margin: 0; }
  h1 { font-size: 20px; margin: 0 0 4px; color: ${BRAND.forest}; }
  h2 { font-size: 14px; margin: 18px 0 6px; color: ${BRAND.forest}; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid ${BRAND.line}; }
  th { background: ${BRAND.cream}; font-weight: 600; }
  .muted { color: ${BRAND.muted}; }
  .right { text-align: right; }
  .brand { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid ${BRAND.terracotta}; padding-bottom: 10px; margin-bottom: 14px; }
  .brand strong { font-size: 16px; color: ${BRAND.forest}; }
`;
