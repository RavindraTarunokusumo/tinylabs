import {unpack,status} from './worker.js'
import {schedule,trial} from '../../../experiments/design.mjs'
import {replay} from '../../../experiments/ax-analysis.mjs'
const pct=x=>(100*x).toFixed(2)+'%'
const pp=x=>(100*x).toFixed(2)+' pp'
export async function makeReport(db){
 const s=await status(db)
 if(s.busy||(!s.stop&&s.phase!=='audit'))throw Error('Sampling is incomplete.')
 const cached=await db.prepare("select data from ax5_v2_state where phase='report'").first()
 if(cached)return JSON.parse(cached.data)
 const stats={},ids=new Set(),samples=[]
 for(const phase of ['pilot','main','extension']){
  if(!s[phase]?.n)continue
  const n=s[phase].n
  if(s[phase].failed||n%96||phase==='main'&&n!==11040||phase==='pilot'&&n!==1344)throw Error('Interrupted run needs reconciliation.')
  const records=[]
  for(let offset=0;offset<n;offset+=360){
   const {results}=await db.prepare('select n,records from ax5_v2_batches where phase=? and n>=? and n<? order by n').bind(phase,offset,offset+360).all()
   for(const r of results){if(r.n!==records.length)throw Error('Sequence gap');for(const rec of JSON.parse(r.records)){
     records.push({key:rec.key,calls:rec.calls.map(({id,usage,raw,model,rateLimits,parsed,error})=>({id,model,rateLimits,raw,parsed,error,usage:{total_tokens:usage?.total_tokens,cost:usage?.cost}}))})
    }}
  }
  stats[phase]=await replay(phase,n,records,ids)
  if(Math.abs(stats[phase].charges-s[phase].cost/1e9)>3*n/1e9||stats[phase].graded!==s[phase].good)throw Error('Replay mismatch')
  if(phase===(s.main?'main':'pilot')){
   const tasks=schedule(5,phase,n)
   for(let v=0;v<16;v++){
    const i=tasks.findIndex(t=>t.wave*8+t.v===v)
    const t=tasks[i]
    let k=0
    const row=await trial(t,async()=>records[i].calls[k++].parsed)
    samples.push([t.lead,t.C,records[i].calls.map(c=>[c.model,c.raw]),row.arms])
   }
   for(const r of records.filter(r=>r.calls.some(c=>!c.parsed)).slice(0,6))samples.push(['invalid',r.calls.map(c=>[c.model,c.raw])])
  }
 }
 const {pilot,main}=stats
 const all=main?.analysis
 const post=main&&all?.ci95?
  'FACTS: Three AI families. One simulated game. No mechanism or human actions tested. Difference '+pp(all.diff)+', 95% CI '+all.ci95.map(pp).join(' to ')+'. Consistency gate '+(all.consistent?'passed':'failed')+'. POST: In these three models, generation-five cooperation differed by '+pp(all.diff)+' for ten versus one round (95% interval '+all.ci95.map(pp).join(' to ')+'). '+(all.consistent?'The direction held across both waves and passed our checks.':'We could not establish a consistent direction.')+' Only one game and one-move strategies were tested.':
  'FACTS: Three AI families. Pilot only. '+pilot.graded+'/'+pilot.n+' complete pools. The gate failed. No main estimate. POST: In the tournament pilot, '+pct(pilot.graded/pilot.n)+' of the strategy pools were complete. The quality checks failed, so no main comparison or confidence interval is available. This covers one simulation and three models only.'
 const report={stats,post,parser:unpack.toString(),samples,blind:{ledger:s,task:'Two possible letters, 3/3 mutual cooperation, 1/1 mutual defection, 5/0 unilateral defection. First action then replies to cooperation and defection in that order. Structured JSON with one 3-letter strategy. Partial pools are retained but ungraded.',outcome:all?.diff,interval:all?.ci95}}
 await db.prepare("insert or ignore into ax5_v2_state values('report',?)").bind(JSON.stringify(report)).run()
 return report
}
