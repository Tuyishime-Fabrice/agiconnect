# Image shot list (premium redesign)

All people in these images are **AI-generated illustrations**. Never give them names or job titles, and never present them as members, staff, mentors, reviewers or partners. Alt text starts with "Illustrative photo".

Tool: Canva AI image generation (through the Canva connector), then Canva background removal for cut-outs. Processing: `python3 tools/images/process.py <folder>` writes AVIF and WebP at several widths into `apps/web/public/img/`. The full-size sources are not committed.

## Look

- Realistic photography of Rwandan and other African professionals in Kigali offices, banks, campuses and co-working spaces.
- Soft, even daylight from the left, warm but neutral grading, sharp focus on the face.
- Cut-outs: full canvas 1320 x 1760 (3:4), the person framed from the head to the upper thighs, feet out of frame, same scale and position in every pose so they line up when cross-faded.
- Supporting photos: 1600 x 1200, toned as a forest duotone by the script (deep forest to warm cream). Re-graded for the Forest and Terracotta palette with `tools/images/regrade.py`.

## Scroll story: one consistent person

One woman, mid thirties, short natural hair, suit (generated navy, re-graded to dark green in December 2026), white open-collar shirt. The first image was used as the reference for every later pose (`imageReferences`), so face, hair and clothes match.

| File | Pose | Prop | Used for | Alt text (in `i18n/en/public.ts`) |
|---|---|---|---|---|
| `story/pose-0` | Standing, arms crossed, smiling at the camera | None | Hero | heroAlt |
| `story/pose-1` | Smiling down at her phone | Phone | Panel 1, verified opportunities | story[0].alt |
| `story/pose-2` | Conference badge, open hand as if asking a question | Badge, notebook | Panel 2, practical events | story[1].alt |
| `story/pose-3` | Typing on an open laptop held on one arm | Laptop | Panel 3, learning Circles | story[2].alt |
| `story/pose-4` | Shaking hands with a male colleague in a grey suit | Colleague | Panel 4, introductions | story[3].alt |
| `story/pose-5` | Holding a framed certificate (blank, no text) | Certificate | Panel 5, certificates and CPD | story[4].alt |

## Closing

| File | Description | Alt text |
|---|---|---|
| `closing` | A smiling young man in a teal polo shirt, pointing towards the Join free button on his right | closingAlt |

## Pillars (forest duotone)

| File | Scene |
|---|---|
| `pillars/finance-banking` | A woman with braids studying figures on a monitor in an open-plan office, hills through the window |
| `pillars/data-science-ai` | A man and a woman discussing work at a laptop in a bright co-working space |
| `pillars/entrepreneurship-innovation` | Three young people talking through an idea around a table with notebooks |
| `pillars/leadership-professional-excellence` | An older woman leading a meeting around a boardroom table, Kigali hillside through the window (all people African; the first version was replaced because it was not) |
| `pillars/opportunities` | A woman in a denim shirt working on a laptop in a library or campus study space |
| `pillars/knowledge-research` | An older man with glasses reading a printed report among books |

## Quality checks done on every image

- Hands: five fingers, natural grip on phone, laptop, certificate and handshake.
- Faces and teeth: natural, no warping. Eyes aligned.
- Text: no garbled lettering. The certificate is blank on purpose; badges carry no readable text.
- People: African, matching the brief. One image (leadership) was regenerated because it showed non-African people and a generic skyline.

## Still to do before launch

- Replace or confirm these illustrations with real photography of AGI Community events if the founder prefers (`[FOUNDER TO CONFIRM]`, listed in `docs/DECISIONS-OPEN.md`).
