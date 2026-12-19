import {mount,esc} from "./workspace.ts"
import {applyMeta,homeId,summaryFor} from "../lib/events.ts"
export function calendar(root,events,api,signal,Papa,covers={}){
    let child
    const offline=location.protocol==="file:"||Object.keys(covers).length>0
    const seen={}
    function visits(id){
        try{return JSON.parse(localStorage.getItem("lineup-seen-"+id))??seen[id]}catch{return seen[id]}
    }
    function home(){
        child?.abort()
        root.oninput=root.onchange=null
        if(!offline)history.replaceState(null,"","/")
        root.innerHTML=`<header><div class="row"><b class="logo">◩ Lineup</b><button class="active">Events</button><small>Signed in as Northwind AI (demo)</small></div></header>
        <main class="calendar"><h1>Events</h1><p>Open an event, then choose Setup to import its CSV or review the form.</p><div class="cards">${events.map(e=>{
            const counts=e.guest_counts
            const total=e.registrations??(counts.approved+counts.pending_approval+counts.waitlist)
            if(visits(e.id)==null){
                seen[e.id]=total
                try{localStorage.setItem("lineup-seen-"+e.id,JSON.stringify(total))}catch{}
            }
            const fresh=Math.max(0,total-(visits(e.id)??total))
            const date=new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:e.timezone}).format(new Date(e.start_at))
            return `<button class="eventcard" data-action="open:${esc(e.id)}"><img alt="" src="${esc(covers[e.id]||e.cover_url||"/covers/warsaw.svg")}">
            <div><small>${esc(date)} · ${esc(e.timezone)}</small><h2>${esc(e.name)}</h2>
            ${esc(e.location)} · Capacity ${e.localCapacity??e.max_capacity??"unset"} · ${e.registration_questions.length} questions
            <div class="stats">${[["Pending",counts.pending_approval],["Accepted",counts.approved],["Waitlist",counts.waitlist]].map(([label,n])=>`<div><b>${n}</b><small>${label}</small></div>`).join("")}</div>
            <span class="${fresh?"accept":""}">${fresh} new since last visit</span></div></button>`
        }).join("")||"No managed events found."}</div><p class="plusNote">Luma Plus live sync — built to Luma's documented API, not tested live.</p></main>`
        root.onclick=e=>{
            const action=e.target.closest("button")?.dataset.action
            if(action?.startsWith("open:"))return openEvent(action.slice(5),"screen")
        }
    }
    async function openEvent(id,page){
        const meta=events.find(e=>e.id===id)
        if(!meta)return home()
        child?.abort()
        child=new AbortController()
        const active=child.signal
        try{
            const state=await api({open:id})
            if(active.aborted||signal.aborted)return
            if(state.meta.max_capacity==null&&state.localCapacity==null){
                const answer=prompt("Luma has no capacity for this event. Enter the number of seats to use in Lineup.")
                if(!answer||!Number.isSafeInteger(+answer)||+answer<1){home();return}
                state.localCapacity=+answer
                applyMeta(state,state.meta)
                await api({eventId:id,state:{...state,past:undefined}})
            }
            state.standalone=offline
            const counts=state.meta.guest_counts
            Object.assign(meta,state.meta)
            seen[id]=state.rows.length
            try{localStorage.setItem("lineup-seen-"+id,JSON.stringify(seen[id]))}catch{}
            if(!offline)history.replaceState(null,"","/"+page+"?event="+encodeURIComponent(id))
            mount(root,state,b=>api({...b,eventId:id}),active,Papa,page,async()=>{
                child.abort()
                Object.assign(meta,state.meta,{localCapacity:state.localCapacity})
                try{events=await api({list:true})}catch{}
                if(offline)Object.assign(meta,summaryFor(state.meta,state))
                if(!signal.aborted)home()
            })
        }catch(err){home();root.insertAdjacentHTML("afterbegin","<p>"+esc(err.message)+"</p>")}
    }
    signal.addEventListener("abort",()=>child?.abort())
    const page=offline?"":location.pathname.slice(1)
    if(page)void openEvent(new URLSearchParams(location.search).get("event")||events[0]?.id||homeId,page)
    else home()
}
