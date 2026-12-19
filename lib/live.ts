import {screen,rank,redistribute} from "./heuristic.ts"
import {mapGuest,applicants} from "./applicants.ts"

export function simulation(d){
    const sample=d.past.find(a=>a.built&&a.city==="Warsaw")||d.past[0]
    const id=crypto.randomUUID()
    const answers={"Job title":sample.title,"Company":sample.company,"City":sample.city,
        "Why attend?":sample.why_attend,"Recent projects":sample.built,"Open to new roles?":sample.open_to_roles_raw,
        "Company size":sample.company_size,"Demo":sample.demo}
    return {type:"guest.registered",data:{id:"gst-"+id,event_id:d.meta.id,approval_status:"pending_approval",
        registered_at:new Date().toISOString(),user:{name:sample.name,email:"guest-"+id+"@example.invalid"},
        registration_answers:Object.entries(answers).map(([label,answer])=>({label,answer}))}}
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
    const models=new Map(d.rows.concat(extra).filter(a=>a.source==="AI Gateway").map(a=>[a.id,{source:a.source,scores:a.scores,summary:a.summary}]))
    d.rows.push(...extra)
    d.weights??=redistribute(d.pillars,d.event.presets[d.event.active_preset]||{})
    screen(d)
    for(const a of d.rows)if(models.has(a.id)&&!a.failure&&!a.archived&&!a.incomplete)Object.assign(a,models.get(a.id))
    rank(d)
    return extra
}
