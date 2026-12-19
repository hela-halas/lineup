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
        require_approval:true,waitlist_status:"enabled",registration_questions:[],
        guest_counts:{approved:rows.filter(a=>a.platform_status==="approved").length,
            pending_approval:rows.filter(a=>a.platform_status==="pending_approval").length,
            waitlist:rows.filter(a=>a.platform_status==="waitlist").length}
    }))
}
export function mockEvent(base,meta){
    const current=meta.id===homeId
    const rows=current?base.rows:base.past.filter(a=>a.event_label===meta.name)
    return {...base,meta,rows:structuredClone(rows),event:{...structuredClone(base.event),event_name:meta.name,capacity:meta.max_capacity},
        decisions:[],feedback:[],models:{},screened:false}
}
