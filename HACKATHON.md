# HACKATHON.md — event context for Lineup

These notes capture the Warsaw hackathon context on 19 December 2026. For current features see [README](README.md). For proposed changes see [OKRS](OKRS.md). Section 1 of [AGENTS](AGENTS.md) covers the demo rules.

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

## 5. Demo and judging

**Opening.** Two organisers can look at the same guest list and want very different rooms. Lineup helps them ask better questions, choose who to invite and give every accepted guest a follow-up owner.

| Time | Show | Point to make |
|---|---|---|
| 0:00–0:35 | Open Builder Night and inspect its three questions. | A form can tell us what someone built without telling us whether they want a new role. |
| 0:35–1:25 | Screen 314 fictional hackathon registrations. Adjust the 60/40 split and inspect a recommendation. | The proposed room changes with the host’s priorities. A person can fit two goals and occupy one seat. |
| 1:25–2:05 | Make an acceptance and a decline. Open Learning and retrain. | Preferences affect ranking. The historical model uses a separate set of 180 fictional attendees. |
| 2:05–2:45 | Open the accepted guest’s brief, owner and draft. | The host can see who will follow up and why. All sends and outcomes are simulated. |
| 2:45–3:00 | Return to the guest list. | A future test would measure time saved and completed meetings, hires or shipped projects. |

**Technical evidence.** Customer AUC averaged 0.814 for seniority, 0.883 for rules and 0.861 for learned predictions across the same five folds. The strongest positive learned feature was describing a concrete problem. These are synthetic benchmark results.

**Business case.** At three minutes per application, 300 applications take 15 staff hours. This illustrates the workload. Measure actual review time before claiming savings.

## 6. Submission checklist

- [ ] Verify the final build and local walkthrough without keys.
- [ ] Open the standalone HTML offline and record a short backup demo.
- [ ] Verify any hosted URL and its offline route before adding links to the README.
- [ ] Confirm the submission channel, deadline and repository access requirements with the hosts.

## 7. Demo boundaries

Use the fictional Northwind AI workspace. Keep credentials, guest exports and caches outside Git. Luma API reads have mock coverage only. Demonstrate simulated arrivals and confirmed mock sync. Show public link import only after verifying it in the build being presented.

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
