"""Generate synthetic Luma-style guest exports for the Lineup hackathon demo.
All people, companies, emails and links are fictional."""
import csv, random, string, datetime as dt

random.seed(1912)

STD_COLS = ["guest_id","name","first_name","last_name","email","phone_number","created_at",
 "approval_status","checked_in_at","utm_source","utm_medium","utm_campaign","utm_term",
 "utm_content","google_click_id","meta_click_id","x_click_id","linkedin_click_id",
 "tiktok_click_id","reddit_click_id","yandex_click_id","referrer","referred_by","qr_code_url",
 "amount","amount_tax","amount_discount","currency","coupon_code","eth_address",
 "solana_address","survey_response_rating","survey_response_feedback","ticket_type_id","ticket_name"]
Q_COLS = ["What is your LinkedIn profile?","What is your X (Twitter) handle?",
 "What company do you work for?","What is your job title?","Which city are you based in?",
 "Are you currently a student?","How many people work at your company?",
 "Why do you want to attend?","What have you built or shipped recently? (links welcome)",
 "Are you open to new roles?","Would you like to demo something? If so, what?"]
OUTCOME_COLS = ["outcome_hired","outcome_shipped_winning_project","outcome_became_customer",
 "outcome_posted_about_brand"]

FIRST = ["Aleksandra","Bartosz","Chloe","Dariusz","Elif","Felix","Gosia","Hamza","Ines","Jakub",
 "Kaito","Lena","Marek","Nadia","Oskar","Priya","Quentin","Rosa","Szymon","Tara","Umar","Vera",
 "Wiktor","Ximena","Yusuf","Zofia","Adaeze","Bruno","Camille","Dev","Emeka","Freya","Gabriel",
 "Hana","Igor","Jonas","Kasia","Leo","Mila","Nikhil","Olivia","Piotr","Rahel","Sebastian","Tomasz",
 "Ula","Viktoria","William","Yara","Zain","Amira","Ben","Clara","Daniel","Ewa","Farah","Hugo",
 "Iris","Julian","Kofi","Lucia","Mateusz","Noor","Ola","Pavel","Ruth","Sami","Theo","Wen"]
LAST = ["Nowicka","Kowal","Bennett","Zielinski","Arslan","Hartmann","Lis","Qureshi","Moreau",
 "Wrobel","Tanaka","Fischer","Dudek","Haddad","Lindqvist","Raman","Laurent","Okafor","Mazur",
 "Collins","Siddiqui","Petrova","Kaczmarek","Rios","Demir","Wojcik","Eze","Costa","Dubois",
 "Mehta","Obi","Sutherland","Rossi","Sato","Volkov","Berg","Pawlak","Marsh","Novak","Iyer",
 "Grant","Sikora","Tesfaye","Krause","Jablonski","Adeyemi","Ferreira","Chen","Walsh","Nakamura"]
CITIES_OK = ["London","Warsaw"]
CITIES_BAD = ["Berlin","Lisbon","Dubai","New York","Kraków (can travel?)","Remote - Bangalore"]
REFERRERS = ["","","","LinkedIn","Luma Discover","X (Twitter)","Luma Feed","Google","Instagram",
 "ChatGPT","Partner newsletter",""]
UTM = [("","",""),("","",""),("","",""),("luma","blast","northwind_builders_night"),
 ("linkedin","social","dec_launch"),("newsletter","email","gtm_weekly")]

def rid(n, pool=string.ascii_letters + string.digits):
    return "".join(random.choice(pool) for _ in range(n))

def slug(s): return s.lower().replace(" ","-").replace("ł","l")

# ---------- archetypes ----------
STARTUPS = ["Ledgerly","Parcelwise","Quanta Desk","Brightloop","Tessel AI","Corvid Labs",
 "Mintline","Harbor Ops","Fieldnote","Orbit CRM","Stackwell","Nimbus Freight","Kestrel Health",
 "Pinegrove","Lumen Recruit","Vantage Pay","Driftwood Data","Copperleaf","Signalboard","Halcyon"]
UNIS = ["Imperial College London","UCL","King's College London","LSE","Warsaw University of Technology",
 "University of Warsaw","SGH Warsaw School of Economics","Kozminski University","QMUL"]

def a_talent():
    co = random.choice(STARTUPS + ["Bank of the North (mock)","Revolut-style fintech (mock)",
        "Allegro-style marketplace (mock)","Big4 consultancy (mock)"])
    title = random.choice(["Software Engineer","Senior Backend Engineer","ML Engineer",
        "Full-stack Engineer","Data Engineer","Founding Engineer","GTM Engineer"])
    size = random.choice(["11-50","51-200","201-1000","1000+"])
    why = random.choice([
        "Looking for my next role at an AI-first team. I want to meet people building real products, not demos.",
        "I've been automating sales ops at my current job with Python and LLMs and want to do it full time.",
        "Keen to see how your team works. Honestly I'm exploring a move in Q1 and you're on my shortlist.",
        "I build data pipelines all day and want to move closer to product and revenue teams."])
    built = random.choice([
        "Rebuilt our lead routing in TypeScript + Postgres, cut response time from 2 days to 20 minutes.",
        "Open-source CLI for syncing HubSpot to a warehouse, ~400 GitHub stars (github.com/mock/hubsync).",
        "Internal RAG search over 30k support tickets, used daily by 60 agents.",
        "Shipped an LLM eval harness for our ranking models."])
    return dict(company=co, title=title, student="No", size=size, why=why, built=built,
                open=random.choice(["Yes","Yes","Maybe, for the right team"]), demo="", arch="talent")

def a_builder():
    co = random.choice(STARTUPS + ["Independent","Freelance"])
    title = random.choice(["Founding Engineer","Indie Hacker","AI Engineer","Research Engineer",
        "CTO","Applied AI Engineer"])
    why = random.choice([
        "I want to hack on your API. I've already prototyped an agent that enriches accounts from your data.",
        "Your product has an obvious gap in signal detection and I'd like to build it in a weekend.",
        "Love building with new tools under time pressure. Won 3 hackathons this year.",
        "I build computer-vision and agent tooling and want a hard problem to chew on."])
    built = random.choice([
        "Won 1st at a London AI hackathon (Oct) with a real-time outbound agent; repo: github.com/mock/outbound-rt",
        "Built a Chrome extension that scores LinkedIn profiles against an ICP, 2k weekly users.",
        "Shipped a voice agent that books demos, live with 4 paying customers.",
        "Prototype: signal-to-email pipeline on Vercel AI SDK, demo video on X."])
    demo = random.choice(["Yes - my ICP scoring agent","Yes, a live outbound agent demo","",
                          "Happy to show the voice booking agent"])
    return dict(company=co, title=title, student=random.choice(["No","No","Yes"]),
                size=random.choice(["1-10","11-50"]), why=why, built=built,
                open=random.choice(["No","Maybe","Open to contract work"]), demo=demo, arch="builder")

def a_buyer():
    co = random.choice(STARTUPS + ["Mid-market logistics co (mock)","B2B payments scaleup (mock)",
        "HR-tech scaleup (mock)","Cybersecurity scaleup (mock)"])
    title = random.choice(["Head of Sales","VP Sales","Head of Growth","RevOps Lead",
        "Founder & CEO","COO","Head of Sales Development","Director of Revenue Operations"])
    why = random.choice([
        "Our SDRs spend half their day researching accounts by hand. I'm actively evaluating tools to fix that this quarter.",
        "We just raised our Series A and need to scale outbound from 2 to 8 reps without the quality dropping.",
        "Our CRM data is a mess and pipeline reporting takes me a full day every week. Looking for a better way.",
        "Curious what's out there for automating outbound. We tried two tools last year and churned from both.",
        "New in role, inheriting a sales stack I don't love. Want to see what modern GTM teams use."])
    built = random.choice(["Grew pipeline 3x in 12 months as first sales hire.",
        "Built our SDR team from 0 to 6.","",
        "Rolled out HubSpot + Clay across a 40-person sales org."])
    return dict(company=co, title=title, student="No",
                size=random.choice(["11-50","51-200","51-200","201-1000"]), why=why, built=built,
                open="No", demo="", arch="buyer")

def a_reach():
    co = random.choice(["GTM Weekly (newsletter)","Warsaw AI Builders (community)",
        "London RevOps Collective","Self-employed creator","Startup podcast (mock)",
        "Women in GTM Poland"])
    title = random.choice(["Community Lead","Newsletter Writer","Podcast Host","Content Creator",
        "Founder of community","Developer Advocate"])
    why = random.choice([
        "I run a 9k-subscriber GTM newsletter and write up the best events I attend.",
        "Our community has 2,500 builders in Warsaw. Would love to co-host something with you.",
        "I post daily about AI x sales on LinkedIn (~15k followers) and want material for a series.",
        "I host a startup podcast and I'm looking for guests and stories from the room."])
    return dict(company=co, title=title, student="No", size="1-10", why=why,
                built=random.choice(["Organised 20+ meetups in 2026.","Newsletter grew 0 to 9k in 18 months.",""]),
                open="No", demo="", arch="reach")

def a_mixed():
    co = random.choice(STARTUPS + UNIS + ["Consultancy (mock)","Retail bank (mock)"])
    title = random.choice(["Product Manager","Analyst","Marketing Manager","Student","Consultant",
        "Operations Associate","Designer"])
    why = random.choice(["Heard good things, want to learn more about AI in sales.",
        "Networking!","My friend is going.","Interested in GTM and AI.",
        "Want to understand how AI agents are changing marketing.", "."])
    return dict(company=co, title=title, student="Yes" if co in UNIS or title=="Student" else "No",
                size=random.choice(["1-10","11-50","51-200","1000+",""]), why=why,
                built=random.choice(["","N/A","-","University group project on churn prediction"]),
                open=random.choice(["Yes","No","Maybe"]), demo="", arch="mixed")

ARCH = [(a_talent,15),(a_builder,15),(a_buyer,15),(a_reach,10),(a_mixed,13)]

def person():
    f, l = random.choice(FIRST), random.choice(LAST)
    return f, l

def make_row(event_tag, created, p, status="pending_approval", city=None, outcomes=None):
    f, l = person()
    name = f"{f} {l}"
    if random.random() < 0.04: name = f.lower()           # messy casing like real exports
    dom = random.choice(["mockmail.dev","example.com","test-inbox.io"])
    email = f"{slug(f)}.{slug(l)}{random.randint(1,99)}@{dom}"
    src, med, camp = random.choice(UTM)
    ref = random.choice(REFERRERS)
    city = city or random.choice(CITIES_OK)
    li = f"https://linkedin.com/in/{slug(f)}-{slug(l)}-{rid(4,string.ascii_lowercase+string.digits)}"
    x = f"https://x.com/{slug(f)}{slug(l)[:3]}" if random.random() < 0.45 or p["arch"]=="reach" else ""
    row = {c:"" for c in STD_COLS+Q_COLS}
    row.update({
        "guest_id": f"gst-{rid(15)}", "name": name, "first_name": f, "last_name": l,
        "email": email, "created_at": created.strftime("%Y-%m-%dT%H:%M:%S.") + f"{random.randint(0,999):03d}Z",
        "approval_status": status, "utm_source": src, "utm_medium": med, "utm_campaign": camp,
        "referrer": ref, "qr_code_url": f"https://luma.com/check-in/evt-{event_tag}?pk={rid(15)}",
        "amount": "$0.00","amount_tax":"$0.00","amount_discount":"$0.00","currency":"usd",
        "ticket_type_id": "ttype-MOCKstandard01", "ticket_name": "Standard",
        Q_COLS[0]: li, Q_COLS[1]: x, Q_COLS[2]: p["company"], Q_COLS[3]: p["title"],
        Q_COLS[4]: city, Q_COLS[5]: p["student"], Q_COLS[6]: p["size"], Q_COLS[7]: p["why"],
        Q_COLS[8]: p["built"], Q_COLS[9]: p["open"], Q_COLS[10]: p["demo"],
    })
    if outcomes is not None:
        row.update(outcomes)
    return row

# ---------- current event: applicants to screen ----------
def current_event():
    rows, t = [], dt.datetime(2026,12,18,21,0)
    pool = [fn for fn,n in ARCH for _ in range(n)]
    random.shuffle(pool)
    for fn in pool:
        t -= dt.timedelta(minutes=random.randint(20,400))
        rows.append(make_row("MOCKbuildersNight", t, fn()))
    # 8 deliberately ineligible
    for i in range(8):
        t -= dt.timedelta(minutes=random.randint(20,400))
        fn = random.choice([a_buyer,a_builder,a_talent])
        r = make_row("MOCKbuildersNight", t, fn(), city=random.choice(CITIES_BAD))
        if i < 2:  # strong but blocked: make them very attractive
            r[Q_COLS[3]] = "VP Sales"; r[Q_COLS[6]] = "51-200"
            r[Q_COLS[7]] = "Actively evaluating outbound automation tools with budget approved for Q1."
        rows.append(r)
    # 6 borderline
    border = [
        dict(company="Stealth", title="Founder", student="No", size="1-10",
             why="Building something in GTM, can't say much yet.", built="", open="No", demo="", arch="borderline"),
        dict(company="Imperial College London", title="MSc AI student", student="Yes", size="",
             why="I built a lead-scoring model for my thesis using real CRM data from a startup partner.",
             built="Thesis: graph-based ICP scoring, 0.81 AUC on partner data.", open="Yes", demo="Maybe", arch="borderline"),
        dict(company="Big4 consultancy (mock)", title="Senior Consultant, Sales Transformation", student="No",
             size="1000+", why="I advise 5 mid-market clients on their sales stack and recommend tools.",
             built="", open="Maybe", demo="", arch="borderline"),
        dict(company="Orbit CRM", title="Account Executive", student="No", size="51-200",
             why="We sell a competing CRM and I'd like to understand the space.", built="", open="No", demo="", arch="borderline"),
        dict(company="Freelance", title="Growth hacker", student="No", size="1-10",
             why="I send 50k cold emails a month for clients and want better tools.", built="Agency with 12 clients.",
             open="No", demo="", arch="borderline"),
        dict(company="Warsaw AI Builders (community)", title="Volunteer", student="Yes", size="1-10",
             why="Helping run the community, mostly here to meet people.", built="", open="Yes", demo="", arch="borderline"),
    ]
    for b in border:
        t -= dt.timedelta(minutes=random.randint(20,400))
        rows.append(make_row("MOCKbuildersNight", t, b))
    # realistic export mess: one duplicate registration, one near-empty row, one junk answer
    dup = dict(rows[3]); dup["guest_id"] = f"gst-{rid(15)}"
    dup["email"] = dup["email"].replace("@", "+work@"); rows.append(dup)
    empty = {c:"" for c in STD_COLS+Q_COLS}
    empty.update({"guest_id": f"gst-{rid(15)}", "email": f"anon{random.randint(100,999)}@mockmail.dev",
                  "created_at": "2026-12-01T09:12:44.120Z", "approval_status": "pending_approval",
                  "qr_code_url": f"https://luma.com/check-in/evt-MOCKbuildersNight?pk={rid(15)}"})
    rows.append(empty)
    rows[10][Q_COLS[7]] = "asdf"
    rows.sort(key=lambda r: r["created_at"], reverse=True)
    return rows

# ---------- past events with outcomes (training data) ----------
PAIN_WORDS = ["by hand","manually","mess","takes me","evaluating","scale outbound","fix that"]

def outcomes_for(p, row):
    why = (p["why"] or "").lower()
    pain = any(w in why for w in PAIN_WORDS)
    title = p["title"].lower()
    senior = any(k in title for k in ["head","vp","founder","ceo","coo","director","lead"])
    mid_size = p["size"] in ("11-50","51-200","201-1000")
    eng = any(k in title for k in ["engineer","cto","hacker","developer"])
    shipped = bool(p["built"]) and p["built"] not in ("N/A","-")
    noise = lambda: random.random()
    hired = (p["arch"]=="talent" and shipped and p["open"].startswith(("Yes","Maybe")) and noise()<0.45) or noise()<0.03
    won = (p["arch"]=="builder" and shipped and noise()<0.5) or (eng and shipped and noise()<0.12)
    # non-obvious signal: naming a concrete pain drives conversion far more than seniority alone
    cust = (pain and mid_size and noise()<0.7) or (senior and mid_size and not pain and noise()<0.12) or noise()<0.02
    posted = (p["arch"]=="reach" and noise()<0.7) or (row[Q_COLS[1]] and noise()<0.15)
    b = lambda v: "TRUE" if v else "FALSE"
    return {"outcome_hired": b(hired), "outcome_shipped_winning_project": b(won),
            "outcome_became_customer": b(cust), "outcome_posted_about_brand": b(posted)}

def past_events():
    events = [("MOCKpast01","2026-03-14","Hiring night"), ("MOCKpast02","2026-06-20","GTM hackathon"),
              ("MOCKpast03","2026-09-26","Pipeline dinner")]
    rows = []
    for tag, date, label in events:
        base = dt.datetime.fromisoformat(date + "T18:00:00")
        for i in range(60):
            fn = random.choice([fn for fn,n in ARCH for _ in range(n)])
            p = fn()
            created = base - dt.timedelta(days=random.randint(1,21), minutes=random.randint(0,1400))
            r = make_row(tag, created, p, status="approved")
            r.update(outcomes_for(p, r))
            if random.random() < 0.85:
                r["checked_in_at"] = (base + dt.timedelta(minutes=random.randint(0,90))).strftime("%Y-%m-%dT%H:%M:%S.000Z")
            r["event_label"] = label; r["event_date"] = date
            rows.append(r)
    return rows

def write(path, rows, cols):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader(); w.writerows(rows)

if __name__ == "__main__":
    import sys
    out = sys.argv[1]
    cur = current_event()
    write(f"{out}/mock_luma_applicants.csv", cur, STD_COLS+Q_COLS)
    past = past_events()
    write(f"{out}/mock_luma_past_events.csv", past, ["event_label","event_date"]+STD_COLS+Q_COLS+OUTCOME_COLS)
    print(len(cur), "applicants;", len(past), "past attendees")
