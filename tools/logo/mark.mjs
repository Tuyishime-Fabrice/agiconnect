// AGI Community mark: a stepped "A" (three steps climbing to a peak) with a dot rising beside it.
// Traced from the founder's logo sheet (docs/reference/brand/agi-logo-2026-12.jpg) on a 178 unit grid.
// Used by tools/logo/render.mjs and og.mjs; keep in step with Mark in apps/web/src/components/icons.tsx.
export const C = { forest: '#0F2E25', green: '#1E7F5C', terracotta: '#E8704A', white: '#FFFFFF', cream: '#FAF6F0' };

/** The "A": steps on the left, the peak, and the gap between its legs. */
export const A_PATH = 'M99 0L177.5 178H130.5L109.5 124L88.5 178H0V130H34V85H69V40Z';
export const DOT = { cx: 28.5, cy: 33, r: 20 };

/** The mark's shapes on its 178 x 178 grid: `shape` is the "A", `dot` the circle. */
export const markShapes = (shape = C.forest, dot = C.terracotta) =>
  `<path d="${A_PATH}" fill="${shape}"/><circle cx="${DOT.cx}" cy="${DOT.cy}" r="${DOT.r}" fill="${dot}"/>`;

export const markSvg = (size = 178, shape, dot) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 178 178" width="${size}" height="${size}" role="img" aria-label="AGI Community">${markShapes(shape, dot)}</svg>`;

/** The app icon: the mark centred on a rounded square, 55.6% of its width (as on the logo sheet). */
export const iconSvg = ({ bg = C.forest, shape = C.cream, dot = C.terracotta, radius = 70, size } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320"${size ? ` width="${size}" height="${size}"` : ''} role="img" aria-label="AGI Community"><rect width="320" height="320" rx="${radius}" fill="${bg}"/><g transform="translate(71 71)">${markShapes(shape, dot)}</g></svg>`;
