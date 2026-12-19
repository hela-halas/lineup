# AGENTS.md — Lineup

Read this whole file before writing any code. Then build in the order of **Section 9**, stopping at each checkpoint.

Then read `HACKATHON.md` for event context (deadline, tools, judging criteria) and apply its Section 7 build changes. It never overrides Section 1 below.

Then read `OKRS.md`. Its P0 key results are the remaining scope. Follow the order in the user's latest instruction, otherwise its "Remaining-time order". It never overrides Section 1 either.

## 0. TL;DR

- **What:** a web app that screens event applicants. A brand says *why* it is hosting the event, using four pillars: **Talent** (hire them), **Builder / IP** (use what they make), **Customer** (they buy or use the product) and **Amplifier** (they spread the word). The app scores every applicant against those goals, explains each score, and **suggests** accept / waitlist / decline. A **human makes every decision.** Accepted guests are routed to a team member with a brief and a follow-up draft.
- **Context:** hackathon demo, ~4 hours of build time. A working end-to-end demo matters more than polish.
- **Stack:** Next.js (App Router) + TypeScript + Tailwind. Vercel AI SDK through Vercel AI Gateway. Local JSON/CSV files, no database.
- **Data is provided** in `data/`. Do not invent a different data format.

## 1. Rules you must never break

1. **Humans decide.** The app never accepts, waitlists or declines an eligible applicant by itself. It only *suggests*. The single automatic action: applicants who fail a hard eligibility rule are marked `ineligible`, and a human can still override that.
2. **No hard-coded pillars.** Pillars come only from `data/pillars.json`. No pillar ids (`talent`, `builder`, `customer`, `amplifier`) may appear as string literals in code outside `data/`. More pillars will be added later.
3. **Mock data only.** All people in `data/` are fictional. Never add real personal data.
4. **No real sends.** Emails and follow-ups are drafts or simulated sends. Nothing is pushed to Luma without a confirmation dialog, and Luma emails are off by default.
5. **No LinkedIn scraping or API.** LinkedIn fields are just text from the CSV. Label them "LinkedIn (mocked)" in the UI.
6. **The demo must never break.** If there is no `AI_GATEWAY_API_KEY`, or a model call fails, use the heuristic scorer (Section 5.2). Cache every model result to `data/cache/`.

## 2. Files already in the repo

| Path | What it is |
|---|---|
| `data/mock_luma_applicants.csv` | 84 applicants for the event being screened. Exact Luma guest-export format. All `pending_approval`. |
| `data/mock_luma_past_events.csv` | 180 attendees of 3 past events, same format plus `event_label`, `event_date` and four `outcome_*` columns (`TRUE`/`FALSE`). Training data. |
| `data/pillars.json` | Pillar definitions (the 4 starter pillars). |
| `data/event.json` | Event config: brand description, capacity, eligibility rules, weight presets. |
| `data/team.json` | 5 brand team members and which pillars they own. |
| `HACKATHON.md` | Event logistics, available tools, judging criteria and extra build changes (its Section 7). |
| `scripts/gen_mock_luma.py` | Python script that generated the CSVs. Only needed if pillars are added. Run: `python3 scripts/gen_mock_luma.py data` |

Files the app creates at runtime: `data/applicants.json`, `data/decisions.json`, `data/feedback.json`, `data/sync-log.json`, `data/models.json`, `data/cache/*.json`.

## 3. Data: CSV → Applicant

### 3.1 CSV columns that matter
The CSVs have ~35 standard Luma columns (ignore most of them) followed by one column per registration question. **The header of a question column is the full question text.** Map them with a config object, `lib/fieldMap.ts`, so a real Luma export with differently-worded questions can be mapped by editing one file:

| CSV column (exact header) | Applicant field |
|---|---|
| `guest_id` | `id` |
| `name` (fall back to `first_name` + `last_name`) | `name` |
| `email` | `email` |
| `approval_status` | `platform_status` |
| `referrer` | `referrer` |
| `What is your LinkedIn profile?` | `linkedin_url` |
| `What is your X (Twitter) handle?` | `x_url` |
| `What company do you work for?` | `company` |
| `What is your job title?` | `title` |
| `Which city are you based in?` | `city` |
| `Are you currently a student?` | `is_student_raw` |
| `How many people work at your company?` | `company_size` (`1-10`, `11-50`, `51-200`, `201-1000`, `1000+` or empty) |
| `Why do you want to attend?` | `why_attend` |
| `What have you built or shipped recently? (links welcome)` | `built` |
| `Are you open to new roles?` | `open_to_roles_raw` |
| `Would you like to demo something? If so, what?` | `demo` |
| past events only: `event_label`, `event_date`, `outcome_hired`, `outcome_shipped_winning_project`, `outcome_became_customer`, `outcome_posted_about_brand` | `event_label`, `event_date`, `outcomes: Record<string, boolean>` (key = column name without the `outcome_` prefix) |

Use a real CSV parser (e.g. `papaparse`). Some answers contain commas, quotes and newlines.

### 3.2 Derived features (computed in `lib/features.ts`, all deterministic)
| Feature | Rule |
|---|---|
| `is_student` | `is_student_raw` is "Yes", or title contains "student" |
| `is_engineer` | title contains engineer, developer, CTO, hacker, scientist |
| `is_senior` | title contains head, VP, director, founder, CEO, COO, CTO, lead |
| `mid_size_company` | `company_size` in 11-50, 51-200, 201-1000 |
| `has_shipped` | `built` is non-empty and not N/A, `-` or `.` |
| `offers_demo` | `demo` starts with "Yes" or "Happy" |
| `open_to_roles` | `open_to_roles_raw` starts with Yes or Maybe, or mentions contract |
| `mentions_pain` | `why_attend` contains any of: by hand, manually, mess, takes me, evaluating, scale, fix, churned |
| `uses_product` | `why_attend` or `built` contains any of: your API, your product, your data, already use, we use |
| `is_community_or_media` | company or title contains community, newsletter, podcast, creator, advocate |
| `has_x_handle` | `x_url` non-empty |
| `mentions_audience_size` | `why_attend` or `built` contains a number followed by k, subscribers, followers or members |
| `answer_quality` | 0–1 from the length of `why_attend` + `built` (0 if under 10 characters) |

### 3.3 Messy rows (present on purpose; handle them)
- **Duplicate registration:** same name and LinkedIn URL, different email. Keep the newest and show a "possible duplicate" badge linking the two.
- **Near-empty row:** no name or answers. Do not drop it, and **do not run it through the eligibility gate** (missing city ≠ wrong city). Put it in To review with an "incomplete application" flag and no suggestion.
- **Junk answer** (e.g. `asdf`): `answer_quality` = 0, and the model reason should say so.

## 4. Pillars

A pillar is one reason a brand hosts an event, defined as **what the brand gets from an attendee after the event**. Pillars must stay mutually exclusive: each one names a different thing the brand gets, and each has its own outcome label that no other pillar uses.

| Starter pillar | The brand gets their… | Relationship after the event | Outcome label |
|---|---|---|---|
| Talent | labour | we employ them | `hired` |
| Builder / IP | output and ideas | we use what they make (incl. startups to pilot) | `shipped_winning_project` |
| Customer | money or usage | they buy, use, renew or expand (incl. product feedback and developer/API adoption) | `became_customer` |
| Amplifier | audience | they spread the word | `posted_about_brand` |

One applicant can score high on several pillars; that is expected, and the weighted total handles it. What must not happen is two pillars measuring the same value.

Each entry in `data/pillars.json` has:

```ts
type Pillar = {
  id: string; name: string; description: string;
  scorer_question: string;                 // the question the model answers, 0-10
  rubric: Record<string, string>;          // score bands → meaning
  positive_signals: string[]; negative_signals: string[];
  heuristic_features: { field: string; weight: number }[]; // fallback scorer, uses Section 3.2 features
  outcome_label: string | null;            // matches a key in outcomes; null = never trained
  owner_role: string;                      // matches team.json role
  followup_template: string;               // instruction for the follow-up draft
  color: string;
};
```

Requirements:
- Everything (sliders, presets, table columns, score bars, the Zod schema for model output, training, routing, follow-ups, dashboard) loops over this list.
- Weights are sliders that always sum to 100% across however many pillars exist. A preset that lacks a pillar gives it 0.
- Cache keys include a hash of the pillar list, so adding or changing a pillar re-scores.
- A pillar with `outcome_label: null`, or fewer than 30 labelled rows, skips training and shows "no training data yet".
- Optional, if time allows: an "Add pillar" form on the setup page that appends to `pillars.json`. It should reject an `outcome_label` already used by another pillar.

## 5. Scoring pipeline (runs when the user clicks "Screen applicants")

### 5.1 Eligibility gate
Apply `event.json` → `eligibility_rules` (operators: `in`, `not_in`, `==`, `!=`, `<=`, `>=`, `contains`). A failure means status `ineligible` plus the failed rule as the reason. These applicants go to the Ineligible tab and can be overridden back to review.

### 5.2 Pillar scores
- **Model scorer (`lib/score.ts`):** for each eligible applicant, one `generateObject` call returning, per pillar: `score` (0-10 integer), `reason` (one sentence citing their answers) and `evidence` (a short quote from their answers). The prompt includes the brand description, each pillar's `description`, `scorer_question`, rubric, signals and the pillar notes. Concurrency 8. Cache by applicant id + event config hash + pillar hash.
- **Heuristic scorer (`lib/heuristic.ts`):** used with no API key or on error. For each pillar, sum `weight × feature` (booleans count as 1/0), then rescale to 0-10 across applicants. Generate the reason from a template naming the top contributing features.
- The UI shows which scorer produced each score.

### 5.3 Learned model (Section 7) — blends into the pillar score
`final_pillar_score = (1 - t) × model_or_heuristic_score + t × 10 × learned_probability`, where `t` is a "trust learned model" slider (default 0.5). Pillars without a trained model use the score alone.

### 5.4 Ranking and suggestion
`total = Σ final_pillar_score × weight / 100`. Sort descending. Suggestions: top `capacity` → **Suggest accept**, next `waitlist_size` → **Suggest waitlist**, rest → **Suggest decline**. Add a 1–2 sentence overall reason (the model writes it; the heuristic uses a template). **Changing weights or presets re-ranks instantly from cached scores, with no new model calls.**

### 5.5 Tag and owner (after a human accepts)
Tag = the pillar with the highest `final_pillar_score × weight`. Owner = the `team.json` member whose `owns_pillars` includes the tag (round-robin if several). Never assign one person to two owners.

## 6. Human review, follow-up and platform sync

### 6.1 Decisions
Accept / Waitlist / Decline buttons (keyboard A / W / D, with J / K to move between rows) plus an optional note. Save to `data/decisions.json`: `{ applicant_id, decision, note, decided_at, suggestion, agreed: boolean }`. Each decision is also appended to `data/feedback.json` as a training row (Section 7). A bulk "Accept all suggested accepts" needs a confirmation dialog listing the names.

### 6.2 Briefs and follow-ups (on demand, accepted guests only)
- **Pre-event brief** for the owner: who they are, why they're coming, what to talk about, and one opening line.
- **Post-event follow-up draft**, in the owner's voice, using the tag pillar's `followup_template`. A "Simulate send" button marks it sent and sets a simulated outcome (interview / project accepted / meeting booked / content agreed).

### 6.3 Event platform adapters (`lib/platforms/`)
```ts
interface EventPlatform {
  name: string;
  capabilities: { canImport: boolean; canSetStatus: boolean };
  listApplicants(eventId: string): Promise<RawRow[]>;
  setStatus(eventId: string, guest: { id?: string; email: string },
            status: "approved" | "waitlist" | "declined" | "pending_approval",
            opts?: { sendEmail?: boolean }): Promise<void>;
}
```
- **`MockLumaPlatform` (default, used in the demo):** reads the CSV and writes pushes to `data/sync-log.json`.
- **`LumaPlatform` (only if time allows):** used when `LUMA_API_KEY` is set. Header `x-luma-api-key`, base URL `https://public-api.luma.com`. Import with `GET /v1/events/guests/list`; push with `POST /v1/events/guests/update-status` and `send_email: false` unless the organiser ticks "Let Luma email the guest". Check field names at https://docs.luma.com before coding.
- **`EventbritePlatform` (only if time allows):** import only (`canSetStatus: false`). Decisions export as CSV, and the UI says why.
- **Sync flow:** the header button "Sync N decisions to Luma" → a dialog listing each person and their new status → push → per-row sync status (not synced / synced / failed + retry). Ineligible applicants are only pushed if the human includes them.

## 7. Training (`lib/train.ts`)

- Write logistic regression in TypeScript yourself (gradient descent, L2 regularisation, standardised features). No Python, no ML library.
- **One model per pillar** that has an `outcome_label`. Rows = past-event attendees + human decisions from `feedback.json` (accept = 1 and decline = 0 for the tag pillar; the past-event outcome for that pillar otherwise).
- **Features:** all Section 3.2 features + the pillar's model/heuristic score.
- **Evaluation:** a fixed-seed 80/20 split. Show AUC for (a) the heuristic score alone and (b) the trained model, plus the top 5 weights in plain English (e.g. "mentions a concrete pain → much more likely to become a customer").
- The past-event data hides one non-obvious pattern: `mentions_pain` predicts `became_customer` far better than seniority does. The trained model for the Customer pillar should surface this. It's a demo moment.
- Save to `data/models.json`. A "Retrain" button re-runs training and re-ranks.

## 8. Pages

1. **`/` Setup:** event name, brand description, preset buttons (from `event.json`), one weight slider per pillar (always summing to 100%, each with the pillar's `description` as a tooltip), capacity and waitlist size, eligibility rule rows, per-pillar notes, and a "Screen applicants" button. Also "Import CSV" (upload a Luma export).
2. **`/screen` Review queue:** tabs To review / Accepted / Waitlist / Declined / Ineligible, and a progress bar ("34 of 84 reviewed"). Table columns: rank, name, title @ company, city, total, one score bar per pillar, **Suggestion** (styled as a soft chip, visibly different from a decision), Decision, Sync, Owner. Clicking a row opens a side panel with the overall reason, each pillar's score + reason + evidence, the learned probability, flags (duplicate / incomplete / ineligible rule) and the decision buttons. A preset switcher and the trust slider sit at the top, and re-ranking is live. The "Sync to Luma" button is in the header.
3. **`/train` Model:** train/retrain button, AUC per pillar (heuristic vs. trained), top weights in plain English, and the number of feedback rows.
4. **`/followup` Pipeline board:** columns per owner and cards per accepted guest, each with its brief, follow-up draft and Simulate send. A top strip shows counts per tag and simulated outcomes (interviews, projects, meetings booked, content).

Keep the design clean and simple: Tailwind, neutral colours, pillar colours from `pillars.json`.

## 9. Build order and checkpoints

| Step | Build | Done when |
|---|---|---|
| 1 | Next.js app, CSV import (`fieldMap.ts`), features, messy-row handling | `/screen` lists all 84 applicants with flags |
| 2 | Eligibility gate, heuristic scorer, weights, presets, ranking, suggestions | Switching presets reshuffles the table instantly with **no API key** |
| 3 | Model scorer with cache and fallback | Reasons and evidence show; killing the key falls back cleanly |
| 4 | Decisions, tabs, keyboard shortcuts, side panel | A full review session works; decisions persist across reload |
| 5 | Training page, blend slider, feedback, retrain | Trained AUC beats the heuristic for the Customer pillar; the pain feature is in its top weights |
| 6 | Owners, briefs, follow-ups, pipeline board | Accepted customer → brief → draft with booking link → simulated send |
| 7 | `MockLumaPlatform` + sync dialog | The sync dialog lists the decisions; the log is written |
| 8 | (optional) real `LumaPlatform`, `EventbritePlatform`, Add-pillar form | Works behind env keys |
| 9 | README and polish | Section 11 checks pass |

**If time runs short, cut from the bottom:** step 8, then the follow-up board polish, then retrain-from-feedback. **Never cut:** the eligibility gate, live re-ranking, reasons, or the human decision buttons.

## 10. Demo script (the app must support this exactly)

1. Setup → preset "Hiring event" → Screen. The top of the list is engineers who are open to roles, each with a reason.
2. Switch to "Pipeline dinner". The list reshuffles live and heads of sales and founders rise to the top on the Customer pillar. Open the Ineligible tab: a strong VP Sales was blocked by the city rule, with the reason shown.
3. `/train` → Train. The trained model beats the heuristic, and "mentions a concrete pain" is the top signal for becoming a customer.
4. Back in review: accept 3 with the keyboard, decline one the app suggested accepting (with a note), Retrain, and the suggestions update.
5. Sync to Luma → the confirmation dialog → "Synced ✓" (mock).
6. `/followup` → open an accepted guest tagged Customer → brief → follow-up with booking link → Simulate send → the counter updates.

## 11. Acceptance checks

- `npm install && npm run dev` works from a clean checkout.
- Every step in Section 10 works **without** an API key (heuristic mode) and better with one.
- Every score shown has a human-readable reason.
- No eligible applicant's status changes without a human click.
- Nothing reaches a platform without the sync dialog.
- Re-ranking after a weight change takes under 300 ms.
- **Extensibility:** add a 5th pillar to `pillars.json` (e.g. `partner`: "Could we partner with, pilot with or invest in this person's organisation?", `outcome_label: null`, owner_role `founder`) and it appears in sliders, table, scoring, ranking and follow-ups with zero code changes. Running `grep -rnE "[\"'\`](talent|builder|customer|amplifier)[\"'\`]" app lib components` must find no pillar ids. (The words can appear in UI copy or comments; they must not appear as quoted ids.)
- README: what it does, the four pillars and the "what the brand gets" rule behind them, how training works, how to run, and env vars (`AI_GATEWAY_API_KEY`, optional `LUMA_API_KEY`).

## 12. Glossary

- **Pillar:** one reason the brand hosts the event, defined by what the brand gets from an attendee (labour, output, money or usage, audience). A scoring dimension.
- **Suggestion:** the app's recommendation (accept / waitlist / decline). Never applied automatically.
- **Decision:** what a human chose. The only thing that changes an applicant's status.
- **Ineligible:** failed a hard rule; the only automatic status, and it can be overridden.
- **Tag:** the pillar an accepted guest is mainly there for; it decides their owner and follow-up.
- **Heuristic scorer:** the no-API fallback using derived features.
- **Learned model:** the per-pillar logistic regression trained on past events and human decisions.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
