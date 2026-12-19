# Lineup

Lineup turns events into measurable pipeline, hires and builders.

Event teams spend hours reading applications, struggle to match guests to an event’s purpose and lose track of follow-ups. Lineup ranks the same registrations against different goals, explains each suggestion and gives each accepted guest one team contact. Organisers make all admission decisions. The eligibility gate flags hard-rule failures locally. It never changes a Luma status.

## Run locally

Open **Lineup.html** for the standalone demo. It includes the supplied fictional data and the shared review, training and follow-up code. It uses heuristics and browser local storage. File storage depends on browser settings. Keep the tab open if the temporary storage warning appears.

For the Next.js App Router version with local JSON persistence, use Node 24 and npm from the repository root.

```sh
npm install
npm run dev
```

Open [localhost](http://localhost:3000). Run `npm run build` then `npm start` for production. This single-organiser prototype assumes trusted local use and fictional CSV files. It has no authentication or concurrent editing support.

- Leave `AI_GATEWAY_API_KEY` unset for local heuristics. With a key, the server sends selected fictional application answers, brand context and rubrics through Vercel AI Gateway. Set `LINEUP_MODEL` to override `openai/gpt-4.1-mini`. Keep keys in .env.local.
- Successful validated model results go in `~/.lineup/cache/`, keyed by applicant, answers, model, scoring configuration and pillars. With a key, cached results are checked before network calls. Missing keys, failures and unverified quotes use local scoring. No live cache is bundled.

## Events and CSV import

**Luma Plus live sync — built to Luma's documented API, not tested live.**

Leave `LUMA_API_KEY` unset for the demo. Open **Pipeline dinner → Setup** to see a three-question form with gaps. Compare it with **Builders Night Warsaw → Setup**, which has all 11 questions. The shorter form uses company, job title and city. Only the mock guest view is shortened. The original 180 historical examples remain intact.

1. Set capacity and whether approval is required. These choices are local to the event. They never change a Luma form or automatically approve guests.
2. Choose **Import Luma guest export (CSV)**. Use fictional data only. Registration questions follow the standard Luma columns ending in `ticket_name`. Re-import adds only unseen `guest_id` values, keeping earlier answers and decisions.
3. Review the mappings. The server asks the configured model to classify question labels when available. Offline or on error, keywords supply a fallback. Use the dropdown to override a match. Other answers remain visible and are included in the model scoring prompt.
4. Inspect coverage and suggestions. Each signal's `needs` list in `data/pillars.json` identifies alternative fields that can supply it. Unasked signals are omitted, including from eligibility checks and standardised model contributions. A blank field on an existing form is distinct from a question never asked. A pillar without evidence shows Unknown.
5. Question priority sums the weights of the pillars for each missing signal the question would unlock. Accepting a suggestion saves a shortlist only. Copy the wording and edit the form manually. Mock event IDs are fictional, so their management links do not point to usable calendars. Earlier registrations keep their original questions. A warning appears beyond eight questions.

Weights, presets, eligibility rules, question mappings, accepted suggestions and capacity settings persist separately for each event. Use **Simulate new Luma registration** in Review to show a new guest without a Luma account.

### Calendar adapter

The Events tab is the home page. Northwind AI is a fictional single demo workspace with no authentication. Anyone with access can review and edit the same workspace. Authentication, company onboarding and isolated workspaces are future work. Without a key, Builders Night Warsaw uses the 84 supplied registrations. Hiring night, GTM hackathon and Pipeline dinner each use their 60 approved attendees from the historical CSV. The past dates come from the CSV. The Warsaw date, evening start times, venues, past capacities and four SVG covers are fictional demo details. The badge shows registration growth since the previous visit in this browser.

The optional `LumaPlatform` reader activates only when you set `LUMA_API_KEY` on the Next.js server. The [Luma Plus calendar key](https://docs.luma.com/reference/getting-started-with-your-api) stays server-side. The adapter is designed to read [managed events](https://docs.luma.com/reference/get_v1-calendars-events-list), [event details](https://docs.luma.com/reference/get_v1-events-get) and [guest pages](https://docs.luma.com/reference/get_v1-events-guests-list). The adapter expects approval requirements, waitlist status, guest counts and registration questions. The integration checks use mocked responses only. Question IDs and labels are matched automatically. Put exceptional mappings in `lib/fieldMap.ts`, keyed by question ID or exact wording. LinkedIn is mocked text. Sync is a confirmed simulation with email disabled, even with a calendar key.

The setup values default to the mock or imported event details. Suggestions are limited to capacity minus accepted guests, including human approvals and previously approved Luma guests. The app never writes a capacity or guest status to Luma.

### Live signups

In the production design, each company connects its own calendar API key (Luma Plus) and Lineup registers a [guest.registered webhook](https://docs.luma.com/reference/webhook_guest_registered). This demo supports one configured calendar. It implements the receiver, not automatic webhook provisioning. For a test integration, configure Luma to send registration and [guest.updated](https://docs.luma.com/reference/webhook_guest_updated) deliveries to the deployment’s `/api/webhooks/luma` endpoint. Use fictional data only. Before production, add tenant authentication, webhook authenticity checks and access controls for stored applications.

The receiver expects `{ type, data }` with an event ID and guest ID in the guest data. It ignores later deliveries of either type for the same event and guest ID. It checks eligibility and scores new registrations without issuing an admission decision. The review queue polls every five seconds. **Simulate new Luma registration** posts a fictional guest to the same handler. The standalone HTML runs its simulation in the browser with no network requests.

### Storage

- Connect Upstash Redis through the Vercel Marketplace and expose `KV_REST_API_URL` and `KV_REST_API_TOKEN` to the server. Snapshots and incoming guest records use separate per-event keys. A guest is inserted only once.
- Without Redis, local development writes JSON under `~/.lineup/events/` outside the checkout. Set `LINEUP_DATA_DIR` to choose another private directory outside the repository. The first Warsaw load can reuse the original single-event session. Vercel without Redis uses process memory, which can be lost on restart and is not shared across instances. Use Redis for cross-instance webhook delivery.
- The standalone version keeps separate event snapshots in browser storage. Decisions, feedback, training fits, rules, presets and weights belong to the selected event. The 180 historical examples are shared training data.

## Walkthrough

1. Open Builders Night Warsaw from Events. Choose Hiring event on Setup and click Screen applicants. Open a row to see its reasons and evidence.
2. Switch to Pipeline dinner. Inspect a blocked VP Sales in Ineligible. Override returns a registration to review.
3. Open Model and train. Compare five-fold mean AUC for title seniority alone, the heuristic and the learned model.
4. Return to Review. Press J to select the first row, then A three times. Add a note and click Decline on another suggested accept. J and K navigate, W waitlists, D declines and Escape closes. Retrain to incorporate feedback.
5. Sync decisions to mock Luma. Cancel the optional ineligible prompt to exclude those people. Review the names and statuses before confirming.
6. Open Follow-ups, expand an assigned guest and inspect the brief and draft. Simulate send updates an illustrative outcome. These counts are fictional scenarios, not measured conversions.

## How scoring works

The four pillars describe what the brand gets from a guest. Talent covers labour, Builder / IP covers output and ideas, Customer covers money or usage, and Amplifier covers audience. A guest can score well on several dimensions. Each trained pillar needs its own outcome label.

Edit data/pillars.json or use Add pillar. The form creates a simple one-feature rubric. New dimensions start at zero weight in existing presets. Screen again after configuration changes. The fallback adds weighted features and rescales within the cohort. Sliders redistribute whole percentages to total 100. Weight changes reuse scores. Capacity and waitlist size determine suggestions, never decisions. Acceptance locks the proposed room pillar, falling back to the largest weighted contribution for manual additions, and rotates among matching owners. New pillars fall back to the configured role, then the first team member. Drafts use template cues, with a generic invitation for unfamiliar templates.

Each historical card uses one logistic regression fitted to past attendees with the corresponding outcome. The model learns weights for the predefined application features using gradient descent and L2 regularisation. Neither screening scores nor host clicks enter these fits. Training skips missing labels and fewer than 30 labelled examples. The three largest positive coefficients and most negative coefficient on each card are standardised weights from the full historical fit. They describe associations, not causal effects.

Lineup uses **calibrated rules + learning loop**. On 180 historical examples, five-fold mean Customer AUC was **0.814** for seniority only, **0.883** for hand-written rules and **0.861** for learning from history. The learned model beat title seniority but trailed the rules by 0.022. The comparison is descriptive and does not establish statistical equivalence. All three methods use the same stratified folds (seed 42). Each fold standardises features using its training rows alone. The full historical model ranks mentioning a concrete pain as the strongest positive Customer signal.

**Your taste** fits a separate logistic regression when you retrain after at least one accept and one decline. It uses only those clicks and their application features. Waitlist decisions are ignored. Each click counts once. The panel shows up to three weights by absolute size. A positive weight favours acceptance. The predicted acceptance probability minus 0.5 adjusts ordering by at most half a point on the ten-point scale, including the fit used in room selection. The re-ranked count compares positions of undecided eligible applicants with and without this adjustment under identical settings. Historical probabilities, displayed fit scores and human decisions stay unchanged.

## Data and checks

The supplied JSON resolves differences between the two versions of the brief. The duplicate pair has identical timestamps, so the later CSV row wins. Both remain visible among 84 registrations, with one archived and 83 active. The incomplete row skips eligibility and suggestions. Junk answers get zero quality. Otherwise quality increases linearly from 10 characters to a cap at 200. Edit lib/fieldMap.ts to change registration headers.

```sh
npm test
npm run offline
node scripts/demo-check.mjs
```

The first check uses Python 3's CSV reader as a test fixture loader. Training is entirely TypeScript. The offline build uses Node's type stripping and a standalone CSV reader. The demo check exercises the generated script with simulated DOM events and storage. These checks do not replace browser testing. The production build uses Webpack via `npm run build` because this environment blocks the port Turbopack needs. The automated checks use mocked Luma and Redis responses and test the webhook handler directly. Live services, browser layout and deployment remain unverified. The offline build also refreshes public/offline.html.

Built at the Codex for GTM Engineering Hackathon, Warsaw, 19 Dec 2026.

### Reading verdicts

Yes, Maybe and No are recommendations. Ineligible means a hard rule failed. An incomplete or superseded registration has a manual-review explanation and no suggestion. A pillar with no covered signals has a null score and displays a dash. Confidence describes evidence completeness or the certainty of a hard rule, not outcome probability. Priority emails and guest IDs, or CSV flags named notable, vip or must_invite, prevent a No verdict without bypassing eligibility.

The local scorer adds one raw point for each literal positive phrase and subtracts one for each negative phrase from the configured rubric, alongside the weighted features. Coloured indicators describe self-reported evidence only. Nothing is verified against external profiles.

### Attendance planning

The attendance plan starts with capacity minus Luma approvals and counts local approvals toward that target. The separate risk setting can further limit suggestions. It cannot raise the configured capacity. The free-event prior interpolates between 90% at 30 seats, 80% at 100, 70% at 300 and 62% at 1,000. Paid tickets add 15 percentage points up to 95%. Per-pillar inputs override the free prior.

Each extra approval addresses the largest remaining expected-seat gap. The planner sums independent show probabilities and their variances, then limits the mean plus the selected number of standard deviations to the hard cap. The displayed range rounds outwards. This estimate cannot guarantee a physical occupancy limit and never approves a guest.

### Room selection

Screen applicants generates a proposal. The planner counts each guest once, first keeping host approvals and then prioritising eligible must-invites. Open seats go to the highest gain across candidate and pillar pairs, subject to the attendance plan. Gain multiplies fit, weight and the expected seats still needed, adds 0.08 times the share of other pillars already selected, and subtracts 0.04 times a penalty for repeated employers and job titles. These constants are assumptions. Changing weights rebuilds the proposal without changing decisions.

A proposal allows two people per company and 25% of guests per declared sector. The supplied CSV lacks sectors. An optional `sector` column enables that check. Missing sectors remain unknown. Conflicting host approvals stay in place with a warning. A priority guest who cannot fit remains available for manual review. The review bars show expected seats for approved, proposed and waitlisted guests against each pillar's target.
