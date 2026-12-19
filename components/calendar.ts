import {mount,esc,lineupStar} from "./workspace.ts"
import {applyMeta,homeId,summaryFor} from "../lib/events.ts"
const calendarOutlineIcon=(name)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${name==="arrow"?'<path d="M5 12h14m-6-6 6 6-6 6"/>':name==="pin"?'<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>':'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-11 5h2"/>'}</svg>`
export function calendar(root,events,api,signal,Papa,covers={}){
    let child, flush=()=>Promise.resolve()
    let revision=0
    const address=(id="",page="")=>page?"/"+page+"?event="+encodeURIComponent(id):"/"
    const path=()=>offline?(location.hash||"").slice(1)||"/":location.pathname+(location.search||"")
    function push(id="",page=""){
        const next=address(id,page)
        if(next!==path()&&typeof history!=="undefined")history.pushState(null,"",offline?"#"+next:next)
    }
    async function route(){
        const version=++revision
        child?.abort()
        root.onclick=root.onchange=root.oninput=null
        const [pathname,query]=path().split("?")
        const page=pathname.slice(1)
        if(child)await flush()
        if(signal.aborted||version!==revision)return
        if(["setup","screen","train","followup"].includes(page)){
            return openEvent(new URLSearchParams(query).get("event")||events[0]?.id||homeId,page)
        }
        if(child)try{events=await api({list:true})}catch{}
        if(!signal.aborted&&version===revision)home()
    }
    const offline=location.protocol==="file:"||Object.keys(covers).length>0
    const seen={}
    let custom=[]
    try{custom=JSON.parse(localStorage.getItem("lineup-objectives")||"[]")}catch{}
    function remember(items){
        custom=items
        try{localStorage.setItem("lineup-objectives",JSON.stringify(items))}catch{}
    }
    function visits(id){
        try{return JSON.parse(localStorage.getItem("lineup-seen-"+id))??seen[id]}catch{return seen[id]}
    }
    function home(){
        child?.abort()
        root.oninput=root.onchange=null

        const now=Date.now()
        const eventPeriods=events.map(e=>new Date(e.start_at).getTime()>=now?"Upcoming":"Past")
        root.innerHTML=`<header class="app-header calendar-header"><div class="header-inner">
        <b class="logo">${lineupStar(32)}<span>Lineup</span></b>
        <nav class="main-nav" aria-label="Main navigation"><span class="active" aria-current="page">Events</span></nav>
        <div class="header-context"><span class="calendar-avatar" aria-hidden="true">N</span><div><b>Northwind AI</b><small>Demo workspace</small></div></div>
        </div></header>
        <main class="calendar"><div class="calendar-intro"><div><p class="section-kicker">YOUR WORKSPACE</p><h1>Events</h1>
        <p class="calendar-guidance">Explore this interactive demo with fictional guests. Open an event, then choose Setup to import its CSV or review the form.</p></div>
        <div class="calendar-total">${calendarOutlineIcon("calendar")}<span>${events.length} managed ${events.length===1?"event":"events"}</span></div></div>
        <div class="cards">${events.map((e,index)=>{
            const counts=e.guest_counts
            const total=e.registrations??(counts.approved+counts.pending_approval+counts.waitlist)
            if(visits(e.id)==null){
                seen[e.id]=total
                try{localStorage.setItem("lineup-seen-"+e.id,JSON.stringify(total))}catch{}
            }
            const fresh=Math.max(0,total-(visits(e.id)??total))
            const start=new Date(e.start_at)
            const date=new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:e.timezone}).format(start)
            const month=new Intl.DateTimeFormat("en-GB",{month:"short",timeZone:e.timezone}).format(start)
            const day=new Intl.DateTimeFormat("en-GB",{day:"2-digit",timeZone:e.timezone}).format(start)
            const localDay=new Intl.DateTimeFormat("en-GB",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:e.timezone})
            const today=localDay.format(start)===localDay.format(new Date(now))
            const period=eventPeriods[index]
            const processed=counts.approved+counts.waitlist
            const reviewPercent=total?Math.min(100,Math.max(0,processed/total*100)):0
            const periodCount=eventPeriods.filter(p=>p===period).length
            const heading=index===0||eventPeriods[index-1]!==period?`<div class="event-section-heading"><h2>${period}</h2><span>${periodCount} ${periodCount===1?"event":"events"}</span><div aria-hidden="true"></div></div>`:""
            return `${heading}<div class="event-card-shell ${index===0?"featured":"past-event"}"><button type="button" class="eventcard" data-action="open:${esc(e.id)}" aria-label="${esc((counts.pending_approval?"Review applicants for ":"Open event ")+e.name)}">
            <div class="event-art"><img alt="${esc(e.name)} cover" src="${esc(covers[e.cover||e.id]||e.cover_url||"/covers/warsaw.svg")}"></div>
            <div class="event-card-body"><div class="event-card-top"><div class="event-date-tile" aria-hidden="true"><span>${esc(month)}</span><b>${esc(day)}</b></div>
            <span class="event-status ${period==="Upcoming"?"is-upcoming":"is-past"}">${today?"Today":period}</span></div>
            <div class="event-title-block"><small class="event-datetime"><time datetime="${esc(e.start_at)}">${esc(date)}</time><span class="event-timezone">${esc(e.timezone)}</span></small><h2>${esc(e.name)}</h2>
            <p class="event-location">${calendarOutlineIcon("pin")}<span>${esc(e.location)}</span></p></div>
            <div class="event-details"><span><b>${total}</b> registrations</span><span>Capacity <b>${esc(e.localCapacity??e.max_capacity??"unset")}</b></span><span><b>${e.registration_questions.length}</b> questions</span></div>
            <div class="stats">${[["Pending review",counts.pending_approval],["Accepted",counts.approved],["Waitlist",counts.waitlist]].map(([label,n])=>`<div class="event-stat ${label==="Pending review"&&Number(n)>0?"pending-stat":""}"><b>${n}</b><small>${label}</small></div>`).join("")}</div>
            <div class="event-review"><div class="event-review-label"><span>Accepted or waitlisted</span><span>${processed} / ${total}</span></div>
            <div class="event-review-track" role="progressbar" aria-label="Accepted or waitlisted registrations" aria-valuemin="0" aria-valuemax="${total||1}" aria-valuenow="${processed}" aria-valuetext="${processed} of ${total} registrations accepted or waitlisted"><div style="width:${reviewPercent}%"></div></div></div>
            <div class="event-card-footer"><span class="event-fresh ${fresh?"accept":""}">${fresh?'<span class="fresh-dot" aria-hidden="true"></span>':""}${fresh} new since last visit</span><span class="event-card-cta">${counts.pending_approval?"Review applicants":"Open event"}${calendarOutlineIcon("arrow")}</span></div>
            </div></button></div>`
        }).join("")||'<div class="calendar-empty">No managed events found.</div>'}</div>
        <p class="plusNote">Luma Plus live sync — built to Luma's documented API, not tested live.</p></main>`
        root.onclick=e=>{
            const action=e.target.closest("button")?.dataset.action
            if(action?.startsWith("open:")){
                const id=action.slice(5)
                push(id,"screen")
                root.onclick=null
                return openEvent(id,"screen")
            }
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
            Object.assign(meta,state.meta)
            seen[id]=state.rows.length
            try{localStorage.setItem("lineup-seen-"+id,JSON.stringify(seen[id]))}catch{}
            if(active.aborted)return
            active.addEventListener("abort",()=>{
                if(offline)Object.assign(meta,summaryFor(state.meta,state))
            })
            for(const p of custom)if(!state.library.some(x=>x.id===p.id))state.library.push(p)
            flush=mount(root,state,b=>{
                if(b.custom){remember(b.custom);return Promise.resolve({})}
                return api({...b,eventId:id})
            },active,Papa,page,()=>{
                push()
                return route()
            },next=>push(id,next))
        }catch(err){
            if(active.aborted)return
            home()
            root.insertAdjacentHTML("afterbegin","<p>"+esc(err.message)+"</p>")
        }
    }
    signal.addEventListener("abort",()=>child?.abort())
    if(typeof window!=="undefined")window.addEventListener("popstate",route,{signal})
    void route()
}
