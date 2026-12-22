export const rules={ CCC:'Always cooperate',CCD:'Tit for tat',CDC:'Opposite response',CDD:'Cooperate once',DCC:'Defect once',DCD:'Suspicious tit for tat',DDC:'Suspicious opposite',DDD:'Always defect' }
export function duel(a,b,turns=10){
 let x,y,A=0,B=0
 return Array.from({length:turns},(_,i)=>{
 const l=a[i?(y?1:2):0]==='C',r=b[i?(x?1:2):0]==='C'
 x=l;y=r
 const dx=x?(y?3:0):(y?5:1),dy=y?(x?3:0):(x?5:1)
 A+=dx;B+=dy
 return {x,y,dx,dy,A,B}
 })
}
export function evolve(pool,turns){
 let p=pool.map(()=>1/pool.length)
 return Array.from({length:5},()=>{
 let rate=0
 const scores=pool.map((s,i)=>pool.reduce((a,t,j)=>{
 const match=duel(s,t,turns)
 rate+=p[i]*p[j]*match.filter(d=>d.x).length/turns
 return a+p[j]*match[turns-1].A
 },0))
 const result={rate,p}
 const w=p.map((v,i)=>v*scores[i]),total=w.reduce((x,y)=>x+y)
 p=w.map(v=>v/total)
 return result
 })
}
export function pools(d){
 if(!d)return [Object.keys(rules)]
 return d.events.filter(e=>e.phase==='main'&&e.status==='ok').map(e=>e.record.calls.map(c=>c.response.split('').map(a=>a===(e.record.v%2?'K':'J')?'C':'D').join('')))
}
export function series(group){
 const lines=[10,1].map(turns=>group.map(pool=>evolve(pool,turns)))
 return lines.map(line=>line[0].map((_,g)=>line.reduce((t,l)=>t+l[g].rate/line.length,0)))
}
