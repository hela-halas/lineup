import fs from "node:fs"
import {read,save} from "./store.ts"
const memory:Map<string,any>=(globalThis as any).__lineup??=new Map()
export function validId(id){
    return typeof id==="string"&&/^[a-zA-Z0-9_-]{1,120}$/.test(id)
}
function file(id){
    if(!validId(id))throw Error("Invalid event ID")
    return "events/"+id
}
async function redis(...command:string[]){
    const token=process.env.KV_REST_API_TOKEN
    if(!token)throw Error("Missing KV_REST_API_TOKEN")
    const response=await fetch(process.env.KV_REST_API_URL!,{
        method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body:JSON.stringify(command),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)
    })
    if(!response.ok)throw Error("Redis request failed")
    const {result,error}=await response.json()
    if(error)throw Error("Redis command failed")
    return result
}
function local(name){
    return structuredClone(memory.get(name)??(process.env.VERCEL?null:read(name)))
}
function writeLocal(name,value){
    if(!process.env.VERCEL)try{
        fs.mkdirSync("data/events",{recursive:true})
        save(name,value)
        memory.delete(name)
        return
    }catch(error){if(!["EROFS","EACCES","EPERM"].includes(error.code))throw error}
    memory.set(name,structuredClone(value))
}
export async function readState(id){
    const name=file(id)
    return process.env.KV_REST_API_URL?JSON.parse(await redis("GET","lineup:"+name)??"null"):local(name)
}
export async function writeState(id,state){
    const name=file(id)
    const {past,team,...snapshot}=state
    if(process.env.KV_REST_API_URL)await redis("SET","lineup:"+name,JSON.stringify(snapshot))
    else writeLocal(name,snapshot)
}
// New registrations are independent of the last browser snapshot. A stale save cannot remove them.
export async function insertGuest(id,a){
    const name=file(id)+".guests"
    if(process.env.KV_REST_API_URL)return !!await redis("HSETNX","lineup:"+name,a.id,JSON.stringify(a))
    const rows=local(name)||[]
    if(rows.some(r=>r.id===a.id))return false
    rows.push(a)
    writeLocal(name,rows)
    return true
}
export async function arrivals(id){
    const name=file(id)+".guests"
    if(process.env.KV_REST_API_URL)return (await redis("HVALS","lineup:"+name)).map(v=>JSON.parse(v))
    return local(name)||[]
}
