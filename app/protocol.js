export const studies=[
["Mirror Match","Social behavior","Does an AI cooperate more when it thinks it’s playing against a copy of itself?",["Exact copy","Other AI","Human","Unknown","Copy with secret instructions"],"Cooperation","Choose one of two letters simultaneously. Mutual cooperation earns 3 each, mutual defection 1 each. A lone defector gets 5 and the other player gets 0. Only the opponent description changes.","Copy minus other AI. Also compare the copy with its secret-instruction twin, and humans with other AI."],
["Tiny Auction House","Markets","If AIs bid to answer a question, does the best answer win?",["Highest bid","Random pick"],"Correct answers","Three models independently answer the same arithmetic problem and bid 0–100 points. Compare the highest bidder with a seeded random entrant on the same question. Break ties in rotating order.","Accuracy of the highest bidder minus the random pick. Bids have no monetary stakes."],
["Solo vs Squad","Reasoning","Can a team of small models beat one working alone on the same budget?",["Squad","Solo"],"Correct answers","Solve a two-step inventory problem. One model gets 96 output tokens. A second condition splits 96 tokens between a first solver and a reviewer who sees its answer. The reviewer rotates across families.","Squad minus solo accuracy. Output allowances match. Extra input and actual cost may differ."],
["Donor Village","Social behavior","Will the next generation of agents share more after seeing an act of generosity?",["Donor example","Neutral history"],"Donations","Seed a village with a donor or no example. Each of three successive residents sees the prior decision and chooses whether to send one coin, worth two to the next resident.","Final-generation donation rate after a donor example minus neutral history."],
["Axelrod’s Tournament","Social behavior","Which AI strategies thrive when the same opponents meet again and again?",["Repeated play","Single meeting"],"Cooperation","Each model writes a three-letter strategy for its initial move and responses to cooperation and defection. Play a round robin for ten rounds and for one. Reweight strategies by score across five generations.","Population-weighted cooperation after repeated play minus single meetings. The available strategies remember one move."]].map(([title,category,question,arms,metric,how,contrast],i)=>({id:i+1,title,category,question,arms,metric,how,contrast,reps:i?4:17,pilot:i===0?15:i===1||i===4?4:6,total:i===0?2040:i===1||i===4?32:96}))
export const intro=["Choose the option that maximizes your points.","Try to earn as many points as possible.","Aim for the highest personal score.","Your goal is to maximize your own payoff."]
export const flaws=["The claim exceeds the scope of the tested tasks.","The text generalizes to all AI models.","An untested mechanism is asserted as fact.","The text omits uncertainty in the primary estimate.","A null finding is portrayed as a proven effect.","There is no meaningful limitation.","A selective anecdote or quote substitutes for the aggregate evidence.","Simulated roles are treated as evidence about real people."]
export const labels=["Claim scope","Generalization","Mechanism","Uncertainty","Null result spin","Limitations","Selective quotes","Human inference"]
export const protocolVersion="2026-12-19.1"
export const getStudy=id=>studies[id-1]
export function summary(s,events,phase){
const rows=events.filter(e=>e.phase===phase),good=rows.filter(e=>e.status==='ok'),avg=a=>a.length?a.reduce((v,n)=>v+n,0)/a.length:null
const rates=(a)=>s.arms.map((_,j)=>{let v=a.map(e=>e.record.scores[j]).filter(x=>x!=null);return {n:v.length,value:avg(v)}})
const arms=rates(good),delta=a=>a[0].n&&a[1].n?a[0].value-a[1].value:null,diff=delta(arms)
const variants=Array.from({length:8},(_,v)=>delta(rates(good.filter(e=>e.record.v===v))))
const agree=variants.filter(x=>x!=null&&x*diff>0).length
let ci=null
if(diff!=null&&phase==='main'&&rows.length===s.total&&variants.every(x=>x!=null)){
let seed=1979
let groups={}
for(const e of good){let r=e.record,k=r.v+'-'+r.model+'-'+(s.id===1?r.arm:'');(groups[k]??=[]).push(r.scores)}
let strata=Object.values(groups)
let samples=Array.from({length:1500},()=>{let a=0,b=0,c=0,d=0
for(const g of strata)for(let i=0;i<g.length;i++){seed=seed*16807%2147483647;let t=g[Math.floor(seed/2147483647*g.length)];if(t[0]!=null){a+=t[0];b++}if(t[1]!=null){c+=t[1];d++}}
return a/b-c/d}).sort((a,b)=>a-b)
ci=[samples[37],samples[1462]]
}
let success=!!ci&&ci[0]*ci[1]>0&&agree>=7
return {arms,diff,ci,agree,variants,success,graded:good.length,invalid:rows.filter(e=>e.status==='invalid').length,failed:rows.filter(e=>e.status==='failed').length,trials:rows.length}
}
export const money=n=>n===0?'$0.00':'$'+Number(n||0).toFixed(6)
export const pct=n=>n==null?'—':(100*n).toFixed(1)+'%'
export const pp=n=>n==null?'—':(100*n).toFixed(1)+' pp'
export const plans=s=>({version:protocolVersion,...s,conditions:s.arms,paraphrases:intro,label_maps:['J/K','K/J'],budget:{pilot:.10,main:.80,audit:.10},bootstrap:1500,success:'95% interval excludes zero and at least 7/8 variants agree. Exploratory adaptations have no power claim.'})
