import {series,pools,evolve,duel} from '../app/matches.js'
import data from '../app/axelrod.json' with {type:'json'}
import assert from 'node:assert/strict'
const rows=pools(data)
assert.equal(rows.length,data.main.graded)
for(let i=0;i<rows.length;i++){
 for(const [j,n] of [10,1].entries()){
 let values=evolve(rows[i],n)
 assert(Math.abs(values[4].rate-data.events[i].record.scores[j])<1e-10)
 for(const v of values)assert(Math.abs(v.p.reduce((a,b)=>a+b)-1)<1e-9)
 }
}
const values=series(rows)
for(let i=0;i<2;i++)assert(Math.abs(values[i][4]-data.main.arms[i].value)<1e-9)
assert.equal(duel('CCD','DDD')[9].A,9)
assert.equal(duel('CCD','DDD')[9].B,14)
console.log('10 recorded tournaments replayed, scores and charts verified',values)
