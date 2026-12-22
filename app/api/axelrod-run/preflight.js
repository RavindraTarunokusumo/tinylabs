import {query} from '../lab/engine.js'
import {panel,budget} from '../../../experiments/design.mjs'
import receipts from '../../../experiments/receipts.json'
export const b=budget(5,receipts[4])
export const judges=['typesafe/jev-1.16','google/gemini-decision-2']
export async function inspect(env){
 const key=env.OPENROUTER_API_KEY,db=env.DB
 const get=async path=>{
   try{return (await query(path,path==='key'?key:null)).data||{error:'empty'}}
   catch(e){return {error:e.message.slice(0,125)}}
 }
 const [account,models,decisions,ledger,bench]=await Promise.all([get('key'),get('models'),get('models?output_modalities=decisions'),
 db.prepare("select phase,count(*) n,sum(cost) cost,sum(status='reserved') pending from events where id=5 group by phase").all(),
 db.prepare("select count(*) n,sum(cost) cost,sum(status='reserved') pending from decision_benchmark_20261220 where seq>=216").first()])
 const recon=ledger.results.length===3&&ledger.results.every(r=>!r.pending&&Math.abs(receipts[4][r.phase]-r.cost)<1e-10)&&bench.n===54&&!bench.pending&&Math.abs(bench.cost-.001513713)<1e-10
 const catalog=await Promise.all([...panel,...judges].map(async (id,i)=>{
   const source=i<3?models:decisions,m=source.find?.(x=>x.id===id)
   if(!m)return {id,missing:true,code:source.error}
   const e=await get('models/'+id+'/endpoints').catch(()=>({error:0}))
   const relevant=p=>Object.fromEntries(Object.entries(p||{}).filter(([k,v])=>['prompt','completion','request'].includes(k)||+v>0))
   return {id,revision:m.canonical_slug,created:m.created,pricing:relevant(m.pricing),features:m.supported_parameters,
    endpoints:e.endpoints?.slice(0,8).map(x=>({provider:x.provider_name,tag:x.tag,pricing:relevant(x.pricing),features:x.supported_parameters,status:x.status})),error:e.error}
 }))
 return {recon,ledger:ledger.results,bench,account:account.error||((account.limit_remaining==null||account.limit_remaining>=b.remaining)?'sufficient key allowance':'check remaining allowance'),catalog}
}
