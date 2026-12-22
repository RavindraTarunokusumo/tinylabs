import {get,set,unpack} from './worker.js'
import {schedule,trial} from '../../../experiments/design.mjs'
import {replay} from '../../../experiments/ax-analysis.mjs'
const pp=x=>(x*100).toFixed(3)+' pp'
export async function analyzePhase(db,s,phase){
 const n=s[phase].n,records=[],samples=[]
 const count=await db.prepare("select count(*) n from ax5_live_ids where phase=?").bind(phase).first()
 if(count.n!==3*n)throw Error('Missing receipt IDs')
 for(let offset=0;offset<n;offset+=360){
  const {results}=await db.prepare("select n,records from ax5_live_batches where phase=? and n>=? and n<? order by n").bind(phase,offset,offset+360).all()
  for(const r of results){
   if(r.n!==records.length)throw Error('Sequence mismatch')
   for(const rec of JSON.parse(r.records)){
    records.push({key:rec.key,calls:rec.calls.map(({id,usage,raw,model,rateLimits,parsed,error})=>({id,model,rateLimits,raw,parsed,error,usage:{total_tokens:usage.total_tokens,cost:usage.cost}}))})
   }
  }
 }
 const stats=await replay(phase,n,records,new Set())
 if(Math.abs(stats.charges-s[phase].cost/1e9)>3*n/1e9||stats.graded!==s[phase].good||stats.quality.pass!==s[phase].pass)throw Error('Replay mismatch')
 if(phase==='main'){
  const tasks=schedule(5,phase,n)
  for(let v=0;v<16;v++){
   const i=tasks.findIndex(t=>t.wave*8+t.v===v),t=tasks[i]
   let k=0
   const row=await trial(t,async()=>records[i].calls[k++].parsed)
   samples.push([t.lead,t.C,records[i].calls.map(c=>[c.model,c.raw]),row.arms])
  }
  for(const r of records.filter(r=>r.calls.some(c=>!c.parsed)).slice(0,6))samples.push(['invalid',r.calls.map(c=>[c.model,c.raw])])
 }
 await set(db,phase+'Analysis',{stats,samples})
}
export async function report(db,s){
 const main=await get(db,'mainAnalysis')
 const ext=await get(db,'extensionAnalysis')
 if(!main||s.extension&&!ext)return null
 const m=main.stats,a=m.analysis
 const post=!s.blocked&&a.ci95?
 'FACTS: Three AI families. One simulated game. No mechanism or human actions tested. Difference '+pp(a.diff)+', 95% CI '+a.ci95.map(pp).join(' to ')+'. Consistency gate '+(a.consistent?'passed':'failed')+'. POST: In these three models, generation-five cooperation differed by '+pp(a.diff)+' for ten versus one round (95% interval '+a.ci95.map(pp).join(' to ')+'). '+(a.consistent?'The direction held across both waves and passed our checks.':'We could not establish a consistent direction.')+' Only one game and one-move strategies were tested.':
 'FACTS: Main quality gate failed. POST: Only '+m.graded+' of '+m.n+' pools could be graded. We cannot confirm a direction or report a reliable interval. Only three models played this one simulated game.'
 return {stats:{main:m,extension:ext?.stats},post,parser:unpack.toString(),samples:main.samples,blind:{ledger:{priorUSD:s.prior/1e9,collectionUSD:s.paid/1e9,mainBudgetRemainingAtStartUSD:s.cap/1e9,auditRemainingUSD:.079193876},planned:m.n,graded:m.graded,quality:m.quality,task:'All ordered pairs including self-play. Read generation 5 after four payoff-weight updates. Each player’s own cooperative moves count. Payoffs CC 3, DD 1, DC 5/0. Three letters encode first move and responses to C then D. Trace shows prompt, C label, model outputs and scores for 10 then 1 rounds.',outcome:a.diff,interval:a.ci95}}
}
