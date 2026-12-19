import {mapQuestions} from "./mapQuestions.ts"
import {formQuestions} from "./forms.ts"
import Papa from "papaparse"
import {load} from "./store.ts"
import {summaryFor,restoreForm,homeId,mockCalendar,mockEvent} from "./events.ts"
import {lumaReader} from "./platforms/luma.ts"
import {screen} from "./heuristic.ts"
import {mergeArrivals} from "./live.ts"
import {arrivals,readState} from "./storage.ts"
export {readState,writeState} from "./storage.ts"

const parse=text=>Papa.parse(text,{header:true,skipEmptyLines:true}).data
function counts(meta,rows){
    for(const a of rows){
        if(Object.hasOwn(meta.guest_counts,a.platform_status))meta.guest_counts[a.platform_status]++
    }
    return meta
}
export async function listEvents(){
    const reader=lumaReader()
    const events=reader?await reader.events():mockCalendar(load(parse,true))
    return Promise.all(events.map(async meta=>{
        const saved=await readState(meta.id)
        if(!reader){
            const extra=await arrivals(meta.id)
            if(saved)return summaryFor(meta,saved,extra)
            counts(meta,extra)
        }
        return {...meta,localCapacity:saved?.localCapacity}
    }))
}
export async function openState(id,forWebhook=false){
    const base=load(parse,true)
    const reader=lumaReader()
    const meta=reader?await reader.event(id):mockCalendar(base).find(e=>e.id===id)
    if(!meta)return null
    const saved=await readState(id)
    const incoming=await arrivals(id)
    if(!reader)counts(meta,incoming)
    const state=!reader&&id===homeId&&!saved?load(parse):{...mockEvent(base,meta),...saved}
    if(reader){
        const existing=new Map<string,any>((saved?.rows||[]).map(a=>[a.id,a]))
        const guests=forWebhook?[]:await reader.guests(meta)
        state.rows=guests.map(a=>{
            const previous=existing.get(a.id)
            existing.delete(a.id)
            return {...previous,...a}
        })
        state.rows.push(...existing.values())
    }
    state.demo=!!process.env.VERCEL&&!process.env.KV_REST_API_URL
    const questions=formQuestions({registration_questions:state.csvQuestions??meta.registration_questions})
    const unseen=questions.filter(q=>!state.mapping?.[q.label])
    state.mapping={...state.mapping,...await mapQuestions(unseen)}
    restoreForm(state,base,meta)
    if(state.screened&&state.rows.some(a=>!a.imported&&!a.scores&&!a.incomplete&&!a.archived))screen(state)
    mergeArrivals(state,incoming)
    return state
}
