import {screen,rank,redistribute} from "./heuristic.ts"
import {formQuestions,adaptRow} from "./forms.ts"
import {mapGuest,applicants,questionField} from "./applicants.ts"

export function simulation(d){
    const pool=d.past.filter(a=>a.built&&a.city==="Warsaw")
    const sample=pool[d.rows.length%pool.length]||d.past[0]
    const id=crypto.randomUUID()
    const registration_answers=formQuestions(d.meta).map(q=>{
        const field=d.mapping?.[q.label]?.field??questionField(q.label,q.id)
        const answer=field==="other"?sample.why_attend:sample[field]||""
        return {question_id:q.id,label:q.label,answer}
    })
    return {type:"guest.registered",data:{id:"gst-"+id,event_id:d.meta.id,approval_status:"pending_approval",
        registered_at:new Date().toISOString(),user:{name:sample.name,email:"guest-"+id+"@example.invalid"},
        registration_answers}}
}
export function mapArrival(guest,meta){
    const [row]=applicants([mapGuest(guest,meta.registration_questions)])
    row.imported=row.platform_status!=="pending_approval"
    row.receivedAt=Date.now()
    return row
}
export function mergeArrivals(d,rows){
    const known=new Set(d.rows.map(a=>a.id))
    const extra=rows.filter(a=>!known.has(a.id)&&known.add(a.id))
    if(!extra.length)return []
    for(const row of extra)adaptRow(row,d)
    const models=new Map(d.rows.concat(extra).filter(a=>a.source==="AI Gateway").map(a=>[a.id,{source:a.source,scores:a.scores,summary:a.summary}]))
    d.rows.push(...extra)
    d.weights??=redistribute(d.pillars,d.event.presets[d.event.active_preset]||{})
    screen(d)
    for(const a of d.rows)if(models.has(a.id)&&!a.failure&&!a.archived&&!a.incomplete)Object.assign(a,models.get(a.id))
    rank(d)
    return extra
}
