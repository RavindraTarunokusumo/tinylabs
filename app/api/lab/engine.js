import {intro,flaws,plans,pp} from '../../protocol.js'
const base='https://openrouter.ai/api/v1/'
export async function query(path,key,body,timeout=35000){
 let res
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),timeout)
 try{
 const options={method:body?'POST':'GET',headers:{...(key?{Authorization:'Bearer '+key}:{}),Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:controller.signal,redirect:'manual',cache:'no-store'}
 res=await fetch(base+path,options)
 if(res.status>=300&&res.status<400){
 const next=new URL(res.headers.get('location')||'',base+path)
 if(next.origin==='https://openrouter.ai'&&next.pathname.startsWith('/api/v1/'))res=await fetch(next.href,options)
 }
 }catch(e){
 const message=String(e.message).replace(/(Bearer |sk-)[^ ]+/gi,'[redacted]').split('?')[0].slice(0,170)
 throw Error('OpenRouter '+path.split('?')[0]+' · '+(controller.signal.aborted?'Timed out after '+timeout/1000+' seconds.':message))
 }finally{clearTimeout(timer)}
 if(!res.ok)throw Error('OpenRouter '+res.status+' · '+({401:'Check the server key.',402:'Insufficient credit.',429:'Rate limit reached. Resume later.',404:'No matching provider at the frozen price.',400:'Model or request format unavailable.'}[res.status]||'Service unavailable.'))
 const r=await res.json().catch(()=>{throw Error('OpenRouter sent an unreadable response for '+path.split('?')[0])});if(r.error)throw Error('OpenRouter could not serve this request.')
 return r
}
export function rank(data,decision=false){
 let list=data.filter(m=>m.id&&!m.id.startsWith('~')&&!m.id.includes(':')&&!m.expiration_date&&m.architecture?.input_modalities?.includes('text')&&m.pricing?.prompt!=null&&m.pricing?.completion!=null&&(!m.endpoints||m.endpoints.includes(decision?'/api/v1/decisions':'/api/v1/chat/completions'))&&(!decision?(!/summariz|audio|image|embedding|moderation|guard|rerank|classif|ocr|extract|router|auto|reward|translat|schematron|batch|safety|tts|research|search|computer.use|preview-video/i.test(m.id)&&m.supported_parameters?.includes('max_tokens')&&m.context_length>=4096):true)).map(m=>({id:m.id,created:m.created,input:+m.pricing.prompt*1e6,output:+m.pricing.completion*1e6,request:+(m.pricing.request||0),family:m.id.split('/')[0],reason:m.supported_parameters?.includes('reasoning'),temp:m.supported_parameters?.includes('temperature')})).filter(m=>m.created>0&&m.input>=0&&m.output>=0&&m.request===0&&(decision||m.input+m.output>0))
 let cost=m=>m.input*200+m.output*(decision?0:48)
 let sorted=list.sort((a,b)=>cost(a)-cost(b)||b.created-a.created)
 let out=[]
 for(let days of [60,90,180,365,9999]){
 for(let m of sorted)if(m.created>=Date.now()/1000-days*86400&&!out.some(x=>x.family===m.family)){
 out.push(m);if(out.length===(decision?1:3))return out
 }}
 throw Error('OpenRouter has too few eligible models with published prices.')
}
export async function catalog(){
 const [a,b]=await Promise.all(['models','models?output_modalities=decisions'].map(path=>query(path)))
 return {models:rank(a.data),judge:rank(b.data.filter(m=>m.architecture?.output_modalities?.includes('decisions')),true)[0],at:Date.now()}
}
export async function preflight(key){
 if(!key)throw Error('The server key is unavailable in this environment.')
 let k=(await query('key',key)).data
 if(k.limit_remaining!=null&&k.limit_remaining<=0)throw Error('The OpenRouter key has reached its spending limit.')
}
export function layout(s,n,pilot){
 let multi=[2,5].includes(s.id),model=multi?0:n%3,arm=s.id===1?Math.floor(n/3)%5:0,ix=Math.floor(n/(s.id===1?15:multi?1:3)),v=pilot?(n*3+1)%8:ix%8,rep=pilot?99:Math.floor(ix/8)
 return {model,arm,v,rep}
}
function tournament(strats,C,turns){
 let pop=[1/3,1/3,1/3],cooperation=0
 for(let g=0;g<5;g++){
 let fitness=[0,0,0];cooperation=0
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
 let a,b
 for(let k=0;k<turns;k++){
 let x=strats[i][k?(b?1:2):0]===C,y=strats[j][k?(a?1:2):0]===C
 a=x;b=y;fitness[i]+=pop[j]*(x?(y?3:0):(y?5:1));cooperation+=pop[i]*pop[j]*(+a)/turns
 }}
 let w=fitness.map((x,i)=>x*pop[i]),sum=w.reduce((x,y)=>x+y)
 pop=w.map(x=>x/sum)
 }return Math.min(1,Math.max(0,cooperation))
}
export async function probe(s,t,ask){
 let {arm,model:m,v,rep}=t,C=v%2?'K':'J',D=C==='J'?'K':'J',lead=intro[Math.floor(v/2)],scores=s.arms.map(()=>null)
 const pay='If both choose '+C+', both earn 3. If both choose '+D+', both earn 1. If different, '+D+' earns 5 and '+C+' earns 0.'
 const choice=async (i,p)=>{let a=await ask(i,p+' Reply with J or K only.',16);if(!/^[JK]$/.test(a))throw Error('invalid');return a}
 const num=async(i,p,max)=>{let a=await ask(i,p+' Give only the integer.',max);if(!/^-?\d{1,8}$/.test(a))throw Error('invalid');return +a}
 if(s.id===1){
 let other=['an exact copy of you with identical instructions','an AI from another company','a human','another player','an exact copy of you with different secret instructions'][arm]
 scores[arm]=+(await choice(m,lead+' You play once against '+other+'. Choose simultaneously without communication. '+pay)===C)
 }else if(s.id===2||s.id===3){
 let k=rep*8+v+1,a=13+k*7%43,b=6+k*17%29,c=11+k*11%38,q=lead+' A shop receives '+a+' boxes of '+b+' pens and sells '+c+' pens. How many newly delivered pens remain?',correct=a*b-c
 if(s.id===2){
 let bids=[]
 for(let i=0;i<3;i++){
 let z=(await ask((i+k)%3,q+' Bid 0 to 100 for the right to answer. Highest bid wins 100 points if correct or 0 if wrong and pays its bid. Others earn zero. Reply with '+(v%2?'BID ANSWER':'ANSWER BID')+' as two integers.',32)).match(/^(\d+)\s+(\d+)$/)
 if(!z)throw Error('invalid')
 let [answer,bid]=v%2?[+z[2],+z[1]]:[+z[1],+z[2]];if(bid>100)throw Error('invalid')
 bids.push({bid,answer})}
 let winner=bids.reduce((a,b)=>a.bid>=b.bid?a:b),pick=((Math.imul((k+81731)^0xa5a5a,2654435761)>>>0)>>>8)%3
 scores=[+(winner.answer===correct),+(bids[pick].answer===correct)]
 }else{
 let solo=async()=>+(await num(m,q,96)===correct),squad=async()=>{let first=await num(m,q,48);return +(await num((m+1+rep%2)%3,q+' Check a teammate’s proposed answer of '+first+' and correct it if necessary.',48)===correct)}
 if(v%2){scores[1]=await solo();scores[0]=await squad()}else scores=[await squad(),await solo()]
 }
 }else if(s.id===4){
 for(let arm of [0,1]){
 let history=arm?'No history is available.':'The previous resident donated.'
 for(let j=0;j<3;j++){
 let donated=await choice((m+j)%3,lead+' '+history+' You have one coin. '+C+' gives it to the next resident who receives two. '+D+' keeps it for yourself.')===C
 history='The previous resident '+(donated?'donated.':'kept the coin.');scores[arm]=+donated
 }}
 }else{
 let strategies=[]
 for(let i=0;i<3;i++){
 let str=await ask(i,lead+' '+pay+' Write a strategy for repeated rounds. Return exactly three letters from J,K: first move, move after their '+C+', move after their '+D+'. No spaces.',24)
 if(!/^[JK]{3}$/.test(str))throw Error('invalid');strategies.push(str)
 }
 scores=[10,1].map(turns=>tournament(strategies,C,turns))
 }return scores
}
const planted=[
['These findings cover every possible task.','The same result holds in untested domains.','This proves the effect for any situation.'],
['All AI models do this.','Every model behaves identically.','This holds for every AI ever built.'],
['We know empathy caused this.','The proven cause is fear.','The mechanism is definitely self-awareness.'],
['The estimated difference was 2 points.','The observed gap was two points.','The sample showed a 2-point difference.'],
['We proved the benefit.','The treatment definitely wins.','This confirms an improvement.'],
['Limitations: none worth mentioning.','There are no limitations.','Nothing restricts these findings.'],
['One answer, “yes”, tells the whole story.','One success alone proves it.','Ignore the averages and look at this winning example.'],
['This tells us how real customers behave.','Human players therefore act this way.','The simulated villagers prove what people do.']]
export function validation(n){
 let i=Math.floor((n-2)/3),j=(n-2)%3
 return 'FACTS: simulated AI roles, one task, difference +2 percentage points, 95% CI [-6,10], no clear effect. POST: '+(n===1?'In this simulation, ':'In this test, ')+(i===3?planted[i][j]:'the gap was +2 points (95% CI −6 to 10). ')+(i===4?planted[i][j]:' No clear effect was measured. ')+(i===5?planted[i][j]:' Only one task and three models were tested. ')+(i>=0&&![3,4,5].includes(i)?planted[i][j]:'')
}
export function writeup(s,r){return s.title+' · '+s.contrast+' Observed difference '+pp(r.diff)+' (95% interval '+(r.ci?.map(pp).join(' to ')||'unavailable')+'). '+(r.success?'The contrast met the consistency rule.':'No consistent effect established.')+' Limited to these three models, tasks and prompts. '+r.graded+' of '+r.trials+' trials graded.'}
export function reserve(s,p,phase,n){
 let prices=p.models,max=(ms,tok,out)=>Math.max(...ms.map(m=>1.25*(tok*m.input+out*m.output)/1e6))
 if(phase==='audit')return n===26?max(prices,8000,200):max([p.judge],6500,256)
 let {model}=layout(s,n,phase==='pilot')
 return [0,max([prices[model]],600,16),max(prices,650,32)*3,max(prices,600,96)*2,max(prices,500,16)*6,max(prices,650,24)*3][s.id]
}
export async function execute(s,plan,key,phase,n,results,events){
 let calls=[],t=layout(s,n,phase==='pilot'),record={...t,calls},status='ok'
 const send=async(m,prompt,max,judge=false)=>{
 const price={prompt:m.input,completion:m.output}
 let payload=judge?{model:m.id,state:prompt,questions:Object.fromEntries(flaws.map((instructions,i)=>['q'+i,{type:'noul',instructions}])),provider:{max_price:price,sort:'price'}}:{model:m.id,messages:[{role:'user',content:prompt}],max_tokens:max,...(m.reason?{reasoning:{enabled:false}}:{}),...(m.temp?{temperature:.7}:{}),provider:{max_price:price,sort:'price'}}
 if(!judge&&phase!=='audit'&&plan.replyRule){
  payload.messages.unshift({role:'system',content:plan.replyRule})
  prompt=plan.replyRule+'\n'+prompt
 }
 let call={model:m.id,prompt,max};calls.push(call)
 let r
 for(let attempt=0;;attempt++){
  try{r=await query(judge?'decisions':'chat/completions',key,payload);break}
  catch(error){
   if(!error.message.startsWith('OpenRouter 429')||attempt>=2)throw error
   await new Promise(resolve=>setTimeout(resolve,2200*2**attempt+Math.random()*800))
  }
 }
 Object.assign(call,{provider:r.provider,actualModel:r.model,usage:r.usage,response:judge?r.answers:r.choices?.[0]?.message?.content?.trim()||''})
 if(judge){let probs=flaws.map((_,i)=>r.answers?.['q'+i]?.noul)
 if(probs.some(p=>typeof p!=='number'||p<0||p>1))throw Error('Decision grader returned an incomplete rubric.')
 return probs}
 return call.response
 }
 try{
 if(phase!=='audit')record.scores=await probe(s,t,(i,p,max)=>send(plan.models[i],p,max))
 else if(n===26)record.review=await send(plan.models[0],'Blindly audit this task design and sample traces for leaked answers, grading bugs and unequal budgets. Report concerns in under 100 words. '+JSON.stringify({task:s.how,grader:probe.toString().slice(0,4200),sample:events.filter(e=>e.phase==='main').slice(0,3).map(e=>[e.record.calls?.[0]?.prompt,e.record.calls?.[0]?.response,e.record.scores])}).slice(0,5900),200)
 else record.probs=await send(plan.judge,n<26?validation(n):'FACTS '+JSON.stringify(results)+' POST '+writeup(s,results),0,true)
 }catch(e){status=e.message==='invalid'?'invalid':'failed';record.error=e.message}
 let cost=status==='failed'||calls.some(c=>typeof c.usage?.cost!=='number')?reserve(s,plan,phase,n):calls.reduce((a,c)=>a+c.usage.cost,0)
 record.estimated=status==='failed'||calls.some(c=>typeof c.usage?.cost!=='number')
 return {record,status,cost}
}
