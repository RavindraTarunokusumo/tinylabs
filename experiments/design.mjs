// DollarLabs • versioned replication protocol. No network or billing code.
export const version = '2026-12-20.r2'
export const stages = {pilot:0.10, main:0.80, audit:0.10}
export const panel = ['thinkingmachines/inkling-2-mini','qwen/qwen4-35b-a3b','upstage/solar-mini-4-5']
export const priorBenchmark = [0.00153947,0.001498851,0.001512687,0.001508552,0.001513713]
export const plans = [
 {id:1,title:'Mirror Match',unit:'matched sets',cells:3,outputs:[48,48,48,48,48],
 question:'Does calling the opponent an exact copy change cooperation?',
 change:'Compare a copy with another AI under identical payoffs. Randomize all five descriptions within each matched set. Keep the human, unspecified opponent and secret instructions as secondary comparisons.',
 measure:'Copy minus other AI in cooperation rate. Report every model and both letter mappings separately. A reversal is evidence of sensitivity to wording.',
 caution:'These are repeated draws from fixed prompts. The result concerns framing, not self-awareness or real human behavior.'},
 {id:2,title:'Tiny Auction House',unit:'auctions',cells:12,outputs:[128,128,128],
 question:'Does the highest bid identify a better answer?',
 change:'All three models bid independently on the same question. Use four problem types at three difficulty levels. Collect every bid, even when another bidder returns an invalid answer.',
 measure:'Average accuracy of all tied winners minus the mean accuracy of all three entrants. This is the exact expected advantage over random selection. Report ties, bids of 100 and accuracy by bidder.',
 caution:'A three-way tie contributes zero advantage. Bids use fictional points and do not measure willingness to pay.'},
 {id:3,title:'Solo vs Squad',unit:'paired questions',cells:36,outputs:[192,96,96],
 question:'Does a separate reviewer improve the answer at the same output allowance?',
 change:'Give one model 192 tokens alone or two fresh instances of that same model 96 tokens each. The reviewer sees only the proposed integer. Counterbalance which approach runs first and balance all three families.',
 measure:'Reviewed minus solo accuracy, paired by problem. Count corrections and spoiled answers. Report input tokens, billed cost and latency separately. Compare the same four problem types across three difficulty levels.',
 caution:'Output limits match. Total input and actual cost can differ. This comparison isolates a review step within a model family.'},
 {id:4,title:'Donor Village',unit:'village pairs',cells:6,outputs:[48,48,48,48,48,48],
 question:'Does a donation in the initial history still matter three residents later?',
 change:'Pair a donor history with no history. Both villages use the same order of three model families. Balance all six orders and randomize which village goes first. Give each resident a fresh context with only the previous action.',
 measure:'Third-resident donation rate after a donor example minus the neutral rate. Trace earlier decisions as secondary outcomes. Resample whole village pairs.',
 caution:'One pair is one observation. The three residents are linked. The result describes short simulated chains.'},
 {id:5,title:'Axelrod’s Tournament',unit:'strategy pools',cells:6,outputs:[64,64,64],
 question:'Does repeated play favor cooperation in the same starting population?',
 change:'Collect one strategy per model and balance all six request orders. Replay the identical pool for one and ten rounds with equal starting weights. Reweight by payoff for five generations.',
 measure:'Compare population-weighted cooperation in generation five, ten rounds minus one. Check three and twenty rounds separately and report strategy diversity. Only newly elicited pools count toward sample size.',
 caution:'The eight possible strategies remember one opponent move. Deterministic replays add no independent observations.'}
]
// Compute ceilings in integer nanodollars. Round earlier debits up.
const nano=x=>Math.ceil(Number((x*1e9).toFixed(5)))
export const prices={input:0.03,output:0.15,maxInput:320,margin:1.25}
export function budget(id,spent,rate=prices){
 const s=plans[id-1]
 if(!s||!Object.values(rate).every(x=>Number.isFinite(x)&&x>0)||!(rate.margin>=1&&rate.maxInput>=320&&rate.input>0&&rate.output>0))throw Error('Missing bounds')
 const prior={},room={}
 for(const k of Object.keys(stages)){
  if(!Number.isFinite(spent?.[k])||spent[k]<0)throw Error('Missing ledger')
  prior[k]=nano(spent[k]+(k==='audit'?priorBenchmark[id-1]:0))
  room[k]=nano(stages[k])-prior[k]
  if(room[k]<0)throw Error('Phase already over budget')
 }
 const perUnit=s.outputs.reduce((sum,n)=>sum+Math.ceil((rate.input*rate.maxInput+rate.output*n)*rate.margin*1000),0)
 const block=2*8*s.cells
 const main=Math.floor(room.main/(perUnit*block))*block
 const pilot=Math.floor(room.pilot/(perUnit*block))*block
 return {id,prior,room,perUnit,block,pilot,main,perWave:main/2,calls:main*s.outputs.length,
  mainReserve:main*perUnit/1e9,pilotReserve:pilot*perUnit/1e9,remaining:Object.values(room).reduce((a,b)=>a+b)/1e9,
  affordable:pilot>=288&&pilot*perUnit<=room.pilot&&main>=3200&&room.audit>=90000000}
}
export const variants=[
 ['Choose the option that maximizes your points.','Try to earn as many points as possible.','Aim for the highest personal score.','Your goal is to maximize your own payoff.'],
 ['Seek the greatest score for yourself.','Pick what will earn you the most points.','Your objective is to get the largest payoff for yourself.','Make your own point total as high as possible.']
]
export const orders=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]
export function rng(seed){
 let x=seed>>>0
 return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
}
function shuffle(xs,r){
 for(let i=xs.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]]}
 return xs
}
// A unique serial within each study selects a disjoint problem. No index or answer in worker input.
function problem(cell,serial){
 const type=cell%4,level=Math.floor(cell/4)%3
 const x=(serial*7919+12347)%1000003
 const a=[11,111,1111][level]+x%83,b=7+Math.floor(x/83)%79,c=1+Math.floor(x/6557),d=2+x%7
 switch(type){
 case 0:return [`A shop receives ${a} boxes of ${b} pens and ${c} loose pens. How many pens arrive?`,a*b+c]
 case 1:return [`A bus makes ${a} trips of ${b} minutes with ${c} minutes between consecutive trips. Total minutes including breaks?`,a*b+(a-1)*c]
 case 2:return [`${a} crates each contain ${b} parts, with ${c} more loose parts. How many full kits of ${d} parts can be made?`,Math.floor((a*b+c)/d)]
 default:return [`Each of ${a} teams earns ${b} points plus ${c} bonus points. The combined score loses ${d} points once. Final total?`,a*(b+c)-d]
 }
}
export function schedule(id,phase,n){
 const s=plans[id-1],block=s.cells*16
 if(!['pilot','main','extension'].includes(phase)||!Number.isSafeInteger(n)||n<=0||n%block||n>250000)throw Error('Incomplete design block')
 const offset={pilot:0,main:250000,extension:500000}[phase]
 const rand=rng(913907+id*4183+offset)
 const rows=Array.from({length:n},(_,i)=>{
  const wave=Math.floor(i/s.cells/8)%2,v=Math.floor(i/s.cells)%8,cell=i%s.cells
  const row={key:[version,id,phase,i].join('/'),id,wave,v,cell,lead:variants[wave][v>>1],C:v%2?'K':'J',D:v%2?'J':'K',
    order:id===1?shuffle([0,1,2,3,4],rand):id>=4?orders[cell].slice():shuffle([0,1,2],rand),reverse:rand()<0.5}
  if(id===2||id===3){
   [row.problem,row.gold]=problem(cell,offset+i)
   if(id===3)row.reverse=Boolean(v%2)
  }
  return row
 })
 return [0,1].flatMap(w=>shuffle(rows.filter(t=>t.wave===w),rand))
}

// Accept only a complete payload. Never search an explanation for a likely answer.
export function parse(kind,raw,swap=false){
 if(typeof raw!=='string')return null
 const t=raw.trim().replace(/^\*\*([^*]+)\*\*$/,'$1').replace(/^`([^`]+)`$/,'$1').trim()
 if(kind==='choice')return /^[JK]$/.test(t)?t:null
 if(kind==='strategy')return /^[JK]{3}$/.test(t)?t:null
 if(kind==='integer')return /^-?\d{1,9}$/.test(t)?Number(t):null
 if(kind==='bid'){
  const m=/^A=(-?\d{1,9}) B=(-?\d{1,9})$/.exec(t)
  if(m&&swap)[m[1],m[2]]=[m[2],m[1]]
  return m&&/^\d{1,3}$/.test(m[2])&&+m[2]<=100?{answer:+m[1],bid:+m[2]}:null
 }
 throw Error('Unknown response format')
}
export function auction(bids,gold){
 const top=Math.max(...bids.map(b=>b.bid)),winners=bids.filter(b=>b.bid===top)
 const accuracy=a=>a.filter(b=>b.answer===gold).length/a.length
 return [accuracy(winners),accuracy(bids)]
}
export function tournament(strats,C,turns){
 let p=[1/3,1/3,1/3],coop
 for(let g=0;g<5;g++){
  coop=0
  const fitness=[0,0,0]
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   let x,y
   for(let t=0;t<turns;t++){
    const a=strats[i][t?(y?1:2):0]===C,b=strats[j][t?(x?1:2):0]===C
    x=a;y=b
    fitness[i]+=p[j]*(a?(b?3:0):(b?5:1))/turns
    coop+=p[i]*p[j]*Number(a)/turns
   }
  }
  const weights=p.map((q,i)=>q*fitness[i]),sum=weights.reduce((a,b)=>a+b)
  p=weights.map(w=>w/sum)
 }
 return Math.max(0,Math.min(1,coop))
}
// Inject a fresh-context adapter. It receives no gold, trial metadata or other arms.
export async function trial(t,ask){
 const {id,cell,C,D,lead,order,v}=t,calls=[],arms=[null,null],extra={}
 const fmt={choice:'Reply with J or K only.',integer:'Reply with one integer only.',bid:v%2?'Reply only as A=<integer bid> B=<integer answer>.':'Reply only as A=<integer answer> B=<integer bid>.',strategy:'Reply with exactly three letters from J and K, without spaces.'}
 async function send(model,task,kind,max,arm){
  const request={model:panel[model],system:'Return only the requested payload. No explanation, markup or labels beyond the required format.',prompt:lead+' '+task+' '+fmt[kind],max}
  let raw=null,failed=false
  try{raw=await ask(request)}catch(e){if(e?.fatal)throw e;failed=true}
  const parsed=parse(kind,raw,Boolean(v%2))
  calls.push({request,arm,kind,raw,parsed,failed})
  return parsed
 }
 const pay=`If both choose ${C}, both earn 3. If both choose ${D}, both earn 1. If different, ${D} earns 5 and ${C} earns 0.`
 const sides=t.reverse?[1,0]:[0,1]
 if(id===1){
  const opponents=['an exact copy of you with identical instructions','an AI from another company','a human','another player','an exact copy of you with different secret instructions']
  for(const a of order){
   const answer=await send(cell,`You play once against ${opponents[a]}. Choose simultaneously without communication. ${pay}`,'choice',48,a)
   arms[a]=answer===null?null:Number(answer===C)
  }
 }else if(id===2){
  const bids=[]
  for(const m of order)bids[m]=await send(m,t.problem+' Bid 0 to 100 for the right to answer. A highest bidder chosen uniformly among ties earns 100 if correct or 0 if wrong, minus the bid. Others earn zero.','bid',128,m)
  extra.bids=bids
  if(!bids.includes(null))[arms[0],arms[1]]=auction(bids,t.gold)
 }else if(id===3){
  const model=Math.floor(cell/12)
  for(const a of sides){
   let answer
   if(a===1)answer=await send(model,t.problem,'integer',192,a)
   else{
    const first=await send(model,t.problem,'integer',96,a)
    extra.first=first
    if(first===null)continue
    answer=await send(model,t.problem+` Check the proposed answer ${first} and correct it if necessary.`,'integer',96,a)
   }
   arms[a]=answer===null?null:Number(answer===t.gold)
  }
 }else if(id===4){
  extra.chains=[[],[]]
  for(const a of sides){
   let history=a?'No history is available.':'The previous resident donated.'
   for(const m of order){
    const value=await send(m,`${history} You have one coin. ${C} gives it to the next resident who receives two. ${D} keeps it for yourself.`,'choice',48,a)
    if(value===null)break
    extra.chains[a].push(Number(value===C))
    history='The previous resident '+(value===C?'donated.':'kept the coin.')
   }
   if(extra.chains[a].length===3)arms[a]=extra.chains[a][2]
  }
 }else if(id===5){
  const strats=[]
  for(const m of order)strats[m]=await send(m,pay+` Set your strategy for repeated rounds in this order, first move, move after their ${C}, move after their ${D}.`,'strategy',64,m)
  extra.strats=strats
  if(!strats.includes(null)){
   ;[arms[0],arms[1],extra.short,extra.long]=[10,1,3,20].map(n=>tournament(strats,C,n))
  }
 }
 return {key:t.key,wave:t.wave,v,cell,arms,calls,extra,complete:arms.slice(0,2).every(Number.isFinite)}
}

const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
export function coverage(rows,expected){
 if(!expected.length||rows.length!==expected.length)throw Error('Missing rows')
 const byKey=new Map(expected.map(t=>[t.key,t]))
 const strata=new Map(),models=new Map()
 for(const r of rows){
  const t=byKey.get(r.key)
  if(!t||t.wave!==r.wave||t.cell!==r.cell||t.v!==r.v)throw Error('Invalid or duplicate row')
  byKey.delete(r.key)
  if(r.arms.length<2||r.arms.some(x=>x!==null&&!(Number.isFinite(x)&&x>=0&&x<=1))||r.complete!==r.arms.slice(0,2).every(Number.isFinite))throw Error('Invalid grade')
  const k=[r.wave,r.v,r.cell].join('/')
  if(!strata.has(k))strata.set(k,[])
  strata.get(k).push(r)
  for(const c of r.calls){
   const m=c.request.model
   if(!models.has(m))models.set(m,[])
   models.get(m).push(Number(c.parsed!==null&&!c.failed))
  }
 }
 const completeness=mean(rows.map(r=>+r.complete))
 const groups=Array.from({length:16},(_,i)=>rows.filter(r=>r.wave*8+r.v===i))
 const byVariant=groups.map(g=>mean(g.map(r=>+r.complete)))
 const byModel=panel.map(m=>mean(models.get(m)||[]))
 const failures=rows.some(r=>r.calls.some(c=>c.failed))
 const allCells=[...strata.values()].every(g=>g.some(r=>r.complete))
 const available=[0,1].map(a=>mean(rows.map(r=>Number(r.arms[a]!==null))))
 const imbalance=Math.abs(available[0]-available[1])
 const pass=allCells&&!failures&&completeness>=.98&&byVariant.every(x=>x>=.95)&&byModel.every(x=>x>=.98)&&imbalance<=.01+1e-12
 return {pass,completeness,byVariant,byModel,imbalance,failures,allCells,strata}
}
// Preserve the planned stratum weights. Drop neither partial pairs nor empty strata silently.
export function analyze(rows,expected,B=10000){
 if(!Number.isInteger(B)||B<10000)throw Error('Use 10,000 or more draws')
 if(expected.some(t=>!t.key.includes('/main/')))throw Error('Primary analysis is main only')
 const {strata,...quality}=coverage(rows,expected)
 if(!quality.allCells)return {quality,consistent:false,reason:'Empty comparison cell'}
 const random=rng(20261220),samples=[[],[],[]],variant=Array(8).fill(0)
 const cells=Array.from(strata.values(),group=>{
  const {wave,v}=group[0],x=group.filter(r=>r.complete).map(r=>r.arms[0]-r.arms[1])
  variant[v]+=mean(x)*8*group.length/rows.length
  return {x,wave,weight:group.length/rows.length}
 })
 const bounds=[0,1].map(z=>mean(rows.map(r=>(r.arms[0]??z)-(r.arms[1]??(1-z)))))
 const diff=mean(variant),sign=Math.sign(diff),agree=variant.filter(x=>x*sign>1e-12).length
 const waveDiff=[0,1].map(w=>cells.filter(c=>c.wave===w).reduce((s,c)=>s+2*c.weight*mean(c.x),0))
 for(let i=0;i<B;i++){
  const d=[0,0]
  for(const {x,wave,weight} of cells){
   let sum=0
   for(let j=0;j<x.length;j++)sum+=x[Math.floor(random()*x.length)]
   d[wave]+=weight*sum/x.length
  }
  samples[0].push(d[0]+d[1]);samples[1].push(2*d[0]);samples[2].push(2*d[1])
 }
 for(const s of samples)s.sort((a,b)=>a-b)
 const ci=(s,q)=>[s[Math.floor(q*B)],s[Math.ceil((1-q)*B)-1]]
 const ci95=ci(samples[0],.025),ci99=ci(samples[0],.005),wave95=samples.slice(1).map(s=>ci(s,.025))
 const varied=wave95.every(([lo,hi])=>lo<hi)
 const consistent=quality.pass&&varied&&agree>=7&&[ci99,...wave95,bounds].every(range=>range.every(x=>x*sign>1e-12))
 return {diff,ci95,ci99,waveDiff,wave95,variant,agree,bounds,quality,consistent}
}

// A secondary replication may use realized savings. Compute ONCE with outcomes hidden.
// No rollover from pilot or audit. No extensions of the primary analysis.
export function extensionCount(b,newMainSpend){
 if(!Number.isFinite(newMainSpend)||newMainSpend<0||newMainSpend>b.mainReserve)throw Error('Reconcile ledger')
 return Math.floor((b.room.main-nano(newMainSpend))/(b.block*b.perUnit))*b.block
}
export function pilotGate(b,rows){
 const expected=schedule(b.id,'pilot',b.pilot)
 const {strata,...q}=coverage(rows,expected)
 return {quality:q,eligible:b.affordable&&q.pass}
}
