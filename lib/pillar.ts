export function addPillar(d, input) {
    if (!/^#[0-9a-f]{6}$/i.test(input.color))
        throw Error("Choose a colour.");
    const id = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    if (!/^[a-z]/.test(id) || id in Object.prototype || d.pillars.some(p => p.id === id || input.outcome_label && p.outcome_label === input.outcome_label))
        throw Error("Choose a unique name and unused outcome label.");
    if (!input.scorer_question.trim())
        throw Error("Enter a scoring question.");
    const pillar = { ...input, id, outcome_label: input.outcome_label || null, description: input.scorer_question, rubric: { "0-3": "Weak evidence", "4-6": "Partial evidence", "7-10": "Strong evidence" }, positive_signals: [input.feature], negative_signals: [], heuristic_features: [{ field: input.feature, weight: 1 }], followup_template: "Invite them to discuss " + input.name };
    d.pillars.push(pillar);
    d.weights[id] = 0;
    d.screened = false;
    return pillar;
}
