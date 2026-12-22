import {query} from '../lab/engine.js'
import {tournament,parse,panel} from '../../../experiments/design.mjs'
import {rubric,bank} from './cases.js'
import {validationQuality} from '../../../experiments/ax-analysis.mjs'
import {judges} from '../axelrod-run/preflight.js'
import {b} from './worker.js'
const cases=bank()
const providers=['typesafe/zdr','google-vertex/global']
const json=JSON.stringify
const amount=i=>i<642?[35000,155000][i%2]:5000000
export async function auditState(db){
 const {results}=await db.prepare("select seq,cost,status,record from ax5_live_audit order by seq").all()
 const cost=results.reduce((a,t)=>a+t.cost,0)
 const error=results.find(t=>t.status==='failed')
 const state={n:results.length,cost,waiting:results.some(t=>t.status==='held'),error:error?JSON.parse(error.record).error:null}
 if(results.length===644&&!state.error&&!state.waiting){
  const records=results.map(t=>JSON.parse(t.record))
  if(records.some(r=>!r.id)||new Set(records.map(r=>r.id)).size!==644)throw Error('Audit IDs mismatch')
  state.reviews=records.slice(642).map(t=>t.text)
  state.checks=judges.map((m,i)=>{
   const checks=validationQuality(cases.map((_,n)=>records[n*2+i].probs))
   return checks.map((q,k)=>({...q,p:records[640+i].probs[k]}))
  })
 }
 return state
}
export async function auditStep(env,report){
 const db=env.DB
 await db.prepare('CREATE TABLE IF NOT EXISTS ax5_live_audit(seq integer primary key,status text,cost integer,record text,stamp integer)').run()
 const s=await auditState(db)
 if(s.error||s.waiting||s.n===644)return s
 const batch=Array.from({length:Math.min(12,s.n<642?642-s.n:644-s.n)},(_,j)=>s.n+j)
 const holds=await db.batch(batch.map(i=>db.prepare("insert or ignore into ax5_live_audit select ?,'held',?,'{}',? where (select coalesce(sum(cost),0) from ax5_live_audit)+?<=?").bind(i,amount(i),Date.now(),amount(i),b.room.audit)))
 await Promise.all(batch.map(async (i,j)=>{
  if(!holds[j].meta.changes)return
  let record={},status='ok',cost=amount(i)
  const judge=i<642,m=i%2
  try{
   const payload=judge?{model:judges[m],questions:Object.fromEntries(rubric.map((instructions,k)=>['q'+k,{instructions,type:'noul'}])),state:i<640?cases[Math.floor(i/2)].state:report.post,
    provider:{only:[providers[m]],allow_fallbacks:false,max_price:{prompt:m?.1:.021,completion:0}}}:
    {model:panel[m],provider:{only:[m?'venice/fp8':'darkbloom/nvfp4'],allow_fallbacks:false,max_price:{prompt:.03,completion:.15}},max_tokens:512,reasoning:{enabled:false},temperature:0,
     messages:[{role:'user',content:'Audit this experiment independently. You do not know the prediction. Check the scoring, missingness, scope and costs. Distinguish observed faults from hypotheses. Under 170 words. '+json({design:'Three independent model strategies per pool, encoding opening move and responses to cooperation and defection. Replay the same pool for 10 vs 1 rounds, measuring generation-five cooperation. 98% complete required, 95% each prompt/map, 98% each model, no failed requests. 10/80/10 cents including prior work.',grader:tournament.toString(),parser:report.parser,summary:report.blind,traces:report.samples})}]}
   let r
   for(let retry=0;;retry++){
    try{r=await query(judge?'decisions':'chat/completions',env.OPENROUTER_API_KEY,payload,90000);break}
    catch(e){if(!e.message.startsWith('OpenRouter 429')||retry>=4)throw e;await new Promise(ok=>setTimeout(ok,2000*2**retry))}
   }
   record={model:r.model,provider:r.provider,usage:r.usage,id:r.id}
   const expected=judge?judges[m]:panel[m],rev=(judge?['20261216','20261215']:['20261120','20261203'])[m]
   if(!r.id||![expected,expected+'-'+rev].includes(r.model)||r.provider!==(judge?['TypeSafe','Google']:['Darkbloom','Venice'])[m])throw Error('Audit provider changed')
   if(!Number.isFinite(r.usage?.cost)||r.usage.cost<0||r.usage.cost>amount(i)/1e9)throw Error('Audit billing mismatch')
   cost=Math.ceil(r.usage.cost*1e9)
   if(judge){
    record.probs=rubric.map((_,k)=>r.answers?.['q'+k]?.noul)
    if(record.probs.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('Malformed decision')
   }else{
    record.text=r.choices?.[0]?.message?.content?.trim()
    if(!record.text)throw Error('Empty review')
   }
  }catch(e){status='failed';record.error=String(e.message).slice(0,160)}
  await db.prepare("update ax5_live_audit set status=?,cost=?,record=? where seq=? and status='held'").bind(status,cost,json(record),i).run()
 }))
 return auditState(db)
}
