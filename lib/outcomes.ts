import {approvedGuest} from "./attendance.ts"
export const stages=["Not contacted","Contacted","Awaiting response","No response","Meeting held","Outcome pending","Poor fit","Successful outcome","Closed without success"]
export function recordOutcome(d,a,input){
    if(!approvedGuest(a)||!a.acceptedTag)throw Error("Assign an accepted guest first.")
    const p=d.library.find(x=>x.id===a.acceptedTag)
    if(![...stages,...p.milestones||[]].includes(input.stage))throw Error("Select a valid outcome.")
    const label=input.stage==="Successful outcome"||input.stage===p.success||input.stage===p.trainingSuccess?1:input.stage==="Closed without success"?0:null
    const record={...input,eventId:d.meta.id,guestId:a.id,objective:p.id,label,
        checked:!!input.checked&&!!input.date&&label!==null&&(!p.trainingSuccess||input.stage!==p.success),
        features:structuredClone(a.applicationFeatures||a.features)}
    d.records??={}
    if(d.records[a.id]){d.recordHistory??=[];d.recordHistory.push(d.records[a.id])}
    d.records[a.id]=record
    return record
}
export function importSatisfaction(d,rows){
    const ids=new Set(d.rows.map(a=>a.id))
    let matched=0
    d.satisfaction??={}
    for(const row of rows){
        const id=row.guest_id?.trim()
        if(!id||!ids.has(id)||row.event_id&&row.event_id!==d.meta.id||/^(yes|true|1)$/i.test(row.anonymous||row.is_anonymous))continue
        const rating=String(row.survey_response_rating||row.rating||"").trim()
        const feedback=String(row.survey_response_feedback||row.feedback||"").trim()
        if(!rating&&!feedback)continue
        d.satisfaction[id]={rating,feedback}
        matched++
    }
    return matched
}
export function completedExamples(d){
    return d.rows.filter(approvedGuest).map(a=>d.records?.[a.id]).filter(r=>
        r&&r.eventId===d.meta.id&&r.checked&&[0,1].includes(r.label)&&r.date&&
        d.pillars.some(p=>p.id===r.objective&&p.outcome_label&&d.models[p.id]))
}
