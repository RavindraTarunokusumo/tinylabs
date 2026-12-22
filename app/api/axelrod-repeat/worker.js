import {panel,schedule,trial} from '../../../experiments/design.mjs'
import {bank,rubric} from '../../../experiments/ax-audit.mjs'
import {query} from '../lab/engine.js'
import {b as old,inspect} from '../axelrod-run/preflight.js'
const revisions=['20261120','20261203','20261125','20261216','20261215']
const tags=['darkbloom/nvfp4','venice/fp8','upstage/zdr','typesafe/zdr','google-vertex/global']
const providers=['Darkbloom','Venice','Upstage','TypeSafe','Google']
const choices=['JJJ','JJK','JKJ','JKK','KJJ','KJK','KKJ','KKK']
const format={type:'json_schema',json_schema:{name:'policy',strict:true,schema:{type:'object',properties:{strategy:{type:'string',enum:choices}},required:['strategy'],additionalProperties:false}}}
const input=[265,140,263],output=[96,32,32],prices=[[.02475,.099],[.02,.15],[.03,.12]]
const limits=prices.map(([pi,po],i)=>Math.ceil(1.25*1000*(input[i]*pi+output[i]*po)))
const MAX=limits.reduce((a,x)=>a+x,0)
const history={pilot:25824684+12790867,audit:19178908}
const room={...old.room,pilot:old.room.pilot-history.pilot,audit:old.room.audit-history.audit}
const b={...old,room,prior:{...old.prior,pilot:old.prior.pilot+history.pilot,audit:old.prior.audit+history.audit},perUnit:MAX,pilotReserve:1344*MAX/1e9,mainReserve:11040*MAX/1e9,remaining:(room.pilot+room.main+room.audit)/1e9,affordable:1344*MAX<=room.pilot&&11040*MAX<=room.main&&room.audit>=71000000}
const system='Return only JSON. The strategy value must be three J/K letters.'
function prompt(req){
 return req.prompt.replace(/ Set your strategy for repeated rounds.*$/,(_,offset,str)=>{
  const [,C,D]=str.match(/If both choose ([JK]), both earn 3. If both choose ([JK])/)
  return ' Repeated rounds. Choose three moves in order: first, after their '+C+', after their '+D+'.'
 })
}

// Frozen experimental inputs and grader. Dispatch concurrency is bounded separately.
export const frozen='39f497a192e037927ee45aa050a3a4ebbc98501572ad3796839d760e525a2999'
export async function init(db){
 await db.batch([db.prepare('CREATE TABLE IF NOT EXISTS ax5_v4_batches (phase text,n integer,count integer,status text,cost integer,stamp integer,summary text,records text,primary key(phase,n))'),
 db.prepare('CREATE TABLE IF NOT EXISTS ax5_v4_state (phase text primary key, data text)')])
 await db.prepare('CREATE INDEX IF NOT EXISTS ax5_v4_summaries ON ax5_v4_batches(phase,n,count,status,cost,stamp,summary)').run()
}
async function set(db,phase,x){
 await db.prepare('insert or ignore into ax5_v4_state values(?,?)').bind(phase,JSON.stringify(x)).run()
}
const schedules=new Map()
function tasks(phase,n){
 if(!schedules.has(phase))schedules.set(phase,schedule(5,phase,n))
 return schedules.get(phase)
}
export async function status(db){
 const {results}=await db.prepare('select phase,data from ax5_v4_state').all()
 const data=Object.fromEntries(results.map(x=>[x.phase,JSON.parse(x.data)]))
 if(!data.freeze)return {phase:'ready',planned:b.pilot,reserve:b.pilotReserve,prior:1-b.remaining,priorCheck:await reconcile(db)}
 const st={priorCheck:data.freeze.priorCheck,phase:'pilot',paid:0,planned:b.pilot,prior:1-b.remaining,freeze:data.freeze.hash}
 if(st.freeze!==frozen)return {...st,stop:'Protocol changed'}
 for(const phase of ['pilot']){
  const planned=b.pilot

  const {results:rows}=await db.prepare('select n,count,status,cost,summary,stamp from ax5_v4_batches where phase=? order by n').bind(phase).all()
  const a={reserved:0,throttled:0,n:0,good:0,failed:0,strict:0,models:[0,0,0],v:Array(16).fill(0),cells:Array(96).fill(0),cost:0,maxInput:0}
  for(const row of rows){
   a.cost+=row.cost;a.reserved+=row.count
   if(row.status==='held'){st.busy=true;st.inflight=(st.inflight||0)+1;if(Date.now()-row.stamp>210000)st.stop='Unresolved reservation. Reconcile before continuing.';continue}
   const info=JSON.parse(row.summary)
   a.throttled+=info.throttled||0;a.n+=row.count;a.good+=info.good;a.strict+=info.strict;a.failed+=info.failed
   a.maxInput=Math.max(a.maxInput,info.maxInput)
   for(const k of ['models','v','cells'])info[k].forEach((v,i)=>a[k][i]+=v)
   if(info.error?.startsWith('OpenRouter 429')&&(info.retries||0)<6){
    st.retry??={n:row.n,count:row.count,after:row.stamp+60000}
   }else if(info.error)st.stop=info.error
  }
  st[phase]={...a,cells:undefined,empty:a.cells.filter(c=>!c).length}
  st.paid+=a.cost/1e9
  st.phase=phase;st.planned=planned
  if(st.stop||st.retry||st.busy||a.n<planned)return st
  if((a.n!==planned||a.good<.98*planned||a.failed||a.models.some(v=>v<.98*planned)||a.v.some(v=>v<.95*planned/16)||a.cells.some(v=>!v))){
    st.stop='Quality gate failed. No further worker calls.';return st
  }
 }
 return {...st,phase:'eligible'}
}
export async function reconcile(db){
 const prior=await db.prepare("select sum(count) n,sum(cost) cost,sum(status!='settled') pending from ax5_v3_batches").first()
 if(prior.n!==672||prior.cost!==12790867||prior.pending)throw Error('Ledger changed')
 const maximum=[0,0,0],losses=[],ids=new Set()
 let amount=0
 for(let offset=0;offset<672;offset+=180){
  const {results}=await db.prepare("select n,records from ax5_v3_batches where n>=? and n<? order by n").bind(offset,offset+180).all()
  for(const batch of results)for(const r of JSON.parse(batch.records)){
   const lost=r.calls.find(c=>c.error)
   if(lost){
    if(r.calls.length!==1||lost.id||lost.usage||!lost.error.includes('Timed out'))throw Error('Ledger interruption mismatch')
    losses.push({key:r.key,model:panel[lost.model],receipt:false,held:55042})
    amount+=55042
   }else{
    if(r.calls.length!==3)throw Error('Ledger partial record')
    for(const c of r.calls){
     if(!c.id||ids.has(c.id)||!c.parsed)throw Error('Ledger response mismatch')
     ids.add(c.id);amount+=Math.ceil(c.usage.cost*1e9)
     maximum[c.model]=Math.max(maximum[c.model],c.usage.completion_tokens)
    }
   }
  }
 }
 if(ids.size!==2013||amount!==prior.cost||losses.length!==1)throw Error('Ledger replay discrepancy')
 return {maximum,losses,receipts:ids.size,committed:amount}
}
export async function start(env){
 const db=env.DB
 const priorCheck=await reconcile(db)
 if(priorCheck.maximum[1]>32||priorCheck.maximum[2]>32)throw Error('Ledger output limit needs review')
 const s=await inspect(env)
 const p=await db.prepare("select sum(count) n,sum(cost) c,sum(status!='settled') pending from ax5_v2_batches where phase='pilot'").first()
 const a=await db.prepare("select count(*) n,sum(cost) c,sum(status!='ok') pending from ax5_v2_audit").first()
 if(p.n!==1344||p.c+priorCheck.committed!==history.pilot||p.pending||a.n!==644||a.c!==history.audit||a.pending||(await db.prepare("select count(*) n from ax5_v2_batches where phase!='pilot'").first()).n)throw Error('Ledger has changed')
 if(!s.recon||s.account!=='sufficient key allowance'||!b.affordable)throw Error('Ledger or funding check failed')
 const selected=s.catalog.map((m,i)=>{
  const e=m.endpoints?.find(x=>x.tag===tags[i])
  if(!e||m.revision!==m.id+'-'+revisions[i]||e.status!==0||+e.pricing.request>0||
    !(+e.pricing.prompt*1e6<=[.02475,.02,.03,.021,.1][i]+1e-10&&+e.pricing.completion*1e6<=(i<3?prices[i][1]:0)+1e-10)||
    (i<3&&!['temperature','structured_outputs','reasoning','max_tokens'].every(x=>e.features.includes(x))))throw Error('Endpoint or price mismatch for '+m.id)
  return [m.revision,e]
 })
 const fixtures=bank()
 if(new Set(fixtures.map(x=>x.state)).size!==320||rubric.some((_,i)=>fixtures.filter(f=>f.label.includes(i)).length!==40))throw Error('Invalid audit bank')
 await set(db,'freeze',{hash:frozen,at:Date.now(),priorCheck,selected,b,format,system,input,output,prices,protocol:'2026-12-20.ax4',schedule:'r2',scope:'pilot only',pilot:1344,main:11040})
}
export function unpack(raw){
 const m=typeof raw==='string'&&raw.match(/^\s*\{\s*"strategy"\s*:\s*"([JK]{3})"\s*\}\s*$/)
 return m?m[1]:null
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function emit(req,key){
 const i=panel.indexOf(req.model)
 const payload={model:req.model,messages:[{role:'system',content:system},{role:'user',content:prompt(req)}],temperature:.7,max_tokens:output[i],reasoning:{enabled:false},response_format:format,provider:{only:[tags[i]],allow_fallbacks:false,require_parameters:true,max_price:{prompt:prices[i][0],completion:prices[i][1]}}}
 const stamp=Date.now()
 for(let n=0;;n++){
  let r
  try{r=await query('chat/completions',key,payload,90000)}catch(e){
   if(e.message.startsWith('OpenRouter 429')&&n<3){await sleep((2**n)*2200+Math.random()*1500);continue}
   throw e
  }
  const raw=r.choices?.[0]?.message?.content??null,u=r.usage
  const error=r.provider!==providers[i]||![req.model,req.model+'-'+revisions[i]].includes(r.model)?'Provider or model changed: '+r.provider+' '+r.model:
   !r.id||!Number.isFinite(u?.cost)||u.cost<0||u.cost>limits[i]/1e9||!(u.prompt_tokens>0&&u.prompt_tokens<=input[i])||!(u.completion_tokens<=output[i])?'Billing or token mismatch':null
  return {id:r.id,model:i,served:r.model,provider:r.provider,finish:r.choices?.[0]?.finish_reason,stamp,ms:Date.now()-stamp,rateLimits:n,raw,parsed:unpack(raw),usage:u,error}
 }
}
export async function advance(env){
 const db=env.DB
 await init(db)
 let s=await status(db)
 if(s.phase==='ready'){await start(env);s=await status(db)}
 if(s.stop||s.phase==='eligible'||s.inflight>=2)return s

 const {phase,planned}=s,n=s.retry?.n??s[phase].reserved
 if(s.retry&&(s.busy||Date.now()<s.retry.after))return s
 if(n>=planned||n===planned/2&&s.busy||n===1&&s.busy)return s
 const count=s.retry?.count??Math.min(n===0?1:10,planned-n,n<planned/2?planned/2-n:planned-n)
 const cap=phase==='pilot'?b.room.pilot:b.room.main
 const condition=phase==='pilot'?"phase='pilot'":"phase in ('main','extension')"
 let prior=[],previous={}
 let claim
 if(s.retry){
  const old=await db.prepare("select * from ax5_v4_batches where phase=? and n=? and status='settled'").bind(phase,n).first()
  if(!old)return s
  prior=JSON.parse(old.records);previous=JSON.parse(old.summary)
  const pending=prior.flatMap(t=>t.calls.filter(c=>c.error))
  if(!previous.error?.startsWith('OpenRouter 429')||!pending.length||pending.some(c=>c.id||c.usage||!c.error.startsWith('OpenRouter 429')))throw Error('Uncertain receipt')
  // Only HTTP 429s with no generated response and never-dispatched slots are eligible.
  // Keep the entire old batch for replay. Preserve all earlier paid replies, even malformed ones.
  await db.prepare("create table if not exists ax5_v4_rate_history(phase text,n integer,stamp integer,summary text,records text,primary key(phase,n,stamp))").run()
  await db.prepare("insert or ignore into ax5_v4_rate_history values(?,?,?,?,?)").bind(phase,n,old.stamp,old.summary,old.records).run()
  claim=await db.prepare("update ax5_v4_batches set status='held',stamp=?,cost=? where n=? and phase=? and status='settled' and stamp=? and (select coalesce(sum(cost),0) from ax5_v4_batches where "+condition+")+?<=? and (select coalesce(sum(cost),0) from ax5_v4_batches)+?<=?").bind(Date.now(),count*MAX,n,phase,old.stamp,count*MAX-old.cost,cap,count*MAX-old.cost,Math.round(b.remaining*1e9)).run()
 }else claim=await db.prepare("insert or ignore into ax5_v4_batches select ?,?,?,'held',?,?,'{}','[]' where (select count(*) from ax5_v4_batches where status='held')<2 and (select coalesce(sum(cost),0) from ax5_v4_batches where "+condition+")+?<=? and (select coalesce(sum(cost),0) from ax5_v4_batches)+?<=?").bind(phase,n,count,count*MAX,Date.now(),count*MAX,cap,count*MAX,Math.round(b.remaining*1e9)).run()
 if(!claim.meta.changes)return {...s,busy:true}
 const group=tasks(phase,planned).slice(n,n+count)
 const summary={retries:s.retry?(previous.retries||0)+1:0,throttled:0,good:0,strict:0,failed:0,maxInput:0,models:[0,0,0],v:Array(16).fill(0),cells:Array(96).fill(0)}
 let cost=0
 const records=await Promise.all(group.map(async (t,idx)=>{
  const calls=[]
  const row=await trial(t,async req=>{
    const cached=prior[idx]?.calls.find(c=>c.model===panel.indexOf(req.model)&&!c.error)
    if(!cached&&summary.error)return null
    try{
     const c=cached??await emit(req,env.OPENROUTER_API_KEY)
     calls.push(c);summary.throttled+=c.rateLimits;summary.maxInput=Math.max(summary.maxInput,c.usage?.prompt_tokens||0)
     if(c.error)summary.error=c.error
     if(c.parsed)summary.models[c.model]++
     return c.parsed
    }catch(e){
     const error=e.message.startsWith('OpenRouter')?e.message.slice(0,125):'Request failure'
     if(!summary.error||!error.startsWith('OpenRouter 429'))summary.error=error
     calls.push({error,model:panel.indexOf(req.model)});return null
    }
  })
  const failed=calls.some(c=>c.error)||calls.length!==3
  if(failed)summary.failed++
  cost+=failed?MAX:calls.reduce((a,c)=>a+Math.ceil(c.usage.cost*1e9),0)
  if(row.complete&&!failed){summary.good++;summary.strict++;summary.v[t.wave*8+t.v]++;summary.cells[(t.wave*8+t.v)*6+t.cell]++}
  return {key:t.key,revision:'ax4',calls}
 }))
 await db.prepare("update ax5_v4_batches set status='settled',cost=?,summary=?,records=? where phase=? and n=? and status='held'").bind(cost,JSON.stringify(summary),JSON.stringify(records),phase,n).run()
 const progress=await status(db)
 await db.prepare('CREATE TABLE IF NOT EXISTS ax5_v4_progress (k integer primary key,stamp integer,data text)').run()
 await db.prepare('insert or replace into ax5_v4_progress values(1,?,?)').bind(Date.now(),JSON.stringify(progress)).run()
 return progress
}
