import fs from 'node:fs'
import assert from 'node:assert/strict'
const code=fs.readFileSync('Lineup.html','utf8').split('<script type="module">')[1].split('</script>')[0]
const root={},store=new Map()
let keyboard
const doc={getElementById:id=>id==='app'?root:{value:'Demo note'},addEventListener:(_,f)=>keyboard=f}
let calls=0
globalThis.fetch=()=>{calls++;throw Error("No network")}
const start=(blocked=false)=>new Function('document','location','localStorage','confirm','alert',code)(doc,{protocol:'file:'},blocked?{getItem:()=>{throw Error('denied')}}:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},msg=>!msg.startsWith('Include'),msg=>{throw Error(msg)})
const action=async action=>{await root.onclick({target:{dataset:{},closest:k=>k==='button'?{dataset:{action}}:null}});await new Promise(r=>setImmediate(r))}
const key=key=>keyboard({key,target:{matches:()=>false}})
start()
await action('preset:Hiring event')
await action('screen')
assert.match(root.innerHTML,/Founding Engineer/)
await action('preset:Pipeline dinner')
await action('tab:ineligible')
assert.match(root.innerHTML,/VP Sales/)
await action('tab:review')
await action('go:train')
await action('train')
assert.match(root.innerHTML,/mentions a concrete pain/)
await action('go:screen')
for(const k of ['j','a','a','a','d','Escape'])key(k)
await action('go:train')
await action('train')
assert.match(root.innerHTML,/4 decisions learned · re-ranked \d+ applicants/)
await action('go:screen')
await action('sync')
assert.equal(JSON.parse(store.get('lineup-warsaw-v1-log')).length,4)
start()
await action('go:followup')
assert.match(root.innerHTML,/cal.com/)
await action(root.innerHTML.match(/data-action="(send:[^"]+)/)[1])
assert.match(root.innerHTML,/Meetings held<strong>1/)
console.log('Offline demo sequence and reload OK')

start(true)
await action('screen')
assert.match(root.innerHTML,/Demo mode/)
assert.match(root.innerHTML,/Heuristic/)
assert.equal(calls,0)
console.log('Offline without storage or network OK')
