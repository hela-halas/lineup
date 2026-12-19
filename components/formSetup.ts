import {formAnalysis,formFields,formQuestions} from "../lib/forms.ts"
import {labels} from "../lib/heuristic.ts"

export function formSetup(d,escapeText){
    const questions=formQuestions(d.meta)
    const {coverage,suggestions}=formAnalysis(d)
    const name=k=>k==="mentions_pain"?"concrete pain":k==="mid_size_company"?"company size":labels[k]||k
    const accepted=d.acceptedQuestions||[]
    const link="https://luma.com/event/manage/"+encodeURIComponent(d.meta.id)
    const matched=questions.filter(q=>d.mapping[q.label]?.field!=="other").length
    return `<section class="formSetup" aria-label="Registration form intelligence">
    <div class="form-section-header"><div><p class="section-kicker">FORM INTELLIGENCE</p><h2>Registration questions</h2></div><b class="form-question-count">${questions.length} on this form</b></div>
    <p class="form-intro">Check how Lineup reads the export. Questions marked Other still go to the model scorer.</p>
    <details class="form-mappings"><summary><div class="mapping-summary-copy"><b>Review mappings</b><span>${matched} of ${questions.length} matched</span></div><svg class="mapping-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></summary>
    <div class="mapping-table">${questions.map((q,i)=>{
        const m=d.mapping[q.label]
        const confidenceClass=String(m.confidence).toLowerCase().replace(/[^a-z0-9-]/g,"")
        return `<label class="mapping"><span class="mapping-question"><span class="mapping-index" aria-hidden="true">${String(i+1).padStart(2,"0")}</span><span>${escapeText(q.label)}</span></span>
        <span class="mapping-evidence"><small class="mapping-confidence confidence-${confidenceClass}">${escapeText(m.confidence)} · ${escapeText(m.source)}</small><small class="mapping-source">Mapping confidence</small></span>
        <select data-map="${i}">${Object.entries({...formFields,other:"Other answers"}).map(([key,title])=>`<option value="${key}" ${key===m.field?"selected":""}>${title}</option>`).join("")}</select></label>`
    }).join("")}</div></details>
    <div class="form-subsection-heading"><div><p class="section-kicker">YOUR PILLARS</p><h3>Signal coverage</h3></div><small>${coverage.length} configured ${coverage.length===1?"pillar":"pillars"}</small></div>
    <div class="coverage">${coverage.map(({p,total,missing})=>{
        const covered=total-missing.length
        const percent=total?covered/total*100:0
        return `<article class="pillar-coverage" style="--pillar-color:${escapeText(p.color)}"><div class="coverage-title"><span class="coverage-dot" aria-hidden="true"></span><b style="color:${escapeText(p.color)}">${escapeText(p.name)}</b></div>
        <div class="coverage-metric"><b>${covered}<span> / ${total}</span></b><small>signals covered</small></div>
        <div class="coverage-progress" role="progressbar" aria-label="${escapeText(p.name)} signal coverage" aria-valuemin="0" aria-valuemax="${total||1}" aria-valuenow="${covered}" aria-valuetext="${covered} of ${total} signals covered"><div style="width:${percent}%"></div></div>
        <small class="coverage-note ${missing.length?"coverage-gap":"coverage-complete"}">${missing.length?"Missing · "+escapeText(missing.map(s=>name(s.field)).join(", ")):"All signals covered"}</small></article>`
    }).join("")}</div>
    <div class="form-subsection-heading suggestion-heading"><div><p class="section-kicker">MAKE THE FORM WORK HARDER</p><h3>Suggested questions</h3></div><small>${suggestions.length} ${suggestions.length===1?"suggestion":"suggestions"}</small></div>
    ${questions.length+accepted.filter(k=>suggestions.some(s=>s.field===k)).length>8?'<p class="lengthWarning"><span class="warning-mark" aria-hidden="true">!</span><span>Long forms can reduce signups. Consider keeping the form to about eight questions.</span></p>':""}
    <p class="suggestion-guidance">Ranked by your pillar weights and the signals each question unlocks. Earlier registrants won’t have answers to new questions. Lineup never edits your form.</p>
    <div class="question-suggestions">${suggestions.map((s,i)=>`<article class="question-suggestion ${accepted.includes(s.field)?"is-kept":""}"><div class="suggestion-topline"><span class="suggestion-number">Suggestion ${String(i+1).padStart(2,"0")}</span><small>${s.options?"Dropdown":"Short text"}</small></div>
    <b class="suggestion-wording">${escapeText(s.wording)}</b>${s.options?`<small class="suggestion-options">Dropdown · ${escapeText(s.options.join(" / "))}</small>`:""}
    <p class="suggestion-unlocks"><span>Unlocks</span> ${escapeText(s.unlocks.map(u=>u.name+" · "+name(u.field)).join(", "))}</p>
    <div class="row suggestion-actions"><button data-action="keep:${s.field}" class="suggestion-keep ${accepted.includes(s.field)?"active":""}">${accepted.includes(s.field)?"Accepted ✓":"Accept suggestion"}</button>
    <button data-action="copy:${s.field}" class="suggestion-copy">Copy</button><a class="button suggestion-luma" href="${link}" rel="noopener noreferrer" target="_blank">Open in Luma ↗</a></div></article>`).join("")||'<small class="suggestion-empty">No missing signals to address.</small>'}</div>
    <small class="form-copy-status" role="status" aria-live="polite">${escapeText(d.copyMessage||"")}</small>
    </section>`
}
