import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';
import { createHmac } from 'node:crypto';
import { config } from '../config';
import { safeEqual } from '../common/crypto';

export interface SendResult {
  ok: boolean;
  providerRef?: string;
  error?: string;
  permanent?: boolean;
}

export interface DevMessage {
  channel: string;
  to: string;
  subject?: string;
  body: string;
  at: string;
}

/** Messages captured by mock adapters, readable through the dev mailbox when dev tools are on. */
export const devOutbox: DevMessage[] = [];
function capture(m: Omit<DevMessage, 'at'>) {
  devOutbox.unshift({ ...m, at: new Date().toISOString() });
  if (devOutbox.length > 200) devOutbox.length = 200;
}

@Injectable()
export class EmailAdapter {
  private log = new Logger('Email');
  private transport: Transporter | null = null;
  constructor() {
    const c = config();
    if (c.EMAIL_TRANSPORT === 'smtp' && c.SMTP_URL) this.transport = nodemailer.createTransport(c.SMTP_URL);
  }
  async send(to: string, subject: string, text: string, html?: string, headers?: Record<string, string>): Promise<SendResult> {
    if (!this.transport) {
      capture({ channel: 'email', to, subject, body: headers ? `${text}\n\n[headers] ${JSON.stringify(headers)}` : text });
      this.log.log(`[log transport] to=${to.replace(/(.).+@/, '$1***@')} subject="${subject}"`);
      return { ok: true, providerRef: 'log' };
    }
    try {
      const r = await this.transport.sendMail({ from: config().EMAIL_FROM, to, subject, text, html, headers });
      return { ok: true, providerRef: r.messageId };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }
}

@Injectable()
export class SmsAdapter {
  async send(to: string, body: string): Promise<SendResult> {
    const c = config();
    if (c.SMS_PROVIDER === 'mock' || !c.PINDO_TOKEN) {
      capture({ channel: 'sms', to, body });
      return { ok: true, providerRef: 'mock' };
    }
    try {
      const r = await fetch('https://api.pindo.io/v1/sms/', {
        method: 'POST',
        headers: { Authorization: `Bearer ${c.PINDO_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: '+' + to, text: body, sender: c.SMS_SENDER_ID }),
      });
      if (!r.ok) return { ok: false, error: `pindo ${r.status}`, permanent: r.status === 400 };
      const j = (await r.json().catch(() => ({}))) as { sms_id?: string | number };
      return { ok: true, providerRef: String(j.sms_id ?? '') };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }
}

/** WhatsApp Business Cloud API. Business-initiated messages use approved templates only (NTF-S04). */
@Injectable()
export class WhatsAppAdapter {
  async sendTemplate(to: string, template: string, params: string[], preview: string): Promise<SendResult> {
    const c = config();
    if (c.WHATSAPP_PROVIDER === 'mock' || !c.WHATSAPP_TOKEN || !c.WHATSAPP_PHONE_NUMBER_ID) {
      capture({ channel: 'whatsapp', to, subject: template, body: preview });
      return { ok: true, providerRef: 'mock' };
    }
    try {
      const r = await fetch(`https://graph.facebook.com/v21.0/${c.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${c.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'template',
          template: {
            name: template,
            language: { code: 'en' },
            components: params.length ? [{ type: 'body', parameters: params.map((p) => ({ type: 'text', text: p })) }] : [],
          },
        }),
      });
      const j = (await r.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message: string; code: number } };
      if (!r.ok) return { ok: false, error: j.error?.message ?? `whatsapp ${r.status}`, permanent: r.status === 400 };
      return { ok: true, providerRef: j.messages?.[0]?.id };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }

  verifySignature(raw: Buffer | undefined, header: string | undefined): boolean {
    const secret = config().WHATSAPP_APP_SECRET;
    if (config().WHATSAPP_PROVIDER === 'mock') return true;
    if (!secret || !raw || !header) return false;
    const expected = 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex');
    return safeEqual(expected, header);
  }
}
