# AGENTS.md — Lineup

Read this guide before editing. [README](README.md) describes the working app. [OKRS](OKRS.md) separates delivery targets from future work. [HACKATHON](HACKATHON.md) records the event context. Follow the current task and preserve other work in progress.

## 0. Product

Lineup is a Next.js App Router and TypeScript demo for organisers of application-based events. The organiser checks form coverage, chooses objectives, reviews a proposed room and assigns follow-ups. Preserve the star identity, event artwork, accessible keyboard controls and offline path.

## 1. Rules you must never break

1. **Humans decide.** The app never accepts, waitlists or declines an eligible applicant by itself. It only *suggests*. The single automatic action: applicants who fail a hard eligibility rule are marked `ineligible`, and a human can still override that.
2. **No hard-coded pillars.** Pillars come only from `data/pillars.json`. No pillar ids (`talent`, `builder`, `customer`, `amplifier`) may appear as string literals in code outside `data/`. More pillars will be added later.
3. **Mock data only.** All people in `data/` are fictional. Never add real personal data.
4. **No real sends.** Emails and follow-ups are drafts or simulated sends. Nothing is pushed to Luma without a confirmation dialog, and Luma emails are off by default.
5. **No LinkedIn scraping or API.** LinkedIn fields are just text from the CSV. Label them "LinkedIn (mocked)" in the UI.
6. **The demo must never break.** If there is no `AI_GATEWAY_API_KEY`, or a model call fails, use the heuristic scorer (Section 5.2). Cache validated results outside the checkout using the runtime storage helper.

## 2. Files already in the repo

| Path | What it is |
|---|---|
| `data/mock_luma_applicants.csv` | 84 applicants for the event being screened. Exact Luma guest-export format. All `pending_approval`. |
| `data/mock_luma_past_events.csv` | 180 attendees of 3 past events, same format plus `event_label`, `event_date` and four `outcome_*` columns (`TRUE`/`FALSE`). Training data. |
| `data/pillars.json` | Pillar definitions (the 4 starter pillars). |
| `data/event.json` | Event config: brand description, capacity, eligibility rules, weight presets. |
| `data/team.json` | 5 brand team members and which pillars they own. |
| `data/events.json` | Metadata and starting weights for the three additional events. |
| `data/mock_luma_builder-night.csv`, `data/mock_luma_founder-social.csv`, `data/mock_luma_parallel-computing.csv` | 87, 50 and 314 synthetic registrations. Keep these separate from training examples. |
| `scripts/gen_mock_luma.py` | Generator for the original fixtures. Avoid overwriting the additional event files. |

Store event snapshots and model responses through the existing helpers. Local runtime files default to `~/.lineup/`. Never commit real exports, secrets, caches or session data.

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
  heuristic_features: { field: string; weight: number; needs?: string[] }[]; // fallback scorer, uses Section 3.2 features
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
- Keep the workspace library separate from each event’s active objectives. Preserve custom definitions, owner assignments and historical labels when enabling or disabling objectives.

## 5. Scoring pipeline (runs when the user clicks "Screen applicants")

### 5.1 Eligibility gate
Apply `event.json` → `eligibility_rules` (operators: `in`, `not_in`, `==`, `!=`, `<=`, `>=`, `contains`). A failure means status `ineligible` plus the failed rule as the reason. These applicants go to the Ineligible tab and can be overridden back to review.

### 5.2 Pillar scores
- **Model scorer (`lib/score.ts`):** for each eligible applicant, one `generateObject` call returning, per pillar: `score` (0-10 integer), `reason` (one sentence citing their answers) and `evidence` (a short quote from their answers). The prompt includes the brand description, each pillar's `description`, `scorer_question`, rubric, signals and the pillar notes. Concurrency 8. Cache by applicant id + event config hash + pillar hash.
- **Heuristic scorer (`lib/heuristic.ts`):** used with no API key or on error. For each pillar, sum `weight × feature` (booleans count as 1/0), then rescale to 0-10 across applicants. Generate the reason from a template naming the top contributing features.
- The UI shows which scorer produced each score.

### 5.3 Learned model (Section 7) — blends into the pillar score
`final_pillar_score = (1 - t) × model_or_heuristic_score + t × 10 × learned_probability`, where `t` is a "trust learned model" slider (default 0.5). Pillars without a trained model use the score alone.

### 5.4 Ranking and room composition

Weight the active scores and reuse them when sliders change. Keep unavailable evidence separate from an explicit negative. See `lib/forms.ts`, `lib/heuristic.ts`, `lib/attendance.ts` and `lib/room.ts`. The proposal also considers remaining places, host decisions and priority guests. A forecast never frees an approved place.

### 5.5 Assignment

An accepted guest occupies one place and has one primary objective and owner. Preserve the host’s choice when recalculating proposals. Reassignment must update counts and ownership together.

## 6. Review and integrations

- Keep suggestions, recorded decisions and external statuses distinct. Confirm bulk actions and simulated sync with names and statuses. Keep follow-ups and outcomes explicitly simulated.
- Reuse the CSV parser, per-event mappings and event-scoped storage. A public event URL can identify event metadata only. Guest answers require an export or authorised access.
- The optional Luma reader and webhook receiver are tested with fixtures. Do not enable real sends or guest writes in the demo. Use mocked LinkedIn fields only.
- Preserve J/K navigation, A/W/D decisions, Escape, deep links and browser history.

## 7. Training

Keep two supervised models separate. Fit each historical logistic regression only on labelled past attendees and registration features. Compare seniority, rules and learned predictions on the same five stratified folds with seed 42. Standardise on training rows within each fold. Never select a favourable split or require an improvement over the rules.

Train organiser preferences only from explicit accept and decline feedback with both classes present. Keep waitlist actions, simulated outcomes and eligibility flags out of business outcome labels. Preserve uncertainty when the form did not ask for evidence.

## 8. Pages

- `/` lists events. Preserve the event identifier when navigating.
- `/setup` configures form mappings, objectives, eligibility and capacity.
- `/screen` reviews evidence, proposals, assignments and decisions.
- `/train` explains the historical model and organiser preferences.
- `/followup` groups accepted guests by owner and prepares drafts.

## 9. Development checkpoints

Inspect the current branch and task scope first. Update shared logic and the relevant tests together. When changing app behaviour or assets, regenerate both HTML files using `npm run offline`. The generator strips the first line of `app/global.css`, so keep the Tailwind import there. Avoid runtime network dependencies in the standalone demo.

## 10. Demo

Follow the [README walkthrough](README.md#walkthrough). Use Builder Night for registration gaps, Parallel Computing Hackathon for scale and Warsaw for messy rows. Keep the history benchmark separate from these live queues.

## 11. Acceptance checks

- Run `npm test`, `npm run offline`, `node scripts/demo-check.mjs` and `npm run build` for product changes. Report browser and live-integration checks separately.
- Without keys, verify event isolation, keyboard decisions, eligibility overrides, one seat per guest and offline recovery.
- Check a custom objective with no outcome label. Scoring and owner routing should work without a trained historical model.
- Check each scoring explanation against available evidence. Verify that changing weights preserves human decisions without new model requests.

## 12. Glossary

- **Pillar:** one reason the brand hosts the event, defined by what the brand gets from an attendee (labour, output, money or usage, audience). A scoring dimension.
- **Suggestion:** the app's recommendation (accept / waitlist / decline). Never applied automatically.
- **Decision:** what a human chose. The only thing that changes an applicant's status.
- **Ineligible:** failed a hard rule; the only automatic status, and it can be overridden.
- **Tag:** the pillar an accepted guest is mainly there for; it decides their owner and follow-up.
- **Heuristic scorer:** the no-API fallback using derived features.
- **Learned model:** a per-objective model trained on historical outcomes. Organiser preferences are modelled separately.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
