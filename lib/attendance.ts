// Editable assumptions, independent Bernoulli attendance and a normal approximation.
export function showRate(size:number,paid=false,override?:number){
    const knots=[[30,.9],[100,.8],[300,.7],[1000,.62]]
    const x=Math.min(1000,Math.max(30,size))
    const i=knots.findIndex(([n])=>n>=x)
    const [lo,a]=knots[Math.max(0,i-1)], [hi,b]=knots[i]
    const base=override??(a+(b-a)*(x-lo)/(hi-lo||1))
    return Math.min(.95,Math.max(.01,base+(paid?.15:0)))
}
export function roomSize(d){
    return d.localCapacity??d.meta?.max_capacity??d.event.capacity
}
export function distributeSeats(pillars,weights,size){
    const total=pillars.reduce((n,p)=>n+weights[p.id],0)
    const parts=pillars.map(p=>{
        const raw=size*(total?weights[p.id]/total:1/pillars.length)
        return {id:p.id,n:Math.floor(raw),fraction:raw-Math.floor(raw)}
    })
    const left=size-parts.reduce((sum,x)=>sum+x.n,0)
    parts.sort((a,b)=>b.fraction-a.fraction).slice(0,left).forEach(x=>x.n++)
    return Object.fromEntries(parts.map(x=>[x.id,x.n]))
}
export function seatTargets(d){
    return distributeSeats(d.pillars,d.weights,roomSize(d))
}
export function setSeats(d,id,n){
    const size=roomSize(d)
    const rest=d.pillars.filter(p=>p.id!==id)
    if(!rest.length||!size||!Number.isInteger(n)||n<0||n>size)return
    const counts={...distributeSeats(rest,d.weights,size-n),[id]:n}
    d.weights=Object.fromEntries(d.pillars.map(p=>[p.id,100*counts[p.id]/size]))
    d.event.active_preset=""
}
export function approvedGuest(a){
    return a.decision==="accept"||a.platform_status==="approved"
}
export function anonymousApprovals(d){
    return Math.max(0,(d.meta?.guest_counts.approved||0)-d.rows.filter(a=>a.platform_status==="approved").length)
}
export function attendance(d){
    const e=d.event, target=roomSize(d),cap=e.hard_cap??Math.ceil(target*1.2),z=e.risk??1.65
    const seats=seatTargets(d)
    const groups=d.pillars.map(p=>({
        id:p.id,name:p.name,color:p.color,target:d.meta?seats[p.id]:target*d.weights[p.id]/100,
        rate:showRate(target,e.paid,e.rates?.[p.id]),count:0,expected:0
    }))
    let mean=0,variance=0,count=0
    const band=(m,v)=>m+z*Math.sqrt(v)
    // Give the next invitation to the largest expected-seat deficit.
    while(mean+1e-8<target && count<Math.min(d.rows.length,d.meta?target:Infinity)){
        let next
        for(const g of groups){
            if(g.target<=0 || (d.meta&&g.count>=g.target) || band(mean+g.rate,variance+g.rate*(1-g.rate))>cap+1e-8)continue
            if(!next||g.target-g.expected>next.target-next.expected)next=g
        }
        if(!next)break
        next.count++
        count++
        next.expected+=next.rate
        mean+=next.rate
        variance+=next.rate*(1-next.rate)
    }
    return {target,cap,z,count,mean,variance,groups,low:Math.max(0,mean-z*Math.sqrt(variance)),high:band(mean,variance)}
}
