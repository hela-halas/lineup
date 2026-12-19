import { features } from "./features.ts";
export const fieldMap = {
    sector: "sector", id: "guest_id", name: "name", email: "email", platform_status: "approval_status", referrer: "referrer", created_at: "created_at",
    linkedin_url: "What is your LinkedIn profile?", x_url: "What is your X (Twitter) handle?",
    company: "What company do you work for?", title: "What is your job title?", city: "Which city are you based in?",
    is_student_raw: "Are you currently a student?", company_size: "How many people work at your company?",
    why_attend: "Why do you want to attend?", built: "What have you built or shipped recently? (links welcome)",
    open_to_roles_raw: "Are you open to new roles?", demo: "Would you like to demo something? If so, what?",
    event_label: "event_label", event_date: "event_date"
};
export type RawRow = Record<string, string>;
export function applicants(rows: RawRow[]) {
    const newest = new Map(), ids = new Set();
    return rows.map(row => {
        const a: any = Object.fromEntries(Object.entries(fieldMap).map(([key, col]) => [key, (row[col] || "").trim()]));
        if (!a.id || ids.has(a.id))
            throw Error("Check that every guest_id is present and unique.");
        ids.add(a.id);
        a.name ||= [row.first_name, row.last_name].filter(Boolean).join(" ").trim();
        a.notable = /^(yes|true|1)$/i.test(row.notable || row.vip || "");
        a.must_invite = /^(yes|true|1)$/i.test(row.must_invite || "");
        a.outcomes = Object.fromEntries(Object.entries(row).filter(([k, v]) => k.startsWith("outcome_") && /^(true|false)$/i.test(v)).map(([k, v]) => [k.slice(8), /^true$/i.test(v)]));
        a.incomplete = !a.name && !a.why_attend && !a.built;
        a.junk = /^(asdf|qwerty|test|[.\-]+)$/i.test(a.why_attend);
        a.features = features(a);
        if (a.name && a.linkedin_url && !a.event_label) {
            const key = (a.name + "|" + a.linkedin_url).toLowerCase(), last = newest.get(key);
            if (last && last.email !== a.email) {
                const [old, current] = Date.parse(last.created_at) > Date.parse(a.created_at) ? [a, last] : [last, a];
                old.archived = true;
                old.duplicate = current.id;
                current.duplicate = old.id;
                newest.set(key, current);
            }
            else
                newest.set(key, a);
        }
        return a;
    });
}
