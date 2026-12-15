# Design system

The design system lives in code. This page explains where each part is and the rules for using it. The living style guide is at `/admin/design` (staff only).

## Tokens

- Source of truth: `apps/web/src/design/tokens.json`. Slides, certificates and social graphics should reuse these values.
- Tailwind theme: `apps/web/src/app/globals.css` (`@theme` block) maps the same values to classes such as `bg-navy-500` and `text-blue-600`.
- Ramps 50 to 900 for navy, blue, teal, green, gold, slate and terracotta. The 500 step is the colour sampled from the logo (build prompt Part 4.2). `tokens.json` lists the contrast of every step on white.

## Colour rules

| Use | Token | Why |
|---|---|---|
| Body and heading text | `navy-500` | 15.9:1 on white |
| Secondary text | `slate-500` | 7.5:1 |
| Links, primary buttons, focus rings | `blue-500` (`blue-600` on hover) | 5.3:1 |
| Success, verified | `green-500` or darker | 4.9:1 |
| Warnings and errors as text | `terracotta-600` or darker | 500 is 4.4:1, below AA for small text |
| Gold | Icons and highlights **on navy only**, or `gold-800` and darker as text on light backgrounds | `gold-500` is 2.2:1 on white |

Every pillar has one colour **and** an icon, so colour is never the only signal.

## Type

- System font stack, no web font download (protects the first-load budget).
- Scale: 14, 16 (body), 18, 20, 24, 30 px. Body line height 1.5.
- Prices and tables use tabular figures (`tabular-nums`). Money is shown as whole RWF with comma grouping, for example "RWF 15,000", through `formatRwf` in `@agi/shared`.

## Components

Shared components are in `apps/web/src/components/` (`ui.tsx` for buttons, fields, badges, cards and empty states; `admin/kit.tsx` for admin tables, forms and actions). Each has default, hover, focus, disabled, loading and error states; `/admin/design` shows them.

## Accessibility and performance rules

- WCAG 2.1 AA. Touch targets at least 44 by 44 px. Visible focus. A label on every input.
- Respect `prefers-reduced-motion`.
- Links inside running text are underlined (colour alone is not enough). Description lists (`dl`) hold only `dt` and `dd` pairs, optionally wrapped in a `div`; a visually hidden `dt` is fine when an icon carries the meaning. A progress bar is named with `aria-labelledby`. Admin tables sit in a named, focusable region so they can be scrolled sideways with the keyboard.
- Every screen is scanned with axe-core for WCAG 2.1 A and AA at 360 px in CI (`packages/e2e/tests/accessibility.spec.ts`). A new page is added to that list when it is built. The scan does not replace keyboard and screen reader checks by a person.
- First-load JavaScript under 170 KB gzip per route, checked in CI (`scripts/check-bundle.mjs`).
- Design and test at 360 px first, then 1280 px.

## Brand usage

The AGI logo is `apps/web/public/agi-logo.png` (source: `docs/reference/brand/agi-logo.png`).

- **Clear space**: keep space around the logo at least the height of the "A" in AGI on every side.
- **Minimum size**: 32 px high on screen; 12 mm in print.
- **Backgrounds**: on white or `surface-subtle`; on navy use the light version `[FOUNDER TO CONFIRM]` (no light version has been supplied yet).
- **Do**: use the supplied file as it is; keep the proportions.
- **Do not**: stretch, recolour, add shadows or effects, place it on busy photos, or rebuild it from text.
- **Photography**: real Rwandan and African professionals and events, with written consent. No images of identifiable people without permission.
