import {applicants,mapGuest} from "../applicants.ts"

export function eventMeta(payload){
    const e=payload.event??payload
    const counts=payload.guest_counts??e.guest_counts??{}
    const address=e.geo_address_json??e.geo_address_info??e.location??e.geo_address
    const location=typeof address==="string"?address:address?.full_address||address?.city||address?.address||"Location unavailable"
    return {
        id:e.id??e.api_id??e.event_id,name:e.name,cover_url:e.cover_url??payload.cover_url,start_at:e.start_at,
        timezone:e.timezone||"UTC",location,max_capacity:e.max_capacity??payload.max_capacity??null,
        require_approval:e.require_approval??payload.require_approval??false,
        waitlist_status:e.waitlist_status??payload.waitlist_status??"unknown",
        registration_questions:e.registration_questions??payload.registration_questions??[],
        guest_counts:{approved:Number(counts.approved??0),pending_approval:Number(counts.pending_approval??0),waitlist:Number(counts.waitlist??0)}
    }
}

export class LumaPlatform {
    key:string
    request:typeof fetch
    constructor(key:string,request=fetch){this.key=key;this.request=request}
    async get(path:string,params:Record<string,string>={}){
        const url=new URL("/v1/"+path,"https://public-api.luma.com")
        url.search=new URLSearchParams(params).toString()
        const response=await this.request(url,{headers:{"x-luma-api-key":this.key},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)})
        if(!response.ok)throw Error("Luma "+path+" returned "+response.status)
        return response.json()
    }
    async pages(path,params={}){
        const all=[],seen=new Set()
        let cursor=""
        do{
            const page=await this.get(path,{...params,pagination_limit:"100",...cursor?{pagination_cursor:cursor}:{}})
            all.push(...page.entries)
            cursor=page.next_cursor
            if(cursor&&seen.has(cursor))throw Error("Repeated Luma page")
            seen.add(cursor)
        }while(cursor)
        return all
    }
    async event(id){
        const details=await this.get("events/get",{event_id:id})
        if(details.access==="view")throw Error("Calendar does not manage this event")
        const meta=eventMeta(details)
        if(meta.id!==id)throw Error("Unexpected event ID")
        return meta
    }
    async events(){
        const entries=await this.pages("calendars/events/list")
        const ids=[...new Set(entries.filter(entry=>entry.access!=="view").map(entry=>eventMeta(entry).id).filter(Boolean))]
        const events=[]
        for(let i=0;i<ids.length;i+=4)events.push(...await Promise.all(ids.slice(i,i+4).map(id=>this.event(id))))
        return events
    }
    async guests(meta){
        const list=await this.pages("events/guests/list",{event_id:meta.id})
        const unique=new Map()
        for(const entry of list){
            const row=mapGuest(entry,meta.registration_questions)
            if(!row.guest_id)throw Error("Missing Luma guest ID")
            unique.set(row.guest_id,row)
        }
        return applicants([...unique.values()])
    }
}
export function lumaReader(){
    const key=process.env.LUMA_API_KEY?.trim()
    return key?new LumaPlatform(key):null
}
