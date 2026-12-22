import {env} from 'cloudflare:workers'
import {makeReport} from '../axelrod-run/report.js'
import {auditStep,auditState} from '../axelrod-run/audit.js'
import {pilotDiagnostics} from '../axelrod-run/diagnostics.js'
import {status} from '../axelrod-run/worker.js'
export const dynamic='force-dynamic'
const result=obj=>Response.json(obj,{headers:{'Cache-Control':'private, no-store'}})
async function report(req,run){
 if(!req.headers.get('oai-authenticated-user-id')||run&&(req.headers.get('sec-fetch-site')!=='same-origin'||req.headers.get('x-axelrod-v2')!=='audit'))return result({error:'Owner session required'})
 try{
  const s=await status(env.DB)
  if(s.busy||(!s.stop&&s.phase!=='audit'))return result({error:'Collection has not finished.'})
  const data=await makeReport(env.DB)
  if(run)return result(await auditStep(env,data))
  const exists=await env.DB.prepare("select name from sqlite_master where name='ax5_v2_audit'").first()
  const audit=exists?await auditState(env.DB):{n:0,cost:0}
  return result({s,stats:data.stats,post:data.post,audit,diagnostics:await pilotDiagnostics(env.DB,data.stats.pilot)})
 }catch(e){return result({error:'Reconciliation required. '+String(e.message).slice(0,125)})}
}
export const GET=req=>report(req,false)
export const POST=req=>report(req,true)
