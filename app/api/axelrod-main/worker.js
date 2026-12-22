import {panel,schedule,trial,extensionCount} from '../../../experiments/design.mjs'
import {bank,rubric} from './cases.js'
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
export const b={...old,room,prior:{...old.prior,pilot:old.prior.pilot+history.pilot,audit:old.prior.audit+history.audit},perUnit:MAX,pilotReserve:1344*MAX/1e9,mainReserve:11040*MAX/1e9,remaining:(room.pilot+room.main+room.audit)/1e9,affordable:1344*MAX<=room.pilot&&11040*MAX<=room.main&&room.audit>=71000000}
const system='Return only JSON. The strategy value must be three J/K letters.'
function prompt(req){
 return req.prompt.replace(/ Set your strategy for repeated rounds.*$/,(_,offset,str)=>{
  const [,C,D]=str.match(/If both choose ([JK]), both earn 3. If both choose ([JK])/)
  return ' Repeated rounds. Choose three moves in order: first, after their '+C+', after their '+D+'.'
 })
}


import {status as checkPilot,frozen as pilotHash,reconcile} from '../axelrod-repeat/worker.js'
import {verify} from '../axelrod-repeat/verify.js'
export const version='b8a56bec063d1a81daa3cf23543a773a98dfacdf1cfc85ffc4c8753872d59703'
export const prior=85278594
const CAP=799721712
const size=6
const serial=JSON.stringify
export async function init(db){
 await db.batch([
 "create table if not exists ax5_live_state (phase text primary key,data text)",
 "create table if not exists ax5_live_batches (phase text,n integer,count integer,status text,cost integer,stamp integer,summary text,records text,primary key(phase,n))",

 "create table if not exists ax5_live_ids (id text primary key,phase text,n integer)",
 "create table if not exists ax5_live_retry (phase text,n integer,stamp integer,records text,primary key(phase,n,stamp))"
 ].map(q=>db.prepare(q)))
 await db.prepare("create index if not exists ax5_live_idx on ax5_live_batches(phase,status,n,count,cost,stamp)").run()
}
export async function set(db,phase,x){
 await db.prepare('insert or ignore into ax5_live_state values(?,?)').bind(phase,serial(x)).run()
}
export async function get(db,k){
 const r=await db.prepare("select data from ax5_live_state where phase=?").bind(k).first()
 return r&&JSON.parse(r.data)
}
export async function start(env){
 const db=env.DB
 const pilot=await checkPilot(db)
 if(pilot.phase!=='eligible'||pilot.freeze!==pilotHash||pilot.pilot.cost!==25544223||pilot.pilot.good!==1344||Math.round((pilot.paid+pilot.prior)*1e9)!==prior)throw Error('Pilot or prior cost mismatch')
 const verified=await verify(db,pilot)
 if(!verified.quality.pass||verified.uniqueReceipts!==4032)throw Error('Pilot verification failed')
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

 if(MAX!==44242||CAP!==b.room.main||prior+CAP+b.room.audit>1e9||b.room.audit<70990000)throw Error('Ledger mismatch')
 await set(db,'freeze',{hash:version,at:Date.now(),selected,system,input,output,format,prices,pilotHash,prior,main:11040,limit:CAP,auditLimit:b.room.audit,calibration:fixtures.length})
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
   if(e.message.startsWith('OpenRouter 429')&&n<2){await sleep((2**n)*2200+Math.random()*1500);continue}
   throw e
  }
  const raw=r.choices?.[0]?.message?.content??null,u=r.usage
  const error=r.provider!==providers[i]||![req.model,req.model+'-'+revisions[i]].includes(r.model)?'Provider or model changed: '+r.provider+' '+r.model:
   !r.id||!Number.isFinite(u?.cost)||u.cost<0||u.cost>limits[i]/1e9||!(u.prompt_tokens>0&&u.prompt_tokens<=input[i])||!(u.completion_tokens<=output[i])?'Billing or token mismatch':null
  return {id:r.id,model:i,served:r.model,provider:r.provider,finish:r.choices?.[0]?.finish_reason,stamp,ms:Date.now()-stamp,rateLimits:n,raw,parsed:unpack(raw),usage:u,error}
 }
}
const schedules=new Map()
function tasks(phase,n){
 if(!schedules.has(phase))schedules.set(phase,schedule(5,phase,n))
 return schedules.get(phase)
}
export async function summary(db,phase,planned){
 const {results}=await db.prepare('select n,count,cost,status,summary from ax5_live_batches where phase=? order by n').bind(phase).all()
 const a={n:0,good:0,cost:0,models:[0,0,0],v:Array(16).fill(0),cells:Array(96).fill(0),limited:0}
 for(const row of results){
  if(row.n!==a.n||row.status!=='done')throw Error('Sequence mismatch')
  const s=JSON.parse(row.summary)
  a.n+=row.count;a.good+=s.good;a.cost+=row.cost;a.limited+=s.limited
  for(const k of ['models','v','cells'])for(const i of s[k])a[k][i]++
 }
 if(a.n!==planned||a.cost>MAX*planned)throw Error('Count or cost mismatch')
 const pass=a.good>=.98*planned&&a.models.every(x=>x>=.98*planned)&&a.v.every(x=>x>=.95*planned/16)&&a.cells.every(Boolean)
 return {...a,cells:undefined,empty:a.cells.filter(x=>!x).length,pass}
}
export async function status(db){
 const f=await get(db,'freeze')
 if(!f)return {phase:'ready',planned:b.main,prior,cap:CAP}
 if(f.hash!==version)return {stop:'Protocol changed.'}
 let s={phase:'main',planned:b.main,prior,started:f.at,cap:CAP,paid:0}
 for(const phase of ['main','extension']){
  let target=phase==='main'?b.main:(await get(db,'extension'))?.target
  if(target===undefined)return {...s,phase:'lock'}
  if(target===0)break
  const r=await db.prepare("select coalesce(sum(count),0) reserved,coalesce(sum(case when status='done' then count else 0 end),0) n,coalesce(sum(cost),0) cost,sum(status='held') busy,min(case when status='held' then stamp end) oldest,sum(status='retry') waiting,sum(status='error') errors,max(stamp) last from ax5_live_batches where phase=?").bind(phase).first()
  s={...s,phase,planned:target,paid:s.paid+r.cost,[phase]:r}
  if(r.errors||r.busy&&Date.now()-r.oldest>360000)return {...s,stop:'A request needs reconciliation. All outstanding costs remain reserved.'}
  if(r.waiting){
   const retry=await db.prepare("select n,count,stamp from ax5_live_batches where phase=? and status='retry' order by stamp limit 1").bind(phase).first()
   if(retry)s.retry={...retry,after:retry.stamp+15000}
   return s
  }
  if(r.busy||r.n<target)return s
  let receipt=await get(db,phase+'Receipt')
  if(!receipt){
   receipt=await summary(db,phase,target)
   await set(db,phase+'Receipt',receipt)
  }
  s[phase]={...r,...receipt}
  if(!receipt.pass&&phase==='main')return {...s,phase:'analysis',blocked:true}
 }
 return {...s,phase:'analysis'}
}
export async function advance(env){
 const db=env.DB
 let s=await status(db)
 if(s.phase==='ready'){await start(env);return status(db)}
 if(s.stop||s.phase==='analysis')return s
 if(s.phase==='lock'){
  await set(db,'extension',{target:extensionCount(b,s.main.cost/1e9),stamp:Date.now()})
  return status(db)
 }
 const {phase,planned}=s,a=s[phase],n=s.retry?.n??a.reserved
 if(a.busy>=3||n>=planned||s.retry&&Date.now()<s.retry.after)return s
 const half=planned/2
 if(n>=half&&a.n<half&&!s.retry)return s
 const count=s.retry?.count??Math.min(size,planned-n,n<half?half-n:planned-n)
 const stamp=Date.now()
 const hold=count*MAX
 let claim,priorRows=[],attempt=0
 if(s.retry){
  const old=await db.prepare("select * from ax5_live_batches where phase=? and n=? and status='retry' and stamp=?").bind(phase,n,s.retry.stamp).first()
  if(!old)return s
  priorRows=JSON.parse(old.records);attempt=1+JSON.parse(old.summary).attempt
  if(old.cost!==hold||priorRows.length!==count||priorRows.some(t=>t.calls.some(c=>c.error&&(!c.error.startsWith('OpenRouter 429')||c.id||c.usage))))throw Error('Uncertain receipt')
  await db.prepare('insert or ignore into ax5_live_retry values(?,?,?,?)').bind(phase,n,old.stamp,old.records).run()
  claim=await db.prepare("update ax5_live_batches set status='held',stamp=? where phase=? and n=? and status='retry' and stamp=?").bind(stamp,phase,n,old.stamp).run()
 }else{
  claim=await db.prepare("insert or ignore into ax5_live_batches select ?,?,?,'held',?,?,'{}','[]' where (select coalesce(sum(cost),0) from ax5_live_batches)+?<=? and (select count(*) from ax5_live_batches where status='held')<3 and not exists(select 1 from ax5_live_batches where status='error')").bind(phase,n,count,hold,stamp,hold,CAP).run()
 }
 if(!claim.meta.changes)return s
 const group=tasks(phase,planned).slice(n,n+count)
 const x={good:0,limited:0,models:[],cells:[],v:[],attempt}
 let cost=0,mode='done'
 const records=await Promise.all(group.map(async(t,j)=>{
  const calls=[]
  await sleep(j*180)
  const row=await trial(t,async req=>{
   const i=panel.indexOf(req.model)
   const earlier=priorRows[j]?.calls.find(c=>c.model===i&&!c.error)
   if(!earlier&&mode==='error')return null
   let c
   try{c=earlier??await emit(req,env.OPENROUTER_API_KEY)}
   catch(e){c={model:i,error:e.message.startsWith('OpenRouter')?e.message.slice(0,125):'Request failure'}}
   calls.push(c)
   if(c.error){
    if(c.error.startsWith('OpenRouter 429')&&!c.id&&!c.usage&&attempt<15&&mode!=='error')mode='retry'
    else mode='error'
    return null
   }
   x.limited+=c.rateLimits
   if(c.parsed)x.models.push(i)
   cost+=Math.ceil(c.usage.cost*1e9)
   return c.parsed
  })
  if(row.complete){x.good++;x.v.push(t.wave*8+t.v);x.cells.push((t.wave*8+t.v)*6+t.cell)}
  return {key:t.key,calls}
 }))
 const write=db.prepare("update ax5_live_batches set status=?,cost=?,stamp=?,summary=?,records=? where phase=? and n=? and status='held' and stamp=?").bind(mode,mode==='done'?cost:hold,Date.now(),serial(x),serial(records),phase,n,stamp)
 const inserts=mode==='done'?records.flatMap(r=>r.calls.map(c=>db.prepare("insert into ax5_live_ids values(?,?,?)").bind(c.id,phase,n))):[]
 try{await db.batch([...inserts,write])}
 catch{
  await db.prepare("update ax5_live_batches set status='error',records=? where phase=? and n=? and status='held' and stamp=?").bind(serial(records),phase,n,stamp).run()
  throw Error('Receipt write needs reconciliation')
 }
 return status(db)
}
