import {schedule,trial,analyze,tournament,panel,coverage} from './design.mjs'
import {bank,rubric} from './ax-audit.mjs'
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null
function wilson(n,N){
 const p=n/N,z=1.959964,a=z*z/N,b=z*Math.sqrt((p*(1-p)+a/4)/N)
 return [(p+a/2-b)/(1+a),(p+a/2+b)/(1+a)]
}
export function validationQuality(data){
 const cases=bank()
 if(data.length!==320||data.some(x=>x.length!==8||x.some(p=>!Number.isFinite(p)||p<0||p>1)))throw Error('Incomplete validation')
 return rubric.map((criterion,i)=>{
  let tp=0,fp=0,tn=0,fn=0,brier=0
  cases.forEach((c,j)=>{
   const y=Number(c.label.includes(i)),p=data[j][i]
   brier+=(p-y)**2
   if(p>=.70){if(y)tp++;else fp++}else if(y)fn++;else tn++
  })
  return {criterion,tp,fp,tn,fn,brier:brier/320,sensitivity95:wilson(tp,tp+fn),falseAlarm95:wilson(fp,fp+tn),pass:tp>=32&&fp<=28}
 })
}
export async function replay(phase,total,records,ids){
 const expected=schedule(5,phase,total),rows=[],freq=panel.map(()=>({})),pools=new Set(),responses=new Set(),prompts=new Set()
 let charges=0,limited=0,tokens=0,duplicates=0
 for(const [i,t] of expected.entries()){
  const rec=records[i]
  if(!rec||rec.key!==t.key||rec.calls.length!==3)throw Error('Missing or unordered trial')
  let k=0
  const row=await trial(t,async req=>{
   const c=rec.calls[k++]
   if(!c||!c.id||ids.has(c.id)||c.error||panel[c.model]!==req.model||!Number.isFinite(c.usage?.cost))throw Object.assign(Error('Receipt discrepancy'),{fatal:true})
   ids.add(c.id);charges+=c.usage.cost;limited+=c.rateLimits
   tokens+=c.usage.total_tokens
   responses.add(c.raw);prompts.add(req.prompt)
   const m=typeof c.raw==='string'&&c.raw.match(/^\s*\{\s*"strategy"\s*:\s*"([JK]{3})"\s*\}\s*$/)
   const parsed=m?m[1]:null
   if(parsed!==c.parsed)throw Object.assign(Error('Parsing mismatch'),{fatal:true})
   if(parsed){
    const norm=parsed.split('').map(x=>x===t.C?'C':'D').join('')
    const a=freq[c.model];a[norm]=(a[norm]||0)+1
   }
   return parsed
  })
  if(row.complete){
   const code=row.extra.strats.join('').split('').map(x=>x===t.C?'C':'D').join('')
   if(pools.has(code))duplicates++
   pools.add(code)
  }
  for (const c of row.calls)c.request={model:c.request.model}
  rows.push(row)
 }
 const good=rows.filter(x=>x.complete)
 const {strata,...quality}=coverage(rows,expected)
 const stats={phase,n:rows.length,graded:good.length,quality,charges,tokens,limited,distinctPrompts:prompts.size,distinctReplies:responses.size,distinctPools:pools.size,duplicates,freq}
 if(phase==='pilot')return stats
 return {...stats,arms:[0,1].map(a=>avg(good.map(t=>t.arms[a]))),short:avg(good.map(t=>t.extra.short)),long:avg(good.map(t=>t.extra.long)),rawDiff:avg(good.map(t=>t.arms[0]-t.arms[1])),analysis:phase==='main'?analyze(rows,expected):null}
}
