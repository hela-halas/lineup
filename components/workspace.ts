import {formQuestions,formAnalysis,prepareForm} from "../lib/forms.ts"
import {formSetup} from "./formSetup.ts"
import {simulation,mergeArrivals} from "../lib/live.ts"
import {applyMeta,importExport} from "../lib/events.ts"
import {attendance,showRate} from "../lib/attendance.ts";
import { addPillar } from "../lib/pillar.ts";
import { outreach } from "../lib/followup.ts";
import { train, trainTaste } from "../lib/train.ts";
import { status, decide } from "../lib/decisions.ts";

export const esc = (v: any) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export function flags(a: any) {
    return [a.incomplete ? "Incomplete application" : "", a.junk ? "Junk answer" : "", a.duplicate ? '<button data-link="' + esc(a.duplicate) + '">Possible duplicate · ' + (a.archived ? "archived" : "current") + '</button>' : ""].filter(Boolean).join(" ");
}
import { screen, rank, refreshRanking, redistribute, signals, isPriority } from "../lib/heuristic.ts";
export function mount(root: HTMLElement, d: any, api: any, signal: AbortSignal, Papa: any, initialPage="",home?:()=>void) {
    const pending = () => d.rows.filter(a => a.decision && a.sync !== "Synced ✓");
    async function sync() {
        const rows = pending();
        const excluded = d.rows.filter(a => a.failure && !a.decision && a.sync !== "Synced ✓");
        if (excluded.length && confirm("Include these ineligible registrations as declined in the mock sync? Cancel to skip them.\n" + excluded.map(a => a.name).join("\n")))
            rows.push(...excluded);
        const next = a => ({ accept: "approved", waitlist: "waitlist", decline: "declined" }[a.decision] || "declined");
        if (!rows.length || !confirm("Sync to mock Luma? No emails will be sent.\n" + rows.map(a => a.name + " → " + next(a)).join("\n")))
            return;
        busy = true;
        for (const a of rows) {
            try {
                await api({ confirmed: true, eventId: E.event_name, sync: { guest: { id: a.id, email: a.email }, status: next(a) } });
                a.sync = "Synced ✓";
            }
            catch {
                a.sync = "Failed";
            }
        }
    }
    function board() {
        const guests = d.rows.filter(a => a.decision === "accept");
        const counts = ["Expected hires", "Meetings held", "Projects started", "Content agreed"];
        return `<h1>Follow-ups</h1><section><h2>Simulated outcomes</h2><div class="grid">${counts.map(k => `<label>${k}<strong>${guests.filter(a => a.outcome === k).length}</strong></label>`).join("")}</div><div class="row">${P.map(p => `<b style="color:${p.color}">${esc(p.name)} · ${guests.filter(a => a.acceptedTag === p.id).length}</b>`).join("")}</div></section>
 <div class="board">${d.team.map(t => `<section><h2>${esc(t.name)}</h2>${guests.filter(a => a.owner.id === t.id).map(a => {
            const p = P.find(p => p.id === a.acceptedTag) || P[0], draft = outreach(a, p);
            return `<details><summary>${esc(a.name || a.email)}<small style="color:${p.color}">${esc(p.name)} · ${esc(a.outcome || "Draft")}</small></summary><b>Pre-event brief</b><p>${esc(draft.brief)}</p><b>Follow-up draft</b><p style="white-space:pre-line">${esc(draft.draft)}</p>${a.outcome ? "Simulated ✓" : btn("send:" + a.id, "Simulate send", "primary")}</details>`;
        }).join("") || "<small>No assignments yet</small>"}</section>`).join("")}</div>`;
    }
    const { pillars: P, event: E } = d;
    let page = initialPage||(location.protocol === "file:" ? "setup" : location.pathname.slice(1) || "setup"), tab = "review", selected = "", query = "", busy = false;
    let saving = Promise.resolve();
    function persist() {
        const state = structuredClone({ ...d, past: undefined, copyMessage:undefined });
        saving = saving.then(() => api({ state })).catch(() => alert("Save failed. Keep this page open and retry."));
    }
    const highlights=new Set()
    let newestId=""
    function revealGuest(){
        if(!newestId)return
        const row=document.getElementById(newestId)
        row?.scrollIntoView?.({behavior:"smooth",block:"center"})
        newestId=""
    }
    let polling=false
    async function integrate(rows){
        if(signal.aborted)return
        const added=mergeArrivals(d,rows)
        if(!added.length)return
        for(const a of added){
            highlights.add(a.id)
            if(Object.hasOwn(d.meta.guest_counts,a.platform_status))d.meta.guest_counts[a.platform_status]++
        }
        applyMeta(d,d.meta)
        rank(d)
        if(page==="screen"){
            const scroller=root.querySelector(".scroll")
            const offset=scroller?.scrollTop||0
            const note=root.querySelector<HTMLTextAreaElement>("#note")
            const draft=note?.value,focused=note&&document.activeElement===note
            const position=note?.selectionStart
            render()
            const replacement=root.querySelector<HTMLTextAreaElement>("#note")
            if(replacement&&draft!==undefined){
                replacement.value=draft
                if(focused){replacement.focus();replacement.setSelectionRange(position,position)}
            }
            const next=root.querySelector(".scroll")
            if(next)next.scrollTop=offset
        }
        persist()
    }
    async function poll(){
        if(busy||polling||signal.aborted||page!=="screen")return
        polling=true
        try{
            const rows=await api({poll:true})
            if(!busy&&page==="screen")await integrate(rows)
            const warning=root.querySelector<HTMLElement>("#liveError")
            if(warning)warning.hidden=true
        }catch{
            const warning=root.querySelector<HTMLElement>("#liveError")
            if(warning)warning.hidden=false
        }finally{polling=false}
    }
    if(d.meta&&!d.standalone&&location.protocol!=="file:"&&typeof window!=="undefined"){
        const interval=window.setInterval(poll,5000)
        signal.addEventListener("abort",()=>window.clearInterval(interval),{once:true})
    }
    const preset = name => { E.active_preset = name; d.weights = redistribute(P, E.presets[name]); };

    if(d.meta&&!d.mapping)prepareForm(d)
    if (!d.weights)
        preset(E.active_preset || Object.keys(E.presets)[0]);
    if (P.some(p => !(p.id in d.weights) || d.screened && d.rows.some(a => a.scores && !a.scores[p.id]))) {
        d.weights = redistribute(P, d.weights);
        d.screened = false;
    }
    const btn = (action, label, cls = "", attr = "") => `<button class="${cls}" data-action="${esc(action)}" ${attr}>${label}</button>`;
    const presets = () => `<div class="row">${Object.keys(E.presets).map(k => btn("preset:" + k, esc(k), E.active_preset === k ? "active" : "")).join("")}</div>`;
    const sliders = () => `<div class="grid">${P.map(p => `<label title="${esc(p.description)}"><b style="color:${p.color}">●</b> ${esc(p.name)} <strong id="v-${p.id}">${d.weights[p.id]}%</strong><input type="range" data-weight="${p.id}" value="${d.weights[p.id]}" style="accent-color:${p.color}"></label>`).join("")}</div>`;
    const field = (key, label, type = "text") => `<label>${label}<input type="${type}" min="0" data-field="${key}" value="${esc(E[key])}"></label>`;
    E.hard_cap??=Math.ceil(E.capacity*1.2)
    E.risk??=1.65
    E.rates??={}
    if(Object.values(d.models).some((m:any)=>!Object.hasOwn(m,"negative")||m.keys?.includes("score")))retrain()
    function composition(g){
        const ceiling=Math.max(1,g.target,g.expected+g.waiting)
        const width=n=>(100*n/ceiling).toFixed(2)+"%"
        return `<div><b style="color:${g.color}">${esc(g.name)}</b>
        <small>${g.count} approvals × ${Math.round(100*g.rate)}% → ${g.expected.toFixed(1)} seats</small>
        <div class="mix" style="--tone:${g.color}" aria-hidden="true">
        <div style="width:${width(g.approved)}"></div>
        <div style="width:${width(g.expected-g.approved)}"></div>
        <div style="width:${width(g.waiting)}"></div>
        <i style="left:${width(g.target)}"></i></div>
        <small>${g.approved.toFixed(1)} approved · ${g.target.toFixed(1)} target · ${g.waiting.toFixed(1)} waitlist</small></div>`
    }
    function forecast(){
        const live=page==="screen"&&d.screened&&d.room
        const f=live||attendance(d)
        return `<div class="forecast"><h2>Approve ${f.count}${live?" total":""} → expect ${Math.floor(f.low)}–${Math.min(f.count,Math.ceil(f.high))} attendees</h2>
        <p>Mean ${f.mean.toFixed(1)} · target ${f.target} · venue cap ${f.cap} · planning estimate</p>
        ${f.mean+1e-8<f.target?"<p class='bad'>The current supply or risk limit leaves the target out of reach.</p>":""}
        ${live?live.warnings.map(w=>"<small>"+esc(w)+"</small>").join("")+"<small>Expected seats · solid approved · light proposed · striped waitlist · vertical mark target</small>":""}
        <div class="grid">${f.groups.map(g=>live?composition(g):`<label><b style="color:${g.color}">${esc(g.name)}</b><small>${g.count} approvals × ${Math.round(100*g.rate)}% → ${g.expected.toFixed(1)} seats</small></label>`).join("")}</div></div>`
    }
    function assumptions(){
        return `<section><h2>Attendance planning</h2>
        <div class="row">${field("hard_cap","Venue hard cap","number")}
        <label>Tickets<select id="paid"><option value="free">Free</option><option value="paid" ${E.paid?"selected":""}>Paid</option></select></label>
        <label>Safety margin <strong id="riskValue">${E.risk} σ</strong><input id="risk" type="range" min="0" max="3" step=".05" value="${E.risk}"></label></div>
        <details><summary>Free-event show rates by pillar</summary><p>Leave blank for size-based estimates. Paid events add 15 percentage points, capped at 95%.</p>
        <div class="grid">${P.map(p=>`<label>${esc(p.name)} (%)<input type="number" min="1" max="95" data-rate="${p.id}" placeholder="${Math.round(100*showRate(E.capacity))}" value="${E.rates[p.id]==null?"":Math.round(E.rates[p.id]*100)}"></label>`).join("")}</div></details>
        <div id="forecast">${forecast()}</div></section>`
    }
    let importNote=""
    const formPanel=()=>d.meta?formSetup(d,esc):""
    function updateFormPanel(){
        const panel=root.querySelector("#formPanel")
        if(panel)panel.innerHTML=formPanel()
    }
    function capacity(){
        const m=d.meta
        if(!m)return ""
        const approved=m.guest_counts.approved+d.rows.filter(a=>a.decision==="accept"&&!a.imported).length
        const total=d.localCapacity??m.max_capacity
        return `<div class="row"><b>Capacity ${total}</b> · ${approved} accepted · ${Math.max(0,total-approved)} remaining · Approval ${E.require_approval?"required":"optional"}</div>`
    }
    function importForm(){
        if(!d.meta)return ""
        return `<section><h2>Guest list</h2><div class="row">
        <label class="button">Import Luma guest export (CSV)<input type="file" accept=".csv,text/csv" hidden></label>
        <b>${d.rows.length} registrations</b></div>
        <p>Only new guest IDs are added. Existing answers and decisions stay unchanged. Use fictional exports only.</p>
        <small class="plusNote">Luma Plus live sync — built to Luma's documented API, not tested live.</small>
        <p class="good" role="status">${esc(importNote)}</p>
        <div class="row"><label>Capacity<input type="number" id="localCapacity" min="1" step="1" value="${d.localCapacity??d.meta.max_capacity}"></label>
        <label>Require approval<select id="localApproval"><option value="yes" ${E.require_approval?"selected":""}>Yes</option><option value="no" ${!E.require_approval?"selected":""}>No</option></select></label>
        ${field("waitlist_size","Waitlist size","number")}</div><div id="remaining">${capacity()}</div></section>`
    }
    function setup() {
        const extra = `<details><summary>＋ Add pillar</summary><form id="pillar"><div class="row"><input name="name" placeholder="Name"><input name="scorer_question" placeholder="Scoring question"><input name="outcome_label" placeholder="Optional outcome label"><select name="feature">${Object.keys(d.rows[0]?.features||{}).map(k => "<option>" + k + "</option>").join("")}</select><select name="owner_role">${d.team.map(t => "<option>" + esc(t.role) + "</option>").join("")}</select><input type="color" name="color" value="#7648cd"><button type="button" data-action="pillar">Add pillar</button></div></form></details>`;
        return `<div class="row spread"><h1>Event setup</h1>${btn("screen", busy ? "Screening…" : "Screen applicants →", "primary", busy ? "disabled" : "")}</div>
 ${importForm()}<div id="formPanel">${formPanel()}</div><section><h2>Event details</h2>
 <label>Must-invite emails or guest IDs<textarea data-field="must_invite">${esc(E.must_invite)}</textarea></label>
 <label>Brand description<textarea data-field="brand_description">${esc(E.brand_description)}</textarea></label>
 </section>
 <section><h2>What matters at this event?</h2>${presets()}${sliders()}
 <details><summary>Scoring notes</summary>${P.map(p => `<label>${esc(p.name)}<textarea data-note="${p.id}">${esc(E.pillar_notes[p.id])}</textarea></label>`).join("")}</details>${extra}</section>
 ${assumptions()}<section><h2>Eligibility rules</h2>${E.eligibility_rules.map((r, i) => `<div class="row"><select data-rule="${i}" data-key="field">${["city","company_size","demo","built","why_attend","offers_demo","has_shipped"].map(k => `<option ${k === r.field ? "selected" : ""}>${esc(k)}</option>`).join("")}</select><select data-rule="${i}" data-key="operator">${["in", "not_in", "==", "!=", "<=", ">=", "contains"].map(k => `<option ${k === r.operator ? "selected" : ""}>${esc(k)}</option>`).join("")}</select><input data-rule="${i}" data-key="value" value="${esc(r.value)}">${btn("remove:" + i, "Remove")}</div>`).join("")}${btn("add", "＋ Add rule")}</section>`;
    }
    function visible() {
        return (d.screened ? rank(d) : d.rows).filter(a => status(a) === tab && (!query || [a.name, a.email, a.title, a.company, a.city].join(" ").toLowerCase().includes(query.toLowerCase())));
    }
    const tabs = { review: "To review", accept: "Accepted", waitlist: "Waitlist", decline: "Declined", ineligible: "Ineligible" };
    function retrain(){
        d.models=train(d)
        d.taste=trainTaste(d.feedback)
        refreshRanking(d)
    }
    function model() {
        const fmt = x => x == null ? "–" : x.toFixed(3);
        const trained=Object.keys(d.models).length>0
        const finding=P.some(p=>p.outcome_label==="became_customer"&&d.models[p.id]?.top[0]?.key==="mentions_pain")
        const outcomes={hired:"getting hired",shipped_winning_project:"shipping a winning project",became_customer:"becoming a customer",posted_about_brand:"posting about the brand"}
        const weights=items=>items.map(x=>`<div class="coefficient"><div>${esc(x.name)}</div><b class="${x.w>0?"good":"bad"}">${x.w>0?"+":""}${x.w.toFixed(3)}</b></div>`).join("")||"<small>No measurable signal yet.</small>"
        const clicks=d.feedback.filter(f=>f.features&&["accept","decline"].includes(f.decision))
        const mixed=new Set(clicks.map(f=>f.decision)).size===2
        const card=p=>{
            const m=d.models[p.id]
            const title=`<h2 style="color:${p.color}">${esc(p.name)}</h2>`
            if(!m)return `<section>${title}${!p.outcome_label||d.past.filter(a=>p.outcome_label in a.outcomes).length<30?"No training data yet":"Ready to train"}</section>`
            const outcome=outcomes[p.outcome_label]||p.outcome_label.replaceAll("_"," ")
            const comparison=m.auc!=null&&m.baseline!=null&&m.auc<=m.baseline
            return `<section>${title}
            <small>Mean AUC · ${m.n} past attendees · higher is better</small>
            <table><thead><tr><th>Seniority only</th><th>Hand-written rules</th><th>Learned from history</th></tr></thead>
            <tbody><tr><td>${fmt(m.seniority)}</td><td>${fmt(m.baseline)}</td><td>${fmt(m.auc)}</td></tr></tbody></table>
            ${comparison?`<p class="comparison">Matches hand-written rules, so it recovered our best guess from data alone. ${m.auc<m.baseline?"The learned mean is "+fmt(m.baseline-m.auc)+" AUC lower.":""}</p>`:""}
            <h3>What predicts ${esc(outcome)}</h3><small>standardised weight</small>${weights(m.top)}
            <h3>Counts against</h3><small>standardised weight</small>${weights(m.negative?[m.negative]:[])}
            </section>`
        }
        return `<div class="row spread"><h1>Learning loop</h1>${btn("train",trained?"Retrain":"Train","primary")}</div>
        ${finding?"<h2>Learned from past events alone, without being told: describing a concrete pain is the top signal for becoming a customer.</h2>":""}
        <p>${trained?`Logistic regression trained on ${d.past.length} past attendees, 5-fold cross-validated. Features are defined by us; the model learns their weights.`:"Train on "+d.past.length+" past attendees to compare historical outcomes."}</p>
        <section class="taste"><h2>Your taste</h2>
        <b>${d.taste?.n||0} decisions learned · re-ranked ${d.reranked||0} applicants</b>
        <small>Only accept and decline clicks shape this ranking adjustment. Historical outcomes and their probabilities stay separate.</small>
        ${d.taste?`<h3>Top signals · standardised weight</h3>${weights(d.taste.top)}<small>Positive weights favour approval. Negative weights favour decline. ${d.taste.top.length<3?"Fewer than three features have measurable weights so far.":""}</small>`:""}
        ${!mixed?`<p>${clicks.length} eligible clicks recorded. Add at least one accept and one decline, then retrain.</p>`:clicks.length!==(d.taste?.n||0)?"<p>Train again to include the latest decisions.</p>":""}
        </section>
        <div class="models history">${P.map(card).join("")}</div>`
    }
    function review() {
        const body=table()
        const count = d.rows.filter(a => a.decision).length, n = d.rows.filter(a => !a.archived).length;
        return `<div class="row spread"><h1>Review queue</h1>${d.screened ? btn("bulk", "Accept all suggested accepts") : btn("screen", "Screen applicants →", "primary")}</div>
 ${d.meta?`<div class="row">${btn("simulate","Simulate new Luma registration")}<small id="liveError" hidden>Live updates interrupted. Retrying…</small></div>`:""}
 <section>${capacity()}${presets()}${sliders()}<label>Trust historical model <strong id="pct">${Math.round((d.trust ?? .5) * 100)}%</strong><input type="range" id="trust" value="${(d.trust ?? .5) * 100}"></label><div class="row"><progress max="${n}" value="${count}"></progress>${count} of ${n} reviewed · ${d.rows.length} registrations</div></section>
 <div id="forecast">${forecast()}</div><div class="row tabs">${Object.entries(tabs).map(([k, v]) => btn("tab:" + k, v + " " + d.rows.filter(a => status(a) === k).length, k === tab ? "active" : "")).join("")}<input id="search" placeholder="Search applicants" value="${esc(query)}"></div>
 <div id="results">${body}</div><small>J / K move · A accept · W waitlist · D decline · Esc close</small>${panel()}`;
    }
    function panel() {
        const a = d.rows.find(a => a.id === selected);
        if (!a)
            return "";
        return `<div class="shade" data-close="1"></div><aside>${btn("close", "×", "close")}<h2>${esc(a.name || a.email)}</h2>${esc([a.title, a.company, a.city].filter(Boolean).join(" · "))}<small>LinkedIn (mocked) · ${esc(a.linkedin_url || "–")}</small>${flags(a)}
 ${d.taste&&a.rank&&!a.decision?`<small>Your taste · ${a.preference>0?"+":""}${a.preference.toFixed(2)} ranking adjustment</small>`:""}
 <p>Self-reported application · ${esc(a.verdict)} · ${esc(a.confidence)} confidence</p>
 <ol>${(a.reasons||[]).map(r=>"<li>"+esc(r)+"</li>").join("")}</ol><p>${esc(a.summary)}</p>
 ${a.suggestion ? `<span class="${a.suggestion}">Suggest ${a.suggestion}</span> · ${a.total.toFixed(2)} / 10 · ${a.source}` : ""}
 ${a.imported ? "Luma · "+esc(a.platform_status) : !d.screened ? "Screen applicants to start review." : a.failure ? btn("override", "Override and review") : a.archived ? "" : `<textarea id="note" placeholder="Optional decision note">${esc(a.note)}</textarea><div class="row">${["accept", "waitlist", "decline"].map(k => btn("decide:" + k, tabs[k] === "Accepted" ? "Accept" : k === "decline" ? "Decline" : "Waitlist", k === "accept" ? "primary" : "")).join("")}</div>`}
 ${P.map(p => { const s = a.scores?.[p.id]; const evidence=signals(a,p);return !s ? "" : s.unknown?`<article><b>${esc(p.name)} · Unknown</b><small>${esc(s.reason)}</small></article>`:`<article><b style="color:${p.color}">${esc(p.name)} · ${(a.fit?.[p.id]??0).toFixed(2)} fit</b>
 ${evidence.positive.map(v=>'<div class="good">＋ '+esc(v)+'</div>').join("")}
 ${evidence.negative.map(v=>'<div class="bad">− '+esc(v)+'</div>').join("")}
 <small>Couldn’t verify independently · self-reported</small><p>${esc(s.reason)}</p><q>${esc(s.evidence)}</q><small>${a.source} · ${s.score.toFixed(1)} · ${s.prob == null ? "No trained model" : "Historical probability " + (100 * s.prob).toFixed(1) + "%"}</small></article>`; }).join("")}
 ${Object.keys(a.otherAnswers||{}).length?`<article><b>Other answers</b>${Object.entries(a.otherAnswers).map(([q,value])=>`<p>${esc(q)}<br>${esc(value)}</p>`).join("")}</article>`:""}
 <article><b>Why attend?</b><p>${esc(a.why_attend)}</p><b>Recent work</b><p>${esc(a.built)}</p>Demo · ${esc(a.demo)}<br>Open to roles · ${esc(a.open_to_roles_raw)}</article></aside>`;
    }
    function table() {
        const rows = visible();
        if (!rows.length)
            return "<section>No matching registrations.</section>";
        return `<div class="scroll"><table><thead><tr><th>#</th><th>Applicant</th><th>Verdict · host review</th><th>City</th><th>Total</th>${P.map(p => `<th style="color:${p.color}">${esc(p.name)}</th>`).join("")}<th>Suggestion</th><th>Decision</th><th>Sync</th><th>Owner</th></tr></thead><tbody>${rows.map(a => `<tr class="${highlights.has(a.id)?"arrived":""}" data-id="${esc(a.id)}" id="${esc(a.id)}"><td>${a.rank || "–"}</td><td><b>${esc(a.name || a.email)}</b>${highlights.has(a.id)?'<span class="accept">New</span>':""}<small>${esc([a.title, a.company].filter(Boolean).join(" @ "))}</small>${flags(a)}${isPriority(a,E)?" · Priority":""}<small>Self-reported${a.sector?" · "+esc(a.sector):""}</small></td><td class="why">${d.screened?`<span class="${a.suggestion||""}">${esc(a.verdict)}</span> · ${esc(a.confidence)} confidence<small>${esc(a.reasons[0])}</small>`:"–"}</td><td>${esc(a.city)}</td><td title="${esc(a.reason)}"><b>${a.total?.toFixed(1) ?? "–"}</b><small>${a.total != null ? a.source : ""}</small></td>${P.map(p => { const s = a.scores?.[p.id]; return `<td title="${esc(s ? s.reason + " · “" + s.evidence + "”" : "")}">${s?.final != null ? `<i style="background:linear-gradient(to right,${p.color} ${s.final * 10}%,#ebedf3 0)"></i> ${s.final.toFixed(1)}` : "–"}</td>`; }).join("")}<td>${a.suggestion ? `<span class="${a.suggestion}">Suggest ${a.suggestion}</span>` : esc(a.failure)}</td><td>${a.decision ? tabs[a.decision] : a.imported?esc(a.platform_status):"–"}</td><td>${a.sync === "Failed" ? btn("sync", "Failed · Retry") : a.sync || "–"}</td><td>${esc(a.owner?.name || "–")}</td></tr>`).join("")}</tbody></table></div>`;
    }
    function render() {
        root.innerHTML = `<header><div class="row"><b class="logo">◩ Lineup</b>${home?btn("events","Events"):""}${Object.entries({ setup: "Setup", screen: "Review", train: "Model", followup: "Follow-ups" }).map(([k, v]) => btn("go:" + k, v, page === k ? "active" : "")).join("")}<small>${esc(E.event_name)}</small>${page === "screen" ? btn("sync", "Sync " + pending().length + " decisions to Luma", "primary") : ""}</div></header><main>${d.demo ? "<p>Demo mode · changes not saved</p>" : ""}${page === "setup" ? setup() : page === "train" ? model() : page === "followup" ? board() : review()}</main><footer>Built at the Codex for GTM Engineering Hackathon, Warsaw, 19 Dec 2026.</footer>`;
    }
    function choose(k) {
        const a = d.rows.find(a => a.id === selected);
        if (!a || !d.screened)
            return;
        const rows = visible(), i = rows.indexOf(a);
        decide(d, a, k, (document.getElementById("note") as HTMLTextAreaElement)?.value || "");
        selected = visible()[i]?.id || "";
        persist();
        render();
    }
    if (typeof document !== "undefined")
        document.addEventListener("keydown", e => {
            if (page !== "screen" || busy || e.ctrlKey || e.metaKey || e.altKey || e.repeat)
                return;
            if (e.key === "Escape") {
                selected = "";
                render();
                return;
            }
            if ((e.target as HTMLElement).matches("input,textarea,select"))
                return;
            const key = e.key.toLowerCase(), rows = visible(), i = rows.findIndex(a => a.id === selected);
            if (["j", "k"].includes(key)) {
                selected = rows[Math.max(0, Math.min(rows.length - 1, i + (key === "j" ? 1 : -1)))]?.id;
                render();
            }
            const action = { a: "accept", w: "waitlist", d: "decline" }[key];
            if (action && selected)
                choose(action);
        }, { signal });
    root.onclick = async (e) => {
        const target = e.target as HTMLElement;
        if (target.dataset.close) {
            selected = "";
            render();
            return;
        }
        const row = target.closest<HTMLElement>("tr[data-id]");
        if (row && !target.closest("button")) {
            selected = row.dataset.id;
            render();
            return;
        }
        const el = (e.target as HTMLElement).closest("button");
        if (!el || busy)
            return;
        if (el.dataset.link) {
            selected = el.dataset.link;
            render();
            return;
        }
        if(el.dataset.action==="events"){await saving;home?.();return}
        const [act, ...args] = (el.dataset.action || "").split(":"), id = args.join(":");
        try {
            if(act==="copy"||act==="keep"){
                const item=formAnalysis(d).suggestions.find(x=>x.field===id)
                if(!item)return
                if(act==="copy"){
                    const text=[item.wording,...(item.options||[])].join("\n")
                    try{await navigator.clipboard.writeText(text);d.copyMessage="Question copied."}
                    catch{prompt("Copy this question",text)}
                }else{
                    const accepted=new Set(d.acceptedQuestions||[])
                    if(accepted.has(id))accepted.delete(id)
                    else accepted.add(id)
                    d.acceptedQuestions=[...accepted]
                    d.copyMessage=""
                }
            }
            if(act==="simulate"){
                busy=true
                await saving
                const result=await api({webhook:simulation(d)})
                tab="review";query="";selected=""
                const items=result.rows??await api({poll:true})
                const incoming=items.find(a=>!d.rows.some(x=>x.id===a.id))
                await integrate(items)
                if(incoming){
                    newestId=incoming.id
                    tab=status(d.rows.find(a=>a.id===newestId))
                }
            }
            if (act === "send") {
                const a = d.rows.find(a => a.id === id && a.decision === "accept");
                if (a)
                    a.outcome = outreach(a, P.find(p => p.id === a.acceptedTag) || P[0]).outcome;
            }
            if (act === "sync")
                await sync();
            if (act === "pillar") {
                const input = Object.fromEntries(new FormData(document.getElementById("pillar") as HTMLFormElement));
                addPillar(structuredClone(d), input);
                await api({ pillar: input });
                addPillar(d, input);
            }
            if (act === "train") {
                retrain();
            }
            if (act === "go") {
                page = id;
                if(page==="train")refreshRanking(d);
                selected = "";
                query = "";
            }
            if (act === "close")
                selected = "";
            if (act === "tab") {
                tab = id;
                query = "";
                selected = "";
            }
            if (act === "decide") {
                choose(id);
                return;
            }
            if (act === "override" && d.screened) {
                const a = d.rows.find(a => a.id === selected);
                a.failure = "";
                a.override = true;
                a.sync = "not synced";
                tab = "review";
                rank(d);
            }
            if (act === "bulk") {
                const all = rank(d).filter(a => !a.decision && a.suggestion === "accept");
                if (all.length && confirm("Accept these guests?\n" + all.map(a => a.name).join("\n")))
                    all.forEach(a => decide(d, a, "accept"));
            }
            if (act === "preset"){preset(id);if(d.screened)rank(d)}
            if (act === "add" || act === "remove")
                d.screened = false;
            if (act === "add")
                E.eligibility_rules.push({ field: "city", operator: "in", value: [] });
            if (act === "remove")
                E.eligibility_rules.splice(+id, 1);
            if (act === "screen") {
                busy = true;
                render();
                screen(d);
                const results = await api({ screen: d.rows, event: E }).catch(() => ({}));
                for (const a of d.rows)
                    if (results[a.id])
                        Object.assign(a, results[a.id]);
                rank(d);
                page = "screen";
                query = "";
                tab = "review";
                selected = "";
            }
            persist();
            if (!d.standalone&&location.protocol !== "file:")
                history.replaceState(null, "", "/"+page+(d.meta?"?event="+encodeURIComponent(d.meta.id):""));
        }
        catch (error) {
            alert(error.message);
        }
        finally {
            busy = false;
            render();
            revealGuest();
        }
    };
    root.oninput = e => {
        const input = e.target as HTMLInputElement, { weight, field, note, rule, key } = input.dataset;
        if (input.id === "trust") {
            d.trust = +input.value / 100;
            document.getElementById("pct").textContent = input.value + "%";
            document.getElementById("results").innerHTML = table();
        }
        if (input.id === "search") {
            query = input.value;
            document.getElementById("results").innerHTML = table();
        }
        if (weight) {
            E.active_preset = "";
            d.weights = redistribute(P, d.weights, weight, +input.value);
            root.querySelectorAll<HTMLInputElement>("[data-weight]").forEach(x => { x.value = d.weights[x.dataset.weight]; document.getElementById("v-" + x.dataset.weight).textContent = x.value + "%"; });
            if(page==="setup")updateFormPanel()
            root.querySelectorAll('[data-action^="preset"]').forEach(x => x.classList.remove("active"));
            if (page === "screen")
                document.getElementById("results").innerHTML = table();
        }
        if (field)
            E[field] = input.type === "number" ? Math.max(0, Math.floor(+input.value)) : input.value;
        if(input.id==="paid")E.paid=input.value==="paid"
        if(input.id==="risk"){
            E.risk=+input.value
            document.getElementById("riskValue").textContent=E.risk+" σ"
        }
        if(input.dataset.rate){
            if(input.value==="")delete E.rates[input.dataset.rate]
            else E.rates[input.dataset.rate]=Math.min(95,Math.max(1,+input.value))/100
        }
        if(input.id==="trust"||weight||field||input.dataset.rate||["paid","risk"].includes(input.id)){
            const box=document.getElementById("forecast")
            if(box)box.innerHTML=forecast()
        }
        if (note)
            E.pillar_notes[note] = input.value;
        if (field || rule || note || input.dataset.rate || ["paid","risk"].includes(input.id))
            d.screened = false;
        if (rule) {
            const r = E.eligibility_rules[+rule];
            r[key] = input.value;
            r.value = ["in", "not_in"].includes(r.operator) ? String(r.value).split(",").map(s => s.trim()) : String(r.value);
        }
    };
    root.onchange = async (e) => {
        const input = e.target as HTMLInputElement;
        if(input.dataset.map!=null){
            const q=formQuestions(d.meta)[+input.dataset.map]
            prepareForm(d,{[q.label]:{field:input.value,confidence:"Confirmed",source:"Host"}})
            if(d.screened)screen(d)
            updateFormPanel()
            const details=root.querySelector<HTMLDetailsElement>("#formPanel details")
            if(details)details.open=true
            persist()
            return
        }
        if(input.id==="localCapacity"||input.id==="localApproval"){
            if(input.id==="localCapacity"){
                if(!Number.isSafeInteger(+input.value)||+input.value<1){input.value=String(d.localCapacity??d.meta.max_capacity);return}
                d.localCapacity=+input.value
            }else d.localApproval=input.value==="yes"
            applyMeta(d,d.meta)
            if(d.screened)rank(d)
            document.getElementById("remaining").innerHTML=capacity()
            document.getElementById("forecast").innerHTML=forecast()
        }
        if (!input.files) {
            if (input.id !== "note")
                persist();
            return;
        }
        if (input.files?.length)
            try {
                const result = Papa.parse(await input.files[0].text(), { header: true, skipEmptyLines: true });
                if (result.errors.length || !result.data.length)
                    throw Error("Check the CSV headers and quoting.");
                const knownMappings=new Set(Object.keys(d.mapping||{}))
                const report=importExport(d,result.data)
                const unknown=formQuestions(d.meta).filter(q=>!knownMappings.has(q.label))
                if(unknown.length){
                    const matches=await api({mapQuestions:unknown}).catch(()=>({}))
                    prepareForm(d,matches)
                }
                importNote=report.added+" added · "+report.skipped+" duplicate guest IDs skipped"
                persist()
                render()
            }
            catch (error) {
                alert(error.message);
            }
    };
    for(const a of d.rows)if(a.receivedAt&&a.receivedAt>(d.lastVisit||0))highlights.add(a.id)
    if(d.meta){d.lastVisit=Date.now();persist()}
    render();
}
