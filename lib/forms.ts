import {questionField,logistical} from "./applicants.ts"
import {features} from "./features.ts"

export const formFields={
    company:"Company",title:"Job title",city:"City",is_student_raw:"Student",company_size:"Company size",
    why_attend:"Why attend",built:"Recent work",open_to_roles_raw:"Open to roles",demo:"Demo",
    linkedin_url:"LinkedIn (mocked)",x_url:"X"
}
const prompts={
    title:["What is your job title?"],
    company:["Which company do you work for?"],
    company_size:["How many people work at your company?",["1–10","11–50","51–200","201–1000","1000+"]],
    is_student_raw:["Are you currently a student?",["Yes","No"]],
    why_attend:["What's the most manual part of your sales process right now?"],
    built:["What have you built or shipped recently?"],
    open_to_roles_raw:["Are you open to new roles?",["Yes","Maybe","No"]],
    demo:["Would you like to demo something?",["Yes","No"]],
    x_url:["What is your X handle?"]
}
export function formQuestions(meta){
    return (meta?.registration_questions||[]).map(q=>typeof q==="string"?{label:q,id:q}:
        {label:q.label||q.title||q.name||q.question||q.id,id:q.id||q.api_id||q.question_id}).filter(q=>typeof q.label==="string")
}
export function autoMap(questions){
    return Object.fromEntries(questions.map(q=>{
        const match=questionField(q.label,q.id)
        const field=Object.hasOwn(formFields,match)?match:"other"
        return [q.label,{field,confidence:field==="other"?"Low":"High",source:"Keywords"}]
    }))
}
export function missingFor(p,asked){
    return p.heuristic_features.filter(s=>s.needs?.length&&!s.needs.some(k=>asked.includes(k)))
}
export function adaptRow(a,d){
    // Each registration keeps the questions that existed on its own version of the form.
    if(!a.answers){
        a.answers=Object.fromEntries(formQuestions(d.meta).map(q=>[q.label,a[questionField(q.label,q.id)]||""]))
    }
    const fields=Object.keys(formFields)
    for(const field of fields)a[field]=""
    a.asked=[]
    a.otherAnswers={}
    for(const [label,value] of Object.entries(a.answers)){
        const field=logistical(label)?"other":d.mapping?.[label]?.field??questionField(label)
        if(!fields.includes(field)){a.otherAnswers[label]=value;continue}
        a.asked.push(field)
        if(value)a[field]=[a[field],value].filter(Boolean).join(" · ")
    }
    a.company_size=a.company_size.replaceAll("–","-")
    a.incomplete=!a.name&&!Object.values(a.answers).some(Boolean)
    a.junk=/^(asdf|qwerty|test|[.\-]+)$/i.test(a.why_attend)
    a.features=features(a)
    a.missingAnswers=a.asked.filter(k=>!a[k].trim())
    a.negativeAnswers=a.asked.filter(k=>/^(?:no|none|never|not currently)\b/i.test(a[k]))
    if(a.negativeAnswers.includes("built")||/^https?:\/\/\S+$/i.test(a.built))a.features.has_shipped=false
    const missing=new Set<string>()
    for(const p of d.library||d.pillars)for(const s of missingFor(p,a.asked))missing.add(s.field)
    for(const key of missing)a.features[key]=null
    for(const p of d.library||d.pillars)for(const s of p.heuristic_features){
        if(s.needs?.length&&!s.needs.some(k=>a[k]?.trim()))a.features[s.field]=null
    }
    a.unknown=[...missing]
}
export function prepareForm(d,overrides={}){
    const questions=formQuestions(d.meta)
    d.mapping={...autoMap(questions),...d.mapping,...overrides}
    for(const a of d.rows)adaptRow(a,d)
}
export function formAnalysis(d){
    const asked=formQuestions(d.meta).map(q=>d.mapping?.[q.label]?.field)
    const suggestions=new Map<string,any>()
    const reasons={
        title:"A current role helps distinguish technical experience and purchasing responsibility from interest alone.",
        company:"An organisation can provide context for a community or media role.",
        company_size:"Team size helps check whether a potential buyer fits the intended customer profile.",
        why_attend:"A specific problem helps separate potential users from general interest.",
        built:"A description of completed work helps distinguish experience from enthusiasm.",
        open_to_roles_raw:"Willingness to consider a new role helps identify potential candidates.",
        demo:"A demo offer identifies projects that can be shown at the event.",
        x_url:"A public handle gives reviewers a self-reported channel, without proving reach.",
        is_student_raw:"Student status gives context for interpreting career stage."
    }
    const coverage=d.pillars.map(p=>{
        const missing=missingFor(p,asked)
        for(const signal of missing){
            for(const field of signal.needs){
                if(!prompts[field])continue
                const [wording,options]=prompts[field]
                const proposed=field==="why_attend"?
                    "Which problem are you hoping to solve at "+d.event.event_name+"?":wording
                const item=suggestions.get(field)||{field,wording:d.questionEdits?.[field]||proposed,options,reason:reasons[field],priority:0,unlocks:[]}
                item.priority+=d.weights[p.id]||0
                item.unlocks.push({name:p.name,field:signal.field})
                suggestions.set(field,item)
            }
        }
        const available=p.heuristic_features.filter(s=>!missing.includes(s))
        const gap=missing.flatMap(s=>s.needs).find(k=>reasons[k])
        return {p,missing,available,why:reasons[gap],total:p.heuristic_features.length}
    })
    return {coverage,suggestions:[...suggestions.values()].filter(q=>!d.dismissedQuestions?.includes(q.field)).sort((a,b)=>b.priority-a.priority)}
}
