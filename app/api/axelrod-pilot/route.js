import {verify} from './verify.js'
import {env} from 'cloudflare:workers'
import {init,advance,status} from './worker.js'
export const dynamic='force-dynamic'
const json=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store'}})
function auth(req){return !!req.headers.get('oai-authenticated-user-id')}
export async function GET(req){
 if(!auth(req))return json({error:'Owner session required'},403)
 try{await init(env.DB);const s=await status(env.DB)
 if(s.pilot?.n===1344&&!s.busy&&!s.retry&&!s.pilot.failed)s.verification=await verify(env.DB,s)
 return json(s)}catch{return json({error:'Ledger verification failed. Check receipts before resuming.'},503)}
}
export async function POST(req){
 if(!auth(req)||req.headers.get('x-axelrod-v3')!=='fixed'||req.headers.get('sec-fetch-site')!=='same-origin')return json({error:'Open the private run page.'},403)
 try{return json(await advance(env))}catch(e){return json({error:/^(Endpoint|Invalid audit|Ledger)/.test(e.message)?e.message:'Request interrupted. Check the ledger.'},503)}
}
