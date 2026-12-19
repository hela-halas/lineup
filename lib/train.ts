import { heuristic, labels } from "./heuristic.ts";
const sigmoid = x => 1 / (1 + Math.exp(-x));
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
function auc(rows, predict) {
    const pos = rows.filter(r => r.y), neg = rows.filter(r => !r.y);
    if (!pos.length || !neg.length)
        return null;
    let wins = 0;
    for (const a of pos)
        for (const b of neg) {
            const diff = predict(a) - predict(b);
            wins += diff > 0 ? 1 : diff === 0 ? .5 : 0;
        }
    return wins / (pos.length * neg.length);
}
export function probability(m, features, score) {
    const values = { ...features, score };
    return sigmoid(m.bias + dot(m.weights, m.keys.map((k, i) => (+values[k] - m.mean[i]) / m.sd[i])));
}
export function train(d) {
    const models = {};
    const past = structuredClone(d.past);
    heuristic(past, d.pillars);
    for (const p of d.pillars) {
        const label = p.outcome_label;
        if (!label)
            continue;
        const rows = past.filter(a => label in a.outcomes).map(a => ({ features: a.features, score: a.scores[p.id].score, y: +a.outcomes[label] }));
        const feedback = [];
        for (const f of d.feedback)
            if (f.tag === p.id && f.decision !== "waitlist")
                feedback.push({ features: f.features, score: f.scores[p.id].score, y: +(f.decision === "accept") });
        if (rows.length < 30)
            continue;
        let seed = 42;
        for (let i = rows.length - 1; i > 0; i--) {
            seed = (1664525 * seed + 1013904223) >>> 0;
            const j = Math.floor(seed / 4294967296);
            [rows[i], rows[j]] = [rows[j], rows[i]];
        }
        const folds = Array.from({ length: 5 }, () => []);
        for (const y of [0, 1])
            rows.filter(r => r.y === y).forEach((r, i) => folds[i % 5].push(r));
        function fit(rows, includeScore=true) {
            const n = rows.length;
            const keys = [...Object.keys(rows[0].features), ...(includeScore ? ["score"] : [])];
            const X = rows.map(r => keys.map(k => +({ ...r.features, score: r.score })[k]));
            const mean = keys.map((_, i) => X.reduce((s, x) => s + x[i], 0) / n);
            const sd = keys.map((_, i) => Math.sqrt(X.reduce((s, x) => s + (x[i] - mean[i]) ** 2, 0) / n) || 1);
            const Z = X.map(x => x.map((v, i) => (v - mean[i]) / sd[i]));
            const weights = keys.map(() => 0);
            let bias = 0;
            for (let step = 0; step < 500; step++) {
                const grad = weights.map(w => .02 * w);
                let intercept = 0;
                Z.forEach((x, j) => {
                    const delta = (sigmoid(dot(x, weights) + bias) - rows[j].y) / n;
                    intercept += delta;
                    x.forEach((v, i) => grad[i] += v * delta);
                });
                bias -= .25 * intercept;
                grad.forEach((v, i) => weights[i] -= .25 * v);
            }
            return { weights, bias, mean, sd, keys };
        }
        const evaluation = folds.map(test => {
            const m = fit(rows.filter(r => !test.includes(r)));
            return [auc(test, r => r.score), auc(test, r => probability(m, r.features, r.score)), auc(test, r => Number(r.features.is_senior))];
        });
        const average = i => {
            const valid = evaluation.map(pair => pair[i]).filter(x => x != null);
            return valid.length === 5 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
        };
        const history = fit(rows,false);
        const historicalTop = history.keys[history.weights.indexOf(Math.max(...history.weights))];
        const m = fit([...rows,...feedback]), { keys, weights } = m;
        models[p.id] = { ...m, historicalTop, seniority:average(2), n: rows.length, feedbackCount:feedback.length, baseline: average(0), auc: average(1),
            top: keys.map((k, i) => ({ name: labels[k] || k, w: weights[i] })).sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).slice(0, 5) };
    }
    return models;
}
