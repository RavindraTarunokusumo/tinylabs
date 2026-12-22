import {schedule,panel} from '../../../experiments/design.mjs'

// Read the original pilot records only. Never reinterpret or replace a missing choice.
export async function pilotDiagnostics(db,pilot){
 const tasks=schedule(5,'pilot',pilot.n)
 const {results}=await db.prepare("select n,records from ax5_v2_batches where phase='pilot' and status='settled' and json_extract(summary,'$.good') < count order by n").all()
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
