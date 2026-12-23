'use client';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { youtubeId } from '@agi/shared/dist/utils';
import { builder as b } from '@/i18n/en/learn-builder';
import { Icon } from '@/components/icons';
import { cx } from '@/components/ui';

/** The tags the API keeps (sanitize-html on save), less tables and images, which the builder does not make. */
const KEEP = new Set(['P', 'H2', 'H3', 'STRONG', 'EM', 'UL', 'OL', 'LI', 'A', 'BLOCKQUOTE', 'BR']);
const RENAME: Record<string, string> = { B: 'STRONG', I: 'EM', H1: 'H2', H4: 'H3', H5: 'H3', H6: 'H3', DIV: 'P' };
const DROP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'IFRAME', 'OBJECT', 'META', 'LINK', 'TITLE', 'svg', 'SVG', 'IMG', 'VIDEO', 'AUDIO']);

/** Cleans pasted HTML down to the tags lessons use, so text copied from Word or a web page stays tidy. */
export function cleanPaste(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const out = document.createElement('div');
  const walk = (from: Node, to: Node) => {
    from.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) return void to.appendChild(document.createTextNode(n.textContent ?? ''));
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      const el = n as Element;
      if (DROP.has(el.tagName)) return;
      const tag = RENAME[el.tagName] ?? el.tagName;
      if (!KEEP.has(tag)) return walk(el, to);
      const copy = document.createElement(tag);
      if (tag === 'A') {
        const href = el.getAttribute('href') ?? '';
        if (!/^(https:|mailto:|tel:)/i.test(href)) return walk(el, to);
        copy.setAttribute('href', href);
      }
      walk(el, copy);
      to.appendChild(copy);
    });
  };
  walk(doc.body, out);
  return out.innerHTML;
}

type Cmd = { key: string; label: string; icon: string; run: () => void; active?: () => boolean };

/**
 * A small rich text editor for lessons: headings, bold, italic, lists, quotes and links. It writes the same HTML the
 * API keeps, shows it with the learner's lesson styles, and cleans pasted text. Built on the browser's own editing,
 * so it adds no library download.
 */
export function RichText({ label, value, onChange, max = 50_000, hint, onYoutube, minRows = 8 }: { label: string; value: string; onChange: (html: string) => void; max?: number; hint?: ReactNode; onYoutube?: (url: string) => void; minRows?: number }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(null);
  const range = useRef<Range | null>(null);
  const [, force] = useState(0);
  const [linking, setLinking] = useState(false);
  const [href, setHref] = useState('https://');
  const [linkErr, setLinkErr] = useState(false);
  const [yt, setYt] = useState<string | null>(null);

  // Only write into the editor when the value changes from outside (another lesson opened), never while typing.
  useEffect(() => {
    if (ref.current && value !== last.current) {
      ref.current.innerHTML = value || '<p><br></p>';
      last.current = value;
    }
  }, [value]);

  useEffect(() => {
    const update = () => {
      if (ref.current?.contains(document.getSelection()?.anchorNode ?? null)) force((n) => n + 1);
    };
    document.addEventListener('selectionchange', update);
    return () => document.removeEventListener('selectionchange', update);
  }, []);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    let html = el.innerHTML.replace(/<p><br><\/p>$/, '').trim();
    if (html === '<br>' || !el.textContent?.trim()) html = '';
    last.current = html;
    onChange(html);
  };
  const exec = (cmd: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    emit();
  };
  const block = () => {
    let n: Node | null = document.getSelection()?.anchorNode ?? null;
    while (n && n !== ref.current) {
      if (n.nodeType === 1 && /^(H2|H3|BLOCKQUOTE|P|LI)$/.test((n as Element).tagName)) return (n as Element).tagName;
      n = n.parentNode;
    }
    return '';
  };
  const inside = () => !!ref.current?.contains(document.getSelection()?.anchorNode ?? null);
  const state = (c: string) => inside() && document.queryCommandState(c);
  const toggleBlock = (tag: string) => exec('formatBlock', block() === tag ? 'P' : tag);

  const cmds: Cmd[] = [
    { key: 'h2', label: b.rt.h2, icon: 'M5 5v14M13 5v14M5 12h8M17 10l2.5-1.5V19', run: () => toggleBlock('H2'), active: () => inside() && block() === 'H2' },
    { key: 'h3', label: b.rt.h3, icon: 'M5 7v10M12 7v10M5 12h7M16 9.5c.5-1 1.5-1.5 2.5-1.5 1.4 0 2.5 1 2.5 2.2 0 2.3-5 3.3-5 6.8h5', run: () => toggleBlock('H3'), active: () => inside() && block() === 'H3' },
    { key: 'bold', label: b.rt.bold, icon: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z', run: () => exec('bold'), active: () => state('bold') },
    { key: 'italic', label: b.rt.italic, icon: 'M10 5h8M6 19h8M14 5l-4 14', run: () => exec('italic'), active: () => state('italic') },
    { key: 'ul', label: b.rt.ul, icon: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.5M4.5 12h.5M4.5 17.5h.5', run: () => exec('insertUnorderedList'), active: () => state('insertUnorderedList') },
    { key: 'ol', label: b.rt.ol, icon: 'M10 6.5h10M10 12h10M10 17.5h10M4 5l1.5-1v5M4 14.5c.3-.6.9-1 1.6-1 .8 0 1.4.6 1.4 1.2 0 1-3 1.8-3 3.3h3', run: () => exec('insertOrderedList'), active: () => state('insertOrderedList') },
    { key: 'quote', label: b.rt.quote, icon: 'M5 18c3-1 4-3.5 4-7V7H5v4h4M15 18c3-1 4-3.5 4-7V7h-4v4h4', run: () => toggleBlock('BLOCKQUOTE'), active: () => inside() && block() === 'BLOCKQUOTE' },
    {
      key: 'link',
      label: b.rt.link,
      icon: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
      run: () => {
        const sel = document.getSelection();
        range.current = sel && sel.rangeCount && inside() ? sel.getRangeAt(0).cloneRange() : null;
        setHref('https://');
        setLinkErr(false);
        setLinking(true);
      },
    },
    { key: 'clear', label: b.rt.clear, icon: 'M6 6l12 12M18 6 6 18', run: () => { exec('removeFormat'); exec('formatBlock', 'P'); } },
  ];

  const addLink = () => {
    if (!/^https:\/\/[^\s]+\.[^\s]+/.test(href.trim())) return setLinkErr(true);
    ref.current?.focus();
    const sel = document.getSelection();
    if (range.current && sel) {
      sel.removeAllRanges();
      sel.addRange(range.current);
    }
    if (sel && sel.isCollapsed) document.execCommand('insertHTML', false, `<a href="${href.trim().replace(/"/g, '&quot;')}">${href.trim().replace(/</g, '&lt;')}</a>`);
    else document.execCommand('createLink', false, href.trim());
    setLinking(false);
    emit();
  };

  const length = value.length;
  return (
    <div className="mb-4">
      <p id={`${id}-label`} className="mb-1 block text-sm font-semibold">
        {label}
      </p>
      {hint && (
        <p id={`${id}-hint`} className="mb-1 text-sm text-sage-500">
          {hint}
        </p>
      )}
      <div className="overflow-hidden rounded-2xl border border-forest-200 bg-white focus-within:border-green-500">
        <div role="toolbar" aria-label={b.rt.toolbar} aria-controls={`${id}-editor`} className="flex flex-wrap gap-0.5 border-b border-forest-100 bg-paper/70 p-1.5">
          {cmds.map((c) => {
            const on = c.active?.() ?? false;
            return (
              <button
                key={c.key}
                type="button"
                title={c.label}
                aria-label={c.label}
                aria-pressed={c.active ? on : undefined}
                // Keep the text selected while the button is pressed.
                onMouseDown={(e) => e.preventDefault()}
                onClick={c.run}
                className={cx('grid size-10 place-items-center rounded-xl text-forest-700 transition-colors hover:bg-white', on && 'bg-forest-500 text-white hover:bg-forest-600')}
              >
                <Icon name={c.key} path={c.icon} size={18} />
              </button>
            );
          })}
        </div>
        {linking && (
          <div className="flex flex-wrap items-end gap-2 border-b border-forest-100 bg-paper/40 p-2">
            <label className="min-w-0 flex-1 text-sm font-semibold">
              {b.rt.linkPrompt}
              <input
                autoFocus
                type="url"
                value={href}
                onChange={(e) => setHref(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); addLink(); }
                  if (e.key === 'Escape') { setLinking(false); ref.current?.focus(); }
                }}
                aria-invalid={linkErr || undefined}
                className="mt-1 block min-h-11 w-full rounded-xl border border-forest-200 px-3 font-normal"
              />
              {linkErr && <span className="mt-1 block text-sm text-red-700">{b.rt.linkBad}</span>}
            </label>
            <button type="button" onClick={addLink} className="min-h-11 rounded-full bg-forest-500 px-4 font-bold text-white">
              {b.rt.link}
            </button>
            <button type="button" onClick={() => { setLinking(false); ref.current?.focus(); }} className="min-h-11 rounded-full px-3 font-semibold text-forest-600">
              {b.close}
            </button>
          </div>
        )}
        <div
          id={`${id}-editor`}
          ref={ref}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={`${id}-label`}
          aria-describedby={hint ? `${id}-hint` : undefined}
          contentEditable
          suppressContentEditableWarning
          tabIndex={0}
          spellCheck
          onFocus={() => document.execCommand('defaultParagraphSeparator', false, 'p')}
          onInput={emit}
          onBlur={emit}
          onPaste={(e) => {
            const text = e.clipboardData.getData('text/plain').trim();
            if (onYoutube && youtubeId(text) && /^https?:\/\//.test(text)) setYt(text);
            const html = e.clipboardData.getData('text/html');
            e.preventDefault();
            if (html) document.execCommand('insertHTML', false, cleanPaste(html));
            else document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
            emit();
          }}
          style={{ minHeight: `${minRows * 1.7}rem` }}
          className="lesson-text max-h-[70vh] overflow-y-auto px-4 py-3 text-forest-900 outline-none [&_a]:text-green-700 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-terracotta-300 [&_blockquote]:pl-4 [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc"
        />
      </div>
      <p className={cx('mt-1 text-xs', length > max ? 'font-semibold text-red-700' : 'text-sage-600')} aria-live="polite">
        {length > max ? b.rt.tooLong : length > max * 0.8 ? b.rt.count(length, max) : ''}
      </p>
      {yt && onYoutube && (
        <div className="mt-1 flex flex-wrap items-center gap-2 rounded-2xl bg-terracotta-50 p-3 text-sm" role="status">
          <span>{b.rt.youtubeFound}</span>
          <button type="button" className="font-bold text-forest-700 underline" onClick={() => { onYoutube(yt); setYt(null); }}>
            {b.rt.youtubeMake}
          </button>
          <button type="button" className="ml-auto text-sage-600 underline" onClick={() => setYt(null)}>
            {b.close}
          </button>
        </div>
      )}
    </div>
  );
}
