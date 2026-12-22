import assert from 'node:assert/strict'
import {studies,summary} from '../app/protocol.js'
import {probe,layout,validation,execute,rank,reserve} from '../app/api/lab/engine.js'
const mocks=['deepseek/flash','qwen/mini','xyz/nano','summarize/text'].map(id=>({id,created:Math.floor(Date.now()/1000),context_length:8192,architecture:{input_modalities:['text']},pricing:{prompt:'0.00000002',completion:'0.0000001'},supported_parameters:['max_tokens']}))
let plan={models:rank(mocks),judge:rank(mocks,true)[0]}
assert.equal(plan.models.length,3)
for(const s of studies){
 let events=[]
 for(let n=0;n<s.total;n++){
 let t=layout(s,n,false),scores=await probe(s,t,async(i,p)=>{
 if(s.id===1)return (t.v%2===0)===(t.arm===0)?'J':'K'
 if(s.id===5)return 'JKJ'
 if(s.id===4)return 'J'
 let [a,b,c]=p.match(/\d+/g).map(Number),num=a*b-c
 return s.id===3?String(num):p.includes('BID ANSWER')?'42 '+num:num+' 42'
 })
 assert.ok(scores.every(v=>v==null||v>=0&&v<=1))
 events.push({phase:'main',record:{...t,scores},status:'ok'})
 }
 let r=summary(s,events,'main')
 assert.equal(r.trials,s.total); assert.ok(r.ci)
 if(s.id===1){
 assert.deepEqual(r.ci,[1,1]);assert.equal(r.agree,8)
 assert.ok(r.arms.every(x=>x.n===408))
 assert.equal(new Set(events.map(e=>JSON.stringify([e.record.model,e.record.arm,e.record.v]))).size,120)
 }else if([2,3].includes(s.id))assert.ok(r.arms.every(a=>a.value===1))
 console.log(s.title,s.total,r.ci)
}
assert.equal(new Set(Array.from({length:26},(_,i)=>validation(i))).size,26)
global.fetch=async (url,args)=>{
 const body=JSON.parse(args.body)
 if(url.endsWith('decisions')){assert.equal(Object.keys(body.questions).length,8);return Response.json({answers:Object.fromEntries(Object.keys(body.questions).map(q=>[q,{noul:.2}])),usage:{cost:.00001}})}
 return Response.json({choices:[{message:{content:'refusal'}}]})
}
let a=await execute(studies[0],plan,'mock','audit',1)
assert.equal(a.record.probs.length,8)
let b=await execute(studies[0],plan,'mock','pilot',1)
assert.equal(b.status,'invalid');assert.equal(b.cost,reserve(studies[0],plan,'pilot',1))
console.log('Audit and invalid response tests passed')
