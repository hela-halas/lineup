# HACKATHON.md — event context for Lineup

Codex: read this after AGENTS.md. It explains the event, the tools available and what the judges reward. **It does not override AGENTS.md Section 1.** Where it asks for a change to the build, Section 7 of this file lists it.

Last checked: 19 Dec 2026, ~14:10 CET.

---

## 1. Event logistics

| Item | Detail |
|---|---|
| Event | Codex for GTM Engineering Hackathon, Warsaw |
| Date and time | Sat 19 Dec 2026, 10:00–18:00 CET (kickoff started ~30 min late) |
| **Submission deadline** | **~17:30 CET**. The method (form/link) isn't published, so ask the hosts. |
| Host company | viktor.com (Warsaw AI startup) |
| Presented by | Codex Community Events (OpenAI's Codex community programme) |
| Hosts | Artur Wala (co-founder, GTM Tech Week), Maks Majer, Janusz Gradonski |
| Teams | Solo or up to 3 |
| Brief | Bring one GTM task you still do by hand and build a working version with Codex in one day |
| Venue notes | Wi-Fi is unreliable: use a phone hotspot or local models. All rooms are open. Keep spaces tidy. |

### Prizes
- Everyone: $100 Codex credits + $50 OpenAI API credits.
- 1st: $1,000 API credits per team + 3 months ChatGPT Pro.
- 2nd: $500 API credits per team + 3 months ChatGPT Pro.
- 3rd: $250 API credits per team + 3 months ChatGPT Pro.
- Viktor side challenge (from the kickoff slides): "Outbound that runs itself. Every employee sells." $500 in Viktor credits, mock data only. The full brief is behind a QR code on the slide. Lineup is a loose fit for this, so the main prize is the target.

### Judging criteria (announced at kickoff)
1. **Technical excellence**
2. **Creativity**
3. **Real business impact**

Using Vercel or Viktor is encouraged but **does not affect scoring**. Don't spend build time on sponsor integrations for points.

---

## 2. What is available

| Tool | What you get | How to access |
|---|---|---|
| **Codex** | $100 credits | Builds the app. |
| **OpenAI API** | $50 credits | Use through Vercel AI Gateway (one key, model fallbacks). |
| **Vercel AI Cloud** | v0, AI SDK, AI Gateway, Workflows, Sandbox, Fluid compute | Deploy the app here for a public URL. Mentor: Dom Sipowicz (FDE). |
| **e2e (YC)** | Agent-driven app testing | `npx e2e explore "use this like an event organiser on day one and report what looks wrong"`, `npx e2e run` for plain-sentence tests. Mentor: Bartek Szafranow. |
| **Zynt** | Buying-signal feed (new leader, funding, hiring, expansion, buyer voice, **events**) | Free 7-day trial today. `codex mcp add zynt --url https://app.getzynt.com/mcp`, plus REST API and webhooks. Mentor: Wojtek Ozimek (CTO). Optional for Lineup. |
| **Viktor** | AI employee in Slack/Teams/Google Chat/email. Free plan includes up to $100 credits. | No public API or MCP is described. Not needed in the build. Mentor: Antoni Olendzki (GTM). |
| **Nursa** | "GTM Brain" concept: account wiki + knowledge base + live tools feeding one agent decision | Concept only. Lineup's eligibility gate + scoring is the same pattern. |

### Mentors on site
Dom Sipowicz (Vercel), Antoni Olendzki (Viktor), Bartek Pucek (Thinking.Inc / angel investor), Bartek Szafranow (e2e), Wojtek Ozimek (Zynt), Piotr Wołodko (fonio.ai). Judges are not published; assume they come from the hosts and mentors.

---

## 3. What to use for Lineup (decision)

- **Build:** Codex → Next.js app (as AGENTS.md says).
- **Models:** OpenAI models through Vercel AI Gateway. It's an OpenAI-backed event, and the $50 API credits cover it.
- **Deploy:** Vercel, so judges get a live URL. Keep a localhost fallback.
- **Test:** one `npx e2e explore` pass before submission. Show it briefly in the demo.
- **Skip:** Zynt and Viktor integrations. They don't add points and cost time. Mention them in the pitch as where Lineup could plug in.

---

## 4. Who is in the room, and what they care about

### viktor.com (host)
- AI "employee" that takes an outcome with a deadline, plans the work and asks for sign-off before irreversible steps (spending money, sending anything outside the company).
- Raised a $100M Series B at a $2B valuation on 7 Dec 2026, led by DST Global with Accel, Balderton and others. This was ten months after launch and seven months after a $75M Series A. About $50M annualised revenue by September, 80,000+ signed-up teams, ~50 staff.
- Company ethos: do any task once, then delegate it to Viktor forever.
- **Relevance to Lineup:** Viktor Jobs' own example job is selling out a launch event. Lineup is **complementary**: Viktor fills the room, Lineup decides who gets in and what each guest is worth after the event. Pitch it that way, never as a competitor.

### Bartek Pucek (mentor, angel investor)
- Founder (Thinking.Inc per Luma; public profiles also list Proofs, AI agents for sales engineering). Angel in ElevenLabs, Viktor (via Zeta Labs), Wordware, SalesPatriot and others.
- Invests pre-seed/seed in AI, developer APIs and SaaS. Expect questions on: is it product-led, who pays, is there an API, how big is the problem.

### Piotr Wołodko (mentor, GTM Lead at fonio.ai)
- fonio.ai: voice-AI receptionist growing into a communication OS, 15,000+ customers.
- His kickoff talk (likely the judges' lens):
  - The human part of GTM can't be replaced.
  - Work backwards from your best customers: retention and quality, not top-of-funnel metrics.
  - KPIs should be end outcomes (qualified demos *held*, not demos booked).
  - Opening a market is like running a franchise: a repeatable motion.
  - The hard problem is no longer *how* to build but *what* to build.
- He mentioned helping build a **"Builders Fund" with Viktor**. **No public information was found.** Ask him about it in person if relevant.

### Artur Wala (host, GTM Tech Week co-founder)
- Automate anything you do for the third time in a week.
- Good workflows: boring repeated steps → clear output → an expert checks the result.

### Investor lens (DST Global's framing of Viktor)
"From AI as a co-pilot to AI as a co-worker." Judges with investor backgrounds will reward something that **does a whole job end to end with a human approving**, not a chat assistant.

---

## 5. What the judges will look for, mapped to Lineup

| Criterion | What scores | How Lineup shows it |
|---|---|---|
| Technical excellence | Working end to end, deployed, robust | Live Vercel URL; model scoring + trained per-pillar model + config-driven pillars + live retrain; works offline via cache/heuristic |
| Creativity | Not another outbound agent | "Why is the brand hosting this event?" sliders reshuffle the same applicant pool live |
| Real business impact | Outcome KPIs, a real repeated task, human in the loop | Dashboard shows expected hires, meetings **held** and projects, not "guests accepted". Humans make every decision. Numbers: 300 applicants × 3 min ≈ 15 h of screening per event, cut to minutes. |

### Pitch framing (README and demo)
- **Problem:** event teams screen hundreds of applicants by hand, pick guests who don't match why the event exists, and lose follow-up afterwards.
- **One line:** "Lineup turns events into measurable pipeline, hires and builders."
- **Four pillars** (why companies host events, defined by what the brand gets from a guest): Talent (labour), Builder / IP (output), Customer (money or usage), Amplifier (audience).
- **Principle tie-ins:** trained on past-event outcomes = "work backwards from your best customers"; human approval = "the human part can't be replaced"; outcome dashboard = "KPIs are end outcomes".
- **Never call it "event management".**

---

## 6. Submission checklist (target 17:15)

- [ ] Repo `hela-halas/lineup` switched to **public**: `gh repo edit --visibility public --accept-visibility-change-consequences`
- [ ] Live Vercel URL in the README
- [ ] README: problem, one-liner, four pillars, how training works, how to run, env vars
- [ ] 60-second backup screen recording of the AGENTS.md Section 10 demo
- [ ] `data/cache/` committed after one full run with a key, so the demo works without Wi-Fi
- [ ] Submit via the hosts' method before ~17:30

---

## 7. Build changes for Codex (in addition to AGENTS.md)

These are small and must not break AGENTS.md Section 1.

1. **Model config:** read the model id from env `LINEUP_MODEL` (default: a fast, cheap OpenAI model available in Vercel AI Gateway). Document it in the README.
2. **Offline-safe demo:** after the first full scoring run with a key, `data/cache/*.json` must be committed so the deployed and local demo both work with no network. The heuristic fallback stays.
3. **Outcome dashboard wording:** the `/followup` strip shows *expected hires, meetings held, projects started, content agreed*, never "guests accepted" alone.
4. **Vercel-ready:** the app must build with `npm run build` and run on Vercel with only `AI_GATEWAY_API_KEY` (and optional `LINEUP_MODEL`, `LUMA_API_KEY`) set. Runtime writes to `data/` must fail soft on Vercel's read-only filesystem: keep state in memory with a "demo mode: changes not saved" banner.
5. **README pitch section:** add the problem, one-liner and pillar framing from Section 5 above.
6. **Footer line:** "Built at the Codex for GTM Engineering Hackathon, Warsaw, 19 Dec 2026."

---

## 8. Still unknown (ask at the venue)

- How and where to submit, and the exact deadline.
- Who the judges are.
- Whether the Viktor $500 challenge allows entering alongside the main prize (QR brief).
- What the "Builders Fund" with Viktor is.

## Sources

- Luma event page: https://luma.com/codex-gtm-warsaw
- Kickoff talk notes (Granola, 19 Dec 2026, 11:30): judging criteria, deadline, Wi-Fi, Piotr Wołodko's principles
- Kickoff slides (photos): Viktor, Zynt, Nursa, e2e, Vercel briefs
- viktor.com product page: https://viktor.com
- The Next Web on Viktor's Series B: https://thenextweb.com/news/viktor-ai-employee-100m-series-b-2b-valuation-dst-global
- Tech Funding News on Viktor's Series B: https://techfundingnews.com/viktor-100m-series-b-dst-global-2b-valuation/
- Bartek Pucek profiles: https://www.efcongress.com/osoby/bartek-pucek/ , https://village.ai/person/bartek-pucek-NDM4NjQ4
- GTM Tech Week x OpenAI meetup (Artur Wala): https://luma.com/gtm-yadx
