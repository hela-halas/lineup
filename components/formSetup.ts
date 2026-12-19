import {formAnalysis,formFields,formQuestions} from "../lib/forms.ts"
import {labels} from "../lib/heuristic.ts"

export function formSetup(d,escapeText){
    const questions=formQuestions(d.meta)
    const {coverage,suggestions}=formAnalysis(d)
    const name=k=>k==="mentions_pain"?"concrete pain":k==="mid_size_company"?"company size":labels[k]||k
    const accepted=d.acceptedQuestions||[]
    const link="https://luma.com/event/manage/"+encodeURIComponent(d.meta.id)
    return `<section class="formSetup">
    <div class="row spread"><h2>Registration questions</h2><b>${questions.length} on this form</b></div>
    <p>Check how Lineup reads the export. Questions marked Other still go to the model scorer.</p>
    <details><summary>Review mappings · ${questions.filter(q=>d.mapping[q.label]?.field!=="other").length} of ${questions.length} matched</summary>
    ${questions.map((q,i)=>{
        const m=d.mapping[q.label]
        return `<label class="mapping">${escapeText(q.label)}<small>${m.confidence} · ${m.source}</small>
        <select data-map="${i}">${Object.entries({...formFields,other:"Other answers"}).map(([key,title])=>`<option value="${key}" ${key===m.field?"selected":""}>${title}</option>`).join("")}</select></label>`
    }).join("")}</details>
    <h2>Signal coverage</h2>
    <div class="coverage">${coverage.map(({p,total,missing})=>`<article><b style="color:${p.color}">${escapeText(p.name)}</b>
    <p>${total-missing.length} of ${total} signals covered</p><progress value="${total-missing.length}" max="${total||1}" style="accent-color:${p.color}"></progress>
    <small>${missing.length?"Missing · "+escapeText(missing.map(s=>name(s.field)).join(", ")):"All signals covered"}</small></article>`).join("")}</div>
    <h2>Suggested questions</h2>
    ${questions.length+accepted.filter(k=>suggestions.some(s=>s.field===k)).length>8?'<p class="lengthWarning">Long forms can reduce signups. Consider keeping the form to about eight questions.</p>':""}
    <p>Ranked by your pillar weights and the signals each question unlocks. Earlier registrants won’t have answers to new questions. Lineup never edits your form.</p>
    ${suggestions.map(s=>`<article><b>${escapeText(s.wording)}</b><small>${s.options?"Dropdown · "+s.options.join(" / "):"Short text"}</small>
    <p>Unlocks ${escapeText(s.unlocks.map(u=>u.name+" · "+name(u.field)).join(", "))}</p>
    <div class="row"><button data-action="keep:${s.field}" class="${accepted.includes(s.field)?"active":""}">${accepted.includes(s.field)?"Accepted ✓":"Accept suggestion"}</button>
    <button data-action="copy:${s.field}">Copy</button><a class="button" href="${link}" rel="noopener noreferrer" target="_blank">Open in Luma ↗</a></div></article>`).join("")||"<small>No missing signals to address.</small>"}
    <small role="status">${escapeText(d.copyMessage||"")}</small>
    </section>`
}
