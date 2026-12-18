// AGI Community mark: a forest circle with three green bars (white outline) and a terracotta growth line ending in a dot.
// Redrawn from the founder's original logo (docs/reference/brand/agi-logo.png) in the Forest and Terracotta palette.
// Used by tools/logo/render.mjs; keep in step with Mark in apps/web/src/components/icons.tsx.
export const C = { forest: '#0F2E25', green: '#1E7F5C', terracotta: '#E8704A', white: '#FFFFFF', cream: '#FAF6F0' };

/** The mark's inner shapes on a 168 x 168 grid. `bg` is the circle colour. */
export function markShapes(bg = C.forest) {
  return [
    `<circle cx="84" cy="84" r="80" fill="${bg}"/>`,
    `<g fill="${C.green}" stroke="${C.white}" stroke-width="3.5" stroke-linejoin="round">`,
    `<rect x="42" y="96" width="22" height="40" rx="1.5"/>`,
    `<rect x="72" y="74" width="22" height="62" rx="1.5"/>`,
    `<rect x="102" y="50" width="22" height="86" rx="1.5"/>`,
    `</g>`,
    `<path d="M38 98 L70 76 L98 62 L126 28" fill="none" stroke="${C.terracotta}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<circle cx="127" cy="27" r="9" fill="${C.terracotta}"/>`,
  ].join('');
}

export const markSvg = (size = 168) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 168 168" width="${size}" height="${size}" role="img" aria-label="AGI Community">${markShapes()}</svg>`;
