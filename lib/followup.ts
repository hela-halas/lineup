export function assign(d, a,objective="") {
    const tag=[objective,a.roomTag,a.tag].find(id=>d.pillars.some(p=>p.id===id))||d.pillars[0].id
    if(tag===a.acceptedTag&&a.owner)return
    a.acceptedTag = tag;
    const p = d.pillars.find(p => p.id === a.acceptedTag);
    const owners = d.team.filter(t => t.owns_pillars.includes(p.id));
    d.turns ??= {};
    const i = d.turns[p.id] || 0;
    a.owner = owners[i % owners.length] || d.team.find(t => t.role === p.owner_role) || d.team[0];
    d.turns[p.id] = i + 1;
}
export function outreach(a, p) {
    const template = p.followup_template;
    const link = template.match(/https?:\/\/[^\s]+/)?.[0].replace(/\.$/, "");
    const [ask, outcome] = link ? [a.features.uses_product ? "What would you change about the product?" : "Could we walk through your workflow together? Choose a time here — " + link, "Meetings held"] :
        /roles/i.test(template) ? ["Could we have an informal chat about roles on our team?", "Expected hires"] :
            /challenge/i.test(template) ? ["Would you be interested in a paid build challenge or a pilot together?", "Projects started"] :
                /co-host/i.test(template) ? ["Would you like early access for a story or a session we could co-host?", "Content agreed"] :
                    ["Could we talk about " + p.name.toLowerCase() + " together?", p.name];
    const topic = (/challenge|roles/i.test(template) && a.features.has_shipped ? a.built : a.why_attend) || a.title;
    return { outcome, brief: `${[a.title,a.company].filter(Boolean).join(" at ")||a.name}. ${a.why_attend} Discuss ${p.name} and their recent work. Open with “What prompted your interest in ${dTopic(a)}?”`,
        draft: `Hi ${a.name.split(" ")[0] || "there"},\n\nThanks for joining us! ${topic ? "You mentioned “" + topic + "”" : ""}\n\n${ask}\n\n${a.owner.name.split(" ")[0]}` };
}
function dTopic(a) { return a.features.offers_demo ? "giving a demo" : a.features.open_to_roles ? "exploring a new role" : "this event"; }
