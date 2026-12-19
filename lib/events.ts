import {importSatisfaction} from "./outcomes.ts"
import {prepareForm} from "./forms.ts"
import {applicants,questionColumns} from "./applicants.ts"
import {initialiseLibrary} from "./pillar.ts"
export const homeId="warsaw"
export function mockCalendar(d){
    const events=[{id:homeId,name:d.event.event_name,date:"2026-12-19",cover:homeId,capacity:d.event.capacity,rows:d.rows},...d.fixtures]
    return events.map(({id,name,date,rows,cover,capacity,description,weights})=>({
        id,name,description,weights,cover,cover_url:"/covers/"+cover+".svg",start_at:date+"T17:00:00Z",timezone:"Europe/Warsaw",
        location:"Warsaw, Poland",max_capacity:capacity,mock:true,
        require_approval:true,waitlist_status:"enabled",registration_questions:Object.keys(rows[0]?.answers||{}).map(label=>({id:label,label})),
        guest_counts:{approved:rows.filter(a=>a.platform_status==="approved").length,
            pending_approval:rows.filter(a=>a.platform_status==="pending_approval").length,
            waitlist:rows.filter(a=>a.platform_status==="waitlist").length}
    }))
}
export function mockEvent(base,meta){
    const rows=meta.id===homeId?base.rows:base.fixtures.find(e=>e.id===meta.id)?.rows||[]
    const event={...structuredClone(base.event),event_name:meta.name,capacity:meta.max_capacity}
    if(meta.weights){
        event.presets={"Event goals":meta.weights,...event.presets}
        event.active_preset="Event goals"
        event.eligibility_rules=[]
    }
    const {fixtures,...shared}=base
    return {...shared,meta:structuredClone(meta),rows:structuredClone(rows),event,decisions:[],feedback:[],models:{},screened:false}
}
export function applyMeta(d,meta){
    d.meta=meta
    if(!meta.mock&&meta.max_capacity!=null)d.localCapacity=meta.max_capacity
    const total=d.localCapacity??meta.max_capacity
    if(d.csvQuestions){
        meta.registration_questions=d.csvQuestions
        meta.guest_counts.approved=d.rows.filter(a=>a.platform_status==="approved").length
    }
    d.event.event_name=meta.name
    d.event.capacity=Math.max(0,(total??0)-meta.guest_counts.approved)
    d.event.require_approval=d.localApproval??meta.require_approval
    d.event.waitlist_status=meta.waitlist_status
    d.event.registration_questions=meta.registration_questions
    prepareForm(d)
    for(const a of d.rows)a.imported=!!a.platform_status&&a.platform_status!=="pending_approval"
    return d
}

export function summaryFor(meta,state,extra=[]){
    if(!state?.rows)return meta
    const unique=new Map<string,any>([...extra,...state.rows].map(a=>[a.id,a]))
    const counts={approved:0,pending_approval:0,waitlist:0}
    for(const a of unique.values()){
        const status=({accept:"approved",decline:"declined",waitlist:"waitlist"})[a.decision]||a.platform_status||"pending_approval"
        if(Object.hasOwn(counts,status))counts[status]++
    }
    return {...meta,localCapacity:state.localCapacity,registration_questions:state.csvQuestions??meta.registration_questions,
        guest_counts:counts,registrations:unique.size}
}
export function importExport(d,raw){
    const columns=Object.keys(raw[0]||{})
    if(!columns.includes("guest_id"))throw Error("Choose a Luma CSV with a guest_id column.")
    for(const row of raw){
        const ticket=row.ticket_type_id||""
        const source=row.event_id||(d.meta.mock&&ticket.startsWith("ticket-demo-")?ticket.slice(12):
            d.meta.mock&&ticket==="ttype-MOCKstandard01"?homeId:"")
        if(row.event_label||source&&source!==d.meta.id)throw Error("Choose a guest export for this event. Historical data belongs in Learning.")
    }
    const known=new Set(d.rows.map(a=>a.id))
    const fresh=raw.filter(row=>{
        const id=row.guest_id?.trim()
        if(!id)throw Error("Every registration needs a guest_id.")
        if(known.has(id))return false
        known.add(id)
        return true
    })
    const added=applicants(fresh)
    d.csvQuestions=questionColumns(columns).map(label=>({id:label,label}))
    d.rows.push(...added)
    importSatisfaction(d,raw)
    d.screened=false
    applyMeta(d,d.meta)
    return {added:added.length,skipped:raw.length-added.length}
}

// Migrate a pre-form session without overwriting manual choices or custom pillars.
export function restoreForm(state,base,meta){
    initialiseLibrary(state,base.pillars)
    const legacy=state.rows.some(a=>!a.answers)
    if(legacy){
        const fixture=mockEvent(base,meta)
        const byId=new Map<string,any>(fixture.rows.map(a=>[a.id,a.answers]))
        for(const a of state.rows)if(!a.answers&&byId.has(a.id))a.answers=byId.get(a.id)
    }
    state.acceptedQuestions??=[]
    state.localCapacity??=meta.max_capacity
    state.localApproval??=meta.require_approval
    return applyMeta(state,meta)
}
