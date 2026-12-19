import {stages,completedExamples} from "../lib/outcomes.ts"
import {approvedGuest} from "../lib/attendance.ts"
export function resultForm(d,a,p,escape){
    const r=d.records?.[a.id]||{}
    const survey=d.satisfaction?.[a.id]
    const options=[...stages,...p.milestones||[]]
    return `<form class="result-form" data-guest="${escape(a.id)}">
        <h3>Team assessment · fictional</h3>
        ${survey?`<p>Guest satisfaction · ${escape(survey.rating)} ${escape(survey.feedback)}</p>`:""}
        ${r.objective&&r.objective!==p.id?'<p class="bad">Prior objective changed. Saving will replace this guest’s prior assessment.</p>':""}
        <label>Outcome<select name="stage">${options.map(s=>`<option ${r.stage===s?"selected":""}>${escape(s)}</option>`).join("")}</select></label>
        <label>Responsible<select name="responsible">${d.team.map(t=>`<option value="${escape(t.id)}" ${(r.responsible||a.owner.id)===t.id?"selected":""}>${escape(t.name)}</option>`).join("")}</select></label>
        <label>Date<input type="date" name="date" value="${escape(r.date)}"></label>
        <label>Attendance<select name="attendance">${["Unknown","Attended","Absent"].map(s=>`<option ${r.attendance===s?"selected":""}>${s}</option>`).join("")}</select></label>
        <label>Notes<textarea name="notes">${escape(r.notes)}</textarea></label>
        <label><input type="checkbox" name="checked" ${r.checked?"checked":""}> Reviewed final result for synthetic training</label>
        <small>Only dated and reviewed final results qualify. For training, success means ${escape(p.trainingSuccess||p.success||"the defined outcome")}. A simulated send never qualifies.</small>
        <button type="button" data-action="record:${escape(a.id)}">Save outcome</button>
    </form>`
}
export function outcomesPanel(d,escape){
    const guests=d.rows.filter(approvedGuest)
    const results=guests.map(a=>d.records?.[a.id]).filter(Boolean)
    const wins=results.filter(r=>r.label===1)
    const ready=completedExamples(d)
    const surveys:any[]=Object.values(d.satisfaction||{})
    const scores=surveys.filter(s=>s.rating&&Number.isFinite(+s.rating))
    return `<section class="outcome-summary">
        <div class="section-heading"><h2>Recorded outcomes</h2><small>Fictional team records · separate from sends</small></div>
        <p>${d.rows.length} registrations · ${guests.length} approved · ${results.filter(r=>r.attendance==="Attended").length} attended (${guests.length-results.filter(r=>r.attendance&&r.attendance!=="Unknown").length} unknown) · ${results.filter(r=>r.stage==="Meeting held"||r.label!=null).length} meetings or completed follow-ups · ${guests.length-results.filter(r=>r.label!=null).length} pending</p>
        <div class="pillar-breakdown">${d.library.filter(p=>d.activeIds.includes(p.id)||wins.some(r=>r.objective===p.id)).map(p=>`<span class="pillar-chip">${escape(p.name)} · ${wins.filter(r=>r.objective===p.id).length} successful</span>`).join("")}</div>
        <p>Guest satisfaction · ${surveys.length} responses ${scores.length?"· mean rating "+(scores.reduce((n,r)=>n+Number(r.rating),0)/scores.length).toFixed(1):""}</p>
        <label class="button">Import fictional feedback CSV<input hidden type="file" accept=".csv" id="survey"></label>
        <small>Matches guest IDs in this event. Ratings never train the model.</small>
        <details class="settings-disclosure"><summary>Learn from completed event · synthetic demo</summary>
        <p>Train in Learning first. Review the final outcomes below. This event’s experimental fit adds ${ready.length} unique labelled examples to the original history. Retraining replaces the previous experiment. Pending outcomes, approvals and satisfaction are excluded.</p>
        ${ready.map(r=>`<p>${escape(d.rows.find(a=>a.id===r.guestId)?.name)} · ${escape(r.stage)} · ${escape(r.date)}</p>`).join("")}
        <button data-action="learnCompleted" ${ready.length?"":"disabled"}>Include reviewed results and retrain</button>
        ${Object.keys(d.experimental||{}).length?'<button data-action="resetExperiment">Restore original model</button>':""}
        </details><p role="status">${escape(d.resultMessage)}</p></section>`
}
