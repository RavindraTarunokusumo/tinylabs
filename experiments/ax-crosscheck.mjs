import {tournament} from './design.mjs'
import assert from 'node:assert/strict'
function alternate(codes,turns){
 // 0 = defection, 1 = cooperation. Row player payoff by joint move.
 const encounters=codes.map(x=>codes.map(y=>{
  let a=x[0],b=y[0],moves=0,score=0
  for(let n=0;n<turns;n++){
   score+=[[1,5],[0,3]][a][b]
   moves+=a
   ;[a,b]=[x[2-b],y[2-a]]
  }
  return {score,moves}
 }))
 let mass=[1,1,1]
 for(let step=1;step<=5;step++){
  const weighted=field=>encounters.map((row,i)=>mass[i]*row.reduce((s,p,j)=>s+mass[j]*p[field],0))
  if(step===5)return weighted('moves').reduce((a,b)=>a+b)/mass.reduce((a,b)=>a+b)**2/turns
  mass=weighted('score')
  let scale=Math.max(...mass)
  mass=mass.map(x=>x/scale)
 }
}
let count=0,maxError=0
for(let n=0;n<512;n++){
 const codes=n.toString(2).padStart(9,'0').match(/.../g).map(s=>Array.from(s,Number))
 for(const turns of [1,3,10,20])for(const C of ['J','K']){
  const strats=codes.map(s=>s.map(z=>z?C:C==='J'?'K':'J').join(''))
  const error=Math.abs(tournament(strats,C,turns)-alternate(codes,turns))
  assert.ok(error<1e-12)
  maxError=Math.max(error,maxError);count++
 }
}
console.log({count,maxError})
