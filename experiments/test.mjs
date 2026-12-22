import assert from 'node:assert/strict'
import {extensionCount,pilotGate,plans,parse,prices,panel,auction,tournament,trial,schedule,budget,coverage,analyze} from './design.mjs'
import receipts from './receipts.json' with {type:'json'}
assert.equal(parse('integer','**438**'),438)
assert.equal(parse('integer','438 because 2*219'),null)
assert.equal(parse('bid','A=438 B=101'),null)
assert.equal(parse('choice','J or K'),null)
assert.equal(parse('choice','J.\nK'),null)
assert.equal(parse('strategy','JJK'), 'JJK')
assert.equal(parse('strategy','JJK or KKK'),null)
assert.deepEqual(auction([{answer:2,bid:8},{answer:0,bid:8},{answer:0,bid:7}],2),[.5,1/3])
assert.deepEqual(auction([{answer:2,bid:8},{answer:0,bid:8},{answer:0,bid:8}],2),[1/3,1/3])
assert.equal(tournament(['KKK','KKK','KKK'],'J',10),0)
assert.ok(tournament(['JJJ','JJJ','JJJ'],'J',1)>.99999)
assert.ok(Math.abs(tournament(['JJK','KKK','JKJ'],'J',10)-tournament(['KKJ','JJJ','KJK'],'K',10))<1e-10)
assert.throws(()=>budget(1,{...receipts[0],main:.81}))
assert.equal(budget(1,receipts[0],{...prices,input:40}).affordable,false)
for(const s of plans){
 const id=s.id,b=budget(id,receipts[id-1])
 assert.ok(b.affordable&&b.main*b.perUnit<=b.room.main&&(b.main+b.block)*b.perUnit>b.room.main)
 assert.throws(()=>schedule(id,'main',b.main-1))
 const pilot=schedule(id,'pilot',b.pilot),main=schedule(id,'main',b.main)
 assert.equal(new Set(main.map(t=>t.key)).size,b.main)
 assert.deepEqual(pilot,schedule(id,'pilot',b.pilot))
 if([2,3].includes(id))assert.equal(new Set([...pilot,...main].map(t=>t.problem)).size,b.pilot+b.main)
 const counts=new Map()
 for(const t of main){
  const k=[t.wave,t.v,t.cell].join('/')
  counts.set(k,(counts.get(k)||0)+1)
 }
 assert.equal(counts.size,b.block);assert.equal(new Set(counts.values()).size,1)
 const good=[]
 for(const t of pilot){
  const r=await trial(t,async req=>{
   assert.deepEqual(Object.keys(req).sort(),['max','model','prompt','system'])
   assert.ok(panel.includes(req.model))
   return [null,t.C,t.v%2?'A=7 B='+t.gold:'A='+t.gold+' B=7',String(t.gold),t.C,t.C.repeat(3)][id]
  })
  assert.ok(r.complete&&r.arms.every(x=>Math.abs(x-1)<1e-8))
  assert.deepEqual(r.calls.map(c=>c.request.max).sort(),s.outputs.slice().sort())
  good.push(r)
 }
 assert.equal(coverage(good,pilot).pass,true)
 assert.equal(pilotGate(b,good).eligible,true)
 assert.equal(extensionCount(b,b.mainReserve),0)
 assert.equal(extensionCount(b,0),b.main)
 assert.throws(()=>extensionCount(b,1))
 const bad=await trial(pilot[0],async()=>'?')
 assert.ok(!bad.complete&&bad.calls.length>=2)
 assert.equal(coverage(pilot.map(t=>({...bad,key:t.key,wave:t.wave,v:t.v,cell:t.cell})),pilot).pass,false)
 assert.throws(()=>coverage([good[0],...good.slice(0,-1)],pilot))
 if(id===1){
  const synth=main.map((t,i)=>({...good[i%good.length],...t,arms:[i%5===0?0:1,0]}))
  assert.ok(analyze(synth,main).consistent)
  for(const r of synth)if(r.v===1||r.v===2)r.arms=[0,1]
  assert.equal(analyze(synth,main).consistent,false)
  for(const r of synth)r.arms=r.wave?[0,1]:[1,0]
  assert.equal(analyze(synth,main).consistent,false)
 }
 console.log(s.title,b.pilot,b.main,b.mainReserve)
}
console.log('Offline checks passed. Synthetic responses only.')
