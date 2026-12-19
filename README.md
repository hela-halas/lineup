# ⭐ Lineup

Lineup helps event organisers decide who to invite and who should follow up. Choose what the event should achieve, check whether the registration form asks the right questions, then review a proposed guest list. The host makes every admission decision.

**Try the demo** · Open [Lineup.html](Lineup.html) locally or run the app below. No account or API key is required. Northwind AI is a fictional workspace. Use synthetic data only. The demo simulates Luma updates and email sends.

## Four events to explore

| Event | Registrations | Questions | Guest places | Try this |
|---|---:|---:|---:|---|
| Builders Night Warsaw | 84 | 11 | 30 | Inspect a duplicate and override a city rule. |
| Builder Night | 87 | 3 | 30 | Check which hiring questions the form is missing. |
| Founder Social | 50 | 5 | 20 | Compare customer and hiring fit for the same guest. |
| Parallel Computing Hackathon | 314 | 5 | 100 | Start with 60 Builder / IP places and 40 Talent places. |

The four events start with **535 fictional registrations**. The separate training set contains 180 fictional attendees from three earlier events. One Warsaw registration is superseded, so the active count differs from the registration count.

## Walkthrough

1. **Setup.** Open Builder Night and inspect Registration Health. Check a question mapping and shortlist a suggested question. The organiser edits the actual registration form in Luma.
2. **Review.** Open Parallel Computing Hackathon and screen the 314 applications. Adjust the two active weights to see how the proposed room changes. A guest can score highly for several objectives and still occupy one seat.
3. **Decide.** Open a guest to see the evidence. Use J and K to move, A to accept, W to waitlist, D to decline and Escape to close. Check the primary assignment and owner. Simulate a new registration to see it join the queue.
4. **Learning.** Train on the historical examples. After at least one accept and one decline, retrain to see how organiser preferences affect undecided applicants.
5. **Follow-ups.** Open an accepted guest’s brief and draft. Simulated outcomes illustrate the workflow. They do not measure conversions. Review the names and statuses before confirming a mock Luma sync.

See [product priorities](OKRS.md) for planned changes and [the demo brief](HACKATHON.md#5-demo-and-judging) for the pitch.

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

Leave `LUMA_API_KEY` unset for the demo. Compare Builder Night’s three-question form with the 11 questions on Builders Night Warsaw. Each event keeps its own active objectives, weights and decisions.

1. Set capacity and whether approval is required. These choices are local to the event. They never change a Luma form or automatically approve guests.
2. Choose **Import Luma guest export (CSV)**. Use fictional data only. Registration questions follow the standard Luma columns ending in `ticket_name`. Re-import adds only unseen `guest_id` values, keeping earlier application answers and decisions. Survey fields may update existing guest satisfaction records.
3. Review the mappings. The server asks the configured model to classify question labels when available. Offline or on error, keywords supply a fallback. Use the dropdown to override a match. Other answers remain visible. Administrative responses about travel, newsletter consent, guest chat and previous participation are excluded from scoring.
4. Inspect coverage and suggestions. Each signal's `needs` list in `data/pillars.json` identifies alternative fields that can supply it. Unasked signals are omitted, including from eligibility checks and standardised model contributions. A blank field on an existing form is distinct from a question never asked. A pillar without evidence shows Unknown.
5. The highest-priority suggestions address gaps in the most heavily weighted objectives. Selecting one saves it for the organiser. A new question cannot supply answers for people who registered earlier.

A CSV is a snapshot. Reimport currently skips known guest IDs. Check Luma for later changes to existing guests. Public event links, CSVs and connected calendars have different roles, described in [the import roadmap](OKRS.md#event-import-and-sync).

### Calendar adapter

This prototype has one shared demo workspace without sign-in. The avatar identifies the fictional Northwind AI team. Anyone with access can edit it. Keep real guest data and live credentials out of public demos. The calendar badge shows registration growth since this browser’s previous visit.

The optional `LumaPlatform` reader activates only when you set `LUMA_API_KEY` on the Next.js server. The [Luma Plus calendar key](https://docs.luma.com/reference/getting-started-with-your-api) stays server-side. The adapter is designed to read [managed events](https://docs.luma.com/reference/get_v1-calendars-events-list), [event details](https://docs.luma.com/reference/get_v1-events-get) and [guest pages](https://docs.luma.com/reference/get_v1-events-guests-list). The adapter expects approval requirements, waitlist status, guest counts and registration questions. The integration checks use mocked responses only. Question IDs and labels are matched automatically. Put exceptional mappings in `lib/fieldMap.ts`, keyed by question ID or exact wording. LinkedIn is mocked text. Sync is a confirmed simulation with email disabled, even with a calendar key.

The setup values default to the mock or imported event details. Suggestions are limited to capacity minus accepted guests, including human approvals and previously approved Luma guests. The app never writes a capacity or guest status to Luma.

### Live signups

In the production design, each company connects its own calendar API key (Luma Plus) and Lineup registers a [guest.registered webhook](https://docs.luma.com/reference/webhook_guest_registered). This demo supports one configured calendar. It implements the receiver, not automatic webhook provisioning. For a test integration, configure Luma to send registration and [guest.updated](https://docs.luma.com/reference/webhook_guest_updated) deliveries to the deployment’s `/api/webhooks/luma` endpoint. Use fictional data only. Before production, add tenant authentication, webhook authenticity checks and access controls for stored applications.

The receiver expects `{ type, data }` with an event ID and guest ID in the guest data. It ignores later deliveries of either type for the same event and guest ID. It checks eligibility and scores new registrations without issuing an admission decision. The review queue polls every five seconds. **Simulate new Luma registration** posts a fictional guest to the same handler. The standalone HTML runs its simulation in the browser with no network requests.

### Storage

- Connect Upstash Redis through the Vercel Marketplace and expose `KV_REST_API_URL` and `KV_REST_API_TOKEN` to the server. Snapshots and incoming guest records use separate per-event keys. A guest is inserted only once.
- Without Redis, local development writes JSON under `~/.lineup/events/` outside the checkout. Set `LINEUP_DATA_DIR` to choose another private directory outside the repository. The first Warsaw load can reuse the original single-event session. Vercel without Redis uses process memory, which can be lost on restart and is not shared across instances. Use Redis for cross-instance webhook delivery.
- The standalone version keeps separate event snapshots in browser storage. Decisions, feedback, training fits, rules, presets and weights belong to the selected event. The 180 historical examples are shared training data.

## What the scores mean

A suggestion is a recommendation. A decision records the host’s choice. A hard eligibility failure can be reviewed and overridden. Unknown evidence, an unanswered question and an explicit negative answer have different meanings. Confidence reflects available evidence, not the probability of an eventual hire or sale.

## How scoring works

The four pillars describe what the brand gets from a guest. Talent covers labour, Builder / IP covers output and ideas, Customer covers money or usage, and Amplifier covers audience. A guest can score well on several dimensions. Each trained pillar needs its own outcome label.

The workspace starts with [four configurable objectives](data/pillars.json). Enable the ones that matter for each event. The local scorer weights evidence and rescales scores within the cohort. Where a historical model is available, the host can blend its prediction into the fit score. Changing weights reuses existing scores. Each accepted guest has one primary assignment and one owner.

Each historical card uses one logistic regression fitted to past attendees with the corresponding outcome. The model learns weights for the predefined application features using gradient descent and L2 regularisation. Neither screening scores nor host clicks enter these fits. Training skips missing labels and fewer than 30 labelled examples. The three largest positive coefficients and most negative coefficient on each card are standardised weights from the full historical fit. They describe associations, not causal effects.

Lineup uses **calibrated rules + learning loop**. On 180 historical examples, five-fold mean Customer AUC was **0.814** for seniority only, **0.883** for hand-written rules and **0.861** for learning from history. The learned model beat title seniority but trailed the rules by 0.022. The comparison is descriptive and does not establish statistical equivalence. All three methods use the same stratified folds (seed 42). Each fold standardises features using its training rows alone. The full historical model ranks mentioning a concrete pain as the strongest positive Customer signal.

**Your preferences** fits a separate logistic regression when you retrain after at least one accept and one decline. It uses only those clicks and their application features. Waitlist decisions are ignored. Each click counts once. The panel shows up to three weights by absolute size. A positive weight favours acceptance. The predicted acceptance probability minus 0.5 adjusts ordering by at most half a point on the ten-point scale, including the fit used in room selection. The re-ranked count compares positions of undecided eligible applicants with and without this adjustment under identical settings. Historical probabilities, displayed fit scores and human decisions stay unchanged.

## Data and checks

The duplicate pair has identical timestamps, so the later CSV row wins. Both remain visible among 84 registrations, with one archived and 83 active. The incomplete row skips eligibility and suggestions. Junk answers get zero quality. Otherwise quality increases linearly from 10 characters to a cap at 200. Edit lib/fieldMap.ts to change registration headers.

```sh
npm test
npm run offline
node scripts/demo-check.mjs
npm run build
```

The first check uses Python 3's CSV reader as a test fixture loader. Training is entirely TypeScript. The offline build uses Node's type stripping and a standalone CSV reader. The demo check exercises the generated script with simulated DOM events and storage. These checks do not replace browser testing. The production build uses Webpack via `npm run build` because this environment blocks the port Turbopack needs. The automated checks use mocked Luma and Redis responses and test the webhook handler directly. Live services, browser layout and deployment remain unverified. The offline build also refreshes public/offline.html.

## Seats and attendance

The organiser sets a guest limit. Lineup converts objective weights into integer places, assigning leftover seats to the largest fractional remainders. It keeps host approvals, prioritises eligible must-invites and considers fit, remaining places and repeated employers or roles. A proposal reserves no ticket. Imported approvals count towards capacity.

The current forecast uses editable assumptions. Free-event show rates interpolate between 90% at 30 places, 80% at 100, 70% at 300 and 62% at 1,000. Paid tickets add 15 percentage points up to 95%. A separate risk setting can reduce suggestions. At an 80% show rate, 100 approvals mean about 80 expected guests. The other 20 places are still committed.

[Attendance planning changes](OKRS.md#capacity-and-attendance) cover staff reservations and simpler no-show controls.

## Registration health and event settings

Setup shows what each form can assess before screening. Each objective has a coverage count, available signals and gaps. Suggested questions are ordered by the weights of the objectives they help and the signals they unlock. Edit, copy, select or dismiss a suggestion. Selecting saves a shortlist. Only a CSV or metadata refresh changes coverage. The fictional calendar has no external management links. Existing applicants retain their original questions.

Use checkboxes to enable objectives. A preset selects its positive objectives and resets their balance. A slider changes relative weight. Editing a seat count reallocates the rest proportionally. Each event keeps its own settings. Custom objectives use a selected application feature, a scoring question and an owner role. Their library is shared between events in this browser, with definitions also kept in event snapshots. The original Warsaw ID is retained. Older secondary demo snapshots are left untouched under their former IDs and are outside the new calendar.

Review shows accepted people, proposals and remaining target places separately. Remaining equals target minus accepted, even when that produces a negative number. Open a coloured seat or expand an objective to see names. Choose an objective before accepting or save a reassignment in the drawer. An imported approval starts unassigned. Disabling an objective keeps prior assignments and their owners. The forecast estimates attendance if proposed guests are accepted. It never releases a committed place.

The Next.js app uses paths such as `/train?event=warsaw`. Standalone links use `Lineup.html#/train?event=warsaw`. The two versions have independent storage.

## After the event

1. Open an assigned guest in Follow-ups. Record team progress, attendance, a date, responsible team member and notes. The summary counts recorded results separately from illustrative sends. No real messages go out.
2. For fictional guest satisfaction, import a CSV with `guest_id`, `rating` and `feedback`, or use `survey_response_rating` and `survey_response_feedback` in a guest export. A matching guest ID in the current event is required. Unknown IDs, explicitly anonymous records and mismatched event IDs are skipped. Names alone never identify a respondent.
3. To try the **synthetic learning experiment**, first train on Learning. Save dated final team outcomes and explicitly check the review box. In Follow-ups, expand **Learn from completed event**, review the names and count, then confirm inclusion. A success means the specific historical outcome for that objective. Only an explicit closure without success supplies a negative label. Uncontacted, unanswered, pending and poor-fit records stay out. Simulated sends, ratings and approval clicks never provide these labels.
4. This runs a separate supervised logistic regression for the selected event using the original history plus one reviewed example per event and guest. It uses registration features only. Repeating the action replaces the experiment. Review uses the experimental fit for those objectives until you restore the original model. Retrain the experiment after corrections. The interface reports changed rankings and keeps the original benchmark separate. No predictive improvement has been established. This sandbox never writes new rows to the historical CSV or shares labels across other demo events.

## Roadmap

- Add authentication and Google sign-in, company onboarding, isolated workspaces, team permissions and collaboration.
- Evaluate supervised models on held-out events, compare preferences with business success, and use verified outcomes across events only with explicit approval. Consider contextual bandits or reinforcement learning only after collecting enough reliable evidence.
- Connect CRM systems such as HubSpot or Salesforce and recruitment outcomes from an ATS. Explore automatic feedback ingestion only if Luma confirms support, and keep form edits subject to organiser approval.
- Support applicant-provided portfolios, permitted APIs and authorised enrichment through Zapier or n8n, with clear attribution for each source. No profile scraping.

Built at the Codex for GTM Engineering Hackathon, Warsaw, 19 Dec 2026. The interface builds on the Manus redesign merged in PR #1.
