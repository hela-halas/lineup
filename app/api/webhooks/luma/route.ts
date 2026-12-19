import {openState} from "../../../../lib/repository.ts"
import {insertGuest,validId} from "../../../../lib/storage.ts"
import {mapArrival,mergeArrivals} from "../../../../lib/live.ts"
import {score} from "../../../../lib/score.ts"
import {rank} from "../../../../lib/heuristic.ts"

export async function POST(req:Request){
    const payload=await req.json().catch(()=>null)
    const guest=payload?.data?.guest??payload?.data
    const eventId=guest?.event_id??guest?.event_api_id??guest?.event?.id??payload?.data?.event_id
    if(!validId(eventId)||!["guest.registered","guest.updated"].includes(payload?.type))
        return Response.json({error:"Invalid Luma event"},{status:400})
    const state=await openState(eventId,true)
    if(!state)return Response.json({error:"Unknown event"},{status:404})
    let row
    try{row=mapArrival(guest,state.meta)}
    catch{return Response.json({error:"Invalid guest"},{status:400})}
    if(!validId(row.id))return Response.json({error:"Invalid guest ID"},{status:400})
    if(!mergeArrivals(state,[row]).length)return Response.json({duplicate:true})
    const generated=await score([row],state.event,state.pillars)
    if(Object.hasOwn(generated,row.id)){Object.assign(row,generated[row.id]);rank(state)}
    const added=await insertGuest(eventId,row)
    return Response.json({duplicate:!added})
}
