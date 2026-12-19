# Lineup product goals and roadmap

An organiser should be able to explain why a guest belongs in the room, how many places remain and who will follow up. [README](README.md) describes the current demo. The checks below are product targets. A target is only achieved once it has been tested.

## Demo baseline

Four events contain 535 synthetic registrations. The separate historical benchmark contains 180 labelled attendees. The demo supports form analysis, active objectives, weighted rankings, human decisions, room proposals, owner routing and simulated follow-ups. There is no production sign-in.

## Event import and sync

**Next demo priority — paste a Luma link.** In Add event, accept a public event URL and show an editable preview. Prefer public Event JSON-LD for title, cover, description, location and dates. Fall back to Open Graph preview fields where available. Validate allowed destinations and redirects, treat returned content as untrusted and never fetch private guest pages. A link supplies event details only.

- Save on confirmation. Reuse the cover in the calendar and page header. Match canonical URLs to prevent duplicates. If the page is unavailable, retain the draft and offer manual entry.
- Attach the fictional guest CSV to the selected event. Keep CSV-only import available. If the description suggests objectives, let the host edit the proposed weights in Setup.
- Offer a clearly labelled demo calendar with replayable onboarding. Reconnecting must preserve the four existing events and all decisions.

**After the demo — connected workspaces.** Authenticate organisers, isolate each company’s calendars and keep calendar keys server-side. Refresh authorised events on sign-in, on opening an event and before sending decisions. Use guest updates plus periodic refreshes to catch changes made directly in Luma. Match by workspace, event and guest ID. Keep the last complete snapshot if a refresh fails.

**CSV workspaces.** Show the last import time and a dismissible reminder on sign-in. Offer Open Luma, Import updated CSV and Continue with saved list. Make no API calls for CSV-only events. Extend today’s new-ID-only import to reconcile changed statuses while preserving local notes. Never infer a cancellation from a missing row in a partial export.

**Conflict check.** If a second admin approves a guest in Luma while a local decline is pending, count the approval, pause the local change and ask the host to resolve it. Never silently reverse a newer decision. Keep the demo’s outbound sync simulated.

## Setup and review

| Goal | Acceptance check |
|---|---|
| Configure an event in under 10 minutes | Time a host from import to first proposal. Track preset choice, custom objectives and per-event persistence. |
| Identify missing evidence | Compare the three-question Builder Night form with Warsaw. Distinguish an unasked question, a blank answer and an explicit negative. Suggest questions only for active goals. |
| Separate setup from review | Keep presets and changes to active objectives in Setup. Review adjusts existing weights and shows integer seats. A change reranks undecided guests without altering decisions. |
| Make eligibility understandable | Hosts define explicit requirements. Show each failed rule and allow review. Missing evidence cannot establish failure. If exclusions share a Declined view, label unconfirmed ones separately. |
| Keep the queue usable | Preserve keyboard actions and show the source of evidence once. Measure the target of 500 decisions in 30 minutes on a suitable test cohort. |
| Make ownership visible | Show the assigned objective on each follow-up card. A second strong fit may appear as a subtle gradient. One person still has one seat and one owner. |

## Capacity and attendance

**Target behaviour.** Subtract reserved places for organisers, speakers and staff outside the guest list from the venue limit. Apply any lower Luma approval limit. Count imported and local approvals once. Preserve existing decisions and flag excess approvals if the limit falls.

For 100 venue places and five staff outside Luma, allocate at most 95 guest places. At 30% estimated drop-off, 95 approvals imply 66.5 expected guests, roughly 72 people including staff. Keep all 95 guest places committed. An attendance estimate cannot create capacity.

- Replace technical forecast controls with an optional, editable no-show estimate. Keep forecast assumptions distinct from observed attendance. Confirm the default for 50–99 guests before treating it as settled.
- Replace the demo’s numeric waitlist quota with an enabled/disabled setting. When enabled, keep the queue uncapped. A confirmed cancellation can prompt a replacement for the missing objective. A host approves every promotion.
- Test integer allocation at 50/30/20 across 30 places. Expect 15/9/6. Check that even a 50% no-show estimate cannot raise approval limits.

## Learning and outcomes

1. Keep historical outcome prediction separate from organiser preferences. Compare the learned model, rules and seniority on identical folds. Preserve the synthetic benchmark and report losses as well as gains.
2. Record owner, date, notes and outcome by guest and event. Separate pending, uncontacted, no response and confirmed results. A simulated send cannot establish a conversion.
3. Import written guest feedback separately from owner assessments. Retain anonymous responses only in aggregate. Use check-ins for no-show estimates only when attendance recording was reliable.
4. Later, let hosts review verified outcomes before retraining. Deduplicate by event and guest, use application-time features only and evaluate on held-out events. Results for guests who attended cannot establish how excluded applicants would have performed.

## Measures and boundaries

Track time to first proposal, decisions per minute, changes to recommendations, deviation from the intended room mix, forecast error and any over-capacity approvals. Measure actual hires, projects, customers and referrals separately from guest satisfaction.

Use fictional data only. Do not infer protected traits, scrape personal profiles or send real messages. Future integrations may include authorised CRM and recruiting records, permitted portfolio sources and workflow tools. Scope access by role before adding collaborators.

## Research notes for future rubric design

These examples are hypotheses for validation. The demo does not check external profiles. Never treat missing fields or unverifiable claims as evidence against someone.
| Pillar | Strong signals | Anti-signals | Where to check (links the applicant gave) |
|---|---|---|---|
| Talent | Relevant shipped work, skills matching the brand's roles, says they're open to roles, portfolio | Generic AI answers, no verifiable work, same answer pasted everywhere | GitHub, portfolio, Devpost, personal site |
| Builder / IP | Own repos with real commits, hackathon wins, papers or models in the brand's domain | Only forks or tutorial repos, a brand-new empty profile | GitHub, Hugging Face, Devpost, arXiv/Scholar, Kaggle |
| Customer | Role with buying power at a company that fits the brand's customer profile; company domain resolves; company size fits | "Founder & CEO" with no site or registry entry; sellers prospecting (agency or recruiter sales) | Company site, Companies House, Crunchbase/Dealroom |
| Amplifier | Real audience in a relevant niche, newsletter, community or society leadership, talks, press | Follower counts that look bought, engagement-bait accounts, off-topic audience | X, Substack, YouTube, LinkedIn (self-reported, link required), event listings |

Cross-pillar anti-signals: email doesn't match the claimed organisation, past no-show, duplicate applications, all-blank answers.
