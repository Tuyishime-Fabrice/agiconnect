import type { SVGProps } from 'react';

// A small inline icon set (no icon font or library download, to protect the data budget).
const paths: Record<string, string> = {
  chat: 'M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5z',
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9.5h5v-6h3v6h5V10',
  briefcase: 'M4 8h16v11H4zM9 8V5.5h6V8M4 13h16',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3.5v4M16 3.5v4',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c2 .7 3.2 2.5 3.5 5.2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  play: 'M8 5.5v13l10.5-6.5z',
  video: 'M3.5 6.5h12v11h-12zM15.5 10.5l5-3v9l-5-3',
  text: 'M6 3.5h8.5L19 8v12.5H6zM14 3.5V8h5M9 12.5h7M9 16h7',
  list: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.5M4.5 12h.5M4.5 17.5h.5',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  done: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l3 3 5-6',
  ring: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  shield: 'M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z M8.5 12l2.5 2.5 4.5-5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  bookmark: 'M6.5 3.5h11v17L12 16.5l-5.5 4z',
  flag: 'M5 21V4M5 4.5h11l-2 4 2 4H5',
  search: 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.5 15.5 21 21',
  phone: 'M7.5 3h9v18h-9zM11 18h2',
  download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  chevron: 'M9 5l7 7-7 7',
  menu: 'M4 7h16M4 12h16M4 17h16',
  x: 'M6 6l12 12M18 6 6 18',
  book: 'M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0zM12 5.5V19',
  circle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7.4 7.4 0 0 1-2 1.2L14.8 21h-4l-.3-2.4a7.4 7.4 0 0 1-2-1.2l-1.9.7-2-3.4 1.6-1.2a7.6 7.6 0 0 1 0-3L4.6 9.3l2-3.4 1.9.7a7.4 7.4 0 0 1 2-1.2L10.8 3h4l.3 2.4a7.4 7.4 0 0 1 2 1.2l1.9-.7 2 3.4-1.6 1.2a7.6 7.6 0 0 1 0 3z',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  chart: 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.5',
  alert: 'M12 4 2.5 20h19zM12 10v4.5M12 17.5v.5',
  plus: 'M12 5v14M5 12h14',
  question: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.4M12 16.8v.4',
  // Pillar icons
  landmark: 'M3 9.5 12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18',
  cpu: 'M7 7h10v10H7zM10 10h4v4h-4zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  rocket: 'M12 15c3.5-2 6-6 6-11-5 0-9 2.5-11 6l5 5zM7 10l-3 1 2 3M14 17l-1 3-3-2M9 15l-3 3',
  leaf: 'M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20z',
  scale: 'M12 4v16M6 20h12M4 8h16M7 8l-3 6h6zM17 8l-3 6h6z',
  'book-open': 'M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0zM12 5.5V19',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
  graduation: 'M2.5 9 12 4.5 21.5 9 12 13.5zM6.5 11v4.5c3 2 8 2 11 0V11M21.5 9v5',
};

/** `path` draws an icon that only one screen uses, so it stays out of the set every page downloads. */
export function Icon({ name, path, size = 20, ...rest }: { name: string; path?: string; size?: number } & SVGProps<SVGSVGElement>) {
  const d = path ?? paths[name] ?? paths.circle;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      <path d={d} />
    </svg>
  );
}

/**
 * The AGI Community mark: a stepped "A" climbing to a peak, with a dot rising beside it. Traced from the
 * founder's logo sheet (docs/reference/brand/agi-logo-2026-12.jpg); source and renderer in tools/logo/,
 * files in docs/design/logo/ (earlier marks are kept in docs/design/logo/archive/).
 * `tone` follows the surface: "dark" (cream on forest or photos), "light" (forest on white or cream),
 * "terracotta" (forest with a cream dot, for the terracotta footer).
 */
const MARK_TONES = {
  dark: ['var(--color-paper)', 'var(--color-terracotta-500)'],
  light: ['var(--color-forest-500)', 'var(--color-terracotta-500)'],
  terracotta: ['var(--color-forest-500)', 'var(--color-paper)'],
} as const;
export function Mark({ size = 36, tone = 'dark' }: { size?: number; tone?: keyof typeof MARK_TONES }) {
  const [shape, dot] = MARK_TONES[tone];
  return (
    <svg width={size} height={size} viewBox="0 0 178 178" aria-hidden="true" className="keep shrink-0">
      <path d="M99 0L177.5 178H130.5L109.5 124L88.5 178H0V130H34V85H69V40Z" fill={shape} />
      <circle cx="28.5" cy="33" r="20" fill={dot} />
    </svg>
  );
}
