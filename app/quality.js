// Display-only rubric. Neither the size nor the direction of the effect earns points.
export const rubric = 'Tiny Labs v2'
export const cap = 1
export const scale = [
 ['Usable trials',40,'Share of planned main trials that could be scored.'],
 ['Prompt coverage',20,'Each of the eight prompt variants with a comparison earns 2.5 points.'],
 ['Uncertainty',15,'The planned 95% confidence interval could be calculated.'],
 ['Study design',15,'Ten points for the protocol safeguards and five for meeting a preplanned sample target.'],
 ['Writing checks',10,'Share of the eight checks that passed validation and cleared the summary after a complete review.']
]
const bounded=n=>Math.min(1,Math.max(0,n))
export const starsFor=(score,cost)=>Math.round(10*(4*bounded(score/100)+bounded(1-cost/cap)))/10
export const amount=n=>n===0?'$0.00':!Number.isFinite(n)?'—':n<0.0000005?'<$0.000001':'$'+n.toFixed(6)
export const exact=n=>Number.isFinite(n)?'$'+n.toFixed(12).replace(/0{1,10}$/,''):'—'
export const points=n=>Number(n.toFixed(2))
export function quality(data) {
 if(!data || data.phase!=='done'||!data.main)return null
 const {main:m,checks=[],plan,counts}=data
 const usable=m.graded||0,total=plan?.total||m.trials||0,ratio=total?bounded(usable/total):0
 const variants=m.variants?.filter(Number.isFinite).length||0
 const interval=m.ci?.length===2&&m.ci.every(Number.isFinite)&&m.ci[0]<=m.ci[1]
 const calibrated=checks.filter(q=>q.pass).length
 const review=checks.filter(q=>q.flag==='Review'||q.flag==='Flagged').length
 const audited=counts?.audit===28&&checks.length===8&&checks.every(q=>Number.isFinite(q.score))&&!!data.review
 const cleared=checks.filter(q=>q.pass&&q.flag==='Clear').length
 const families=new Set(plan?.models?.map(m=>m.family||m.id?.split('/')[0]).filter(Boolean)).size
 const safeguards=data.verdict==='Go'&&families>=2&&!data.block&&m.trials===total&&m.failed===0
 const powered=data.id===1&&m.arms?.length===5&&m.arms.every(x=>x.n>=392)
 const comparison=usable>0&&Number.isFinite(m.diff)
 const parts=[40*ratio,20*bounded(variants/8),interval?15:0,(safeguards?10:0)+(powered?5:0),audited?10*cleared/8:0]
 const score=comparison?Math.round(parts.reduce((a,b)=>a+b,0)):0
 const cost=Number.isFinite(data.cost)&&data.cost>=0?data.cost:null
 const stars=!comparison?0:cost==null?null:starsFor(score,cost)
 const title=!comparison?'No comparison':score<50?'Limited evidence':score<75?'Use caution':score<90?'Good coverage':'Strong coverage'
 const reason=!comparison?'No usable comparison between the two conditions.':ratio<.5?'Fewer than half the planned trials were usable.':variants<8?'Some prompt variants lack a complete comparison.':!interval?'The planned confidence interval is unavailable.':!safeguards?'A study safeguard needs attention.':!audited?'The automated review is incomplete.':review?'The write-up needs a closer look.':!powered?'This study is exploratory.':'The preplanned sample target was met.'
 return {score,stars,cost,comparison,parts,title,reason,usable,total,ratio,variants,interval,calibrated,cleared,review,audited,safeguards,powered,families}
}
export function scoreReport(data){
 const q=quality(data)
 if(!q)return null
 return {rubric,auditScore:q.score,outOf:100,components:scale.map(([name,max],i)=>({name,max,points:q.parts[i]})),comparisonAvailable:q.comparison,stars:q.stars,maxStars:5,auditWeight:0.8,unusedBudgetWeight:0.2,capUSD:cap,costUSD:q.cost}
}
