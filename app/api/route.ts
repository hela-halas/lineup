import { addPillar } from "../../lib/pillar.ts";
import { MockLumaPlatform } from "../../lib/platforms/mock.ts";
import { score } from "../../lib/score.ts";
import Papa from "papaparse";
import { load, save, read, persist } from "../../lib/store.ts";
export const dynamic = "force-dynamic";
export function GET() { return Response.json(load(text => Papa.parse(text, { header: true, skipEmptyLines: true }).data)); }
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
    if (b.state)
        persist(b.state);
    return Response.json({});
}
