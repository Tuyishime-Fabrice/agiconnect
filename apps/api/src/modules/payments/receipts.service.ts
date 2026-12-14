import { Injectable, NotFoundException } from '@nestjs/common';
import { formatRwf } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { PdfService, PDF_BASE_CSS, esc } from '../../infra/pdf.service';
import type { AuthContext } from '../../common/auth.types';
import { M } from '../../i18n/messages';

interface ReceiptDetails {
  label: string;
  payer: string;
  payerEmail: string | null;
  method: string;
  providerRef: string | null;
  listPriceRwf: number;
  discountRwf: number;
  creditRwf: number;
  amountRwf: number;
  taxEnabled: boolean;
  vatPct: number;
  vatIncludedRwf: number;
  seller: { name: string; address: string; tin: string; email: string };
}

const METHOD: Record<string, string> = { mtn_momo: 'MTN Mobile Money', airtel_money: 'Airtel Money', card: 'Card', offline: 'Bank transfer or invoice', waiver: 'Waiver code' };

@Injectable()
export class ReceiptsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pdf: PdfService,
  ) {}

  list(auth: AuthContext) {
    return this.prisma.receipt.findMany({ where: { userId: auth.userId }, orderBy: { issuedAt: 'desc' }, select: { id: true, number: true, amountRwf: true, issuedAt: true, details: true, paymentId: true } });
  }

  html(r: { number: string; issuedAt: Date; details: unknown }) {
    const d = r.details as ReceiptDetails;
    const row = (label: string, v: string) => `<tr><td>${esc(label)}</td><td class="right">${esc(v)}</td></tr>`;
    return `<!doctype html><html><head><meta charset="utf-8"><style>${PDF_BASE_CSS}</style></head><body>
<div class="brand"><div><strong>AGI Community</strong><div class="muted">${esc(d.seller.name)}<br>${esc(d.seller.address)}<br>TIN: ${esc(d.seller.tin)}<br>${esc(d.seller.email)}</div></div>
<div class="right"><h1>${esc(M.membership.receiptTitle)}</h1><div>${esc(r.number)}</div><div class="muted">${esc(r.issuedAt.toISOString().slice(0, 10))}</div></div></div>
<p><strong>Received from:</strong> ${esc(d.payer)}${d.payerEmail ? ` (${esc(d.payerEmail)})` : ''}</p>
<table><thead><tr><th>Item</th><th class="right">Amount</th></tr></thead><tbody>
${row(d.label, formatRwf(d.listPriceRwf))}
${d.discountRwf ? row('Discount', '-' + formatRwf(d.discountRwf)) : ''}
${d.creditRwf ? row('Credit from previous membership', '-' + formatRwf(d.creditRwf)) : ''}
<tr><th>Total paid</th><th class="right">${esc(formatRwf(d.amountRwf))}</th></tr></tbody></table>
<p>Payment method: ${esc(METHOD[d.method] ?? d.method)}${d.providerRef ? `, reference ${esc(d.providerRef)}` : ''}</p>
<p class="muted">${esc(d.taxEnabled ? M.membership.taxNote(d.vatPct, formatRwf(d.vatIncludedRwf)) : M.membership.noTaxNote)}</p>
<p class="muted">${esc(M.membership.receiptFooter)}</p></body></html>`;
  }

  async pdfFor(auth: AuthContext | null, number: string, staff = false) {
    const r = await this.prisma.receipt.findUnique({ where: { number } });
    if (!r || (!staff && r.userId !== auth?.userId)) throw new NotFoundException();
    return { number: r.number, pdf: await this.pdf.render(this.html(r)) };
  }
}
