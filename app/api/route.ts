import {mapQuestions} from "../../lib/mapQuestions.ts"
import { addPillar } from "../../lib/pillar.ts";
import { MockLumaPlatform } from "../../lib/platforms/mock.ts";
import { score } from "../../lib/score.ts";

import { save, read } from "../../lib/store.ts";
import {arrivals,validId} from "../../lib/storage.ts"
export const dynamic = "force-dynamic";
import {listEvents,openState,writeState} from "../../lib/repository.ts"
export async function GET(req:Request) {
    const id=new URL(req.url).searchParams.get("event")
    if(id&&!validId(id))return new Response(null,{status:400})
    if(id&&new URL(req.url).searchParams.has("arrivals"))return Response.json(await arrivals(id))
    const data=id?await openState(id):await listEvents()
    return data?Response.json(data):new Response(null,{status:404})
}
export async function POST(req: Request) {
    if (!req.headers.get("content-type")?.startsWith("application/json"))
        return new Response(null, { status: 400 });
    const b = await req.json();
    if(Array.isArray(b.mapQuestions))return Response.json(await mapQuestions(b.mapQuestions))
    if (process.env.VERCEL && (b.pillar||b.sync))
        return Response.json({ demo: true });
    if (b.pillar) {
        const pillars = read("pillars");
        addPillar({ pillars, weights: {} }, b.pillar);
        save("pillars", pillars);
        return Response.json({});
    }
    if (b.confirmed === true && b.sync) {
        await new MockLumaPlatform().setStatus(b.eventId, b.sync.guest, b.sync.status);
        return Response.json({});
    }
    if (b.screen)
        return Response.json(await score(b.screen, b.event, read("pillars")));
    if (b.state && b.eventId===b.state.meta?.id)await writeState(b.eventId,b.state);
    return Response.json({});
}
