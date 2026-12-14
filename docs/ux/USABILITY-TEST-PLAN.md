# Usability test plan

## Goal

Check that personas 1 to 3 can complete the core journeys on their own phones, and find what slows them down, before Gate 2 approval and again before go-live.

## Participants

- 8 people: at least 3 students, 3 early-career professionals, 2 senior professionals or mentors.
- At least half on Android over mobile data (not Wi-Fi).
- Recruited by AGI from its community. Consent form signed; no recordings of faces without consent; notes use participant numbers, never names.
- Incentive: `[FOUNDER TO CONFIRM]`.

## Setup

- Staging environment with synthetic data and the mock payment provider. Participants never enter a real PIN or real card.
- Give each participant a test phone number ending in 0 (payment succeeds) and, for task 5, one ending in 1 (insufficient balance).
- One facilitator, one note taker. 40 minutes per session. Think aloud.

## Tasks and success criteria

| # | Task (read to the participant) | Journey | Success |
|---|---|---|---|
| 1 | "Create an account and set up your home page." | J1 | Reaches `/home` without help, under 3 minutes |
| 2 | "Become a Professional member and pay with mobile money." | J1 | Payment received screen, under 5 minutes total for tasks 1 and 2 |
| 3 | "Find an internship in finance that closes this month and save it." | J3 | Saved item visible in Saved |
| 4 | "Register for next week's event and add it to your calendar." | J2 | Registered state and calendar file downloaded |
| 5 | "Try paying again with this other number." (fails) | J1 | Participant can say why it failed and finds Try again |
| 6 | "Ask to be introduced to a mentor who works in banking." | J7 | Request sent with a reason |
| 7 | "Find the certificate you got from an event." (prepared account) | J2 | Opens the certificate |
| 8 | "Turn off WhatsApp messages." | Settings | Setting saved |

Also ask: "How much would you expect to pay for this a year?" and "What would make you trust an opportunity listed here?"

## Findings template

| Participant | Persona | Device and network | Task | Completed (yes, with help, no) | Time | What happened | Severity (1 blocker to 4 cosmetic) | Suggested fix |
|---|---|---|---|---|---|---|---|---|

Summarise by task: completion rate, median time, top three problems with severity. Fix every severity 1 and 2 before go-live.
