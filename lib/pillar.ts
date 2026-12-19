export function addPillar(d, input) {
    if (!/^#[0-9a-f]{6}$/i.test(input.color))
        throw Error("Choose a colour.");
    const id = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    if (!/^[a-z]/.test(id) || id in Object.prototype || d.pillars.some(p => p.id === id || input.outcome_label && p.outcome_label === input.outcome_label))
        throw Error("Choose a unique name and unused outcome label.");
    if (!input.scorer_question.trim())
        throw Error("Enter a scoring question.");
    const needs=d.pillars.flatMap(p=>p.heuristic_features||[]).find(s=>s.field===input.feature)?.needs||[]
    const pillar = { ...input, custom:true,id, outcome_label: input.outcome_label || null, description: input.scorer_question, rubric: { "0-3": "Weak evidence", "4-6": "Partial evidence", "7-10": "Strong evidence" }, positive_signals: [input.feature], negative_signals: [], heuristic_features: [{ field: input.feature, weight: 1, needs }], followup_template: "Invite them to discuss " + input.name };
    d.pillars.push(pillar);
    d.activeIds?.push(id)
    d.weights[id] = 0;
    d.screened = false;
    return pillar;
}

export function initialiseLibrary(d,definitions=d.pillars){
    const byId=new Map<string,any>()
    for(const p of [...(d.library||[]),...d.pillars,...definitions])byId.set(p.id,p)
    d.library=[...byId.values()]
    const enabled=d.activeIds??(d.meta?.weights&&!d.weights?Object.keys(d.meta.weights):d.pillars.map(p=>p.id))
    d.pillars=d.library.filter(p=>enabled.includes(p.id))
    if(!d.pillars.length)d.pillars=[d.library[0]]
    d.activeIds=d.pillars.map(p=>p.id)
}
