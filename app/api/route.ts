import { addPillar } from "../../lib/pillar.ts";
import { MockLumaPlatform } from "../../lib/platforms/mock.ts";
import { score } from "../../lib/score.ts";

import { save, read } from "../../lib/store.ts";
export const dynamic = "force-dynamic";
import {listEvents,openState,writeState} from "../../lib/repository.ts"
export async function GET(req:Request) {
    const id=new URL(req.url).searchParams.get("event")
    const data=id?await openState(id):await listEvents()
    return data?Response.json(data):new Response(null,{status:404})
}
export async function POST(req: Request) {
    if (!req.headers.get("content-type")?.startsWith("application/json"))
        return new Response(null, { status: 400 });
    const b = await req.json();
    if (process.env.VERCEL && !b.screen)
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
