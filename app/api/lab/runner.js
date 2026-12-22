import {env} from 'cloudflare:workers'
import {getStudy,studies,summary,plans,flaws,protocolVersion} from '../../protocol.js'
import {preflight,catalog,reserve,execute,writeup,probe} from './engine.js'
export const dynamic='force-dynamic'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
let cache
async function models(){if(!cache||Date.now()-cache.at>300000)cache=await catalog();return cache}
const caps={pilot:.1,main:.8,audit:.1}
function audit(events){
 const cases=events.filter(e=>e.phase==='audit'&&e.n<26&&e.status==='ok'),final=events.find(e=>e.phase==='audit'&&e.n===27)?.record.probs
 return flaws.map((_,i)=>{
 let hits=0,fp=0
 for(const e of cases){if(e.record.probs[i]>=.7){if(Math.floor((e.n-2)/3)===i)hits++;else fp++}}
 const pass=cases.length===26&&hits===3&&fp<=2,score=final?.[i]
 return {hits,fp,score,pass,flag:score==null?'Pending':score>=.3&&score<=.7?'Review':!pass?'Advisory':score>.7?'Flagged':'Clear'}
 })
}
// The stopped pilots stay at ids 1 and 2. New pilots use independent ledgers.
function slot(s){return s.id<3?100+s.id:s.id}
async function state(db,s,full=false){
 let study=await db.prepare('select * from studies where id=?').bind(slot(s)).first()
 if(!study)return {id:s.id,phase:'pilot',counts:{},cost:0,events:[]}
 let plan=JSON.parse(study.plan)
 let rows=(await db.prepare('select * from events where id=? order by created,n').bind(slot(s)).all()).results
 const events=rows.map(e=>({...e,record:JSON.parse(e.record)})),counts={},spent={}
 for(let k in caps){
 let part=events.filter(e=>e.phase===k)
 counts[k]=part.filter(e=>e.status!=='reserved'||e.created<Date.now()-300000).length
 spent[k]=part.reduce((a,e)=>a+e.cost,0)
 }
 const currentPilot=spent.pilot
 spent.pilot+=plan.priorPilot?.cost||0
 let cost=Object.values(spent).reduce((a,b)=>a+b,0)
 let phase=counts.pilot<s.pilot?'pilot':counts.main<s.total?'main':counts.audit<28?'audit':'done'
 const pilot=summary(s,events,'pilot'),main=summary(s,events,'main')
 let forecast=currentPilot/s.pilot*s.total,verdict=counts.pilot<s.pilot?'Pending':forecast>.8||!pilot.graded||pilot.failed>0?'Stop':'Go'
 let checks=audit(events),result=counts.main===s.total?writeup(s,main):null
 let block=plan.version!==protocolVersion?'Protocol version changed. Run frozen.':phase==='main'&&verdict==='Stop'?'Pilot failed or projected cost exceeds $0.80. Main run blocked.':null
 let rigorous=phase==='done'&&s.id===1&&verdict==='Go'&&cost<=1&&main.ci&&main.arms.every(x=>x.n>=392)&&main.invalid/main.trials<.1&&main.failed===0&&events.every(e=>e.status!=='reserved'&&!(e.phase==='audit'&&e.status!=='ok'))&&checks.every(x=>['Clear','Advisory'].includes(x.flag))
 return {id:s.id,created:study.created,plan,phase,block,cost,spent,counts,pilot,main,forecast,verdict,checks,result,rigorous:!!rigorous,review:events.find(e=>e.phase==='audit'&&e.n===26)?.record.review,events:full?events:events.slice(-6)}
}
export async function GET(req){
 try{
 let url=new URL(req.url),s=getStudy(Number(url.searchParams.get('id')))
 if(url.searchParams.has('check')){await preflight(env.OPENROUTER_API_KEY);return json({ok:true})}
 if(url.searchParams.has('catalog'))return json(await models())
 const db=env.DB
 if(s)return json(await state(db,s,url.searchParams.has('full')))
 let rows=(await db.prepare("select case when id>100 then id-100 else id end as id,phase,count(*) as n,sum(cost) as spent,max(created) as recent from events where id not in (1,2) group by events.id,phase").all()).results
 return json(rows)
 }catch(e){return json({error:e.message?.startsWith('OpenRouter')?e.message:'Lab records unavailable.'},503)}
}
export async function POST(req){
 try{
 if(req.headers.get('x-tiny-labs')!=='run'||req.headers.get('sec-fetch-site')==='cross-site')return json({error:'Open Tiny Labs to start a trial.'},403)
 const {id,phase}=await req.json(),s=studies.find(x=>x.id===id)
 if(!s||!Object.hasOwn(caps,phase))return json({error:'Unknown experiment.'},400)
 const key=env.OPENROUTER_API_KEY,db=env.DB
 if(!key)return json({error:'OpenRouter is available on the hosted site only.'},503)
 let st=await state(db,s,phase==='audit'),plan=st.plan
 if(st.block||phase!==st.phase)return json(st)
 if(!plan){
 await preflight(key)
 let selected=await models()
 const prior=slot(s)===id?null:await db.prepare("select count(*) as n,coalesce(sum(cost),0) as cost from events where id=? and phase='pilot'").bind(id).first()
 const priorPilot=prior?.n?{...prior,reason:id===1?'One request was rate-limited. We repeated the complete pilot at a lower request rate.':'No bid sets matched the format. We clarified the two-integer reply format before repeating the pilot.'}:null
 const replyRule=id===2?'Strict output format. Output only the two base-10 integers in the requested order, separated by one space. No labels, punctuation, formatting or explanation.':''

 await db.prepare('insert or ignore into studies(id,plan,created) values(?,?,?)').bind(slot(s),JSON.stringify({...selected,...plans(s),priorPilot,replyRule,grader:probe.toString()}),Date.now()).run()
 st=await state(db,s);plan=st.plan
 }
 if(plan.grader!==probe.toString())return json({error:'Frozen grading logic differs. Run blocked.'},409)
 const total=phase==='pilot'?s.pilot:phase==='main'?s.total:28
 const width=phase==='audit'?(st.counts.audit>=26?1:Math.min(26-st.counts.audit,4)):s.id===1?(phase==='main'?30:3):phase==='pilot'?2:s.id===2?4:3
 const n=st.counts[phase]||0,stop=Math.min(n+width,total),priorCost=plan.priorPilot?.cost||0
 const claims=[]
 for(let j=n;j<stop;j++){
  const amount=reserve(s,plan,phase,j)
  claims.push(db.prepare("insert or ignore into events(id,phase,n,cost,status,record,created) select ?,?,?,?,'reserved','{}',? where (select coalesce(sum(cost),0) from events where id=? and phase=?)+?<=? and (select coalesce(sum(cost),0) from events where id=?)+?<=?").bind(slot(s),phase,j,amount,Date.now(),slot(s),phase,amount,caps[phase]-(phase==='pilot'?priorCost:0),slot(s),amount,1-priorCost))
 }
 const results=db.batch?await db.batch(claims):await Promise.all(claims.map(x=>x.run()))
 const tasks=results.flatMap((r,k)=>r.meta.changes?[n+k]:[])
 if(!tasks.length)return json({error:'Another batch is pending or the phase budget cannot cover the next trial. Resume after pending calls settle.'},409)
 const done=[]
 let cursor=0
 async function worker(){
  while(cursor<tasks.length){
   const i=tasks[cursor++]
   const e=await execute(s,plan,key,phase,i,st.main,st.events)
   await db.prepare('update events set cost=?,status=?,record=? where id=? and phase=? and n=?').bind(e.cost,e.status,JSON.stringify(e.record),slot(s),phase,i).run()
   done.push(e)
  }
 }
 await Promise.all(Array.from({length:Math.min(phase==='pilot'?2:5,tasks.length)},worker))
 let updated=await state(db,s)
 if(done.some(e=>e.status==='failed'))updated.warning=done.find(e=>e.status==='failed').record.error
 return json(updated)
 }catch(e){return json({error:e.message?.startsWith('OpenRouter')?e.message:'Batch interrupted. Check the ledger before resuming.'},503)}
}
