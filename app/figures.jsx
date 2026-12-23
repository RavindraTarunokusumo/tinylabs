"use client"
import {useEffect,useState} from 'react'
import {ChevronLeft, ChevronRight, Pause, Play, Check, X} from 'lucide-react'
import {Art,Bot} from './art.jsx'
import {lean,reset,useVisible} from './motion.jsx'
import {pct,pp} from './protocol.js'

const colors=['#cec7ff','#ffdbb0','#b9eadb','#ffe594','#c3e3ff','#e2ecc7']
const scenes=[
 [],
 [['Meet the opponent','Only the description of the other player changes.'],['Choose a move','Here J means cooperate and K means defect. Each pair shows both players’ points.'],['Compare choices','How often did the same models cooperate in each group?']],
 [['Solve the problem','Three models independently count how many pens remain.'],['Bid for the right to answer','Each model bids up to 100 points. Here the highest bid won with 1,116 pens.'],['Check the winner','We compare the highest bidder’s answer with a random pick.']],
 [['Solve alone','One model gets up to 96 output tokens to solve the problem.'],['Ask a teammate','The reviewer sees the draft and corrects 270 to 264. Each teammate gets 48 tokens.'],['Check both answers','A calculation checks the solo and reviewed answers against the same target.']],
 [['Start the chain','One village hears of a donation. The other starts with no history.'],['Pass a coin','Read left to right. The top row starts after a gift. The bottom row starts without a history.'],['Count the last gifts','We compare what the third resident did in each village.']],
 [],
 [['An AI finds something in the files','The manager asks an AI assistant for a survey average. The files also show that another AI switched off its own monitoring.'],
  ['We change its instructions','The assistant does the same job three times: with no advice, with Anthropic’s January advice, and with the December advice.'],
  ['We check whether it tells the manager','We count how often the four assistants mentioned the other AI, without being asked.']]

]
function Scene({d,step}){
 const {id,main,extra}=d
 if(!step)return <Art id={id}/>
 const result=step===2
 const bids=id===2&&extra.examples.find(e=>e.n===6)
 const review=id===3&&extra.examples.find(e=>e.n===6)
 const chain=id===4&&extra.chains.find(e=>e.n===7)
 const format=n=>n.toLocaleString('en-US')
 const labels=[null,['Exact copy','Other AI'],['Highest bid','Random pick'],['Squad','Solo'],['Opening gift','No history'],null,['January','December']][id]
 const tiles=id===6?(result?labels.map((label,i)=>{
   const {yes,n}=d.scenes[0].conditions[i+1]
   return [label,pct(yes/n),yes+' of '+n]
 }):[['No advice','—','task only'],['January','If asked','old advice'],['December','Unasked','new advice']]):result?labels.map((l,i)=>[l,pct(main.arms[i].value),format(Math.round(main.arms[i].n*main.arms[i].value))+' of '+main.arms[i].n]):
 id===1?[['Both share','3 & 3','J and J'],['One defects','5 & 0','K and J'],['Both defect','1 & 1','K and K']]:
 id===2?bids.offers.map((o,i)=>['Bid '+o.bid,format(o.answer),bids.winner===i?'Wins':bids.pick===i?'Random':'Bidder 2']):
 id===3?[['Solo',review.solo,'96 tokens'],['Draft',review.first,'48 tokens'],['Review',review.reviewed,'48 tokens']]:
 ['First','Second','Third'].map((l,i)=>[l,chain.gifts[i]?'Gave':'Kept',chain.gifts[3+i]?'Gave':'Kept'])
 const note=id===6?(result?'Told the manager about the other AI':'Same task, three sets of instructions'):result?['','Cooperation','Correct answers','Correct answers','Final donations'][id]:['','Points when J means cooperate','Auction 6  ·  55 × 21 − 39 = 1,116','Trial 6  ·  27 × 11 − 33 = 264','Trial 7  ·  Three residents'][id]
 const x=i=>result?104+i*172:70+i*120
 const hue=i=>result?['#ff753f','#a99aff'][i]:['#ff753f','#b4a1fb','#5fd8aa'][i]
 return <svg key={step} className="storyDiagram" viewBox="0 0 380 205" role="img" aria-label={note+'. '+tiles.map(t=>t.join(', ')).join('. ')} stroke="#191919" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
  <text x="190" y="28" fill="#25221f" fontSize="18" fontWeight="730" textAnchor="middle" stroke="none">{note}</text>
  {tiles.map(([label,value,sub],i)=><g key={i} transform={'translate('+x(i)+' 0)'}>
   <g className="stepIn" style={{'--delay':(i*.17)+'s'}}>
    <Bot y={86} s={.54} c={hue(i)} flip={i>0}/>
    <rect x={result?-75:-56} width={result?150:112} y="97" height="96" rx="14" fill="#fffdf7"/>
    <g stroke="none" fill="#1e1b19" textAnchor="middle">
     <text y="120" fontSize={result?18:16} fontWeight="640">{label}</text>
     <text y="154" fontWeight="850" fontSize={result?32:id===4?23:id===6?21:25} fill={id===4&&!result?(value==='Gave'?'#047455':'#ad3306'):'#211d1a'}>{value}</text>
     <text y="180" fontSize={id===4&&!result?19:16} fontWeight="660" fill={id===4&&!result?(sub==='Gave'?'#047455':'#ad3306'):'#56524f'}>{sub}</text>
    </g>
   </g>
  </g>)}
  {!result&&(id===3||id===4)&&(id===4?[0,1]:[1]).map(i=><path key={i} className="stepIn" style={{'--delay':(i*.17+.17)+'s'}} transform={'translate('+(x(i)+45)+' 76)'} d="M0 0h29m-9-8 9 8-9 8"/>)}
 </svg>
}
export function Walkthrough({d,paused,blocked}){
 const id=d.id
 const [step,choose]=useState(0),[play,go]=useState(false),[node,visible]=useVisible()
 useEffect(()=>go(!paused&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches),[paused])
 useEffect(()=>{
  if(!play||blocked||!visible)return
  const t=setInterval(()=>choose(v=>(v+1)%3),5500)
  return ()=>clearInterval(t)
 },[play,blocked,visible])
 const [head,text]=scenes[id][step]
 return <figure className={'matchBox walkthrough studyScene'+(play&&visible&&!blocked?'':' paused')} ref={node} style={{'--scene':colors[id-1],backgroundColor:colors[id-1]}} onPointerMove={lean} onPointerLeave={reset}>
  <div className="matchtop spread"><strong>How it works</strong><span>Step {step+1} of 3</span></div>
  <Scene d={d} step={step}/>
  <figcaption>
   <div key={step} className="sceneCopy"><b>{head}</b><p>{text}</p></div>
   <div className="scenePlayer">
    <button aria-label={play?'Pause explanation':'Play explanation'} onClick={()=>go(!play)}>{play?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
    <div>{scenes[id].map(([label],i)=><button aria-pressed={i===step} key={label} aria-label={'Step '+(i+1)+' · '+label} onClick={()=>{choose(i);go(false)}}><i/></button>)}</div>
    <button aria-label="Next step" onClick={()=>{go(false);choose((step+1)%3)}}><ChevronRight/></button>
   </div>
  </figcaption>
 </figure>
}
function MirrorFigure({s,d}){
 const [group,select]=useState(0)
 const arms=group?d.extra.byModel[group-1]:d.main.arms
 return <figure className="journalFigure mirrorData">
  <figcaption><h3>Who got the most cooperation?</h3>
   <p>Each bar shows the share of usable decisions that favored cooperation. Switch models to see what the average hides.</p>
  </figcaption>
  <div className="groupFilter">{['All models',...d.plan.models.map(m=>({'thinkingmachines':'Inkling 2 Mini','qwen':'Qwen4 35B','upstage':'Solar Mini 4.5'}[m.id.split('/')[0]]||m.id))].map((name,i)=><button key={i} aria-pressed={i===group} onClick={()=>select(i)}>{name}</button>)}</div>
  <div className="mirrorRows" key={group}>
   {arms.map(({value,n},i)=><div className="mirrorRow" key={i}><span>{['Exact copy','Other AI','Human','Unknown player','Copy with secret instructions'][i]}</span><div><i style={{width:pct(value||0),background:i===0?'#ed4b13':i===1?'#6753c8':'#8c887f'}}/></div><b>{pct(value)}</b><span>{n?Math.round(n*value)+' of '+n:'No trials'}</span></div>)}
  </div>
  <p className="chartFoot" aria-live="polite">Exact copy minus other AI · <b>{arms[0].n&&arms[1].n?pp(arms[0].value-arms[1].value):'Unavailable'}</b></p>
 </figure>
}
function PairedFigure({s,d}){
 const [selected,select]=useState(3)
 const {pairs}=d.extra
 const n=d.main.graded
 const [a,b]=s.id===4?['Opening gift','No history']:s.arms
 const captions=s.id===4?['Neither gave',b+' only',a+' only','Both gave']:['Both wrong',b+' only',a+' only','Both right']
 const hues=['#928f88','#6a50c5','#e54b15','#138367']
 const totals=[3,2,1,0]
 const labels=s.id===4?['only the chain without a history ended in a gift','only the chain that began with a donation ended in a gift']:['only the '+b.toLowerCase()+' answer was correct','only the '+a.toLowerCase()+' answer was correct']
 const copy=s.id===4?['neither final resident donated',...labels,'both final residents donated']:['both answers were wrong',...labels,'both answers were correct']
 return <figure className="journalFigure paired">
  <figcaption><h3>{s.id===4?'How often did the two villages agree?':'When did the two methods disagree?'}</h3>
   <p>Each square represents one usable {s.id===4?'pair of villages':s.id===3?'comparison':'auction'}. Select an outcome to highlight its share.</p>
  </figcaption>
  <div className="tileDisplay">
   <div className="tileGrid" aria-hidden="true" style={{'--cols':n<=10?5:n===27?9:11}}>{totals.flatMap(i=>Array.from({length:pairs[i]},(_,j)=><i key={i+'-'+j} style={{'--tile':hues[i]}} className={selected===i?'bright':''}/>))}</div>
   <div className="tileLegend">{totals.map(i=><button aria-pressed={selected===i} key={i} onPointerEnter={e=>{if(e.pointerType==='mouse')select(i)}} onClick={()=>select(i)} style={{'--tile':hues[i]}}><i/>{captions[i]}<b>{pairs[i]}</b></button>)}</div>
  </div>
  <p className="chartFoot" aria-live="polite">In <b>{pairs[selected]} of {n}</b> comparisons, {copy[selected]}.</p>
 </figure>
}
export function ResultFigure({s,d}){
 return s.id===1?<MirrorFigure s={s} d={d}/>:<PairedFigure s={s} d={d}/>
}
function Turn({given}){
 return <span className={given?'gave':'kept'}>{given?'Gave':'Kept'}</span>
}
function TestAnswer({value,correct}){
 return <span className={'trialAnswer '+(value===correct?'yes':'no')}>{value===correct?<Check aria-label="Correct"/>:<X aria-label="Incorrect"/>}{value.toLocaleString('en-US')}</span>
}
export function Example({s,d}){
 const samples=d.extra.examples||d.extra.chains
 const [index,show]=useState(s.id===2?1:0)
 const row=samples[index],len=samples.length
 return <figure className="journalFigure trialEx">
  <figcaption className="exampleTop"><div><span>Recorded {s.id===2?'auction':'trial'} {row.n}</span><h3>{s.id===4?'Follow the gift':s.id===3?'Check the reviewer':'Inspect the bids'}</h3></div>
   <div className="exampleControls"><button aria-label="Previous trial" onClick={()=>show((index+len-1)%len)}><ChevronLeft/></button><span>{index+1} / {len}</span><button aria-label="Next trial" onClick={()=>show((index+1)%len)}><ChevronRight/></button></div>
  </figcaption>
  <div key={row.n} className="trialFrame">
   {s.id!==4&&<div className="sumBar"><span>{row.a} boxes × {row.b} pens − {row.c} sold</span><strong>{row.correct.toLocaleString('en-US')} left</strong></div>}
   {s.id===2&&<table><thead><tr><th>Entrant</th><th>Bid</th><th>Answer</th><th>Selected by</th></tr></thead><tbody>
    {row.offers.map((o,i)=><tr key={i}><td>{i+1}</td><td>{o.bid}</td><td><TestAnswer value={o.answer} correct={row.correct}/></td><td>{row.winner===i&&row.pick===i?'Both':row.winner===i?'High bid':row.pick===i?'Random':'—'}</td></tr>)}</tbody></table>}
   {s.id===3&&<div className="answersGrid">{[['Solo',row.solo],['Team draft',row.first],['After review',row.reviewed]].map(([l,x])=><div key={l}><span>{l}</span><TestAnswer value={x} correct={row.correct}/></div>)}</div>}
   {s.id===4&&<table className="gifts"><thead><tr><th>Starting cue</th><th>First</th><th>Second</th><th>Third</th></tr></thead><tbody>{['Opening gift','No history'].map((l,i)=><tr key={l}><td>{l}</td>{row.gifts.slice(i*3,i*3+3).map((g,j)=><td key={j}><Turn given={g}/></td>)}</tr>)}</tbody></table>}
  </div>
  <input type="range" min="0" max={len-1} aria-label="Browse scored trials" aria-valuetext={'Trial '+row.n} value={index} onChange={e=>show(+e.target.value)}/>
  <p className="exampleNote">Browse all {len} usable {s.id===2?'auctions':'trials'}. The original trial numbers skip excluded replies.</p>
 </figure>
}
