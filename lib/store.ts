import fs from "node:fs";
import { applicants } from "./applicants.ts";
export function read(name: string, fallback: any = null) {
    const path = "data/" + name + ".json";
    return fs.existsSync(path) ? JSON.parse(fs.readFileSync(path, "utf8")) : fallback;
}
export function save(name: string, value: any) {
    const path = "data/" + name + ".json";
    fs.writeFileSync(path + ".tmp", JSON.stringify(value, null, 2));
    fs.renameSync(path + ".tmp", path);
}
export function load(parse: any, clean = false) {
    const csv = (name: string) => applicants(parse(fs.readFileSync("data/mock_luma_" + name + ".csv", "utf8")));
    const runtime = clean ? (_name: string, fallback: any = null) => fallback : read;
    const result={ demo: !!process.env.VERCEL, decisions: runtime("decisions", []), feedback: runtime("feedback", []), models: runtime("models", {}), rows: runtime("applicants") ?? csv("applicants"), past: csv("past_events"), event: read("event"), pillars: read("pillars"), team: read("team"), ...runtime("session", {}) };
    // Avoid embedding unrelated registrations in the event snapshot or API response.
    Object.defineProperty(result,"fixtures",{get:()=>read("events",[]).map(e=>({...e,rows:csv(e.id)}))})
    return result
}
export function persist(d: any) {
    for (const k of ["decisions", "feedback", "models"])
        if (d[k])
            save(k, d[k]);
    save("applicants", d.rows);
    const { rows, pillars, past, team, feedback, models, decisions, ...settings } = d;
    save("session", settings);
}
