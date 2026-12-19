import {stripTypeScriptTypes} from 'node:module'
import fs from 'node:fs'
const read=file=>fs.readFileSync(file,'utf8')
function parse(text){
 const records=[],errors=[]
 let field='',row=[],quoted=false
 for(let i=0;i<=text.length;i++){
 const ch=text[i]??'\n'
 if(ch==='"'){
 if(quoted&&text[i+1]==='"'){field+='"';i++}
 else quoted=!quoted
 }else if(!quoted&&(ch===','||ch==='\n'||ch==='\r')){
 row.push(field);field=''
 if(ch!==','){
 if(row.length>1||row[0])records.push(row)
 row=[]
 }
 }else field+=ch
 }
 const headers=records.shift()||[]
 if(quoted||records.some(r=>r.length!==headers.length))errors.push('Invalid CSV')
 return {errors,data:records.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]])))}
}
const js=['lib/outcomes','components/outcomes','lib/forms','components/formSetup','lib/live','lib/events','components/calendar','lib/room','lib/attendance','lib/features','lib/fieldMap','lib/applicants','lib/heuristic','lib/train','lib/followup','lib/decisions','lib/pillar','components/workspace'].map(f=>stripTypeScriptTypes(read(f+'.ts').replace(/^import .*$/gm,'').replace(/^export /gm,''))).join('\n')
const raw={decisions:[],feedback:[],models:{}}
for(const name of ['pillars','team','event'])raw[name]=JSON.parse(read('data/'+name+'.json'))
for(const [key,name] of [['rows','applicants'],['past','past_events']])raw[key]=parse(read('data/mock_luma_'+name+'.csv')).data
raw.fixtures=JSON.parse(read('data/events.json')).map(e=>({...e,rows:parse(read('data/mock_luma_'+e.id+'.csv')).data}))
const covers=Object.fromEntries(fs.readdirSync('public/covers').filter(f=>f.endsWith('.svg')).map(f=>[f.slice(0,-4),'data:image/svg+xml;base64,'+fs.readFileSync('public/covers/'+f).toString('base64')]))
const code=`"use strict";
${js}
${parse.toString()}
const initial=${JSON.stringify(raw).replaceAll('<','\\u003c')}
initial.rows=applicants(initial.rows)
initial.past=applicants(initial.past)
for(const e of initial.fixtures)e.rows=applicants(e.rows)
const events=mockCalendar(initial)
const cache={}
const storageKey='lineup-warsaw-v1'
try{

 localStorage.setItem(storageKey+'-probe','1')
 localStorage.removeItem(storageKey+'-probe')
}catch{initial.demo=true}
if(!initial.demo)for(const e of events){
 try{
 const saved=JSON.parse(localStorage.getItem(e.id===homeId?storageKey:storageKey+'-'+e.id))
 if(saved?.meta)Object.assign(e,summaryFor(e,saved))
 }catch{}
}
const offline=async b=>{
 if(b.list)return events
 if(b.webhook){
 const meta=events.find(e=>e.id===b.eventId)
 return {rows:[mapArrival(b.webhook.data,meta)]}
 }
 const id=b.open||b.eventId
 const key=id===homeId?storageKey:storageKey+'-'+id
 if(b.open){
 const meta=events.find(e=>e.id===id)
 let saved=cache[id]
 if(!saved)try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 const state={...mockEvent(initial,meta),...structuredClone(saved),past:initial.past,demo:!!initial.demo}
 const original=structuredClone(meta)
 original.guest_counts.approved=state.rows.filter(a=>a.platform_status==="approved").length
 return restoreForm(state,initial,original)
 }
 if(b.state){
 cache[id]=b.state
 const meta=events.find(e=>e.id===id)
 Object.assign(meta,summaryFor(b.state.meta,b.state))
 }
 if(!initial.demo)try{
 if(b.state)localStorage.setItem(key,JSON.stringify(b.state))
 if(b.sync&&b.confirmed)localStorage.setItem(key+'-log',JSON.stringify([...JSON.parse(localStorage.getItem(key+'-log')||'[]'),b.sync]))
 }catch{initial.demo=true;document.getElementById("notice").hidden=false}
 return {}
}
calendar(document.getElementById('app'),events,offline,new AbortController().signal,{parse},${JSON.stringify(covers)})
`
const root={}
new Function('document','location','localStorage',code)({getElementById:()=>root,addEventListener(){}},{protocol:'file:'},{getItem:()=>null})
if(!root.innerHTML.includes('Builders Night Warsaw'))throw Error('Offline startup failed')
fs.writeFileSync('Lineup.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lineup · Offline</title><style>${read('app/global.css').split('\n').slice(1).join('\n')}</style><body><p id="notice" hidden>Storage unavailable. Changes will last only in this tab.</p><div id="app"></div><script type="module">${code}</script></body></html>`)
console.log('Offline startup OK')
fs.mkdirSync('public',{recursive:true})
fs.copyFileSync('Lineup.html','public/offline.html')
