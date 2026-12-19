import {questionField} from "./applicants.ts"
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
    const total=meta.max_capacity??d.localCapacity
    d.event.event_name=meta.name
    d.event.capacity=Math.max(0,(total??0)-meta.guest_counts.approved)
    d.event.require_approval=meta.require_approval
    d.event.waitlist_status=meta.waitlist_status
    d.event.registration_questions=meta.registration_questions
    for(const a of d.rows)a.imported=!!a.platform_status&&a.platform_status!=="pending_approval"
    return d
}
