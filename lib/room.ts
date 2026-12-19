import {attendance,approvedGuest,anonymousApprovals,showRate} from "./attendance.ts"
import {isPriority} from "./heuristic.ts"

// Keep planning assignments separate from the host's decisions and owner routing.
export function propose(d,scored){
    const forecast=attendance(d)
    const groups=forecast.groups.map(g=>({...g,quota:g.count,count:0,expected:0,approved:0,waiting:0}))
    const byId=new Map<string,any>(groups.map(g=>[g.id,g]))
    const companies=new Map(),sectors=new Map(),roles=new Map()
    const key=v=>(v||"").trim().toLowerCase()
    const inc=(m,k)=>{if(k)m.set(k,(m.get(k)||0)+1)}
    const picks=[],warnings=[]
    let variance=0,mean=0
    let sectorLimit=Math.floor(forecast.count*.25)
    const choices=scored.filter(a=>!a.decision)
    for(const a of d.rows){
        delete a.pickReason
        delete a.roomTag
    }
    function place(a,g,locked=false,priority=false){
        const gap=g.target-g.expected
        a.roomTag=g.id
        a.pickReason=(locked?"Host approved · ":priority?"Must-invite · ":"")+g.name+" · "+Math.max(0,g.target-g.count)+" target places open · "+Math.round(100*(a.scores?.[g.id]?.final||0)/10)+"% fit"
        if(locked)g.approved+=g.rate
        else a.suggestion="accept"
        picks.push(a)
        g.count++
        g.expected+=g.rate
        mean+=g.rate
        variance+=g.rate*(1-g.rate)
        inc(companies,key(a.company));inc(sectors,key(a.sector));inc(roles,key(a.title))
    }
    const locked=d.rows.filter(approvedGuest)
    const external=anonymousApprovals(d)
    const fallback=showRate(forecast.target,d.event.paid)
    const priority=new Set<any>(choices.filter(a=>isPriority(a,d.event)))
    // Recalculate the sector limit if the candidate supply cannot fill the plan.
    function fill(){
        mean=external*fallback
        variance=mean*(1-fallback)
        for(const a of locked){
            const group=byId.get(a.acceptedTag)
            if(group)place(a,group,true)
            else {picks.push(a);mean+=fallback;variance+=fallback*(1-fallback)}
        }
        while(mean+1e-8<forecast.target&&(!d.meta||picks.length+external<forecast.target)){
            let best,high=-Infinity
            for(const g of groups){
                if(g.count>=g.quota)continue
                const nextHigh=mean+g.rate+forecast.z*Math.sqrt(variance+g.rate*(1-g.rate))
                if(nextHigh>forecast.cap+1e-8)continue
                const gap=g.target-g.expected
                for(const a of choices){
                    if(a.scores[g.id]?.unknown||a.roomTag||(companies.get(key(a.company))||0)>=2)continue
                    if(a.sector&&(sectors.get(key(a.sector))||0)>=sectorLimit)continue
                    const fit=a.scores[g.id].final/10+(a.preference||0)/10
                    const complement=picks.length?1-g.count/picks.length:0
                    const redundancy=(companies.get(key(a.company))||0)+Math.min(1,(roles.get(key(a.title))||0)/3)
                    const gain=fit*d.weights[g.id]/100*Math.max(0,gap)+.08*complement-.04*redundancy
                    if(!best||(+priority.has(a)>+priority.has(best.a))||
                        (priority.has(a)===priority.has(best.a)&&gain>high)){
                        best={a,g};high=gain
                    }
                }
            }
            if(!best)break
            place(best.a,best.g,false,priority.has(best.a))
        }
    }
    fill()
    while([...sectors.values()].some(n=>n>Math.floor(picks.length/4))&&sectorLimit>Math.floor(picks.length/4)){
        sectorLimit=Math.floor(picks.length/4)
        for(const a of picks){delete a.roomTag;delete a.pickReason}
        picks.length=0;mean=variance=0
        companies.clear();roles.clear();sectors.clear()
        for(const g of groups)g.count=g.approved=g.expected=0
        fill()
    }
    if([...companies.values()].some(n=>n>2)||[...sectors.values()].some(n=>n>picks.length/4))warnings.push("Existing approvals exceed a diversity cap.")
    if(picks.some(a=>!a.sector))warnings.push("Sector data missing for some guests. Only declared sectors can be capped.")
    if([...priority].some(a=>!a.roomTag))warnings.push("A priority guest could not fit within the limits. Review manually.")
    const high=mean+forecast.z*Math.sqrt(variance)
    if(high>forecast.cap)warnings.push("Existing approvals exceed the risk limit.")
    const waiting=scored.filter(a=>!a.roomTag&&a.decision!=="accept").sort((a,b)=>Number(priority.has(b))-Number(priority.has(a))||(b.total+(b.preference||0))-(a.total+(a.preference||0)))
    let left=Math.max(0,d.event.waitlist_size-waiting.filter(a=>a.decision==="waitlist").length)
    for(const a of waiting){
        if(a.unassessed&&!a.decision){delete a.suggestion;continue}
        if(!a.decision){
            a.suggestion=left>0||priority.has(a)?"waitlist":"decline"
            if(left>0)left--
        }
        if((a.decision||a.suggestion)==="waitlist")byId.get(a.tag).waiting+=byId.get(a.tag).rate
    }
    d.room={...forecast,groups,mean,variance,high,low:Math.max(0,mean-forecast.z*Math.sqrt(variance)),count:picks.length+external,warnings}
    return [...picks.filter(a=>scored.includes(a)),...waiting]
}
