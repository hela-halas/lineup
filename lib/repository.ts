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
    return mockCalendar(base)
}
export async function openState(id){
    const base=load(parse,true)
    const meta=mockCalendar(base).find(e=>e.id===id)
    if(!meta)return null
    const saved=await readState(id)
    const state=saved?{...mockEvent(base,meta),...saved}:id===homeId?load(parse):mockEvent(base,meta)
    return applyMeta(state,meta)
}
