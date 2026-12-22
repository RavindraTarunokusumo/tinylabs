import {env} from 'cloudflare:workers'
import {init,get,advance,status} from './worker.js'
import {analyzePhase,report} from './report.js'
import {auditState,auditStep} from './audit.js'
export const dynamic='force-dynamic'
const result=data=>Response.json(data,{headers:{'Cache-Control':'private, no-store'}})
async function run(req,write){
 if(!req.headers.get('oai-authenticated-user-id')||write&&(req.headers.get('sec-fetch-site')!=='same-origin'||req.headers.get('x-ax-main')!=='frozen'))return result({error:'Owner session required.'})
 const db=env.DB
 try{
  if(!write)await init(db)
  const s=write?await advance(env):await status(db)
  if(s.phase!=='analysis'||s.stop)return result(s)
  for(const phase of ['main','extension']){
   if(s[phase]&&!await get(db,phase+'Analysis')){
    if(write)await analyzePhase(db,s,phase)
    return result({...s,checking:phase})
   }
  }
  const data=await report(db,s)
  if(!data)throw Error('Replay mismatch')
  const exists=await db.prepare("select name from sqlite_master where name='ax5_live_audit'").first()
  const audit=write?await auditStep(env,data):exists?await auditState(db):{n:0,cost:0}
  const done=!!audit.checks
  return result({...s,phase:done?'done':'audit',audit,stop:audit.error||undefined,stats:done?data.stats:undefined,post:done?data.post:undefined})
 }catch(e){return result({error:/^(Pilot|Ledger|Sequence|Missing|Audit|Count|Replay|Endpoint|Invalid audit|Receipt|Uncertain)/.test(e.message)?e.message:'Request interrupted. Read the ledger to reconcile.'})}
}
export const GET=req=>run(req,false)
export const POST=req=>run(req,true)
