/**
 * Brand colours (Forest and Terracotta) for places outside the web stylesheet: certificates, receipts, emails,
 * the browser theme colour and app icons. The full scales live in apps/web/src/design/tokens.json.
 * Rules: text on terracotta is always forest; terracotta-coloured text on white or cream uses terracottaDark.
 */
export const BRAND = {
  forest: '#0F2E25',
  green: '#1E7F5C',
  greenDark: '#1A6E50',
  terracotta: '#E8704A',
  terracottaDark: '#B0452A',
  cream: '#FAF6F0',
  white: '#FFFFFF',
  muted: '#4A5F57',
  line: '#E4E9E7',
  error: '#B91C1C',
} as const;
