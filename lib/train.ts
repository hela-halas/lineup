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
export function probability(m, features) {
    return sigmoid(m.bias + dot(m.weights, m.keys.map((k, i) => (Number(features[k] ?? m.mean[i]) - m.mean[i]) / m.sd[i])));
}

function fit(rows) {
    const n = rows.length;
    const keys = Object.keys(labels);
    const observed=keys.map(k=>rows.filter(r=>r.features[k]!=null).map(r=>Number(r.features[k])))
    const fill=observed.map(values=>values.reduce((a,b)=>a+b,0)/(values.length||1))
    const X = rows.map(r => keys.map((k,i) => Number(r.features[k] ?? fill[i])));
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

function coefficients(m) {
    return m.keys.map((key,i)=>({key,name:labels[key],w:m.weights[i]}))
        .filter(x=>Math.abs(x.w)>1e-9)
        .sort((a,b)=>b.w-a.w);
}

// No outcomes or rule scores enter this fit. One-sided clicks cannot identify a preference.
export function trainTaste(feedback) {
    const rows=feedback.filter(f=>f.features && ["accept","decline"].includes(f.decision))
        .map(f=>({features:f.features,y:Number(f.decision==="accept")}));
    if(new Set(rows.map(r=>r.y)).size<2)return null;
    const model=fit(rows);
    const top=coefficients(model).sort((a,b)=>Math.abs(b.w)-Math.abs(a.w)).slice(0,3);
    return {...model,n:rows.length,top};
}

export function train(d) {
    const models = {};
    const past = structuredClone(d.past);
    heuristic(past, d.pillars);
    for (const p of d.pillars) {
        const label = p.outcome_label;
        if (!label)
            continue;
        const rows = past.filter(a => label in a.outcomes).map(a => ({ features: a.features, rules: a.scores[p.id].score, y: +a.outcomes[label] }));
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
        const evaluation = folds.map(test => {
            const m = fit(rows.filter(r => !test.includes(r)));
            return [auc(test, r => r.rules), auc(test, r => probability(m, r.features)), auc(test, r => Number(r.features.is_senior))];
        });
        const average = i => {
            const valid = evaluation.map(pair => pair[i]).filter(x => x != null);
            return valid.length === 5 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
        };
        const model=fit(rows);
        const ordered=coefficients(model);
        models[p.id] = {...model,n:rows.length,seniority:average(2),baseline:average(0),auc:average(1),
            top:ordered.filter(x=>x.w>0).slice(0,3),
            negative:ordered.filter(x=>x.w<0).at(-1)??null};
    }
    return models;
}

// Event-local sandbox. The original cross-validation and its fitted coefficients stay immutable.
export function learnCompleted(d,records){
    const unique=new Map(records.map(r=>[JSON.stringify([r.eventId,r.guestId]),r]))
    const next={}
    for(const p of d.pillars){
        if(!p.outcome_label||!d.models[p.id])continue
        const extra=[...unique.values()].filter((r:any)=>r.checked&&r.date&&r.eventId===d.meta.id&&r.objective===p.id&&[0,1].includes(r.label))
            .map((r:any)=>({features:r.features,y:r.label}))
        if(!extra.length)continue
        const history=d.past.filter(a=>p.outcome_label in a.outcomes).map(a=>({features:a.features,y:+a.outcomes[p.outcome_label]}))
        const model=fit([...history,...extra])
        next[p.id]={...model,added:extra.length,signal:coefficients(model).find(x=>x.w>0)?.name}
    }
    d.experimental=next
}
