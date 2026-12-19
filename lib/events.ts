import {prepareForm} from "./forms.ts"
import {questionField,applicants,questionColumns} from "./applicants.ts"
import {features} from "./features.ts"
export const homeId="warsaw"
export function mockCalendar(d){
    const groups=new Map<string,any[]>()
    for(const row of d.past){
        if(!groups.has(row.event_label))groups.set(row.event_label,[])
        groups.get(row.event_label).push(row)
    }
    const events=[{id:homeId,name:d.event.event_name,date:"2026-12-19",rows:d.rows},
        ...Array.from(groups,([name,rows],i)=>({id:["hiring","hackathon","dinner"][i],name,date:rows[0].event_date,rows})).reverse()]
    return events.map(({id,name,date,rows})=>({
        id,name,cover_url:"/covers/"+id+".svg",start_at:date+"T17:00:00Z",timezone:"Europe/Warsaw",
        location:"Warsaw, Poland",max_capacity:id===homeId?d.event.capacity:rows.length,
        require_approval:true,waitlist_status:"enabled",registration_questions:Object.keys(rows[0]?.answers||{}).filter(q=>id!=="dinner"||["company","title","city"].includes(questionField(q))).map(label=>({id:label,label})),
        guest_counts:{approved:rows.filter(a=>a.platform_status==="approved").length,
            pending_approval:rows.filter(a=>a.platform_status==="pending_approval").length,
            waitlist:rows.filter(a=>a.platform_status==="waitlist").length}
    }))
}
export function mockEvent(base,meta){
    const current=meta.id===homeId
    const rows=current?base.rows:base.past.filter(a=>a.event_label===meta.name)
    const guests=structuredClone(rows)
    if(meta.id==="dinner"){
        const asked=new Set(meta.registration_questions.map(q=>q.label))
        for(const a of guests){
            for(const label of Object.keys(a.answers||{})){
                if(!asked.has(label)){
                    const field=questionField(label)
                    if(field)a[field]=""
                    delete a.answers[label]
                }
            }
            a.features=features(a)
        }
    }
    return {...base,meta,rows:guests,event:{...structuredClone(base.event),event_name:meta.name,capacity:meta.max_capacity},
        decisions:[],feedback:[],models:{},screened:false}
}

export function applyMeta(d,meta){
    d.meta=meta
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
    const unique=new Map<string,any>([...state.rows,...extra].map(a=>[a.id,a]))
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
    d.screened=false
    applyMeta(d,d.meta)
    return {added:added.length,skipped:raw.length-added.length}
}

// Migrate a pre-form session without overwriting manual choices or custom pillars.
export function restoreForm(state,base,meta){
    const defaultPillars=new Map<string,any>(base.pillars.map(p=>[p.id,p]))
    state.pillars=state.pillars.map(p=>defaultPillars.get(p.id)??p)
    for(const p of base.pillars)if(!state.pillars.some(x=>x.id===p.id))state.pillars.push(p)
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
