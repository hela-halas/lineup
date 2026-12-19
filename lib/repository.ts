import {lumaReader} from "./platforms/luma.ts"
import {screen} from "./heuristic.ts"
import fs from "node:fs"
import Papa from "papaparse"
import {load,read,save} from "./store.ts"
import {applyMeta,homeId,mockCalendar,mockEvent} from "./events.ts"
const parse=text=>Papa.parse(text,{header:true,skipEmptyLines:true}).data
const memory:Map<string,any>=(globalThis as any).__lineup??=new Map()
function file(id){
    if(!/^[a-zA-Z0-9_-]{1,120}$/.test(id))throw Error("Invalid event ID")
    return "events/"+id
}
export async function readState(id){
    const name=file(id)
    return structuredClone(memory.get(name)??read(name))
}
export async function writeState(id,state){
    const name=file(id)
    const {past,team, ...snapshot}=state
    if(!process.env.VERCEL)try{
        fs.mkdirSync("data/events",{recursive:true})
        save(name,snapshot)
        return
    }catch(error){if(!["EROFS","EACCES","EPERM"].includes(error.code))throw error}
    memory.set(name,structuredClone(snapshot))
}
export async function listEvents(){
    const base=load(parse,true)
    const reader=lumaReader()
    return reader?reader.events():mockCalendar(base)
}
export async function openState(id){
    const base=load(parse,true)
    const reader=lumaReader()
    const meta=reader?await reader.event(id):mockCalendar(base).find(e=>e.id===id)
    if(!meta)return null
    const saved=await readState(id)
    if(reader){
        const incoming=await reader.guests(meta)
        const state={...mockEvent(base,meta),...saved}
        const existing=new Map<string,any>((saved?.rows||[]).map(a=>[a.id,a]))
        state.rows=incoming.map(a=>{
            const previous=existing.get(a.id)
            existing.delete(a.id)
            return {...previous,...a}
        })
        state.rows.push(...existing.values())
        applyMeta(state,meta)
        if(state.screened&&state.rows.some(a=>!a.imported&&!a.scores&&!a.incomplete&&!a.archived))screen(state)
        return state
    }
    const state=saved?{...mockEvent(base,meta),...saved}:id===homeId?load(parse):mockEvent(base,meta)
    return applyMeta(state,meta)
}
