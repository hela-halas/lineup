import {missingFor} from "./forms.ts"
import {propose} from "./room.ts"
import { probability } from "./train.ts";
export const labels = {
    is_student: "student status", is_engineer: "technical role", is_senior: "leadership role", mid_size_company: "11–1,000 employees", has_shipped: "reported shipped work", offers_demo: "offered a demo", open_to_roles: "open to roles", mentions_pain: "mentions a concrete pain", uses_product: "mentions product use", is_community_or_media: "community or media role", has_x_handle: "provided an X handle", mentions_audience_size: "mentions audience size", answer_quality: "detailed answers"
};
export function failed(a: any, event: any) {
    if (a.decision || a.imported || a.incomplete || a.archived || a.override)
        return "";
    for (const { field, operator, value } of event.eligibility_rules) {
        if(!["city","company_size","demo","built","why_attend","offers_demo","has_shipped"].includes(field))continue;
        const inputField=({has_shipped:"built",offers_demo:"demo"})[field]||field
        if(a.asked&&(!a.asked.includes(inputField)||a.missingAnswers?.includes(inputField)))continue
        const v = a.features[field] ?? a[field], list = Array.isArray(value) ? value : [value];
        const match = list.map(String).includes(String(v));
        const ok = { "in": match, not_in: !match, "==": String(v) === String(value), "!=": String(v) !== String(value), "<=": +v <= +value, ">=": +v >= +value, contains: String(v).toLowerCase().includes(String(value).toLowerCase()) };
        if (!ok[operator])
            return `${field} “${v || "missing"}” failed rule · ${field} ${operator} ${list.join(", ")}`;
    }
    return "";
}
export function heuristic(rows: any[], pillars: any[]) {
    for (const a of rows) {
        a.scores = {};
        a.source = "Heuristic";
    }
    for (const p of pillars) {
        const contributions = rows.map(a => p.heuristic_features.map(({ field, weight }) => ({ field, n: weight * Number(a.features[field] || 0) })).filter(x => x.n).sort((x, y) => Math.abs(y.n) - Math.abs(x.n)));
        const matches=rows.map(a=>signals(a,p));
        // Compare like forms. Normalise only over signals actually requested for this guest.
        const available=rows.map(a=>p.heuristic_features.filter(s=>a.features[s.field]!==null))
        const raw=contributions.map((c,i)=>{
            const scale=available[i].reduce((sum,s)=>sum+Math.abs(s.weight),0)||1
            return (c.reduce((sum,x)=>sum+x.n,0)+matches[i].strength)/scale
        })
        const known=raw.filter((_,i)=>available[i].length)
        const lo=Math.min(...known),hi=Math.max(...known)
        rows.forEach((a, i) => {
            const c = contributions[i], key = c[0]?.field;
            const evidence = ({ has_shipped: a.built, offers_demo: a.demo, is_senior: a.title, is_engineer: a.title, open_to_roles: a.open_to_roles_raw, mid_size_company: a.company_size, is_community_or_media: a.company + " " + a.title, has_x_handle: a.x_url, is_student: a.is_student_raw })[key] || a.why_attend || a.built || a.title;
            const unknown=!available[i].length
            a.scores[p.id] = {unknown, score: unknown?null:hi === lo ? 0 : 10 * (raw[i] - lo) / (hi - lo), reason: (matches[i].strength ? "Matched rubric wording. " : "")+(a.junk ? "Junk answer, zero answer quality. " : "") + (c.length ? c.slice(0, 3).map(x => (x.n < 0 ? "penalty for " : "") + (labels[x.field] || x.field)).join(", ") : "No matching signals in the application."), evidence };
            const missing=missingFor(p,a.asked??p.heuristic_features.flatMap(s=>s.needs||[]))
            if(missing.length){
                const detail=missing.map(s=>labels[s.field]||s.field).join(", ")+" — not asked on this form."
                const result=a.scores[p.id]
                result.reason=unknown?detail:result.reason+" · "+detail
                if(unknown)result.evidence=""
            }
            const omitted=p.heuristic_features.filter(s=>s.needs?.some(k=>a.missingAnswers?.includes(k))&&a.features[s.field]===null)
            const negative=p.heuristic_features.filter(s=>s.needs?.some(k=>a.negativeAnswers?.includes(k)))
            if(omitted.length)a.scores[p.id].reason+=" · Asked but unanswered · "+omitted.map(s=>labels[s.field]).join(", ")
            if(negative.length)a.scores[p.id].reason+=" · Explicit no · "+negative.map(s=>labels[s.field]).join(", ")
        });
    }
}
export function redistribute(pillars: any[], weights: any, id = "", value = 0) {
    const rest = pillars.filter(p => p.id !== id), sum = rest.reduce((s, p) => s + (weights[p.id] || 0), 0);
    let left = 100 - value, cumulative = 0;
    const result: any = id ? { [id]: rest.length ? value : 100 } : {};
    rest.forEach(p => {
        cumulative += sum ? (weights[p.id] || 0) / sum : 1 / rest.length;
        const next = Math.round((100 - value) * (1 - cumulative));
        result[p.id] = left - next;
        left = next;
    });
    return result;
}
export function rank(d: any) {
    const { event, pillars, weights } = d;
    for(const a of d.rows)delete a.suggestion
    const rated=d.rows.filter(a=>!a.archived&&!a.incomplete&&!a.failure)
    const scored=rated.filter(a=>!a.imported)
    for (const a of rated) {
        a.total = 0;
        // Shift only the selection order, leaving displayed outcome probabilities intact.
        a.preference = d.taste && !a.decision ? probability(d.taste,a.features)-.5 : 0;
        let best = -1;
        const active=pillars.reduce((sum,p)=>sum+(a.scores[p.id].unknown?0:weights[p.id]),0)
        a.tag=pillars[0].id
        for (const { id } of pillars) {
            const s = a.scores[id];
            if(s.unknown){s.final=null;s.prob=null;continue}
            const m = d.experimental?.[id]??d.models?.[id], t = d.trust ?? .5;
            s.prob = m ? probability(m, a.features) : null;
            s.final = m ? (1 - t) * s.score + t * 10 * s.prob : s.score;
            const n = s.final * weights[id] / (active||100);
            a.total += n;
            if (n > best) {
                a.tag = id;
                best = n;
            }
        }

    }
    for(const a of scored)a.unassessed=!pillars.some(p=>weights[p.id]>0&&!a.scores[p.id].unknown)
    scored.sort((a,b)=>(b.total+b.preference)-(a.total+a.preference))
    const ordered=propose(d,scored)
    ordered.forEach((a,i)=>a.rank=i+1)
    for(const a of d.rows)explain(a,d);
    return [...ordered, ...d.rows.filter(a => a.imported || a.archived || a.incomplete || a.failure)];
}
export function screen(d: any) {
    for (const a of d.rows) {
        for (const k of ["scores", "summary", "rank", "suggestion", "total", "tag", "reason","unassessed"])
            delete a[k];
        a.failure = failed(a, d.event);
    }
    heuristic(d.rows.filter(a => !a.archived && !a.incomplete), d.pillars);
    d.screened = true;
    return rank(d);
}

export function signals(a,p) {
    const text=[a.title,a.company,a.why_attend,a.built,a.demo,a.open_to_roles_raw].join(" ").toLowerCase()
    const matches=phrases=>(phrases||[]).filter(s=>s.trim()&&text.includes(s.toLowerCase()))
    const positive=matches(p.positive_signals),negative=matches(p.negative_signals)
    const strength=positive.length-negative.length
    for(const {field,weight} of p.heuristic_features){
        if(weight && a.features[field]) (weight>0?positive:negative).push(labels[field]||field)
    }
    if(a.junk)negative.push("Junk answer, zero answer quality")
    return {positive,negative,strength}
}

export function isPriority(a,event){
    const entries=String(event.must_invite||"").toLowerCase().split(/[,;\n]/).map(x=>x.trim()).filter(Boolean)
    return !!(a.notable||a.must_invite||[a.email,a.id].some(v=>entries.includes(v?.toLowerCase())))
}

export function explain(a,d){
    const priority=isPriority(a,d.event)
    const pending=a.imported||a.incomplete||a.archived||a.unassessed
    a.verdict=a.decision?"Reviewed":a.failure?"Ineligible":pending?"Maybe":a.suggestion==="accept"?"Yes":priority||a.suggestion==="waitlist"?"Maybe":"No"
    if(priority&&!a.failure&&!pending&&a.suggestion==="decline")a.suggestion="waitlist"
    a.confidence=a.failure?"High":pending||a.junk?"Low":a.features.answer_quality>=.5&&a.title&&a.company?"High":"Medium"
    a.fit=Object.fromEntries(d.pillars.map(p=>[p.id,a.scores?.[p.id]?.unknown?null:(a.scores?.[p.id]?.final??a.scores?.[p.id]?.score??0)/10]))
    const why=a.decision?"Host decision · "+a.decision:a.unassessed?"Required signals were not asked on this form. Review manually.":a.imported?"Already "+a.platform_status+" on Luma.":a.failure|| (a.archived?"Duplicate registration. The current entry is linked.":a.incomplete?"No name or answers. Review manually.":a.pickReason||(
        a.verdict==="Yes"?"Within the proposed approval count.":priority?"Host priority. Keep for review.":a.verdict==="Maybe"?"Within the waitlist range.":"Outside the proposed room and waitlist."))
    const factors=d.pillars.filter(p=>d.weights[p.id]>0&&a.scores?.[p.id]).sort((p,q)=>a.fit[q.id]*d.weights[q.id]-a.fit[p.id]*d.weights[p.id])
    a.reasons=[why,...factors.map(p=>p.name+" · "+a.scores[p.id].reason),
        pending?"Excluded from automatic ranking.":"Evidence quality is "+a.confidence.toLowerCase()+".",
        a.archived?"Only one registration counts.":"No eligibility decision from missing answers."].slice(0,3)
    a.reason=a.reasons.join(" · ")
}

// Compare two proposals for the same undecided pool, weights, constraints and history.
export function refreshRanking(d){
    d.reranked=0;
    if(!d.screened)return;
    if(!d.taste){rank(d);return}
    const pending=a=>a.rank&&!a.decision&&!a.failure&&!a.archived&&!a.incomplete;
    const baseline=rank({...d,taste:null}).filter(pending).map(a=>a.id);
    const current=rank(d).filter(pending);
    d.reranked=current.filter((a,i)=>a.id!==baseline[i]).length;
}
