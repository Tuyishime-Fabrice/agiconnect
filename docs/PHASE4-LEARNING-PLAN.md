# Phase 4 plan: courses, quizzes and certificates

Status: **waiting for the founder's choice.** Nothing in this plan has been built yet.

Prices below are public list prices found on 18 December 2026, mostly through third-party pricing pages because several vendors changed prices in 2026. They are in US dollars, before tax, and must be checked on each vendor's own page before anything is bought. Any cost that depends on AGI's own situation is marked `[FOUNDER TO CONFIRM]`.

## 1. What Phase 4 has to deliver

From the Phase 4 brief:

1. Courses made of short lessons.
2. Quizzes with a pass mark.
3. Progress saved for each member, so they can stop and continue later.
4. A certificate when a course is passed, checkable on the existing **Verify** page (`/verify`), with CPD minutes like event certificates.
5. One low-data pilot course.
6. Managed from the existing admin area, with no code changes for new courses.

And the rules that apply to everything on the site:

- Works at 360 px on a slow connection. Lite mode loads no large images and no video.
- Members pay with MTN MoMo or Airtel Money in RWF (mock provider until sandbox keys arrive).
- One account and one sign-in for members.
- Member data handled under Rwanda's data protection law (Law 058/2021), with the export and erasure tools that already exist.

## 2. What AGI Connect already has

These already exist and a course feature can use them directly:

| Already built | How courses would use it |
|---|---|
| Accounts, sign-in, two-factor for staff | Same login for courses |
| Plans and entitlements (Explorer, Member, Professional, Organisation) | Decide which courses each plan can open |
| Mobile money checkout (mock now) | Sell a single course in RWF if wanted |
| Certificates with codes, PDF and the public Verify page | Add a "course" certificate kind |
| CPD minutes and the CPD record on each profile | Add the course's CPD minutes when passed |
| Library (recordings, slides, reports, external course links) | Lessons can link to library items |
| Admin area with forms, audit log and permissions | Course, lesson and quiz editors |
| Lite mode, offline page, 170 KB page budget | Text-first lessons that work on 3G |
| Site search (Phase 3) | Courses join the search |
| Privacy export and erasure | Course progress included |

## 3. The three options

### Option A: build courses inside AGI Connect (recommended)

Add courses to the existing site, the same way webinars, hackathons and stories were added in Phases 2 and 3.

**What members get**

- A Courses page under Learn, with filters by field and level.
- A course page with the outline, how long it takes, what you get (certificate, CPD minutes) and who can take it.
- Short lessons, text first. Images are optional and hidden in Lite mode. A video is optional, never plays by itself, and shows its size before it loads.
- "Mark as done" on each lesson and a progress bar. The member continues where they stopped.
- A quiz at the end of a module or the course: multiple choice, instant feedback, a pass mark set per course, and retakes allowed.
- A certificate issued automatically when every lesson is done and the quiz is passed. It appears under "Your certificates", has a code, and can be checked on Verify. CPD minutes are added to the member's record.

**What staff get** (Admin → Courses, for staff with the library permission `library.manage`)

- Create a course: title, summary, field, level, which plans can open it, price in RWF (0 for free), CPD minutes, pass mark.
- Add and reorder lessons; write each lesson in the same editor used for articles.
- Build the quiz: questions, answers, the right answer and a short explanation.
- See learners: started, finished, passed, quiz scores. Download as CSV.
- Publish, hide or retire a course. Certificates already issued stay valid unless revoked.

**Costs**

| Item | Cost |
|---|---|
| Software licence | None |
| Hosting | No new service. Course text and quiz data are small and live in the existing database |
| Video (optional) | Only if AGI wants hosted video. Example: Bunny Stream charges about $0.01 per GB stored and, per one review, about $0.06 per GB delivered to Africa, with a $1 monthly minimum. 200 learners each watching three 5-minute low-quality videos (about 15 MB each) is about 9 GB, so roughly $1 a month. Linking to YouTube instead is free but uses more data and shows YouTube's adverts and suggestions |
| Build | About 8 to 12 developer days: data and API, learner pages, admin, tests and checks. In this project I build it as part of the session |
| Upkeep | Part of the normal site upkeep; no second system to patch |

**Limits to know**

- No import of ready-made SCORM packages from other providers (can be added later if needed).
- No drag-and-drop page builder; lessons use the article editor.
- Offline use is through the browser (Lite mode and the offline page), not a separate app.

### Option B: connect a hosted course tool

Use a course product such as Thinkific, LearnWorlds, Teachable or TalentLMS, and link to it from AGI Connect.

**Published prices** (billed monthly unless stated; card processing fees of around 2.9% plus a fixed fee are extra on sales)

| Tool | Entry plan | Plan with no sales fee, API or webhooks | Sign-in with AGI's account (SSO) |
|---|---|---|---|
| Thinkific | Basic $54 a month ($40 on annual billing) | Grow $219 a month ($164 annual); API access reported from this level | Only on Thinkific Plus (price on request) |
| LearnWorlds | Starter $29 a month ($24 annual) plus $5 per paid enrolment | Pro Trainer $99 a month | Higher plans (check) |
| Teachable | Starter $29 to $39 a month plus 7.5% of each sale | Builder $69 to $89 a month | Higher plans (check) |
| TalentLMS | Free for up to 5 users and 10 courses | Core about $149 a month ($119 annual), user bands vary by source | Higher plans (check) |

**What it would take to connect**

- Either members create a second account on the course tool, or AGI pays for a plan with single sign-on.
- These tools take payment through card processors such as Stripe and PayPal. I found no built-in MTN MoMo or Airtel Money support, so paid courses would either be card only or be sold on AGI Connect and the access granted by a script.
- Their certificates are their own. To show course certificates on AGI's Verify page and add CPD minutes, AGI Connect would need to read completions through the tool's API or webhooks (Thinkific's documented webhook is per lesson completed), which needs the more expensive plans.
- Member names, emails and progress would also be held by a second company abroad. AGI's privacy notice, a data processing agreement and the cross-border transfer rules in Law 058/2021 would need to cover it `[FOUNDER TO CONFIRM]`.
- Integration build: about 3 to 5 developer days for links, account matching and completion sync, plus ongoing upkeep when the vendor changes its API.

**Year-1 cost:** about $1,000 to $2,600 in plan fees for a plan with API access and no sales fee, before card fees and before any SSO plan.

**Strengths:** polished course builder, ready-made mobile apps on some plans (Thinkific's branded app is an extra $199 a month), fast to start if AGI only needs free courses and accepts a second login.

### Option C: Moodle, the open-source learning platform

**Two ways to run it**

| Way | Cost | Notes |
|---|---|---|
| MoodleCloud (hosted by Moodle) | About $170 to $2,160 a year depending on the plan and user numbers (price tracker, December 2026), invoiced in Australian dollars | No plugins can be installed. Stripe only on the Small plan and above. Custom domain on higher plans |
| Self-hosted Moodle | Free software. A small server such as Hetzner CX23 is about €5.49 to €5.99 a month before tax. Plus backups and an administrator's time | Someone must apply Moodle security updates, upgrades and backups every month `[FOUNDER TO CONFIRM]` who |

**Strengths:** very complete (quizzes, grades, SCORM, forums), widely used by universities in the region, and the Moodle mobile app can download course content for offline use.

**What it would take to connect:** AGI Connect would need to become a sign-in provider for Moodle, or members keep two accounts; completions would be read through Moodle's web services to issue Verify certificates; and Moodle's look would need restyling to match the site. About 5 to 8 developer days, plus a second system to keep secure. RWF mobile money is not supported out of the box.

## 4. Side-by-side

| | A: build in | B: hosted tool | C: Moodle |
|---|---|---|---|
| One login for members | Yes | Only with an SSO plan | Only after building a sign-in link |
| MTN MoMo and Airtel Money | Yes, already built | No | No |
| Certificates on AGI's Verify page with CPD | Yes | Only with API sync | Only with API sync |
| Managed from AGI's admin area | Yes | No, in the tool's own admin | No, in Moodle's admin |
| Low-data, 360 px, Lite mode | Controlled by us | Depends on the tool | Good in the Moodle app, heavy in the browser |
| Member data in one place | Yes | No, also with the vendor | Yes if self-hosted |
| Licence cost, year 1 | $0 | About $1,000 to $2,600 | $0 to $2,160 |
| Extra build | 8 to 12 days | 3 to 5 days, plus upkeep | 5 to 8 days, plus a second system |
| Best if | AGI wants courses to feel part of the community | AGI wants a ready course shop and accepts card payments and a second login | AGI needs SCORM, large cohorts or app-based offline learning |

**Recommendation: Option A.** It meets every point of the brief with no licence fee, keeps one login, mobile money and one Verify page, and keeps member data in one place. Moodle (Option C) is worth revisiting if AGI later runs large cohort programmes with partner universities that already use it.

## 5. Running costs that apply whichever option is chosen

- The live demo runs on Vercel's free Hobby plan, which Vercel limits to non-commercial use. Once AGI sells memberships or courses for real, the Pro plan applies: $20 a month per team member. This is a go-live item, not a Phase 4 item.
- The database (Neon) is billed by use on its paid plans (about $0.106 per compute hour and $0.35 per GB a month of storage on the Launch plan). Courses add very little data.

## 6. The pilot course (for any option)

**Proposed topic: "Spot a fake opportunity"**, because checking opportunities is what AGI is known for and it helps every member. `[FOUNDER TO CONFIRM]` the topic, or choose another.

- Five lessons of 3 to 5 minutes' reading:
  1. How fake job and scholarship offers reach people.
  2. Red flags in a listing.
  3. How to check an organisation.
  4. Never pay to apply.
  5. What to do if you were targeted (report to AGI; the right authority in Rwanda `[FOUNDER TO CONFIRM]`).
- A final quiz of 8 questions. Pass mark 70% `[FOUNDER TO CONFIRM]`.
- A certificate on passing, checkable on Verify. CPD minutes `[FOUNDER TO CONFIRM]` (30 suggested).
- Free for every signed-in member, including Explorers `[FOUNDER TO CONFIRM]`.
- Data budget: text only, each lesson under 50 KB, the whole course under 500 KB. No video in the pilot.
- I write a draft; it stays unpublished until the founder or an editor approves it in admin.

## 7. Steps after the choice (Option A)

1. Data and API: courses, lessons, quizzes, attempts, progress, course certificates, CPD, search, privacy export and erasure. API tests.
2. Learner pages: Courses list, course page, lesson page, quiz, progress on the member dashboard, certificate.
3. Admin: course, lesson and quiz editors; learners table with CSV export.
4. Pilot course draft, entered through admin.
5. Checks as in every phase: build and tests, every page at 360, 768 and 1440 px, contrast, keyboard, Lite mode, reduced motion, join, sign-in and checkout, then screenshots for approval.

## 8. Decisions needed from the founder

1. Which option: A, B or C.
2. The pilot course topic, pass mark and CPD minutes.
3. Who can take courses: all signed-in members, or some courses for paid plans only; and whether any course is sold separately (price in RWF).

## Sources

- Thinkific prices: [FreshLearn](https://freshlearn.com/blog/thinkific-review/), [Ecommerce Paradise](https://ecommerceparadise.com/thinkific-pricing/), [RevenueGeeks](https://revenuegeeks.com/guides/thinkific-pricing)
- Thinkific SSO and webhooks: [Thinkific Plus integrations](https://thinkific.com/plus/integrations-partners), [Thinkific webhook topics](https://support.thinkific.dev/hc/en-us/articles/4422658311703-Webhooks-Documentation), [Certifier](https://support.certifier.io/en/articles/16160810-how-to-connect-thinkific-to-certifier-to-automatically-issue-credentials)
- LearnWorlds: [LearnWorlds pricing](https://learnworlds.com/pricing), [SchoolMaker](https://schoolmaker.com/blog/learnworlds-pricing), [Teachfloor](https://www.teachfloor.com/blog/learnworlds-pricing)
- Teachable: [SchoolMaker](https://schoolmaker.com/blog/teachable-pricing), [Learning Revolution](https://www.learningrevolution.net/teachable-pricing/)
- TalentLMS: [Teachfloor](https://www.teachfloor.com/blog/talentlms-pricing), [Capterra](https://www.capterra.com/p/132935/TalentLMS/pricing/)
- MoodleCloud: [PricingSaaS tracker](https://pricingsaas.com/companies/moodle/diffs/2026W51), [MoodleCloud plans overview](https://support.moodle.com/support/solutions/articles/80000833221-moodlecloud-plans-overview), [MoodleCloud pricing](https://www.moodlecloud.com/pricing/)
- Hetzner: [Hetzner price adjustment](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/), [Better Stack review](https://betterstack.com/community/guides/web-servers/hetzner-cloud-review/)
- Bunny Stream: [Bunny Stream pricing docs](https://docs.bunny.net/stream/pricing), [Swarmify review](https://swarmify.com/blog/bunny-stream-review/)
- Vercel: [Vercel pricing](https://vercel.com/pricing), [Hobby plan](https://vercel.com/docs/plans/hobby)
- Neon: [Neon pricing](https://neon.com/pricing)
