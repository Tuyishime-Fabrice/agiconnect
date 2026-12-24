# Design system

The design system lives in code. This page explains where each part is and the rules for using it. The living style guide is at `/admin/design` (staff only).

## Tokens

- Source of truth: `apps/web/src/design/tokens.json`. Slides, certificates and social graphics should reuse these values. The handful of brand colours that the API also needs (PDF receipts, certificates) are in `packages/shared/src/brand.ts` (`BRAND`).
- Tailwind theme: `apps/web/src/app/globals.css` (`@theme` block) maps the same values to classes such as `bg-forest-500` and `text-green-600`.
- Ramps 50 to 900 for forest, green, terracotta, sage (neutrals) and red (errors only). `tokens.json` lists the contrast of every step on white.
- Palette: Forest and Terracotta (session user, 2026-12-18, decision A-20). No navy, blue, yellow, gold or amber remains anywhere.

## Colour rules

Proportions: roughly 60% cream and white, 30% forest and green, 10% terracotta.

| Use | Token | Contrast |
|---|---|---|
| Headings, main text, dark sections | Forest `forest-500` (`#0F2E25`) | 13.6:1 on cream |
| Main buttons on light backgrounds (white text) | Green `green-500` (`#1E7F5C`), hover `green-600` | White on green 4.95:1 |
| Links on white | `green-500` | 4.9:1 on white |
| Links on cream, link hover | `green-600` (`#1A6E50`) | 5.75:1 on cream |
| Buttons on dark sections, highlighted words, progress line, stars, footer | Terracotta `terracotta-500` (`#E8704A`). **Text on terracotta is always forest, never white** | Forest on terracotta 4.76:1 |
| Terracotta-coloured text on white or cream | `terracotta-700` (`#B0452A`) | 5.2:1 on cream |
| Page backgrounds | Cream `#FAF6F0` (`bg-paper`) and white | |
| Secondary text on cream or white | `sage-500` (`#4A5F57`); never `sage-400` for text | 6.4:1 on cream |
| Errors | `red-700` (`#B91C1C`), always with an icon and a message. On terracotta, the message sits on a white chip | 6.5:1 on white |

Every pillar has one colour **and** an icon, so colour is never the only signal.

## Type

- Display: **Unbounded** (heavy, extra wide) for headings only, through the `.display` class and `font-display`. Body: **Montserrat**. Both are self-hosted variable `woff2` files in `apps/web/src/fonts/` (latin subset, about 50 KB and 38 KB, SIL Open Font License, licence files beside them), loaded with `next/font/local` and `font-display: swap`, so text shows at once in the fallback font. Nothing is fetched from a font CDN, so `font-src 'self'` stays as strict as before.
- Scale: 14, 16 (body), 18, 20, 24, 30 px for interface text; display headings use `clamp()` sizes. Body line height 1.5.
- Prices and tables use tabular figures (`tabular-nums`). Money is shown as whole RWF with comma grouping, for example "RWF 15,000", through `formatRwf` in `@agi/shared`.

## Look and shapes (premium redesign, 2026; Forest and Terracotta, 2026-12)

| Element | Token or class | Notes |
|---|---|---|
| Dark sections | `bg-ink` (forest `#0F2E25`), `.dark-section`, `.glow` | `.glow` adds soft terracotta light behind content |
| Light sections | `bg-paper` (cream `#FAF6F0`) | |
| Pillar accents | `pillarAccent` in `components/brand.tsx` (green, forest, dark terracotta, sage) | Small accents only, always with the pillar icon |
| Highlighted words | `.hl` | Terracotta block with forest text behind key words in headings (`DisplayHeading`) |
| Buttons | `.btn-pill` plus `.btn-primary`, `.btn-forest`, `.btn-outline-forest`, `.btn-outline-light` | `.btn-primary` is green with white text, and turns terracotta with forest text inside `.dark-section` (`.on-light` keeps it green, `.on-dark` makes it terracotta anywhere). 44 px minimum height |
| Curved edges | `.curve-b`, `.curve-t`, `.curve`; radii `--radius-section` (40 px) and `--radius-section-lg` (72 px) | Big curves where sections meet |
| Cards | `--radius-card` (24 px), `.lift` for hover and press | |
| Arch | `.arch` | Behind cut-out portraits and team photos |
| Accents | `Star`, `Asterisk` in `components/brand.tsx` | Decorative, hidden from screen readers |
| Images | `Picture` in `components/brand.tsx` | AVIF and WebP at several widths, lazy unless `priority`. Photos were re-graded to the palette with `tools/images/regrade.py` |

## Layout: one left edge

Every page shares one content edge: the logo, headings, text and cards line up at the same left position on every screen size.

- `.wrap` is the only page container: `max-width: 72rem` plus a side gutter `--gutter` (16 px, 24 px from 640 px, 32 px from 1024 px). The edge sits at 16, 24 and 144 px at 360, 768 and 1440 px wide.
- Full-bleed bands (`.inset-x`, curved hero panels) may run wider, but the content inside them uses `.wrap` again.
- Do not centre a page column with `mx-auto max-w-*`; set `max-w-*` alone so the column starts at the shared edge. Centring is kept only inside a card (for example a payment status) and for the home page hero.

## Motion

- GSAP 3 with ScrollTrigger and SplitText, loaded by `components/motion.tsx` with a dynamic import after the browser is idle. It is not part of any route's first-load JavaScript, and it is never loaded in Lite mode or when the reader asks for reduced motion.
- Markup opts in with data attributes: `data-reveal="lines"` (headings rise line by line), `data-stagger` (children arrive in turn), `data-unmask` (image revealed with `clip-path`), `data-count` (a number counts up once). Anything already on screen when the script starts is left alone, so nothing jumps.
- Only `transform`, `opacity` and `clip-path` are animated. Scroll never hijacks: timelines are tied to the scroll position (`scrub`), so they run forwards and backwards with the reader.
- Home page scroll story (`components/home/hero-story.tsx`): without script it is a plain hero followed by a list of panels. With motion allowed, `.is-live` makes the stage sticky; on wide screens the portrait glides left while panels arrive on the right, with a terracotta progress line; on phones a smaller portrait stays at the top and panels arrive underneath.
- Inner pages get one entrance and light reveals. Forms, checkout, sign-in and legal pages stay calm.

## Components

Shared components are in `apps/web/src/components/` (`ui.tsx` for buttons, fields, badges, cards and empty states; `admin/kit.tsx` for admin tables, forms and actions). Each has default, hover, focus, disabled, loading and error states; `/admin/design` shows them.

Page frames (premium redesign):

- `page-hero.tsx`: `PageHero` is the full-width curved hero of public list pages. It takes an eyebrow, a title with one highlighted word, an intro, actions and an `aside` for the page's own visual, so pages share a frame but not a layout. Tones: `dark`, `light`, `terracotta`. Set `asideOnPhones={false}` when the aside is decoration that would only push content down on a phone. `PanelHero` is the contained dark band used at the top of member pages.
- `auth-card.tsx`: sign in, join and password pages. A calm split card: the form on the right, a dark brand panel on the left from 1024 px only.
- `state-screen.tsx`: 404, error and offline screens, with suggested links. There is deliberately no route-level `loading.tsx`: with Next 15.5 and its bundled React, a page-wide Suspense boundary made `router.refresh()` (and a same-page `router.replace`) hang for good on pages whose data streams in, so progress bars, ticks and statuses did not update after an action. While a page loads, the previous page stays on screen; parts that load on the client show their own short "Loading" line.
- Detail pages (events, opportunities, Circles, library, news) use a back link, a plain title block and a sticky side panel for the main action. Forms, checkout, sign in and legal pages have no scroll motion.
- Member pages use a floating dark navigation pill: at the bottom on phones, a left rail from 1024 px. Admin uses a dark rounded sidebar from 1024 px.

## Accessibility and performance rules

- WCAG 2.1 AA. Touch targets at least 44 by 44 px. Visible focus. A label on every input.
- Respect `prefers-reduced-motion`.
- Links inside running text are underlined (colour alone is not enough). Description lists (`dl`) hold only `dt` and `dd` pairs, optionally wrapped in a `div`; a visually hidden `dt` is fine when an icon carries the meaning. A progress bar is named with `aria-labelledby`. Admin tables sit in a named, focusable region so they can be scrolled sideways with the keyboard.
- Every screen is scanned with axe-core for WCAG 2.1 A and AA at 360 px in CI (`packages/e2e/tests/accessibility.spec.ts`). A new page is added to that list when it is built. The scan does not replace keyboard and screen reader checks by a person.
- First-load JavaScript under 170 KB gzip per route, checked in CI (`scripts/check-bundle.mjs`).
- Design and test at 360 px first, then 1280 px.

## Brand usage

The logo (decision A-41, `[FOUNDER TO CONFIRM]`) is in `docs/design/logo/`: a stepped "A" climbing to a peak, with a dot rising beside it. It is traced from the logo sheet supplied on 2026-12-24 (`docs/reference/brand/agi-logo-2026-12.jpg`, kept unchanged). Earlier marks are archived: the circle with bars (A-20) in `docs/design/logo/archive/2026-12-circle-bars/` and the arched "A" (A-18) in `docs/design/logo/archive/2026-12-arched-a/`.

| File | Use |
|---|---|
| `agi-mark.svg`, `agi-mark-1024.png` | The mark on white or cream: forest "A", terracotta dot |
| `agi-mark-on-dark.svg`, `agi-mark-on-dark-1024.png` | The mark on forest or photos: cream "A", terracotta dot |
| `agi-icon-dark.svg`, `agi-icon-dark-1024.png` | App icon, dark: social avatars, favicon (`public/mark.svg`), phone icons |
| `agi-icon-terracotta.svg`, `agi-icon-terracotta-1024.png` | App icon, terracotta: forest "A", cream dot |
| `agi-logo-horizontal(-dark).png`, `agi-logo-stacked(-dark).png` | Mark with "AGI Community" in Unbounded and the tagline in Montserrat |

All files are generated by `node tools/logo/render.mjs` from the shapes in `tools/logo/mark.mjs`; change the shapes there, never by hand. App icons in `apps/web/public/` (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) and the link preview image (`node tools/logo/og.mjs`) come from the same shapes. On the website, `Mark` in `components/icons.tsx` takes a `tone`: `dark` (cream, on forest), `light` (forest, on white or cream) and `terracotta` (forest with a cream dot, on the terracotta footer).

- **Construction**: a 178 unit grid. Three steps 34 or 35 units wide rise to a corner at height 138; the peak is at the top; the legs of the "A" open from a point 54 units above the base. The dot has radius 20, centred 28.5 units from the left and 33 from the top. In the app icon the mark is 55.6% of the icon's width, centred.
- **Clear space**: at least a quarter of the mark's width on every side.
- **Minimum size**: 16 px on screen; the full logo 32 px high on screen, 12 mm in print.
- **Colours**: forest `#0F2E25`, terracotta `#E8704A`, cream `#FAF6F0`. The dot is always terracotta, except on terracotta, where it is cream.
- **Do**: use the supplied files as they are; keep the proportions.
- **Do not**: stretch, recolour, add shadows or effects, place it on busy photos, or rebuild it from text.
