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

- Display: **Unbounded** (heavy, extra wide) for headings only, through the `.display` class and `font-display`. Body: **Montserrat**. Both are self-hosted variable `woff2` files in `apps/web/src/fonts/` (latin subset, about 50 KB and 38 KB, SIL Open Font License, licence files beside them), loaded with `next/font/local` and `font-display: swap`, so text shows at once in the fallback font. Nothing is fetched from a font CDN, so `font-src 'self'` stays as strict as before.
- Scale: 14, 16 (body), 18, 20, 24, 30 px for interface text; display headings use `clamp()` sizes. Body line height 1.5.
- Prices and tables use tabular figures (`tabular-nums`). Money is shown as whole RWF with comma grouping, for example "RWF 15,000", through `formatRwf` in `@agi/shared`.

## Look and shapes (premium redesign, 2026)

| Element | Token or class | Notes |
|---|---|---|
| Dark sections | `bg-ink` (`#0B111F`), `.dark-section`, `.glow` | Near-black navy; `.glow` adds soft gold light behind content |
| Light sections | `bg-paper` (`#F6F3EC`) | Warm off-white |
| Brand navy | `navy-500` (`#16213E`) | Cards and the active row on dark sections |
| Gold | `gold-500` (`#E8A317`) | Fills, highlights, buttons. Text on gold is always `navy-900`. **Never gold text on white.** |
| Pillar accents | `blue-500`, `teal-500`, `green-500` | Small accents only (`pillarAccent` in `components/brand.tsx`) |
| Highlighted words | `.hl` | Gold block behind key words in headings (`DisplayHeading`) |
| Buttons | `.btn-pill` plus `.btn-gold`, `.btn-navy`, `.btn-outline-navy`, `.btn-outline-light` | 44 px minimum height |
| Curved edges | `.curve-b`, `.curve-t`, `.curve`; radii `--radius-section` (40 px) and `--radius-section-lg` (72 px) | Big curves where sections meet |
| Cards | `--radius-card` (24 px), `.lift` for hover and press | |
| Arch | `.arch` | Behind cut-out portraits |
| Accents | `Star`, `Asterisk` in `components/brand.tsx` | Decorative, hidden from screen readers |
| Images | `Picture` in `components/brand.tsx` | AVIF and WebP at several widths, lazy unless `priority` |

## Motion

- GSAP 3 with ScrollTrigger and SplitText, loaded by `components/motion.tsx` with a dynamic import after the browser is idle. It is not part of any route's first-load JavaScript, and it is never loaded in Lite mode or when the reader asks for reduced motion.
- Markup opts in with data attributes: `data-reveal="lines"` (headings rise line by line), `data-stagger` (children arrive in turn), `data-unmask` (image revealed with `clip-path`), `data-count` (a number counts up once). Anything already on screen when the script starts is left alone, so nothing jumps.
- Only `transform`, `opacity` and `clip-path` are animated. Scroll never hijacks: timelines are tied to the scroll position (`scrub`), so they run forwards and backwards with the reader.
- Home page scroll story (`components/home/hero-story.tsx`): without script it is a plain hero followed by a list of panels. With motion allowed, `.is-live` makes the stage sticky; on wide screens the portrait glides left while panels arrive on the right, with a gold progress line; on phones a smaller portrait stays at the top and panels arrive underneath.
- Inner pages get one entrance and light reveals. Forms, checkout, sign-in and legal pages stay calm.

## Components

Shared components are in `apps/web/src/components/` (`ui.tsx` for buttons, fields, badges, cards and empty states; `admin/kit.tsx` for admin tables, forms and actions). Each has default, hover, focus, disabled, loading and error states; `/admin/design` shows them.

Page frames (premium redesign):

- `page-hero.tsx`: `PageHero` is the full-width curved hero of public list pages. It takes an eyebrow, a title with one highlighted word, an intro, actions and an `aside` for the page's own visual, so pages share a frame but not a layout. Tones: `dark`, `light`, `gold`. Set `asideOnPhones={false}` when the aside is decoration that would only push content down on a phone. `PanelHero` is the contained dark band used at the top of member pages.
- `auth-card.tsx`: sign in, join and password pages. A calm split card: the form on the right, a dark brand panel on the left from 1024 px only.
- `state-screen.tsx`: 404, error and offline screens, with suggested links. `app/loading.tsx` is the loading skeleton.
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

The proposed logo (decision A-18, `[FOUNDER TO CONFIRM]`) is in `docs/design/logo/`: an arched "A" whose crossbar is a gold chevron pointing up. The arch matches the arches used across the site; the chevron carries the rising line of the founder's original logo (`docs/reference/brand/agi-logo.png`, kept unchanged).

| File | Use |
|---|---|
| `agi-mark.svg`, `agi-mark-1024.png` | The mark on its navy tile: website (`Mark` in `components/icons.tsx`), favicon (`public/mark.svg`), app icons, social avatars |
| `agi-mark-navy.svg` | The mark without a tile, on white or paper |
| `agi-mark-white.svg` | The mark without a tile, on navy or near-black |
| `agi-mark-mono.svg` | One colour, for stamps, embossing and single-colour print |
| `agi-logo-horizontal(-dark).png`, `agi-logo-stacked(-dark).png` | Mark with "AGI Community" in Unbounded and the tagline in Montserrat |

App icons in `apps/web/public/` (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) are exported from the same shapes.

- **Construction**: a 3 by 3 grid of 40 unit modules. The arch is a half circle of radius 60 with a counter of radius 20; the chevron is 20 units thick.
- **Clear space**: at least one module (a third of the mark's width) on every side.
- **Minimum size**: 16 px for the tiled mark; 24 px for the mark without a tile; the full logo 32 px high on screen, 12 mm in print.
- **Colours**: navy `#16213E`, gold `#E8A317`, white. On gold, use the tiled mark or the navy mark.
- **Do**: use the supplied files as they are; keep the proportions.
- **Do not**: stretch, recolour, add shadows or effects, place it on busy photos, or rebuild it from text.
- **Photography**: real Rwandan and African professionals and events, with written consent. No images of identifiable people without permission.
