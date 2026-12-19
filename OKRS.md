# Lineup — OKRs

How Codex uses this file:
- Read AGENTS.md first. If anything here conflicts with AGENTS.md Section 1, Section 1 wins.
- Work **P0** key results in order (hackathon submission ~17:30). Then P1, then P2.
- Every KR has a check. A KR is done only when its check passes; report it in one line.
- If a KR is unclear, pick the simplest version that keeps the Section 10 demo working and note it in README.

## Product in one line
Event hosts import applicants from Luma, rank why they are hosting (pillars), and Lineup proposes a complementary, drop-off-aware room with a reason for every pick. A human makes every decision that is not plain ineligibility.

## Users
- **Host / BD rep** (primary): runs applicant-gated events, 100–1,500 applicants, judged by sponsors on who was in the room.
- **Co-host / sponsor** (secondary): nominates and comments, cannot approve.

## Pillars (why the brand hosts; defined by what the brand gets from a guest)
Config-driven in `data/pillars.json`. One applicant can fit several pillars.
1. **Talent**: people the brand may hire.
2. **Builder / IP**: people who can solve problems on the brand's product.
3. **Customer**: people who could buy or bring buyers.
4. **Amplifier**: people whose reach spreads the brand.
5. **TBD**: fifth pillar to be confirmed. Keep the UI and config working with 4 or 5.

## Hard rules (never break)
- No scraping LinkedIn or Luma. Data comes from Luma's API/CSV export, the application form, and public pages the applicant linked.
- Auto-reject only on hard ineligibility (wrong date or location, missing required field, duplicate). Everyone else gets a verdict, reasons and a score for a human.
- Never send approval or decline emails automatically; syncing to Luma needs a human click.
- No signals that proxy protected characteristics (name, photo, age, nationality, gender, university prestige as a hard filter).
- Every claim shown about an applicant links to its source, or is marked "self-reported" / "couldn't verify".

---

## O1 (P0): A host sets up an event from Luma data in under 10 minutes
| ID | Key result | Check |
|---|---|---|
| KR1.1 | Import `data/luma_guests.json` (Luma list-guests shape) and CSV; show a data-quality card (count, % with links, % blank answers, duplicates) | Fixture import shows correct counts in UI |
| KR1.2 | Field mapper auto-maps ≥80% of registration questions to name, email, role, company, links and pillar hints; the rest flagged | Fixture: mapped/flagged split shown |
| KR1.3 | Room basics: target size, venue hard cap, free/paid, date, must-invite paste box | Values persist and feed O3/O4 |
| KR1.4 | Pillar step: toggle pillars, drag to rank, rank pre-fills editable % bars (5:4:3:2:1, normalised over active pillars) with per-pillar minimum floors | Reordering changes the bars; bars always sum to 100% |
| KR1.5 | Whole wizard completed in ≤6 screens with no dead ends | Click-through from import to "Generate room" |

## O2 (P0): Every screening verdict can be explained and trusted
| ID | Key result | Check |
|---|---|---|
| KR2.1 | Each applicant gets per-pillar fit (0–1), a verdict (Yes / Maybe / No / Ineligible), confidence, and their top 3 reasons in plain English | 100% of fixture rows have all four |
| KR2.2 | Signals in green, anti-signals in red, unverifiable in grey; "couldn't verify" looks different from "verified bad" | Visual check in the applicant drawer |
| KR2.3 | Signals and anti-signals per pillar are read from `data/pillars.json`, not hard-coded | Edit the JSON → scores change |
| KR2.4 | Hard ineligibility is the only auto-reject; there's a reason string for each one | Fixture: only seeded ineligible rows are auto-rejected |
| KR2.5 | Notable or must-invite people are never verdict "No" | Seeded VIP rows are protected |

## O3 (P0): The proposed room matches the ranked pillars and is complementary
| ID | Key result | Check |
|---|---|---|
| KR3.1 | Greedy room builder: gain = fit × pillar weight × gap + λ·complement − μ·redundancy, starting from must-invites | Unit test on a small fixture with a known answer |
| KR3.2 | Fills by **expected seats** (Σ p_show), not headcount; expected seats per pillar within ±5% of target | Test on the fixture |
| KR3.3 | Diversity caps enforced (default: ≤25% one sector, ≤2 per company) | Test: no cap is violated |
| KR3.4 | Every pick stores a one-line reason, e.g. "Customer 12 seats short; matches 3 approved Builders" | 100% of picks have a reason |
| KR3.5 | Live composition bars: approved vs target per pillar, with the waitlist behind each | Visual check |

## O4 (P0/P1): Approvals account for drop-off
| ID | Key result | Check |
|---|---|---|
| KR4.1 (P0) | Show-up prior falls with event size (placeholder curve, editable): ~0.90 @30, 0.80 @100, 0.70 @300, 0.62 @1000 seats; +0.15 for paid, capped at 0.95 | Function test |
| KR4.2 (P0) | Recommended approve count: expected attendance μ=Σp hits target, with μ + 1.65σ ≤ hard cap (σ=√Σp(1−p)); risk slider changes the 1.65 | Unit test plus a UI line: "Approve N → expect A–B (target T, cap C)" |
| KR4.3 (P0) | Overbook per pillar using each pillar's show rate, so the mix survives no-shows | Test: final expected mix matches the target mix |
| KR4.4 (P1) | Logistic regression on `data/past_events.json` (`checked_in_at` null = no-show); features: event size, free/paid, lead time, late registration, answer completeness, pillar, past show rate | Reported **on a held-out event**, not a hand-picked split; beats the prior on log-loss or is dropped |
| KR4.5 (P1) | T−72h rebalance: non-confirmers' p lowered, backfill from the waitlist **in the same pillar** | Simulation test |

## O5 (P0): A human triages 500 applicants in under 30 minutes
| ID | Key result | Check |
|---|---|---|
| KR5.1 | Triage table: name, pillar(s), verdict chip, confidence, top reasons, flags, source icons | Visual check |
| KR5.2 | Keyboard shortcuts: J/K move, A approve, W waitlist, R reject, N note | Works without a mouse |
| KR5.3 | Bulk action: approve all high-confidence Yes within a pillar | Works on the fixture |
| KR5.4 | Applicant drawer on one panel: answers, extracted facts with links, signals and anti-signals, history | Visual check |
| KR5.5 | Audit log: who decided, when, and the reasons shown at that moment | Export the log to CSV |

## O6 (P0): The demo proves the hard part and fits the judging criteria
Judging: technical excellence, creativity, real business impact.
| ID | Key result | Check |
|---|---|---|
| KR6.1 | 3-minute demo: import 300+ messy applicants → rank pillars → Generate room → explain one pick → show the drop-off band → approve and sync (mocked) | Rehearsed end to end, no errors |
| KR6.2 | README: problem, who pays, what's real vs mocked, the model's honest evaluation, next steps | README present |
| KR6.3 | Any "trained model" claim matches KR4.4's held-out result; otherwise call it "calibrated rules + learning loop" | README wording matches the numbers |
| KR6.4 | Standalone `Lineup.html` still works as a fallback if the Next.js / Vercel build fails | Opens offline |

## O7 (P1): The product gets better with every event
| ID | Key result | Check |
|---|---|---|
| KR7.1 | Log host overrides (approved a "No", rejected a "Yes") as labels | Overrides saved with features |
| KR7.2 | After the event: import check-ins, plus a host thumbs up/down per attendee | Data stored per event |
| KR7.3 | Re-fit pillar weights from overrides once ≥50 labels exist | Script runs; before/after agreement shown |
| KR7.4 | Cross-event attendee memory: always-invite list, no-show history | Shown in the drawer |

## O8 (P1/P2): Real integration and guardrails
| ID | Key result | Check |
|---|---|---|
| KR8.1 (P1) | Luma API client: list guests (with registration answers), get event, update-status; API key from env, never hard-coded | Works against a mock server |
| KR8.2 (P1) | Privacy notice text for the application form (how applications are assessed, data kept, contact for requests) | Text in `docs/` |
| KR8.3 (P2) | Roles: host, co-host, sponsor (sponsors nominate and comment only) | Permission tests |
| KR8.4 (P2) | Eventbrite / Typeform / Tally CSV import | Fixture import |

---

## Signals and anti-signals per pillar (seed for `data/pillars.json`)
| Pillar | Strong signals | Anti-signals | Where to check (links the applicant gave) |
|---|---|---|---|
| Talent | Relevant shipped work, skills matching the brand's roles, says they're open to roles, portfolio | Generic AI answers, no verifiable work, same answer pasted everywhere | GitHub, portfolio, Devpost, personal site |
| Builder / IP | Own repos with real commits, hackathon wins, papers or models in the brand's domain | Only forks or tutorial repos, a brand-new empty profile | GitHub, Hugging Face, Devpost, arXiv/Scholar, Kaggle |
| Customer | Role with buying power at a company that fits the brand's customer profile; company domain resolves; company size fits | "Founder & CEO" with no site or registry entry; sellers prospecting (agency or recruiter sales) | Company site, Companies House, Crunchbase/Dealroom |
| Amplifier | Real audience in a relevant niche, newsletter, community or society leadership, talks, press | Follower counts that look bought, engagement-bait accounts, off-topic audience | X, Substack, YouTube, LinkedIn (self-reported, link required), event listings |
| TBD | — | — | — |

Cross-pillar anti-signals: email doesn't match the claimed organisation, past no-show, duplicate applications, all-blank answers.

## Metric definitions
- **Time to first room**: from import start to "Generate room" (target <10 min).
- **Triage throughput**: applicants decided per host minute (target ≥17/min, i.e. 500 in 30 min).
- **Override rate**: share of AI verdicts the host reversed (target <15% after calibration; it's also the learning signal).
- **Attendance accuracy**: |actual − predicted attendance| / predicted (target ≤10%).
- **Mix accuracy**: max deviation of the actual per-pillar mix from the target (target ≤5 pts).
- **Overfill incidents**: events where attendance > hard cap (target 0).

## Non-goals (for now)
- Scraping or a LinkedIn MCP.
- Fully automatic acceptance.
- Ranking all applicants on one global list (rank within pillars, then fill quotas).
- Seating, badges and payments.

## Open questions
- What is the fifth pillar?
- Should a person count toward several pillars at once, or be assigned one primary pillar per room?
- Default complementarity matrix between pillars (e.g. Customer↔Builder strength)?
- Is real Imperial Entrepreneurs data usable for training (consent and anonymisation), or are fixtures only?

## Remaining-time order (hackathon)
1. KR6.4 fallback safe → 2. O1 wizard → 3. O2 reasons → 4. O3 room builder → 5. KR4.1–4.3 drop-off → 6. O5 shortcuts and bulk → 7. KR6.1–6.3 demo and README.
