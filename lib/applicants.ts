import {features} from "./features.ts"
import {fieldMap} from "./fieldMap.ts"
const standardFields={
    sector:"sector", id:"guest_id", name:"name", email:"email", platform_status:"approval_status",
    referrer:"referrer",created_at:"created_at",event_label:"event_label",event_date:"event_date"
}
const patterns:[string,RegExp][]=[
    ["linkedin_url",/linkedin/i],["x_url",/twitter|\bx (handle|profile|url)/i],
    ["company_size",/company size|how many people|employees|team size/i],
    ["title",/job title|role|position|^title$/i],["company",/company|employer|organisation|organization/i],
    ["city",/city|based in|location/i],["is_student_raw",/student/i],
    ["why_attend",/most manual part|problem.*solve|pain point|why.*attend|motivation|why.*join|interest in/i],
    ["built",/built|shipped|project|portfolio/i],["demo",/demo/i],
    ["sector",/sector|industry/i],["email",/e-?mail/i],["name",/^(full )?name$/i]
]
export function logistical(label){
    return /newsletter|travel (?:support|assistance)|guest chat|group chat|previous (?:session|event)|attend.*last (?:session|event)/i.test(label)
}
export function questionField(title:string,id=""){
    if(Object.hasOwn(fieldMap,id))return fieldMap[id]
    if(Object.hasOwn(fieldMap,title))return fieldMap[title]
    if(typeof title!=="string"||logistical(title))return undefined
    if(title==="open_to_roles_raw"||/open to.*(?:role|opportunit)|looking for.*work/i.test(title))return "open_to_roles_raw"
    return patterns.find(([key,re])=>title===key||re.test(title))?.[0]
}
export function mapGuest(guest,questions=[]){
    const g=guest.guest||guest
    const user=g.user||{}
    const row:any={guest_id:g.id||g.api_id||g.guest_id||g.event_guest_id||g.event_guest_api_id,name:g.name||g.user_name||user.name,email:g.email||g.user_email||user.email,
        first_name:g.first_name||user.first_name,last_name:g.last_name||user.last_name,created_at:g.registered_at||g.created_at,
        approval_status:g.approval_status||"pending_approval",referrer:g.referrer}
    const rawAnswers={}
    const answers=g.registration_answers||[]
    for(const a of Array.isArray(answers)?answers:Object.entries(answers).map(([question_id,answer])=>({question_id,answer}))){
        const id=a.question_id||a.question_api_id||a.question?.id||a.question?.api_id||a.id
        const q=questions.find(q=>id&&[q.id,q.api_id,q.question_id].includes(id))
        const title=a.question?.label||a.question?.title||q?.label||q?.title||q?.name||q?.question||a.label||(typeof a.question==="string"?a.question:id)||""
        const key=questionField(title,id)
        const value=a.answer??a.value??a.response
        const text=Array.isArray(value)?value.join(", "):String(value??"")
        if(title)rawAnswers[title]=text
        if(key&&value!=null&&!row[key])row[key]=text
    }
    row._answers=JSON.stringify(rawAnswers)
    return row
}
export function questionColumns(headers:string[]){
    const last=headers.lastIndexOf("ticket_name")
    const fields=last>=0?headers.slice(last+1):headers.filter(h=>!Object.values(standardFields).includes(h)&&!["first_name","last_name","phone_number","checked_in_at","ticket_type_id"].includes(h))
    return fields.filter(h=>h&&!h.startsWith("outcome_")&&!["vip","notable","must_invite","sector","event_id","survey_response_rating","survey_response_feedback","rating","feedback","anonymous","is_anonymous"].includes(h))
}
export type RawRow = Record<string, string>;
export function applicants(rows: RawRow[]) {
    const questions=questionColumns(Object.keys(rows[0]||{}))
    const newest = new Map(), ids = new Set();
    return rows.map(row => {
        const a:any=Object.fromEntries(Object.entries(standardFields).map(([k,col])=>[k,String(row[col]||"").trim()]))
        for(const k of [...patterns.map(([key])=>key),"open_to_roles_raw"])a[k]??=""
        for(const [col,v] of Object.entries(row)){
            if(Object.values(standardFields).includes(col)||col.startsWith("outcome_"))continue
            const key=questionField(col)
            if(key&&v)a[key]=String(v).trim()
        }
        a.answers=row._answers?JSON.parse(row._answers):Object.fromEntries(questions.map(q=>[q,String(row[q]??"")]))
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
