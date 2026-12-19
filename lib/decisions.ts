import { assign } from "./followup.ts";
export function status(a: any) {
    return a.decision || ({approved:"accept",waitlist:"waitlist",declined:"decline"})[a.platform_status] || (a.failure ? "ineligible" : "review");
}
export function decide(d: any, a: any, decision: string, note = "",objective="") {
    if (a.imported || a.archived || a.failure || !["accept", "waitlist", "decline"].includes(decision))
        return;
    if (decision === "accept" && a.decision !== "accept")
        {assign(d, a,objective);a.applicationFeatures??=structuredClone(a.features)}
    if (decision !== "accept") {
        delete a.owner;
        delete a.acceptedTag;
        delete a.outcome;
    }
    const record = { applicant_id: a.id, decision, note, decided_at: new Date().toISOString(), suggestion: a.suggestion ?? null, agreed: a.suggestion === decision };
    Object.assign(a, record, { sync: "not synced" });
    d.decisions = d.decisions.filter(x => x.applicant_id !== a.id).concat(record);
    d.feedback.push({ ...record, tag: a.acceptedTag || a.roomTag || a.tag, features: a.features, scores: a.scores });
}
