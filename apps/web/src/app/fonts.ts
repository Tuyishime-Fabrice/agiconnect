import localFont from 'next/font/local';

/**
 * Self-hosted fonts (SIL Open Font License, see src/fonts). Variable fonts, Latin subset only, so one small file each.
 * Unbounded: heavy, extra-wide display type for headings. Montserrat: body text.
 */
export const display = localFont({
  src: '../fonts/unbounded-latin-wght-normal.woff2',
  weight: '200 900',
  display: 'swap',
  variable: '--font-unbounded',
  fallback: ['Arial Black', 'system-ui', 'sans-serif'],
});

export const body = localFont({
  src: '../fonts/montserrat-latin-wght-normal.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-montserrat',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
});
