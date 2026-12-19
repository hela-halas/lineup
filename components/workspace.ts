import {formQuestions,formAnalysis,prepareForm} from "../lib/forms.ts"
import {formSetup} from "./formSetup.ts"
import {simulation,mergeArrivals} from "../lib/live.ts"
import {applyMeta,importExport} from "../lib/events.ts"
import {attendance,showRate,roomSize,approvedGuest,anonymousApprovals,seatTargets,setSeats} from "../lib/attendance.ts";
import { addPillar, initialiseLibrary } from "../lib/pillar.ts";
import { outreach,assign } from "../lib/followup.ts";
import {resultForm,outcomesPanel} from "./outcomes.ts"
import {importSatisfaction,completedExamples,recordOutcome} from "../lib/outcomes.ts"
import { train, trainTaste, learnCompleted } from "../lib/train.ts";
import { status, decide } from "../lib/decisions.ts";

let lineupStarSequence = 0;
const lineupStarNamespace = Math.random().toString(36).slice(2, 9);
export function lineupStar(size = 32) {
    const id = `lineup-star-${lineupStarNamespace}-${++lineupStarSequence}`;
    return `<svg class="lineup-star" width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}-body" x1="10" y1="4" x2="29" y2="36" gradientUnits="userSpaceOnUse"><stop stop-color="#FFF2A1"/><stop offset=".48" stop-color="#F6D665"/><stop offset="1" stop-color="#D5A835"/></linearGradient><linearGradient id="${id}-face" x1="13" y1="6" x2="24" y2="29" gradientUnits="userSpaceOnUse"><stop stop-color="#FFF8CC"/><stop offset="1" stop-color="#F5D66B"/></linearGradient></defs><path d="M20 3 25.35 13.83 37.3 15.57 28.65 24 30.7 35.9 20 30.28 9.3 35.9 11.35 24 2.7 15.57 14.65 13.83 20 3Z" fill="url(#${id}-body)" stroke="#CFA741" stroke-width=".65" stroke-linejoin="round"/><path d="M20 3 20 21 14.65 13.83Z M2.7 15.57 20 21 11.35 24Z M9.3 35.9 20 21 20 30.28Z M30.7 35.9 20 21 28.65 24Z M37.3 15.57 20 21 25.35 13.83Z" fill="url(#${id}-face)"/><path d="M20 3 25.35 13.83 20 21Z" fill="#FFE79B"/><path d="M20 21 28.65 24 30.7 35.9Z" fill="#DDB64E" fill-opacity=".6"/><path d="M20 3 14.65 13.83 2.7 15.57" stroke="#FFF7C9" stroke-width=".8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
export function uiIcon(name: string) {
    const paths: Record<string, string> = {
        "arrow-left": '<path d="m12 5-7 7 7 7M5 12h14"/>',
        "arrow-right": '<path d="m12 5 7 7-7 7M5 12h14"/>',
        "chevron-right": '<path d="m9 5 7 7-7 7"/>',
        "chevron-down": '<path d="m6 9 6 6 6-6"/>',
        close: '<path d="m6 6 12 12M18 6 6 18"/>',
        check: '<path d="m5 12 4 4L19 6"/>',
        search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
        sync: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 7a7 7 0 0 1 11.5-2L20 8M4 16l2.4 3A7 7 0 0 0 17.9 17"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M21 20v-2a6 6 0 0 0-4-5.65"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 11h18M7 15h3"/>',
        setup: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="2" fill="currentColor" stroke="none"/>',
        review: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 8 1 1 2-2M14 8h2m-8 7 1 1 2-2M14 15h2"/>',
        model: '<path d="M4 20h16M7 16v-4M12 16V8M17 16V4"/>',
        followup: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
        external: '<path d="M14 3h7v7M21 3l-9 9M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/>',
        shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
        more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
    };
    return `<svg class="ui-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${paths[name] || paths["chevron-right"]}</svg>`;
}
export const esc = (v: any) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export function flags(a: any) {
    return [a.incomplete ? "Incomplete application" : "", a.junk ? "Junk answer" : "", a.duplicate ? '<button data-link="' + esc(a.duplicate) + '">Possible duplicate · ' + (a.archived ? "archived" : "current") + '</button>' : ""].filter(Boolean).join(" ");
}
import { screen, rank, refreshRanking, redistribute, signals, isPriority } from "../lib/heuristic.ts";
export function mount(root: HTMLElement, d: any, api: any, signal: AbortSignal, Papa: any, initialPage="",home?:()=>void,navigate?:(page:string)=>void) {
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
        const guests = d.rows.filter(a => approvedGuest(a)&&a.owner);
        const counts = ["Expected hires", "Meetings held", "Projects started", "Content agreed"];
        return `<div class="page-heading"><div><span class="eyebrow">After the event</span><h1>Follow-ups</h1><p>Every accepted guest has one team contact. Briefs and drafts are ready for review.</p></div><span class="simulation-label">${uiIcon("info")} Simulation only</span></div>
        ${d.meta?outcomesPanel(d,esc):""}<section class="outcome-summary"><div class="section-heading"><h2>Simulated outcomes</h2><small>Fictional scenarios, not measured conversions</small></div><div class="grid outcome-grid">${counts.map(k => `<label class="outcome-stat">${k}<strong>${guests.filter(a => a.outcome === k).length}</strong><small>Simulated</small></label>`).join("")}</div><div class="pillar-breakdown">${P.map(p => `<span class="pillar-chip" style="--pillar-color:${p.color}"><i aria-hidden="true"></i>${esc(p.name)}<b>${guests.filter(a => a.acceptedTag === p.id).length}</b></span>`).join("")}</div></section>
        <div class="board">${d.team.map(t => `<section class="owner-column"><div class="owner-header">${personAvatar(t.name, "owner-avatar")}<div><h2>${esc(t.name)}</h2><small>${esc(t.role)}</small></div><span class="count-badge">${guests.filter(a => a.owner.id === t.id).length}</span></div><div class="owner-guests">${guests.filter(a => a.owner.id === t.id).map(a => {
            const p = d.library.find(p => p.id === a.acceptedTag) || P[0], draft = outreach(a, p);
            return `<details class="guest-card"><summary><div class="guest-identity">${personAvatar(a.name || a.email)}<div><b>${esc(a.name || a.email)}</b><small>${esc([a.title, a.company].filter(Boolean).join(" @ "))}</small></div>${uiIcon("chevron-down")}</div><div class="guest-meta"><span class="pillar-chip" style="--pillar-color:${p.color}"><i aria-hidden="true"></i>${esc(p.name)}</span><span class="draft-status">${esc(a.outcome || "Draft")}</span></div></summary><div class="guest-brief"><h3>Pre-event brief</h3><p>${esc(draft.brief)}</p><h3>Follow-up draft</h3><p class="draft-copy" style="white-space:pre-line">${esc(draft.draft)}</p><div class="draft-footer"><small>Simulation only · no email sent</small>${a.outcome ? '<span class="simulation-complete">'+uiIcon("check")+'Simulated ✓</span>' : btn("send:" + a.id, uiIcon("followup") + "Simulate send", "primary")}</div>${d.meta?resultForm(d,a,p,esc):""}</div></details>`;
        }).join("") || `<div class="empty-state owner-empty">${uiIcon("users")}<small>No assignments yet</small></div>`}</div></section>`).join("")}</div>`;
    }
    initialiseLibrary(d)
    let P=d.pillars
    const E=d.event
    function activate(ids,weights,presetName=""){
        const active=d.library.filter(p=>ids.includes(p.id))
        if(!active.length){alert("Keep at least one objective active.");return}
        const locked=d.rows.filter(a=>a.acceptedTag&&d.activeIds.includes(a.acceptedTag)&&!ids.includes(a.acceptedTag))
        if(locked.length&&!confirm(locked.length+" assigned guests will retain their original objective and owner. Continue?"))return
        d.previousWeights={...d.previousWeights,...d.weights}
        d.activeIds=active.map(p=>p.id)
        P=d.pillars=active
        d.weights=redistribute(P,weights)
        E.active_preset=presetName
        if(d.screened){
            if(d.rows.some(a=>a.scores&&P.some(p=>!a.scores[p.id])))screen(d)
            else rank(d)
        }
    }
    function toggle(id){
        const ids=new Set<string>(d.activeIds)
        if(ids.has(id))ids.delete(id)
        else ids.add(id)
        activate([...ids],{...d.weights,[id]:d.previousWeights?.[id]||Math.round(100/ids.size)})
    }
    let inspect="",assignmentChoice=""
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
    const personAvatar = (name: any, extra = "") => {
        const cleaned = String(name || "?").replace(/\([^)]*\)/g, "").trim() || String(name || "?");
        const words = cleaned.split(/\s+/).filter(Boolean);
        const initials = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] || "?").slice(0, 2);
        const tone = Array.from(String(name || "")).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 5;
        return `<span class="avatar avatar-tone-${tone} ${extra}" aria-hidden="true">${esc(initials.toUpperCase())}</span>`;
    };
    const presets = () => `<div class="presets" role="group" aria-label="Event objective presets">${Object.keys(E.presets).map(k => btn("preset:" + k, esc(k), "preset-button" + (E.active_preset === k ? " active" : ""))).join("")}</div>`;
    const sliders = () => `<div class="grid weight-grid">${P.map(p => `<label class="weight-control" title="${esc(p.description)}" style="--pillar-color:${p.color}"><span class="weight-label"><span class="pillar-name"><i class="pillar-dot" style="background:${p.color}" aria-hidden="true"></i>${esc(p.name)}</span><strong id="v-${p.id}">${+d.weights[p.id].toFixed(2)}%</strong></span><input type="range" data-weight="${p.id}" value="${d.weights[p.id]}" style="accent-color:${p.color}" aria-label="${esc(p.name)} weight"><span class="seat-input">Seats ${page==="setup"?`<input type="number" min="0" max="${roomSize(d)}" data-seats="${p.id}" value="${seatTargets(d)[p.id]}" ${P.length===1?"readonly":""}>`:`<b data-count="${p.id}">${seatTargets(d)[p.id]}</b>`}</span></label>`).join("")}</div>`;
    const field = (key, label, type = "text") => `<label class="form-field">${label}<input type="${type}" min="0" data-field="${key}" value="${esc(E[key])}"></label>`;
    E.hard_cap??=Math.ceil(E.capacity*1.2)
    E.risk??=1.65
    E.rates??={}
    if(Object.values(d.models).some((m:any)=>!Object.hasOwn(m,"negative")||m.keys?.includes("score")))retrain()
    function members(id){
        return d.rows.filter(a=>approvedGuest(a)?a.acceptedTag===id:
            d.screened&&a.suggestion==="accept"&&a.roomTag===id)
    }
    function composition(g){
        const people=members(g.id)
        const accepted=people.filter(approvedGuest).length
        const proposed=people.length-accepted
        const remaining=g.target-accepted
        const width=n=>100*n/Math.max(1,g.target,people.length)+"%"
        return `<div class="composition-group" style="--pillar-color:${g.color}">
        <button class="composition-title inspect-group" data-action="group:${g.id}" aria-expanded="${inspect===g.id}"><b><i class="pillar-dot" style="background:${g.color}"></i>${esc(g.name)}</b>${uiIcon("chevron-down")}</button>
        <div class="allocation">${[["Target",g.target],["Accepted",accepted],["Proposed",proposed],["Remaining",remaining]].map(([label,n])=>`<span>${label}<b>${n}</b></span>`).join("")}</div>
        <div class="mix" style="--tone:${g.color}" aria-hidden="true"><div style="width:${width(accepted)}"></div><div style="width:${width(proposed)}"></div><i style="left:${width(g.target)}"></i></div>
        <small class="${remaining<0?"bad":""}">${remaining<0?-remaining+" over target":remaining?remaining+" below target":"Target filled"} · ${Math.round(100*g.rate)}% show rate</small>
        ${inspect===g.id?people.map(a=>btn("guest:"+a.id,esc(a.name||a.email)+" · "+(approvedGuest(a)?"Accepted":"Proposed"),"inspect-guest")).join("")||"<small>No guests here yet.</small>":""}</div>`
    }
    function forecast(){
        const live=page==="screen"&&d.screened&&d.room
        const f=live||attendance(d)
        const accepted=d.rows.filter(approvedGuest)
        const proposed=live?d.rows.filter(a=>!approvedGuest(a)&&a.suggestion==="accept"):[]
        const approvedCount=accepted.length+anonymousApprovals(d)
        const openCount=Math.max(0,roomSize(d)-approvedCount-proposed.length)
        const seats=[...accepted,...proposed].map(a=>{
            const state=approvedGuest(a)?"approved":"proposed"
            const p=d.library.find(p=>p.id===(approvedGuest(a)?a.acceptedTag:a.roomTag))
            const title=esc((a.name||a.email)+" · "+(p?.name||"Unassigned")+" · "+state)
            return `<button data-action="guest:${esc(a.id)}" class="seat-dot ${state}" style="--seat-color:${p?.color||"#858674"}" title="${title}" aria-label="${title}"></button>`
        })
        const unassigned=accepted.filter(a=>!a.acceptedTag).length+anonymousApprovals(d)
        const outside=accepted.filter(a=>a.acceptedTag&&!d.activeIds.includes(a.acceptedTag)).length
        return `<div class="forecast"><div class="room-heading"><span class="eyebrow">Room forecast</span>${uiIcon("users")}</div>
        <h2>${approvedCount} accepted · ${Math.max(0,roomSize(d)-approvedCount)} remaining</h2>
        <div class="room-seat-map"><div class="seat-map-header"><span>Room seats</span><small>${proposed.length} proposed · ${openCount} open</small></div>
        <div class="seat-grid">${seats.join("")}${'<span class="seat-dot approved" title="Unassigned · imported" style="--seat-color:#858674"></span>'.repeat(Math.min(300,anonymousApprovals(d)))}${'<span class="seat-dot open" title="Open seat"></span>'.repeat(Math.min(300,openCount))}</div>
        ${openCount>300?"<small>Showing 300 open places</small>":""}
        <small>Solid accepted · tinted proposed</small></div>
        ${unassigned?`<small>${unassigned} unassigned · imported</small>`:""}${outside?`<small>${outside} assigned outside active objectives</small>`:""}
        ${approvedCount>roomSize(d)?'<p class="bad">Accepted guests exceed capacity.</p>':""}
        <div class="grid room-composition">${f.groups.map(composition).join("")}</div>
        <div class="forecast-stats"><div><small>Capacity</small><strong>${roomSize(d)}</strong></div><div><small>Expected</small><strong>${Math.round(f.mean)}</strong></div><div><small>Venue cap</small><strong>${f.cap}</strong></div></div>
        <small class="planning-label">${live?"With all proposals accepted":"Planning estimate for "+f.count+" approvals"} · expect ${Math.floor(f.low)}–${Math.min(f.count,Math.ceil(f.high))} attendees after no-shows.</small>
        ${live?live.warnings.map(w=>'<small class="room-warning">'+uiIcon("info")+esc(w)+"</small>").join(""):""}
        <div class="room-footer">${uiIcon("shield")}<small>Suggestions only. You make the admission decisions.</small></div></div>`
    }
    function assignment(a){
        if(!d.screened||a.archived||a.failure||a.imported&&!approvedGuest(a))return ""
        const recommended=P.find(p=>p.id===(a.roomTag||a.tag))
        const current=d.library.find(p=>p.id===a.acceptedTag)
        const chosen=P.find(p=>p.id===(assignmentChoice||current?.id||recommended?.id))||P[0]
        const n=members(chosen.id).filter(approvedGuest).length
        const target=seatTargets(d)[chosen.id]
        const fit=a.scores?.[recommended?.id]?.final
        return `<section class="evidence-card seat-choice">
        <b>${approvedGuest(a)?"Assigned · "+esc(current?.name||"Unassigned"):fit==null?"Choose an objective":"Recommended for "+esc(recommended.name)+" · "+fit.toFixed(1)+"/10"}</b>
        <small>${esc(a.pickReason||a.scores?.[recommended?.id]?.reason)}</small>
        <label>Invite for<select id="assignment">${P.map(p=>`<option value="${p.id}" ${p===chosen?"selected":""}>${esc(p.name)}</option>`).join("")}</select></label>
        <small>${n} of ${target} ${esc(chosen.name)} seats filled. ${approvedGuest(a)&&current===chosen?"":(approvedGuest(a)?"Moving":"Accepting")+" this guest would fill seat "+(n+1)+(n>=target?" (over target)":"")+" and refresh proposals."}</small>
        ${approvedGuest(a)?btn("assign","Save assignment"):""}</section>`
    }
    function assumptions(){
        return `<section class="setup-section attendance-planning"><div class="section-heading"><div><h2>Attendance planning</h2><p>Set the room limits and attendance assumptions.</p></div>${uiIcon("users")}</div>
        <div class="row planning-fields">${field("hard_cap","Venue hard cap","number")}
        <label>Tickets<select id="paid"><option value="free">Free</option><option value="paid" ${E.paid?"selected":""}>Paid</option></select></label>
        <label>Safety margin <strong id="riskValue">${E.risk} σ</strong><input id="risk" type="range" min="0" max="3" step=".05" value="${E.risk}"></label></div>
        <details class="settings-disclosure"><summary>Free-event show rates by pillar${uiIcon("chevron-down")}</summary><p>Leave blank for size-based estimates. Paid events add 15 percentage points, capped at 95%.</p>
        <div class="grid rate-grid">${P.map(p=>`<label>${esc(p.name)} (%)<input type="number" min="1" max="95" data-rate="${p.id}" placeholder="${Math.round(100*showRate(E.capacity))}" value="${E.rates[p.id]==null?"":Math.round(E.rates[p.id]*100)}"></label>`).join("")}</div></details>
        <div id="forecast" class="setup-forecast">${forecast()}</div></section>`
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
        const approved=anonymousApprovals(d)+d.rows.filter(approvedGuest).length
        const total=d.localCapacity??m.max_capacity
        return `<div class="row capacity-summary"><span>${uiIcon("users")}<b>Capacity ${total}</b></span><span>${approved} accepted</span><span>${Math.max(0,total-approved)} remaining</span><span class="approval-policy">Approval ${E.require_approval?"required":"optional"}</span></div>`
    }
    function importForm(){
        if(!d.meta)return ""
        return `<section class="setup-section guest-import"><div class="section-heading"><div><h2>Guest list</h2><p>Bring your registrations into one review queue.</p></div><span class="count-badge">${d.rows.length} registrations</span></div><div class="row import-actions">
        <label class="button import-button">${uiIcon("plus")}Import Luma guest export (CSV)<input type="file" accept=".csv,text/csv" hidden></label></div>
        <p>Only new guest IDs are added. Existing answers and decisions stay unchanged. Use fictional exports only.</p>
        <small class="plusNote">Luma Plus live sync — built to Luma's documented API, not tested live.</small>
        <p class="good import-status" role="status">${esc(importNote)}</p>
        <div class="row import-settings"><label>Capacity<input type="number" id="localCapacity" ${!d.meta.mock&&d.meta.max_capacity!=null?"readonly":""} min="1" step="1" value="${d.localCapacity??d.meta.max_capacity}"></label>
        <label>Require approval<select id="localApproval"><option value="yes" ${E.require_approval?"selected":""}>Yes</option><option value="no" ${!E.require_approval?"selected":""}>No</option></select></label>
        ${field("waitlist_size","Waitlist size","number")}</div><div id="remaining">${capacity()}</div></section>`
    }
    function setup() {
        const extra = `<details class="settings-disclosure add-pillar"><summary>${uiIcon("plus")}Create custom objective${uiIcon("chevron-down")}</summary><form id="pillar"><div class="row pillar-fields"><input name="name" placeholder="Name" aria-label="Pillar name"><input name="scorer_question" placeholder="Scoring question" aria-label="Scoring question"><input name="outcome_label" placeholder="Optional outcome label" aria-label="Optional outcome label"><select name="feature" aria-label="Pillar feature">${Object.keys(d.rows[0]?.features||{}).map(k => "<option>" + esc(k) + "</option>").join("")}</select><select name="owner_role" aria-label="Owner role">${d.team.map(t => "<option>" + esc(t.role) + "</option>").join("")}</select><input type="color" name="color" value="#7648cd" aria-label="Pillar colour"><button type="button" data-action="pillar">Create custom objective</button></div></form></details>`;
        return `<div class="page-heading"><div><span class="eyebrow">Make the room matter</span><h1>Event setup</h1><p>Set your event goals, review the evidence, and shape the guest list.</p></div>${btn("screen", busy ? "Screening…" : 'Screen applicants '+uiIcon("arrow-right"), "primary", busy ? "disabled" : "")}</div>
        <div class="setup-layout">${importForm()}<div id="formPanel" class="form-panel">${formPanel()}</div><section class="setup-section event-details"><div class="section-heading"><h2>Event details</h2>${uiIcon("calendar")}</div><div class="event-detail-fields">
        <label>Must-invite emails or guest IDs<textarea data-field="must_invite">${esc(E.must_invite)}</textarea></label>
        <label>Brand description<textarea data-field="brand_description">${esc(E.brand_description)}</textarea></label>
        </div></section>
        <section class="setup-section objective-controls"><div class="section-heading"><div><h2>What matters at this event?</h2><p>A preset selects objectives and weights. Uncheck an objective to remove it from this event.</p></div>${uiIcon("target")}</div>${presets()}<div class="row objective-list">${d.library.map(p=>`<label class="pillar-chip"><input type="checkbox" data-objective="${esc(p.id)}" ${d.activeIds.includes(p.id)?"checked":""} ${P.length===1&&P[0].id===p.id?"disabled":""} style="accent-color:${p.color}">${esc(p.name)}</label>`).join("")}</div>${sliders()}
        <details class="settings-disclosure"><summary>Scoring notes${uiIcon("chevron-down")}</summary><div class="scoring-note-grid">${P.map(p => `<label style="--pillar-color:${p.color}">${esc(p.name)}<textarea data-note="${p.id}">${esc(E.pillar_notes[p.id])}</textarea></label>`).join("")}</div></details>${extra}</section>
        ${assumptions()}<section class="setup-section eligibility-section"><div class="section-heading"><div><h2>Eligibility rules</h2><p>Hard-rule failures are flagged for your review. They never change a Luma status.</p></div>${uiIcon("shield")}</div><div class="eligibility-rules">${E.eligibility_rules.map((r, i) => `<div class="row eligibility-rule"><select data-rule="${i}" data-key="field" aria-label="Rule ${i+1} field">${["city","company_size","demo","built","why_attend","offers_demo","has_shipped"].map(k => `<option ${k === r.field ? "selected" : ""}>${esc(k)}</option>`).join("")}</select><select data-rule="${i}" data-key="operator" aria-label="Rule ${i+1} operator">${["in", "not_in", "==", "!=", "<=", ">=", "contains"].map(k => `<option ${k === r.operator ? "selected" : ""}>${esc(k)}</option>`).join("")}</select><input data-rule="${i}" data-key="value" value="${esc(r.value)}" aria-label="Rule ${i+1} value">${btn("remove:" + i, uiIcon("close")+'<span>Remove</span>', "remove-rule")}</div>`).join("")}</div>${btn("add", uiIcon("plus")+'Add rule', "add-rule")}</section></div>`;
    }
    function visible() {
        return (d.screened ? rank(d) : d.rows).filter(a => status(a) === tab && (!query || [a.name, a.email, a.title, a.company, a.city].join(" ").toLowerCase().includes(query.toLowerCase())));
    }
    const tabs = { review: "To review", accept: "Accepted", waitlist: "Waitlist", decline: "Declined", ineligible: "Ineligible" };
    function retrain(){
        d.models={...d.models,...train(d)}
        d.taste=trainTaste(d.feedback)
        refreshRanking(d)
    }
    function model() {
        const fmt = x => x == null ? "–" : x.toFixed(3);
        const trained=P.some(p=>d.models[p.id])
        const finding=P.some(p=>p.outcome_label==="became_customer"&&d.models[p.id]?.top[0]?.key==="mentions_pain")
        const outcomes={hired:"getting hired",shipped_winning_project:"shipping a winning project",became_customer:"becoming a customer",posted_about_brand:"posting about the brand"}
        const weights=items=>items.map(x=>`<div class="coefficient ${x.w>0?"positive":"negative"}"><div>${esc(x.name)}</div><b class="${x.w>0?"good":"bad"}">${x.w>0?"+":""}${x.w.toFixed(3)}</b><div class="coefficient-meter" aria-hidden="true"><i style="width:${Math.abs(x.w)/Math.max(...items.map(item=>Math.abs(item.w)),Number.EPSILON)*100}%"></i></div></div>`).join("")||'<small class="no-signal">No measurable signal yet.</small>'
        const aucCell=(value,learned=false)=>`<td class="auc-cell${learned?" learned":""}"><strong>${fmt(value)}</strong><span class="auc-bar" aria-hidden="true"><i style="width:${value==null?0:value*100}%"></i></span></td>`
        const clicks=d.feedback.filter(f=>f.features&&["accept","decline"].includes(f.decision))
        const mixed=new Set(clicks.map(f=>f.decision)).size===2
        const card=p=>{
            const m=d.models[p.id]
            const title=`<div class="model-card-heading"><h2><i class="pillar-dot" style="background:${p.color}" aria-hidden="true"></i>${esc(p.name)}</h2>${uiIcon("model")}</div>`
            if(!m)return `<section class="model-card" style="--pillar-color:${p.color}">${title}<div class="empty-state model-empty">${uiIcon("model")}<p>${!p.outcome_label||d.past.filter(a=>p.outcome_label in a.outcomes).length<30?"Insufficient labelled history. At least 30 examples with an outcome are needed.":"Ready to train"}</p></div></section>`
            const outcome=outcomes[p.outcome_label]||p.outcome_label.replaceAll("_"," ")
            const compare=(other,label)=>m.auc==null||other==null?"Insufficient examples to compare.":m.auc===other?"The reported mean equalled "+label+".":"Learning scored "+fmt(Math.abs(m.auc-other))+(m.auc>other?" above ":" below ")+label+"."
            return `<section class="model-card" style="--pillar-color:${p.color}">${title}
            <div class="model-signals"><h3>What predicts ${esc(outcome)}</h3>
            ${m.top.map((item,i)=>`<div class="coefficient positive"><div>${esc(item.name)}</div><small>${i?"Positive link":"Strongest positive link"}</small></div>`).join("")||"No positive association found."}</div>
            <div class="model-signals negative-signals"><h3>Counts against</h3><p>${esc(m.negative?.name||"No negative association found.")}</p></div>
            <p class="comparison">${compare(m.seniority,"seniority alone")} ${compare(m.baseline,"hand-written rules")}</p>
            </section>`
        }
        const technical=p=>{
            const m=d.models[p.id]
            if(!m)return ""
            return `<section class="model-card"><h3>${esc(p.name)} · ${m.n} past attendees</h3>
            <table class="auc-table" aria-label="${esc(p.name)} model comparison"><thead><tr><th>Seniority only</th><th>Hand-written rules</th><th>Learned from history</th></tr></thead>
            <tbody><tr>${aucCell(m.seniority)}${aucCell(m.baseline)}${aucCell(m.auc,true)}</tr></tbody></table>
            <small>Historical fit · standardised weight</small>${weights([...m.top,...(m.negative?[m.negative]:[])])}</section>`
        }
        return `<div class="page-heading"><div><span class="eyebrow">Learning</span><h1>How Lineup learns</h1><p>You always make the final decision.</p></div>${btn("train",uiIcon("sync")+(trained?"Retrain":"Train"),"primary")}</div>
        <div class="grid learn-steps">${[
            ["You tell us what matters","Choose your objectives and how many seats each should have."],
            ["We look for relevant evidence","Registration answers show how a guest might fit each objective. Unasked questions stay unknown."],
            ["We learn from previous events","We compare applications with what happened after the event. These patterns cannot predict any individual’s future."],
            ["We learn your preferences","Your accept and decline clicks help us understand who you want to meet."]
        ].map(([h,b],i)=>`<article class="model-card"><span class="eyebrow">0${i+1}</span><h3>${h}</h3><p>${b}</p></article>`).join("")}</div>
        ${P.filter(p=>d.experimental?.[p.id]).map(p=>`<p class="methodology-note">Synthetic experiment active · ${esc(p.name)} · ${d.experimental[p.id].added} added examples · strongest positive association ${esc(d.experimental[p.id].signal)}. Review uses this separate fit. The benchmark below is unchanged.</p>`).join("")}
        <section class="model-intro"><h2>Historical outcomes</h2><p>Train on ${d.past.length} fictional past attendees. Review’s trust slider blends these patterns with the screening scores. Retraining refreshes the ranking and keeps your decisions.</p>
        ${finding?'<div class="learning-finding">'+uiIcon("model")+'<h2>Describing a specific business problem was the strongest positive signal for becoming a customer in these previous events.</h2></div>':""}</section>
        <div class="models history">${P.map(card).join("")}</div>
        <section class="taste"><div class="section-heading"><h2>Your preferences</h2><span class="subtle-badge">This event only</span></div>
        <b>${d.taste?.n||0} decisions learned · re-ranked ${d.reranked||0} applicants</b>
        <small>After at least one accept and one decline, retrain to nudge rankings by up to half a point. Waitlists are ignored. A preference tells us who you want to meet, never whether a guest became a customer.</small>
        ${d.taste?`<p>${d.taste.top.map(x=>esc(x.name)+(x.w>0?" · favours acceptance":" · favours decline")).join(" / ")}</p>`:""}
        ${!mixed?`<p>${clicks.length} eligible clicks recorded. Add at least one accept and one decline, then retrain.</p>`:clicks.length!==(d.taste?.n||0)?"<p>Train again to include the latest decisions.</p>":""}
        </section>
        <details class="settings-disclosure model-card"><summary>How the model works ${uiIcon("chevron-down")}</summary>
        <p>Logistic regression ${trained?"trained on":"uses"} ${d.past.length} past attendees, 5-fold cross-validated. We predefine application features. The model learns their weights. Each historical outcome has its own fit using at least 30 labelled examples. Scores and organiser clicks are excluded.</p>
        <p>Five-fold stratified cross-validation holds out each fifth in turn, keeping similar proportions of successes in each group. Mean AUC measures how often a success ranks above a non-success. A value of 0.5 is chance and 1 is perfect ordering. Each comparison uses identical folds.</p>
        <p>These synthetic examples show associations. They cannot establish causation, statistical equivalence or accuracy at a new event.</p>
        <div class="models history">${P.map(technical).join("")}</div>
        ${d.taste?`<h3>Preference model · standardised weight</h3>${weights(d.taste.top)}`:""}</details>`
    }
    function review() {
        const body=table()
        const count = d.rows.filter(a => a.decision).length, n = d.rows.filter(a => !a.archived).length;
        return `<div class="page-heading"><div><span class="eyebrow">A better room, one decision at a time</span><h1>Review queue</h1><p>${esc(d.meta?.description||"Ranked for your event goals.")} Every suggestion is yours to review.</p></div><div class="heading-actions">${d.screened ? btn("bulk", uiIcon("check")+"Accept all suggested accepts", "bulk-action") : btn("screen", "Screen applicants "+uiIcon("arrow-right"), "primary")}</div></div>
        <section class="review-controls"><div class="objective-controls"><div class="objective-heading"><span class="control-label">Event objective</span>${presets()}</div>${sliders()}</div><div class="review-meta"><label class="trust-control"><span>Trust historical model <strong id="pct">${Math.round((d.trust ?? .5) * 100)}%</strong></span><input type="range" id="trust" value="${(d.trust ?? .5) * 100}" aria-label="Trust historical model"></label><div class="review-progress"><progress max="${n}" value="${count}" aria-label="Applicants reviewed"></progress><span>${count} of ${n} reviewed · ${d.rows.length} registrations</span></div></div>${d.meta?`<div class="review-capacity">${capacity()}</div>`:""}</section>
        <div class="review-layout"><section class="queue-column" aria-label="Applicant review queue"><div class="queue-toolbar"><div class="row tabs" role="tablist" aria-label="Review status">${Object.entries(tabs).map(([k, v]) => btn("tab:" + k, `<span>${v}</span><span class="tab-count">${d.rows.filter(a => status(a) === k).length}</span>`, "queue-tab"+(k === tab ? " active" : ""), `role="tab" aria-selected="${k === tab}" aria-controls="results"`)).join("")}</div><label class="queue-search">${uiIcon("search")}<input id="search" type="search" placeholder="Search applicants" aria-label="Search applicants" value="${esc(query)}"></label></div>
        <div id="results" role="tabpanel" aria-label="${tabs[tab]} applicants">${body}</div><div class="queue-footer"><small><kbd>J</kbd> / <kbd>K</kbd> move · <kbd>A</kbd> accept · <kbd>W</kbd> waitlist · <kbd>D</kbd> decline · <kbd>Esc</kbd> close</small>${d.meta?`<div class="live-controls">${btn("simulate",uiIcon("plus")+"Simulate new Luma registration","simulate-registration")}<small id="liveError" hidden>Live updates interrupted. Retrying…</small></div>`:""}</div></section>
        <aside class="room-column" aria-label="Room forecast"><div id="forecast">${forecast()}</div></aside></div>${panel()}`;
    }
    function panel() {
        const a = d.rows.find(a => a.id === selected);
        if (!a)
            return "";
        return `<div class="shade" data-close="1" aria-hidden="true"></div><aside class="applicant-panel" role="dialog" aria-modal="true" aria-labelledby="applicant-title" tabindex="-1"><div class="panel-header"><span class="eyebrow">Applicant review</span>${btn("close", uiIcon("close"), "close panel-close", 'aria-label="Close applicant details" title="Close · Esc"')}</div><div class="panel-scroll"><div class="panel-identity">${personAvatar(a.name || a.email, "avatar-large")}<div><h2 id="applicant-title">${esc(a.name || a.email)}</h2><p>${esc([a.title, a.company, a.city].filter(Boolean).join(" · "))}</p><small>${esc(a.email)}</small></div></div>
        <div class="applicant-context"><small>LinkedIn (mocked) · ${esc(a.linkedin_url || "–")}</small><div class="applicant-flags">${flags(a)}${isPriority(a,E)?'<span class="priority-label">Priority</span>':""}</div>${a.override?'<small class="override-label">Eligibility override · host review</small>':""}${a.failure?`<p class="bad eligibility-status">${esc(a.failure)}</p>`:""}<div class="applicant-record"><span>City <b>${esc(a.city || "–")}</b></span><span>Sync <b>${esc(a.sync || "–")}</b></span><span>Owner <b>${esc(a.owner?.name || "–")}</b></span>${a.sector?`<span>Sector <b>${esc(a.sector)}</b></span>`:""}</div></div>
        <section class="panel-recommendation"><div class="recommendation-heading"><span class="control-label">Recommendation · advisory</span>${a.decision?`<span class="decision ${esc(a.decision)}">${tabs[a.decision]}</span>`:""}</div>${a.suggestion ? `<div class="recommendation-score"><span class="suggestion ${esc(a.suggestion)}">Suggest ${esc(a.suggestion)}</span><span class="fit-score">${a.total.toFixed(2)}<small> / 10</small></span></div><small class="score-source">${esc(a.source)}</small>` : ""}
        ${d.taste&&a.rank&&!a.decision?`<small class="taste-adjustment">Your taste · ${a.preference>0?"+":""}${a.preference.toFixed(2)} ranking adjustment</small>`:""}
        <p class="verdict-detail">Self-reported application · ${esc(a.verdict)} · ${esc(a.confidence)} confidence</p><ol class="recommendation-reasons">${(a.reasons||[]).map(r=>"<li>"+esc(r)+"</li>").join("")}</ol><p class="applicant-summary">${esc(a.summary)}</p><small class="total-reason">${esc(a.reason)}</small></section>
        ${assignment(a)}<div class="panel-review-actions">${a.imported ? '<p class="imported-status">Luma · '+esc(a.platform_status)+'</p>' : !d.screened ? '<p class="manual-review-note">Screen applicants to start review.</p>' : a.failure ? btn("override", uiIcon("shield")+"Override and review", "override-action") : a.archived ? "" : `<label class="decision-note">Decision note<textarea id="note" placeholder="Optional decision note">${esc(a.note)}</textarea></label><div class="row decision-actions">${["accept", "waitlist", "decline"].map(k => btn("decide:" + k, `<span>${k === "accept" ? "Accept" : k === "decline" ? "Decline" : "Waitlist"}</span><kbd>${{accept:"A",waitlist:"W",decline:"D"}[k]}</kbd>`, "decision-action "+k+(k === "accept" ? " primary" : ""), `title="${k === "accept" ? "Accept" : k === "decline" ? "Decline" : "Waitlist"} · ${{accept:"A",waitlist:"W",decline:"D"}[k]}"`)).join("")}</div><small class="human-decision-note">You make the admission decisions. Suggestions are advisory.</small>`}</div>
        <div class="panel-evidence"><div class="section-heading"><h3>Evidence by pillar</h3><small>Self-reported</small></div>${P.map(p => { const s = a.scores?.[p.id]; const evidence=signals(a,p);return !s ? "" : s.unknown?`<article class="evidence-card unknown" style="--pillar-color:${p.color}"><b>${esc(p.name)} · ${s.reason.includes("unanswered")?"Missing answer":"Unknown"}</b><small>${esc(s.reason)}</small></article>`:`<article class="evidence-card" style="--pillar-color:${p.color}"><div class="evidence-heading"><b><i class="pillar-dot" style="background:${p.color}" aria-hidden="true"></i>${esc(p.name)}</b><strong>${(a.fit?.[p.id]??0).toFixed(2)} fit</strong></div>
        <div class="evidence-signals">${evidence.positive.map(v=>'<div class="signal positive good"><span aria-hidden="true">＋</span><span>'+esc(v)+'</span></div>').join("")}
        ${evidence.negative.map(v=>'<div class="signal negative bad"><span aria-hidden="true">−</span><span>'+esc(v)+'</span></div>').join("")}</div>
        <small class="evidence-disclaimer">Couldn’t verify independently · self-reported</small><p>${esc(s.reason)}</p><q class="evidence-quote">${esc(s.evidence)}</q><small class="evidence-source">${esc(a.source)} · ${s.score.toFixed(1)} · ${s.prob == null ? "No trained model" : "Historical probability " + (100 * s.prob).toFixed(1) + "%"}</small></article>`; }).join("")}</div>
        ${Object.keys(a.otherAnswers||{}).length?`<article class="evidence-card other-answers"><h3>Other answers</h3>${Object.entries(a.otherAnswers).map(([q,value])=>`<p><b>${esc(q)}</b><br>${esc(value)}</p>`).join("")}</article>`:""}
        <article class="evidence-card application-answers"><h3>Why attend?</h3><p>${esc(a.why_attend)}</p><h3>Recent work</h3><p>${esc(a.built)}</p><div class="answer-facts"><span>Demo · ${esc(a.demo)}</span><span>Open to roles · ${esc(a.open_to_roles_raw)}</span></div></article></div></aside>`;
    }
    function table() {
        const rows = visible();
        if (!rows.length)
            return `<section class="empty-state queue-empty">${uiIcon("search")}<h3>No matching registrations.</h3><p>Try another search or review status.</p></section>`;
        return `<div class="scroll"><table class="review-table applicant-table" aria-label="Applicant ranking and host decisions"><thead><tr><th class="col-rank" scope="col">#</th><th class="col-applicant" scope="col">Applicant</th><th class="col-verdict" scope="col">Verdict · host review</th><th class="col-secondary col-city" scope="col">City</th><th class="col-total" scope="col">Total</th>${P.map(p => `<th class="col-pillar" scope="col" style="--pillar-color:${p.color}"><i class="pillar-dot" style="background:${p.color}" aria-hidden="true"></i>${esc(p.name)}</th>`).join("")}<th class="col-suggestion" scope="col">Suggestion</th><th class="col-decision" scope="col">Decision</th><th class="col-secondary col-sync" scope="col">Sync</th><th class="col-secondary col-owner" scope="col">Owner</th></tr></thead><tbody>${rows.map(a => `<tr class="${highlights.has(a.id)?"arrived":a.id===selected?"selected":""}" data-id="${esc(a.id)}" id="${esc(a.id)}" aria-selected="${a.id===selected}"><td class="col-rank">${a.rank || "–"}</td><td class="col-applicant"><div class="applicant-cell">${personAvatar(a.name || a.email)}<div class="applicant-info"><div class="applicant-name"><b>${esc(a.name || a.email)}</b>${highlights.has(a.id)?'<span class="accept new-label">New</span>':""}${isPriority(a,E)?'<span class="priority-label">Priority</span>':""}</div><small class="applicant-company" title="${esc([a.title, a.company].filter(Boolean).join(" @ "))}">${esc([a.title, a.company].filter(Boolean).join(" @ "))}</small><small>${esc(d.library.find(p=>p.id===(approvedGuest(a)?a.acceptedTag:a.roomTag||a.tag))?.name||(approvedGuest(a)?"Unassigned":""))}</small><div class="row-flags">${flags(a)}</div><small class="source-label">Self-reported${a.sector?" · "+esc(a.sector):""}</small></div></div></td><td class="why col-verdict">${d.screened?`<div class="verdict-line"><span class="verdict ${esc(a.suggestion||"")}">${esc(a.verdict)}</span><small>${esc(a.confidence)} confidence</small></div><small class="verdict-reason" title="${esc(a.reasons[0])}">${esc(a.reasons[0])}</small>`:"–"}</td><td class="col-secondary col-city">${esc(a.city)}</td><td class="col-total" title="${esc(a.reason)}"><b class="fit-score">${a.total?.toFixed(1) ?? "–"}</b><small class="score-source">${a.total != null ? esc(a.source) : ""}</small></td>${P.map(p => { const s = a.scores?.[p.id]; return `<td class="col-pillar pillar-score" style="--pillar-color:${p.color}" title="${esc(s ? s.reason + " · “" + s.evidence + "”" : "")}">${s?.final != null ? `<div class="score-cell"><span class="score-bar" aria-hidden="true"><i style="width:${s.final * 10}%;background:${p.color}"></i></span><span class="score-value">${s.final.toFixed(1)}</span></div>` : '<span class="score-unknown">–</span>'}</td>`; }).join("")}<td class="col-suggestion">${a.suggestion ? `<span class="suggestion ${esc(a.suggestion)}">Suggest ${esc(a.suggestion)}</span>` : `<small class="eligibility-failure">${esc(a.failure)}</small>`}</td><td class="col-decision">${a.decision ? `<span class="decision ${esc(a.decision)}">${tabs[a.decision]}</span>` : a.imported?`<span class="decision imported">${esc(a.platform_status)}</span>`:'<span class="decision-pending">–</span>'}</td><td class="col-secondary col-sync">${a.sync === "Failed" ? btn("sync", "Failed · Retry", "sync-retry") : esc(a.sync || "–")}</td><td class="col-secondary col-owner">${esc(a.owner?.name || "–")}</td></tr>`).join("")}</tbody></table></div>`;
    }
    function render() {
        if(signal.aborted)return
        root.innerHTML = `<header class="app-header"><div class="header-inner"><button class="logo home-logo" data-action="events" aria-label="Lineup · Back to Events">${lineupStar(32)}<span>Lineup</span></button><nav class="main-nav" aria-label="Main navigation">${home?btn("events",uiIcon("arrow-left")+"Events","nav-button events-back"):""}${Object.entries({ setup: "Setup", screen: "Review", train: "Learning", followup: "Follow-ups" }).map(([k, v]) => btn("go:" + k, uiIcon({setup:"setup",screen:"review",train:"model",followup:"followup"}[k])+`<span>${v}</span>`, "nav-button"+(page === k ? " active" : ""), page === k ? 'aria-current="page"' : "")).join("")}</nav><div class="header-context"><span class="context-event" title="${esc(E.event_name)}">${uiIcon("calendar")}<small>${esc(E.event_name)}</small></span>${page === "screen" ? btn("sync", uiIcon("sync")+"Sync " + pending().length + " decisions to Luma", "primary sync-primary") : ""}</div></div></header><main class="workspace page-${esc(page)}">${d.demo ? `<p class="demo-notice">${uiIcon("info")}Temporary storage · changes may be lost when this session ends</p>` : ""}${page === "setup" ? setup() : page === "train" ? model() : page === "followup" ? board() : review()}</main><footer class="app-footer">Built at the Codex for GTM Engineering Hackathon, Warsaw, 19 Dec 2026.</footer>`;
    }
    function decisionFeedback(a, k) {
        if (a.decision !== k || typeof window === "undefined" || typeof root.insertAdjacentHTML !== "function") return;
        window.setTimeout(() => {
            if (signal.aborted) return;
            root.querySelector("#decision-feedback")?.remove();
            root.insertAdjacentHTML("beforeend", `<div id="decision-feedback" class="decision-toast ${esc(k)}" role="status" aria-live="polite">${lineupStar(24)}<span><b>${tabs[k]}</b> · ${esc(a.name || a.email)}</span></div>`);
            const toast = root.querySelector("#decision-feedback");
            window.setTimeout(() => toast?.remove(), 2200);
        }, 0);
    }
    function choose(k) {
        const a = d.rows.find(a => a.id === selected);
        if (!a || !d.screened||a.imported||a.archived||a.failure)
            return;
        if(k==="accept"&&!approvedGuest(a)&&d.meta&&d.rows.filter(approvedGuest).length+anonymousApprovals(d)>=roomSize(d)){
            alert("All places are committed. Free a place before accepting another guest.")
            return
        }
        const rows = visible(), i = rows.indexOf(a);
        decide(d, a, k, (document.getElementById("note") as HTMLTextAreaElement)?.value || "",assignmentChoice);
        assignmentChoice=""
        selected = visible()[i]?.id || "";
        persist();
        render();
        decisionFeedback(a, k);
    }
    if (typeof document !== "undefined")
        document.addEventListener("keydown", e => {
            if (page !== "screen" || busy || e.ctrlKey || e.metaKey || e.altKey || e.repeat)
                return;
            if (e.key === "Escape") {
                assignmentChoice=""
                selected = "";
                render();
                return;
            }
            if ((e.target as HTMLElement)?.matches?.("input,textarea,select"))
                return;
            const key = e.key.toLowerCase(), rows = visible(), i = rows.findIndex(a => a.id === selected);
            if (["j", "k"].includes(key)) {
                assignmentChoice=""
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
            assignmentChoice=""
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
        if(el.dataset.action==="events")return home?.()
        const [act, ...args] = (el.dataset.action || "").split(":"), id = args.join(":");
        try {
            if(act==="restoreQuestions")d.dismissedQuestions=[]
            if(act==="dismiss"){
                d.dismissedQuestions=[...d.dismissedQuestions||[],id]
                d.acceptedQuestions=(d.acceptedQuestions||[]).filter(x=>x!==id)
            }
            if(act==="edit"){
                const q=formAnalysis(d).suggestions.find(x=>x.field===id)
                const text=prompt("Edit question for this event",q.wording)?.trim()
                if(text)d.questionEdits={...d.questionEdits,[id]:text}
            }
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
            if(act==="record"){
                const form=el.closest("form")
                const a=d.rows.find(x=>x.id===id)
                recordOutcome(d,a,Object.fromEntries(new FormData(form)))
                d.resultMessage="Outcome saved for "+a.name+"."
            }
            if(act==="learnCompleted"||act==="resetExperiment"){
                const rows=act==="learnCompleted"?completedExamples(d):[]
                if(rows.length&&!confirm("Use these "+rows.length+" reviewed fictional records in a separate fit for this event?"))return
                const order=()=>d.screened?rank(d).filter(a=>!a.decision&&a.rank).map(a=>a.id):[]
                const before=order()
                learnCompleted(d,rows)
                const moved=order().filter((id,i)=>id!==before[i]).length
                d.resultMessage=(rows.length?"Synthetic retraining added "+rows.length+" examples. ":"Original model restored. ")+moved+" pending rankings changed. Benchmark unchanged. No new evaluation was run."
            }
            if(act==="group")inspect=inspect===id?"":id
            if(act==="guest"){selected=id;assignmentChoice=""}
            if(act==="assign"){
                assignmentChoice=(document.getElementById("assignment") as HTMLSelectElement)?.value||assignmentChoice
                const a=d.rows.find(a=>a.id===selected)
                if(a&&approvedGuest(a))assign(d,a,assignmentChoice)
                assignmentChoice=""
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
                const a = d.rows.find(a => a.id === id && approvedGuest(a));
                if (a)
                    a.outcome = outreach(a, d.library.find(p => p.id === a.acceptedTag) || P[0]).outcome;
            }
            if (act === "sync")
                await sync();
            if (act === "pillar") {
                const input = Object.fromEntries(new FormData(document.getElementById("pillar") as HTMLFormElement));
                const p=addPillar({pillars:d.library,weights:{}},input)
                await api({custom:d.library.filter(x=>x.custom)})
                toggle(p.id)
            }
            if (act === "train") {
                retrain();
            }
            if (act === "go") {
                assignmentChoice=""
                if(page!==id&&typeof window!=="undefined")window.scrollTo?.(0,0)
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
            if (act === "preset")activate(Object.keys(E.presets[id]).filter(k=>E.presets[id][k]>0),E.presets[id],id)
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
                const results = await api({ screen: d.rows, event: E, objectives:P }).catch(() => ({}));
                if(signal.aborted)return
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
            if(!signal.aborted&&(act==="go"||act==="screen"))navigate?.(page)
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
        if(input.id==="trust"&&page==="screen"){
            const forecastBox=root.querySelector("#forecast")
            if(forecastBox)forecastBox.innerHTML=forecast()
        }
        if (input.id === "search") {
            query = input.value;
            document.getElementById("results").innerHTML = table();
        }
        if (weight) {
            E.active_preset = "";
            d.weights = redistribute(P, d.weights, weight, +input.value);
            root.querySelectorAll<HTMLInputElement>("[data-weight]").forEach(x => { x.value = d.weights[x.dataset.weight]; document.getElementById("v-" + x.dataset.weight).textContent = x.value + "%"; });
            const targets=seatTargets(d)
            root.querySelectorAll<HTMLInputElement>("[data-seats]").forEach(x=>x.value=String(targets[x.dataset.seats]))
            root.querySelectorAll<HTMLElement>("[data-count]").forEach(x=>x.textContent=String(targets[x.dataset.count]))
            if(page==="setup")updateFormPanel()
            root.querySelectorAll('[data-action^="preset"]').forEach(x => x.classList.remove("active"));
            if (page === "screen")
                document.getElementById("results").innerHTML = table();
            const current=root.querySelector("#forecast")
            if(current)current.innerHTML=forecast()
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
        if(input.id==="assignment"){
            assignmentChoice=input.value
            const block=root.querySelector(".seat-choice")
            if(block)block.outerHTML=assignment(d.rows.find(a=>a.id===selected))
            return
        }
        if(input.dataset.seats){
            setSeats(d,input.dataset.seats,+input.value)
            if(d.screened)rank(d)
            persist()
            render()
            return
        }
        if(input.dataset.objective){
            toggle(input.dataset.objective)
            persist()
            render()
            return
        }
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
            render()
        }
        if (!input.files) {
            if(input.closest?.(".result-form"))return
            if (input.id !== "note")
                persist();
            return;
        }
        if (input.files?.length)
            try {
                const result = Papa.parse(await input.files[0].text(), { header: true, skipEmptyLines: true });
                if (result.errors.length || !result.data.length)
                    throw Error("Check the CSV headers and quoting.");
                if(input.id==="survey"){
                    const n=importSatisfaction(d,result.data)
                    d.resultMessage=n+" matched survey responses."
                    persist()
                    render()
                    return
                }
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
    return ()=>saving;
}
