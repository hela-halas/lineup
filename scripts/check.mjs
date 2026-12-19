import {readLocal} from "../lib/local.ts"
const testStorage=fs.mkdtempSync(os.tmpdir()+"/lineup-checks-")
process.env.LINEUP_DATA_DIR=testStorage
for(const key of ["VERCEL","KV_REST_API_URL","KV_REST_API_TOKEN","LUMA_API_KEY","AI_GATEWAY_API_KEY"])delete process.env[key]
process.on("exit",()=>fs.rmSync(testStorage,{recursive:true,force:true}))
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {load} from '../lib/store.ts'
import {mount} from '../components/workspace.ts'
export const parse=text=>JSON.parse(execFileSync('python3',['-c','import csv,sys,json;print(json.dumps(list(csv.DictReader(sys.stdin))))'],{input:text}))
const d=load(parse,true),root={}
globalThis.location={pathname:'/screen'}
mount(root,d,async()=>({}),new AbortController().signal,null)
assert.equal(d.rows.length,84)
assert.equal(d.past.length,180)
assert.equal(d.rows.filter(a=>a.archived).length,1)
assert.equal(d.rows.find(a=>a.junk).features.answer_quality,0)
assert.match(root.innerHTML,/Incomplete application/)
assert.match(root.innerHTML,/Possible duplicate/)
console.log('84 registrations, 180 historical rows, all flags OK')
import {screen,rank,redistribute,refreshRanking} from '../lib/heuristic.ts'
d.weights=d.event.presets['Hiring event']
let list=screen(d)
console.log(list[0].title,list[0].open_to_roles_raw,list.filter(a=>a.failure).length)
assert(list[0].features.is_engineer&&list[0].features.open_to_roles)
const first=list[0].id
assert(!list.find(a=>a.incomplete).suggestion)
assert(list.some(a=>a.failure&&/vp.*sales/i.test(a.title)))
d.weights=d.event.presets['Pipeline dinner']
const start=performance.now()
list=rank(d)
console.log(list.slice(0,5).map(a=>a.title),performance.now()-start)
assert.notEqual(first,list[0].id)
assert.equal(list.filter(a=>a.suggestion==='accept').length,34)
for(let i=0;i<=100;i++)assert.equal(Object.values(redistribute(d.pillars,d.weights,d.pillars[0].id,i)).reduce((a,b)=>a+b),100)
import {score} from '../lib/score.ts'
assert.deepEqual(await score(list,d.event,d.pillars,''),{})
assert.deepEqual(await score(list,d.event,d.pillars,'test',async()=>{throw Error()}),{})
assert(list.filter(a=>a.rank).every(a=>a.reason&&Object.values(a.scores).every(s=>s.reason&&s.evidence)))
console.log('Fallback, reasons and evidence OK')
import {decide,status} from '../lib/decisions.ts'
import {persist,read} from '../lib/store.ts'
import fs from 'node:fs'
import os from 'node:os'
const snapshot=structuredClone(d),cwd=process.cwd(),temp=fs.mkdtempSync(os.tmpdir()+'/lineup-')
process.chdir(temp);fs.mkdirSync('data')
try{
 for(const [i,k] of ['accept','waitlist','decline'].entries())decide(snapshot,snapshot.rows.find(a=>a.rank===i+1),k,'review')
 persist(snapshot)
 assert.equal(read('feedback').length,3)
 assert.equal(read('decisions')[2].agreed,false)
 assert.equal(read('applicants').filter(a=>status(a)==='accept').length,1)
}finally{process.chdir(cwd);fs.rmSync(temp,{recursive:true})}
console.log('Decisions, disagreement and feedback persisted')
let keydown
globalThis.document={addEventListener:(k,f)=>keydown=f,getElementById:()=>({value:'test note'})}
const session=structuredClone(d)
mount(root,session,async()=>({}),new AbortController().signal,null)
for(const key of 'jkk aaadw'.replace(' ',''))keydown({key,target:{matches:()=>false}})
assert.deepEqual(session.decisions.map(x=>x.decision),['accept','accept','accept','decline','waitlist'])
assert.match(root.innerHTML,/LinkedIn \(mocked\)/)
console.log('Keyboard review OK')
import {train,trainTaste} from '../lib/train.ts'
d.models=train(d)
for(const m of Object.values(d.models))console.log(m.baseline,m.auc,m.top[0])

const m=Object.values(d.models)[2]
console.log("Title only",m.seniority)
assert.equal(m.top[0].key,"mentions_pain")
assert(m.seniority<m.auc)
assert.equal(m.top[0].name,'mentions a concrete pain')
location.pathname='/train'
mount(root,d,async()=>({}),new AbortController().signal,null)
for(const x of [m.seniority,m.auc,m.baseline])assert(root.innerHTML.includes(x.toFixed(3)))
for(const model of Object.values(d.models)){
 assert(!model.keys.includes("score"))
 assert.deepEqual(model.top.map(x=>x.w),model.weights.filter(w=>w>0).sort((x,y)=>y-x).slice(0,3))
 assert.equal(model.negative.w,Math.min(...model.weights))
}
assert.equal((root.innerHTML.match(/Counts against/g)||[]).length,4)
assert.match(root.innerHTML,/What predicts becoming a customer/)
assert.match(root.innerHTML,/Learned from history/)
assert.match(root.innerHTML,/Logistic regression trained on 180 past attendees, 5-fold cross-validated/)
assert.doesNotMatch(root.innerHTML,/Matches hand-written rules/)
assert.match(root.innerHTML,/How Lineup learns/)
assert.match(root.innerHTML,/How the model works/)
assert.match(root.innerHTML,/below hand-written rules/)
assert.deepEqual([m.seniority,m.baseline,m.auc].map(x=>x.toFixed(3)),["0.814","0.883","0.861"])
assert.deepEqual(train(session),d.models)
assert.equal(trainTaste(session.feedback.filter(f=>f.decision!=="decline")),null)
const personal=structuredClone(session)
personal.models=train(personal)
const openRows=()=>rank(personal).filter(a=>a.rank&&!a.decision)
const before=openRows().map(a=>a.id)
const predictions=personal.rows.map(a=>a.scores?.[d.pillars[0].id].prob)
personal.taste=trainTaste(personal.feedback)
assert.equal(personal.taste.n,4)
assert(!personal.taste.keys.includes('score'))
assert(personal.taste.top.length>0&&personal.taste.top.length<=3)
const diverse=trainTaste(d.rows.slice(0,20).map((a,i)=>({features:a.features,decision:i%2?"accept":"decline"})))
assert.equal(diverse.top.length,3)
refreshRanking(personal)
assert.equal(personal.reranked,openRows().filter((a,i)=>a.id!==before[i]).length)
assert(personal.reranked>0)
assert.deepEqual(personal.rows.map(a=>a.scores?.[d.pillars[0].id].prob),predictions)
mount(root,personal,async()=>({}),new AbortController().signal,null)
assert(root.innerHTML.includes('4 decisions learned · re-ranked '+personal.reranked+' applicants'))
console.log('Historical coefficients unchanged, separate click model moved',personal.reranked,'applicants')
location.pathname='/followup'
mount(root,session,async()=>({}),new AbortController().signal,null)
assert.match(root.innerHTML,/cal.com/)
assert.match(root.innerHTML,/Pre-event brief/)
const accepted=session.decisions.filter(x=>x.decision==='accept').map(x=>session.rows.find(a=>a.id===x.applicant_id))
assert.notEqual(accepted[0].owner.id,accepted[1].owner.id)
location.protocol='http:';globalThis.history={replaceState(){}}
const click=action=>root.onclick({target:{dataset:{},closest:k=>k==='button'?{dataset:{action}}:null}})
await click('send:'+accepted[0].id)
assert.equal(accepted[0].outcome,'Meetings held')
console.log('Owner rotation, brief, booking draft, simulated outcome OK')
import {MockLumaPlatform} from '../lib/platforms/mock.ts'
const dir=fs.mkdtempSync(os.tmpdir()+'/lineup-')
process.chdir(dir);fs.mkdirSync('data')
try{
 location.pathname='/screen'
 const mock=new MockLumaPlatform()
 mount(root,session,async b=>{if(b.sync)await mock.setStatus(b.eventId,b.sync.guest,b.sync.status)},new AbortController().signal,null)
 globalThis.confirm=()=>false
 await click('sync')
 assert.equal(readLocal('sync-log'),null)
 globalThis.confirm=msg=>msg.includes(accepted[0].name)
 await click('sync')
 assert.equal(readLocal('sync-log').length,5)
 assert(readLocal('sync-log').every(x=>x.sendEmail===false))
 console.log('Cancelled and confirmed mock sync OK')
}finally{process.chdir(cwd);fs.rmSync(dir,{recursive:true})}
import {addPillar} from '../lib/pillar.ts'
const fifth=structuredClone(d)
const item=addPillar(fifth,{name:"Partner",scorer_question:"Could we collaborate?",feature:"offers_demo",owner_role:fifth.team[0].role,color:"#772288"})
assert.equal(fifth.weights[item.id],0)
fifth.weights=redistribute(fifth.pillars,fifth.weights,item.id,100)
const winner=screen(fifth)[0]
assert.equal(winner.tag,item.id)
decide(fifth,winner,'accept')
assert.equal(winner.owner.role,item.owner_role)
assert(!train(fifth)[item.id])
mount(root,fifth,async()=>({}),new AbortController().signal,null)
assert.match(root.innerHTML,/Partner/)
console.log('Fifth pillar OK')
const cacheDir=fs.mkdtempSync(os.tmpdir()+'/lineup-')
process.chdir(cacheDir)
try{
 const example=d.rows.find(a=>a.rank===1)
 let calls=0
 const generate=async ps=>{
 calls++
 return {summary:example.why_attend,scores:Object.fromEntries(ps.map(p=>[p.id,{score:7,reason:example.title,evidence:example.title}]))}
 }
 for(const ps of [d.pillars,d.pillars,fifth.pillars]){
 const result=await score([example],d.event,ps,'mock',generate)
 assert.equal(result[example.id].source,'AI Gateway')
 }
 assert.equal(calls,2)
 console.log('Stubbed cache hits and pillar invalidation OK')
}finally{process.chdir(cwd);fs.rmSync(cacheDir,{recursive:true})}
const audit=structuredClone(d)
const checked=screen(audit)
assert.equal(checked.filter(a=>a.failure).length,8)
for(const a of checked){
 assert(a.verdict&&a.confidence&&a.reason.trim()&&a.reasons.length===3&&a.reasons.every(x=>x.trim()))
 assert(audit.pillars.every(p=>a.fit[p.id]>=0&&a.fit[p.id]<=1))
 assert(!a.decision)
}
const protectedGuest=checked.find(a=>a.verdict==='No')
audit.event.must_invite=protectedGuest.email
rank(audit)
assert.notEqual(protectedGuest.verdict,'No')
const [dimension]=audit.pillars
const original=checked.map(a=>a.scores?.[dimension.id]?.score)
dimension.negative_signals.push(checked[0].why_attend)
screen(audit)
assert.notDeepEqual(checked.map(a=>a.scores?.[dimension.id]?.score),original)
console.log('All 84 verdicts explained, priority protection and configured signals OK')
import {showRate,attendance} from '../lib/attendance.ts'
for(const [n,p] of [[30,.9],[100,.8],[300,.7],[1000,.62]]){
 assert.equal(showRate(n),p)
 assert.equal(showRate(n,true),Math.min(.95,p+.15))
}
const plan=structuredClone(d)
plan.event.capacity=30
plan.event.hard_cap=36
let f=attendance(plan)
assert.equal(f.count,34)
assert(f.mean>=30&&f.high<=36)
plan.event.hard_cap=30
assert( attendance(plan).count<f.count)
plan.event.risk=0
assert(attendance(plan).count>30)
plan.event.hard_cap=40
plan.event.risk=1.65
plan.event.rates=Object.fromEntries(plan.pillars.map((p,i)=>[p.id,.65+.08*i]))
f=attendance(plan)
assert(f.mean>=30&&f.high<=40)
assert(f.groups.every(g=>Math.abs(g.expected/f.mean-g.target/f.target)<=.05))
console.log('Attendance curve, cap, risk and per-pillar mix OK')
import {propose} from '../lib/room.ts'
const roomTest=structuredClone(d)
for(const weights of Object.values(roomTest.event.presets)){
 roomTest.weights=weights
 const proposed=screen(roomTest).filter(a=>a.suggestion==='accept')
 const result=roomTest.room
 assert(result.mean>=result.target&&result.high<=result.cap)
 assert(result.groups.every(g=>Math.abs(g.expected/result.mean-g.target/result.target)<=.05))
 assert(proposed.every(a=>a.pickReason&&!a.decision&&proposed.filter(b=>a.company===b.company).length<=2))
}
const tiny=structuredClone(d)
tiny.pillars=tiny.pillars.slice(0,1)
const dim=tiny.pillars[0].id
tiny.weights={[dim]:100}
tiny.event.capacity=3
tiny.event.hard_cap=6
tiny.rows=tiny.rows.slice(0,7).map((a,i)=>({...a,company:i<3?'A':String(i),sector:String(Math.max(0,i-1)),scores:{[dim]:{final:10-i}},tag:dim,total:10-i}))
tiny.event.must_invite=tiny.rows[6].id
const known=propose(tiny,tiny.rows).slice(0,4)
assert.deepEqual(known.map(a=>tiny.rows.indexOf(a)),[6,0,2,3])
assert(known.every(a=>known.filter(b=>b.sector===a.sector).length===1))
assert(known.every(a=>a.pickReason))
location.pathname='/screen'
mount(root,roomTest,async()=>({}),new AbortController().signal,null)
assert.match(root.innerHTML,/class="mix"/)
console.log('Known greedy order, priority, mix across all presets, caps, reasons and bars OK')
const applied=roomTest.rows.find(a=>a.roomTag)
const stable=applied.roomTag
decide(roomTest,applied,"accept")
roomTest.weights=roomTest.event.presets["Hiring event"]
rank(roomTest)
assert.equal(applied.acceptedTag,stable)
assert.equal(applied.roomTag,stable)
assert.equal(applied.decision,"accept")
assert(roomTest.room.groups.find(g=>g.id===stable).approved>0)
console.log("Host approval preserved through room changes")
import {mockCalendar,mockEvent,applyMeta} from '../lib/events.ts'
import {mapGuest,applicants} from '../lib/applicants.ts'
const source=load(parse,true)
const calendarEvents=mockCalendar(source)
assert.deepEqual(calendarEvents.map(e=>e.guest_counts.approved),[0,0,0,0])
const imported=applyMeta(mockEvent(source,calendarEvents[0]),structuredClone(calendarEvents[0]))
imported.meta.guest_counts.approved=23
applyMeta(imported,imported.meta)
imported.weights=imported.event.presets['Hiring event']
assert.equal(imported.event.capacity,7)
assert(screen(imported).filter(a=>a.suggestion==='accept').length<=7)
assert.equal(imported.meta.max_capacity,30)
const mapped=applicants([mapGuest({id:'gst-sample',registration_answers:[{question_id:'q1',answer:'Engineer'},{question_id:'q2',answer:'Yes'}]},[{id:'q1',label:'Your job title?'},{id:'q2',label:'Open to new roles?'}])])[0]
assert.equal(mapped.title,'Engineer')
assert(mapped.features.open_to_roles)
const {readState,writeState}=await import('../lib/repository.ts')
const sandbox=fs.mkdtempSync(os.tmpdir()+'/calendar-')
process.chdir(sandbox)
try{
 await writeState('one',imported)
 await writeState('two',{event:{eligibility_rules:[]},weights:{}})
 assert.deepEqual((await readState('one')).weights,imported.weights)
 assert.deepEqual((await readState('one')).event.eligibility_rules,imported.event.eligibility_rules)
 assert.deepEqual((await readState('two')).weights,{})
}finally{process.chdir(cwd);fs.rmSync(sandbox,{recursive:true})}
console.log('Question mapping, remaining seats and event isolation OK')
import {LumaPlatform,lumaReader} from '../lib/platforms/luma.ts'
const calls=[]
const sampleEvent={api_id:"evt-example",name:source.event.event_name,cover_url:"/covers/warsaw.svg",start_at:calendarEvents[0].start_at,timezone:"Europe/Warsaw",geo_address_json:{city:"Warsaw"},require_approval:true,max_capacity:30,waitlist_status:"enabled",registration_questions:[{id:"q1",label:"Job title"}]}
assert.equal(lumaReader(),null)
const reader=new LumaPlatform("fictional",async(url,options)=>{
 assert.equal(url.origin,"https://public-api.luma.com")
 assert.equal(options.headers['x-luma-api-key'],'fictional')
 assert.equal(options.method??'GET','GET')
 calls.push(url.pathname)
 const next=url.searchParams.get('pagination_cursor')
 if(url.pathname==='/v1/calendars/events/list')return Response.json({entries:next?[]:[{event:sampleEvent}],next_cursor:next?null:'second'})
 assert.equal(url.searchParams.get('event_id'),sampleEvent.api_id)
 if(url.pathname==='/v1/events/get')return Response.json({event:sampleEvent,guest_counts:{approved:5,pending_approval:2,waitlist:1}})
 assert.equal(url.pathname,'/v1/events/guests/list')
 return Response.json({entries:[{guest:{api_id:next?'g2':'g1',user:{name:source.rows[0].name},registration_answers:[{question_id:"q1",answer:source.rows[0].title}]}}],next_cursor:next?null:'two'})
})
const [meta]=await reader.events()
assert.equal(meta.location,'Warsaw')
assert.deepEqual(meta.guest_counts,{approved:5,pending_approval:2,waitlist:1})
for(const field of ['max_capacity','require_approval','waitlist_status','registration_questions','cover_url'])assert.deepEqual(meta[field],sampleEvent[field])
const remote=await reader.guests(meta)
assert.equal(remote.length,2)
assert.equal(remote[0].title,source.rows[0].title)
assert.equal(calls.length,5)
console.log("Read-only Luma endpoints, nested answers, metadata and pagination OK")
import {POST as register} from '../app/api/webhooks/luma/route.ts'
import {GET as appRead} from '../app/api/route.ts'
import {simulation,mergeArrivals} from '../lib/live.ts'
import {arrivals,insertGuest} from '../lib/storage.ts'
const eventRoot=fs.mkdtempSync(os.tmpdir()+'/lineup-live-')
const envNames=["KV_REST_API_URL","KV_REST_API_TOKEN","VERCEL","LUMA_API_KEY","AI_GATEWAY_API_KEY"]
const previousEnv=envNames.map(name=>process.env[name])
const previousFetch=globalThis.fetch
for(const name of envNames)delete process.env[name]
fs.mkdirSync(eventRoot+'/data')
for(const filename of ['pillars.json','event.json','team.json','events.json',...fs.readdirSync('data').filter(f=>f.startsWith('mock_luma_')&&f.endsWith('.csv'))])fs.copyFileSync('data/'+filename,eventRoot+'/data/'+filename)
process.chdir(eventRoot)
try{
 const get=async search=>(await appRead(new Request("https://lineup.invalid/api"+search))).json()
 const send=payload=>register(new Request("https://lineup.invalid/api/webhooks/luma",{method:"POST",body:JSON.stringify(payload)}))
 const initial=await get('?event=warsaw')
 initial.weights=initial.event.presets['Hiring event']
 initial.event.active_preset='Hiring event'
 screen(initial)
 await writeState('warsaw',initial)
 const payload=simulation(initial)
 const replies=await Promise.all([send(payload),send({...payload,type:'guest.updated'})])
 const flags=await Promise.all(replies.map(r=>r.json()))
 assert.equal(flags.filter(r=>r.duplicate).length,1)
 const feed=await get('?event=warsaw&arrivals=1')
 assert.equal(feed.length,1)
 assert(feed[0].scores&&feed[0].rank&&!feed[0].decision)
 assert.equal(feed[0].platform_status,'pending_approval')
 assert.equal((await arrivals('dinner')).length,0)
 let tick,stopped=false
 const active=new AbortController()
 const view={querySelector:()=>null}
 const queue=structuredClone(initial)
 globalThis.window={setInterval:(callback,ms)=>{assert.equal(ms,5000);tick=callback;return 42},clearInterval:id=>{stopped=id===42}}
 try{
    mount(view,queue,async b=>b.poll?structuredClone(feed):{},active.signal,null,'screen')
    await tick()
    await tick()
    assert.equal(queue.rows.length,85)
    assert.match(view.innerHTML,/class="arrived"/)
    active.abort()
    assert(stopped)
 }finally{delete globalThis.window}
 console.log('Five-second timer, idempotent queue merge and timer cleanup OK')
 assert.equal((await get(''))[0].guest_counts.pending_approval,85)
 await writeState('warsaw',initial)
 const reopened=await get('?event=warsaw')
 assert.equal(reopened.rows.length,85)
 assert.deepEqual(reopened.weights,initial.weights)
 assert.equal(mergeArrivals(reopened,feed).length,0)
 const wrong=simulation(initial)
 wrong.data.registration_answers.find(a=>a.label.includes('city')).answer='Elsewhere'
 await send(wrong)
 const blocked=(await arrivals('warsaw')).find(a=>a.id===wrong.data.id)
 assert(blocked.failure&&!blocked.decision&&blocked.platform_status==='pending_approval')
 assert.equal((await send({type:'other'})).status,400)
 process.env.VERCEL='1'
 await writeState('ram',{value:1})
 assert.equal((await readState('ram')).value,1)
 process.env.KV_REST_API_URL='https://redis.invalid'
 process.env.KV_REST_API_TOKEN='mock'
 const values=new Map()
 globalThis.fetch=async(url,options)=>{
    assert.equal(options.headers.Authorization,'Bearer mock')
    const [cmd,k,v,item]=JSON.parse(options.body)
    let result
    if(cmd==='SET'){values.set(k,v);result='OK'}
    if(cmd==='GET')result=values.get(k)
    if(cmd==='HSETNX'){result=values.has(k+v)?0:1;values.set(k+v,item)}
    if(cmd==='HVALS')result=[...values.entries()].filter(([key])=>key.startsWith(k)).map(([,row])=>row)
    return Response.json({result})
 }
 await writeState('example',{value:2})
 assert.equal((await readState('example')).value,2)
 assert(await insertGuest('example',feed[0]))
 assert(!await insertGuest('example',feed[0]))
 assert.equal((await arrivals('example')).length,1)
 console.log('Webhook, duplicate delivery, polling, eligibility, stale snapshots, local, memory and mocked Redis OK')
}finally{
 globalThis.fetch=previousFetch
 envNames.forEach((name,i)=>{if(previousEnv[i]===undefined)delete process.env[name];else process.env[name]=previousEnv[i]})
 process.chdir(cwd);fs.rmSync(eventRoot,{recursive:true})
}
assert.deepEqual(calendarEvents.map(e=>e.registration_questions.length),[11,3,5,5])
const shortDemo=mockEvent(source,calendarEvents[1])
assert(shortDemo.rows.every(a=>Object.keys(a.answers).length===3&&!a.why_attend))
assert.equal(source.past.length,180)
assert.deepEqual(calendarEvents.map(e=>e.guest_counts.pending_approval),[84,87,50,314])
for(const event of calendarEvents){
 const state=applyMeta(mockEvent(source,event),event)
 state.weights=redistribute(state.pillars,state.event.presets[state.event.active_preset])
 screen(state)
 assert.equal(state.rows.length,event.guest_counts.pending_approval)
 assert(state.rows.some(r=>r.rank===1))
 assert(!state.rows.some(r=>r.decision||Object.keys(r.outcomes).length))
 if(event.id!=="warsaw")assert.equal(importExport(state,parse(fs.readFileSync('data/mock_luma_'+event.id+'.csv','utf8'))).added,0)
}
console.log('Short mock form and untouched history OK')
import {importExport,summaryFor} from '../lib/events.ts'
const csvState=structuredClone(imported)
const rawRows=parse(fs.readFileSync('data/mock_luma_applicants.csv','utf8'))
csvState.localCapacity=12
csvState.localApproval=false
decide(csvState,csvState.rows.find(a=>a.rank===1),'accept','Keep me')
const prior=structuredClone(csvState.decisions)
const newRow={...rawRows[0],guest_id:'gst-new-import'}
const result=importExport(csvState,[...rawRows,newRow,newRow])
assert.deepEqual(result,{added:1,skipped:85})
assert.equal(importExport(csvState,[newRow]).added,0)
assert.deepEqual(csvState.decisions,prior)
assert.equal(csvState.event.require_approval,false)
assert.equal(csvState.csvQuestions.length,11)
assert.equal(summaryFor(csvState.meta,csvState).guest_counts.approved,1)
assert(screen(csvState).filter(a=>a.suggestion==='accept'&&!a.decision).length<=11)
console.log("Incremental CSV import, decisions, approval choice and remaining seats OK")
import {formAnalysis,prepareForm,autoMap,formQuestions} from '../lib/forms.ts'
import {mapQuestions} from '../lib/mapQuestions.ts'
import {probability} from '../lib/train.ts'
const formState=applyMeta(shortDemo,shortDemo.meta)
formState.weights=formState.event.presets['Pipeline dinner']
assert.equal(Object.values(autoMap(formQuestions(calendarEvents[0]))).filter(m=>m.field!=='other').length,11)
const analysis=formAnalysis(formState)
assert.equal(analysis.coverage[2].missing.length,4)
assert.equal(analysis.suggestions[0].field,'title')
assert.match(analysis.suggestions.find(q=>q.field==='why_attend').wording,/Builder Night/)
assert.deepEqual(await mapQuestions(formQuestions(shortDemo.meta),''),autoMap(formQuestions(shortDemo.meta)))
screen(formState)
const sparse=formState.rows[0],dim3=formState.pillars[2]
assert.equal(sparse.features.is_student,null)
assert(sparse.scores[dim3.id].reason.includes('not asked on this form'))
const index=m.keys.indexOf("is_student")
assert.equal(probability(m,sparse.features),probability(m,{...sparse.features,is_student:m.mean[index]}))
const mystery=structuredClone(imported)
importExport(mystery,[{guest_id:'extra',name:'Test',ticket_name:'General','What else?':'Test answer'}])
const applicant=mystery.rows.at(-1)
assert.equal(applicant.otherAnswers['What else?'],'Test answer')
screen(mystery)
assert(!applicant.failure&&!applicant.suggestion)
assert(Object.values(applicant.scores).every(s=>s.unknown&&s.score===null))
prepareForm(mystery,{'What else?':{field:'title',source:'Host',confidence:'Confirmed'}})
assert.equal(applicant.title,'Test answer')
assert(!Object.keys(applicant.otherAnswers).length)
assert.equal(mystery.rows[0].title,source.rows[0].title)
console.log('Full and sparse forms, priority, unknowns, unmapped answers and host corrections OK')
const settings=structuredClone(formState)
settings.activeIds=settings.pillars.map(p=>p.id)
settings.acceptedQuestions=["why_attend"]
settings.localCapacity=78
settings.localApproval=false
settings.event.eligibility_rules=[{field:'city',operator:'in',value:['Warsaw']}]
settings.event.active_preset=""
settings.weights=redistribute(settings.pillars,settings.weights,settings.pillars[0].id,37)
prepareForm(settings,{'What have you built recently?':{field:'other',confidence:'Confirmed',source:'Host'}})
await writeState(settings.meta.id,settings)
const reloaded=await (await appRead(new Request("https://lineup.invalid/api?event=builder-night"))).json()
screen(reloaded)
reloaded.models=train(reloaded)
for(const key of ['mapping','weights','localCapacity','localApproval','acceptedQuestions'])assert.deepEqual(reloaded[key],settings[key])
assert.deepEqual(reloaded.event.eligibility_rules,settings.event.eligibility_rules)
assert.equal(reloaded.event.active_preset,"")
assert.equal(reloaded.event.capacity,78)
console.log('Server event snapshot round trip and custom slider persistence OK')
const sim=simulation(reloaded)
assert.equal(sim.data.registration_answers.length,3)
const {mapArrival}=await import('../lib/live.ts')
const simulated=mapArrival(sim.data,reloaded.meta)
mergeArrivals(reloaded,[simulated])
assert.equal(simulated.built,"")
assert(Object.hasOwn(simulated.otherAnswers,"What have you built recently?"))
assert.equal(simulated.features.mentions_pain,null)
assert(simulated.scores&&simulated.rank)
assert.equal(simulated.decision,undefined)
assert.equal(simulation(imported).data.registration_answers.length,11)
console.log("Simulation matches short and full forms and preserves Other answers")
import {seatTargets,setSeats,approvedGuest,anonymousApprovals} from '../lib/attendance.ts'
import {assign} from '../lib/followup.ts'
const seating=applyMeta(mockEvent(source,calendarEvents[0]),structuredClone(calendarEvents[0]))
seating.pillars=seating.pillars.slice(0,3)
seating.weights=Object.fromEntries(seating.pillars.map((p,i)=>[p.id,[50,30,20][i]]))
assert.deepEqual(Object.values(seatTargets(seating)),[15,9,6])
const [firstGoal,secondGoal,third]=seating.pillars
setSeats(seating,firstGoal.id,13)
assert.equal(seatTargets(seating)[firstGoal.id],13)
assert.equal(Object.values(seatTargets(seating)).reduce((a,b)=>a+b),30)
importExport(seating,[{...rawRows[0],guest_id:'guest-external',approval_status:'approved'}])
const acceptedExternal=seating.rows.at(-1)
const hold=screen(seating).find(a=>a.suggestion==='accept'&&!a.imported)
assert.equal(anonymousApprovals(seating),0)
assert.equal(acceptedExternal.acceptedTag,undefined)
assert.equal(seating.room.count,seating.rows.filter(a=>a.suggestion==='accept').length+1)
assert(seating.room.count<=30)
assert(seating.room.mean<seating.room.count)
assign(seating,acceptedExternal,third.id)
decide(seating,hold,'accept','Keep my note',firstGoal.id)
rank(seating)
assert.equal(hold.roomTag,firstGoal.id)
assert.equal(hold.suggestion,undefined)
assign(seating,hold,secondGoal.id)
rank(seating)
assert.equal(hold.roomTag,secondGoal.id)
assert.equal(hold.note,'Keep my note')
assert.equal(seating.rows.filter(approvedGuest).length,2)
assert.equal(seating.room.groups.reduce((n,g)=>n+Math.round(g.approved/g.rate),0),2)
decide(seating,hold,'waitlist')
rank(seating)
assert.equal(hold.acceptedTag,undefined)
assert.equal(seating.rows.filter(approvedGuest).length,1)
assert(!hold.roomTag)
console.log('Integer targets, manual seat edit, imported approval, reassignment, reversal and attendance OK')
import {adaptRow} from '../lib/forms.ts'
const evidence=answer=>{
 const a={name:"Example",answers:answer}
 adaptRow(a,formState)
 return a
}
const qDemo='Would you like to demo your work in the next four weeks?'
const unknownAnswer=evidence({}),missingAnswer=evidence({[qDemo]:''}),negativeAnswer=evidence({[qDemo]:'No'})
assert.equal(unknownAnswer.features.offers_demo,null)
assert.equal(missingAnswer.features.offers_demo,null)
assert.equal(negativeAnswer.features.offers_demo,false)
assert(missingAnswer.missingAnswers.includes('demo'))
assert(negativeAnswer.negativeAnswers.includes('demo'))
assert(!unknownAnswer.missingAnswers.length)
const ignored=evidence({'Did you attend the previous session?':'Yes','Would you like the event newsletter?':'Yes','Would you need travel support?':'Yes','Have you joined the guest chat?':'Yes'})
assert.deepEqual(ignored.features,unknownAnswer.features)
assert.equal(evidence({'Link to your portfolio or a description of relevant work':'https://example.invalid'}).features.has_shipped,false)
assert(analysis.suggestions.every(q=>q.reason))
assert(new Set(analysis.suggestions.map(q=>q.field)).size===analysis.suggestions.length)
console.log("Missing, unknown, explicit no, bare links and administrative questions distinguished")
import {recordOutcome,importSatisfaction,completedExamples} from '../lib/outcomes.ts'
import {learnCompleted} from '../lib/train.ts'
seating.library=seating.pillars
seating.models=train(seating)
const benchmark=structuredClone(seating.models)
const assessed=acceptedExternal
const sample={guest_id:assessed.id,rating:'5',feedback:'Good'}
assert.equal(importSatisfaction(seating,[sample,{...sample,guest_id:''},{...sample,anonymous:'true'},{...sample,event_id:'other'}]),1)
assert.equal(completedExamples(seating).length,0)
const resultInput={date:"2026-12-19",notes:"Fictional example",checked:true}
for(const stage of ["Not contacted","No response","Poor fit","Outcome pending","Meeting held"]){
 recordOutcome(seating,assessed,{...resultInput,stage})
 assert.equal(completedExamples(seating).length,0)
}
recordOutcome(seating,assessed,{...resultInput,stage:"Successful outcome",checked:false})
assert.equal(completedExamples(seating).length,0)
recordOutcome(seating,assessed,{...resultInput,stage:"Successful outcome"})
const ready=completedExamples(seating)
assert.equal(ready.length,1)
learnCompleted(seating,[...ready,...ready])
assert.equal(seating.experimental[third.id].added,1)
assert.deepEqual(seating.models,benchmark)
assert.equal(seating.past.length,180)
assert.deepEqual(seating.experimental[third.id].keys,benchmark[third.id].keys)
await writeState('results-test',seating)
assert.deepEqual((await readState('results-test')).records,seating.records)
recordOutcome(seating,assessed,{...resultInput,stage:"Closed without success"})
assert.equal(completedExamples(seating)[0].label,0)
console.log("Outcome persistence, survey isolation, explicit labels, deduplication and unchanged benchmark OK")

const demoExport=parse(fs.readFileSync("data/mock_luma_parallel-computing.csv","utf8"))
assert.throws(()=>importExport(seating,demoExport),/for this event/)
assert.throws(()=>importExport(seating,[{guest_id:"x",event_id:"unrelated"}]),/for this event/)
assert.throws(()=>importExport(seating,parse(fs.readFileSync("data/mock_luma_past_events.csv","utf8"))),/Historical data/)
assert.equal(summaryFor(seating.meta,seating,[{...hold,decision:undefined}]).guest_counts.waitlist,1)
console.log("Cross-event exports rejected and saved decisions take precedence over arrivals")
