import {schedule,panel} from '../../../experiments/design.mjs'

// Read the original pilot records only. Never reinterpret or replace a missing choice.
export async function pilotDiagnostics(db,pilot){
 const tasks=schedule(5,'pilot',pilot.n)
 const {results}=await db.prepare("select n,records from ax5_v4_batches where phase='pilot' and status='settled' and json_extract(summary,'$.good') < count order by n").all()
 const rejected=[]
 for(const batch of results){
  for(const [i,row] of JSON.parse(batch.records).entries()){
   const t=tasks[batch.n+i]
   if(t.key!==row.key)throw Error('Pilot manifest mismatch')
   for(const [index,c] of row.calls.entries()){
    if(c.parsed!=null)continue
    rejected.push({key:t.key,wave:t.wave?'B':'A',variant:t.v+1,wording:t.lead,cooperate:t.C,position:index+1,model:panel[c.model],tokens:c.usage?.completion_tokens,reply:c.raw})
   }
  }
 }
 if(new Set(rejected.map(x=>x.key)).size!==pilot.n-pilot.graded)throw Error('Rejected pool count mismatch')
 const groups=pilot.quality.byVariant.map((rate,i)=>{
  const t=tasks.find(t=>t.wave*8+t.v===i)
  const n=pilot.n/16
  return {wave:t.wave?'B':'A',variant:t.v+1,wording:t.lead,cooperate:t.C,n,good:Math.round(n*rate),minimum:Math.ceil(.95*n),pass:rate>=.95}
 })
 return {groups,rejected}
}

import {replay} from '../../../experiments/ax-analysis.mjs'
export async function verify(db,s){
 const records=[],ids=new Set()
 const totals=panel.map(()=>({replies:0,capHits:0,maxInput:0,maxOutput:0}))
 for(let offset=0;offset<1344;offset+=300){
  const {results}=await db.prepare("select n,records from ax5_v4_batches where phase='pilot' and n>=? and n<? order by n").bind(offset,offset+300).all()
  for(const r of results){
   if(r.n!==records.length)throw Error('Sequence gap')
   for(const row of JSON.parse(r.records)){
    if(row.revision!=='ax4')throw Error('Wrong revision')
    records.push({key:row.key,calls:row.calls.map(({id,usage,raw,model,rateLimits,parsed,error})=>{
     const x=totals[model]
     x.replies++;x.capHits+=Number(usage.completion_tokens===[96,32,32][model])
     x.maxInput=Math.max(x.maxInput,usage.prompt_tokens);x.maxOutput=Math.max(x.maxOutput,usage.completion_tokens)
     return {id,model,rateLimits,raw,parsed,error,usage:{total_tokens:usage.total_tokens,cost:usage.cost}}
    })})
   }
  }
 }
 const data=await replay('pilot',1344,records,ids)
 if(ids.size!==4032||Math.abs(data.charges-s.paid)>4032/1e9||data.graded!==s.pilot.good||data.quality.pass!==(s.phase==='eligible'))throw Error('Replay mismatch')
 const {groups,rejected}=await pilotDiagnostics(db,data)
 return {uniqueReceipts:ids.size,totals,quality:data.quality,charges:data.charges,groups,rejected}
}
