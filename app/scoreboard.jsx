"use client"
import {useState} from 'react'
import {CircleHelp,ChevronDown,RotateCcw} from 'lucide-react'
import {amount,exact,scale,points,quality,starsFor} from './quality.js'

function CoinStack(){
 return <svg className="coinsArt" viewBox="0 0 64 62" fill="none" stroke="#26211b" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
 <ellipse cx="32" cy="55" rx="28" ry="4" fill="#513805" opacity=".12" stroke="none"/>
 {[0,1,2].map(n=><g key={n} transform={'translate(3 '+(38-n*9)+')'}>
 <g className="coinLayer" style={{'--n':n}}>
 <path d="M1 6v8a20 6 0 0 0 40 0V6" fill="#ee9c16"/><path d="M8 11v5m6-4v5m7-5v6" stroke="#ffe386"/>
 <ellipse cx="21" cy="6" rx="20" ry="6" fill="#ffdb58"/>
 </g></g>)}
 <g className="goldCoin"><circle cx="42" cy="34" r="18" fill="#f3a528"/>
 <circle cx="44" cy="32" r="18" fill="#ffd653"/>
 <circle cx="44" cy="32" r="13.8" stroke="#e99a19" strokeWidth="1.8"/>
 <path d="M49 26c-8-4-14 3-6 6 10 2 6 10-5 5m6-15v20"/>
 <path d="M32 25q2-4 6-5" stroke="white" strokeWidth="3"/></g>
 <path className="coinFlash" d="M18 2q0 8 8 8-8 0-8 8 0-8-8-8 8 0 8-8Z" fill="#fff3a5" strokeWidth="1.8"/>
 <path d="M50 4v6m-3-3h6" strokeWidth="2"/>
 </svg>
}
function Stars({value}){
 const path="M12 1.65 15.26 8.3 22.56 9.35 17.27 14.5 18.52 21.8 12 18.35 5.48 21.8 6.73 14.5 1.44 9.35 8.74 8.3Z"
 return <span className="starLine" aria-hidden="true">{Array.from({length:5},(_,i)=>{
 const f=Math.min(1,Math.max(0,value-i))
 return <svg viewBox="0 0 24 24" key={i} style={{'--n':i}}>
 <path d={path} fill="#e9e7e0"/>
 <path d={path} fill="#ffbf24" style={{clipPath:'inset(0 '+(100-100*f)+'% 0 0)'}}/>
 <path d={path} fill="none" stroke={f?'#8f5607':'#bebbb3'} strokeWidth="1.3" strokeLinejoin="round"/>
 </svg>
 })}</span>
}
function Gauge({score}){
 return <span className="numRing" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" strokeWidth="10">
 <circle cx="50" cy="50" r="44" stroke="#e2dbf9"/>
 <circle cx="50" cy="50" r="44" stroke="#6b4bc9" pathLength="100" strokeLinecap={score?'round':'butt'} strokeDasharray="100" strokeDashoffset={100-score} className="arcScore" transform="rotate(-90 50 50)"/>
 </svg><b>{score}</b></span>
}

export function Grade({data,inspect,compact=false,qualityOverride,scoreLabel="Audit score"}){
 const q=qualityOverride||quality(data)
 if(!q)return null
 if(compact)return <button className="starBadge" aria-label={'Rating '+q.stars+' out of 5. '+scoreLabel+' '+q.score+' out of 100. Open rating details'} onClick={()=>inspect('stars')}><Stars value={q.stars}/><b>{q.stars?.toFixed(1)??'—'}</b></button>
 return <div className="metrics" role="group" aria-label="Experiment results">
  <div className="scoreTicket">
   <button className="costKpi" onClick={()=>inspect('cost')} aria-label={'Total cost '+amount(q.cost)+'. View cost breakdown'}>
    <CoinStack/><span><span className="kpiLabel">Total cost</span><data value={q.cost}>{amount(q.cost)}</data></span>
   </button>
   <button className="auditKpi" onClick={()=>inspect('score')} aria-label={scoreLabel+' '+q.score+' out of 100. View audit'}>
    <Gauge score={q.score}/><span><span className="kpiLabel">{scoreLabel}</span><span className="kpiBase">out of 100</span></span>
   </button>
   <button className="starsKpi" onClick={()=>inspect('stars')} aria-label={'Rating '+q.stars+' out of 5. See how stars are calculated'}>
    <span className="kpiLabel">Rating <b>{q.stars?.toFixed(1)??'—'}<span>/5</span></b></span>
    <Stars value={q.stars}/>
   </button>
  </div>
 </div>
}

export function GradeGuide(){
 return <details className="gradeGuide">
  <summary><CircleHelp/>How scores and stars work<ChevronDown/></summary>
  <p>Tiny Labs scores the evidence on a 100-point scale. A well-run study can earn full marks even if it finds no difference.</p>
  <dl className="weightList">{scale.map(([name,max,text])=><div key={name}><dt><strong>{name}</strong><b>{max} pts</b></dt><dd>{text}</dd></div>)}</dl>
  <p>We add the points and round once. Four stars come from the audit score divided by 25. The final star equals the share of the $1 budget left over. We round the total to one decimal place.</p>
  <p>A completed run with no usable comparison receives zero points and zero stars. Unfinished runs stay unrated. This is a Tiny Labs rubric. It does not replace peer review.</p>
 </details>
}
const phases=[['pilot','Pilot','#e45a24','The pilot checks whether the models can follow the task within budget.'],['main','Main run','#6c51c8','This covers all main trials, including replies that could not be scored.'],['audit','Audit','#12866d','This covers the validation examples, blind review and final check of the write-up.']]
const percent=n=>(100*n).toFixed(1)+'%'
function Receipt({data,q,items=phases}){
 const [active,set]=useState(null)
 let start=0
 const parts=items.map(([id,label,color,description])=>{
  const cost=data.spent?.[id]??0,share=q.cost?cost/q.cost:0
  const part={id,label,color,description,cost,share,start}
  start+=share
  return part
 })
 const focus=parts.find(p=>p.id===active)
 if(q.cost==null)return <p>Cost data is unavailable for this run.</p>
 return <section className="receipt">
  <h3>Where the money went</h3>
  <p>Total OpenRouter cost for this experiment, including the pilot, rejected replies and grading.</p>
  <figure className="phaseFigure">
   <div className="costDonut">
    <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" strokeWidth="12">
     <circle cx="60" cy="60" r="51" stroke="#f1efeb"/>
     {parts.map(p=><circle key={p.id} cx="60" cy="60" r="51" pathLength="100" transform="rotate(-90 60 60)" stroke={p.color} opacity={focus&&focus.id!==p.id ? .32 : 1} strokeWidth={focus?.id===p.id?16:12} strokeDasharray={Math.max(0,100*p.share-.55)+' 100'} strokeDashoffset={-100*p.start} onPointerEnter={e=>{if(e.pointerType==='mouse')set(p.id)}} onClick={()=>set(p.id)} style={{pointerEvents:'visibleStroke',cursor:'pointer'}}/>)}
    </svg>
    <span><b>{focus?percent(focus.share):amount(q.cost)}</b>{focus?.label||'Total cost'}</span>
   </div>
   <figcaption>{parts.map(p=><button key={p.id} aria-pressed={p.id===active} onClick={()=>set(p.id)} onPointerEnter={e=>{if(e.pointerType==='mouse')set(p.id)}} style={{'--phase':p.color}}><span><i/>{p.label}</span><b>{amount(p.cost)}</b><span>{percent(p.share)}</span></button>)}</figcaption>
  </figure>
  <div className="phaseNote" aria-live="polite">{focus?<><span>{focus.description}</span><button aria-label="Show total" onClick={()=>set(null)}><RotateCcw/>Total</button></>:<span>Select a phase to explore its share of the cost.</span>}</div>
  <dl className="spendFacts">
   <div><dt>Recorded total</dt><dd>{exact(q.cost)}</dd></div>
   <div><dt>Share of $1 budget</dt><dd>{(q.cost*100).toFixed(4)}%</dd></div>
   <div><dt>Per usable trial</dt><dd>{q.usable?amount(q.cost/q.usable):'—'}</dd></div>
  </dl>
  {data.plan?.priorPilot&&<p className="detailNote">The pilot total includes {amount(data.plan.priorPilot.cost)} from the stopped pilot. {data.plan.priorPilot.reason}</p>}
  {data.extra?.estimates>0&&<p className="detailNote">{data.extra.estimates===1?'One entry uses a reserved estimate':data.extra.estimates+' entries use reserved estimates'} in place of a final bill.</p>}
  <p className="detailNote">Prices are in US dollars. {q.usable?'Per-trial cost divides all spending by the number of usable main trials.':'There were no usable trials to divide the cost across.'} When a bill is missing, Tiny Labs keeps the reserved estimate in the total.</p>
 </section>
}

function StarDetails({q}){
 const [demo,simulate]=useState(null)
 const cost=demo??q.cost
 const value=q.comparison?starsFor(q.score,cost):0
 const saved=Math.max(0,1-cost)
 if(q.cost==null)return <p>Rating unavailable until cost is recorded.</p>
 if(!q.comparison)return <p>This run had no usable comparison, so it earned zero stars.</p>
 return <section className="ratingMath">
  <div className="starSummary"><div><span>{demo===null?'Experiment rating':'What-if rating'}</span><strong aria-live="polite">{value.toFixed(1)}<small> / 5</small></strong></div><Stars value={value}/></div>
  <p>The audit accounts for four stars. Each 25¢ left in the $1 budget adds a quarter star.</p>
  <div className="contrib"><span>Audit · {q.score}/100</span><meter aria-label="Stars from audit" min="0" max="4" value={q.score/25}/><b>{(q.score/25).toFixed(2)} / 4</b></div>
  <div className="contrib savings"><span>Budget left</span><meter aria-label="Stars from budget left" min="0" max="1" value={saved}/><b>{saved.toFixed(4)} / 1</b></div>
  <div className="costSim">
   <label>Try a different cost <output>{demo==null?amount(cost):'$'+cost.toFixed(2)}</output>
    <input aria-label="Hypothetical experiment cost in dollars" type="range" min="0" max="1" step=".01" value={cost} onChange={e=>simulate(+e.target.value)}/>
   </label>
   <div className="spread"><span>$0</span><span>$1</span></div>
   <button className="outline" disabled={demo===null} onClick={()=>simulate(null)}><RotateCcw/>Restore actual cost</button>
  </div>
  <p className="detailNote">The slider keeps the audit score fixed. It changes only this preview and never starts a run.</p>
 </section>
}

export function ScoreDetails({q,data,initial,children,items,guide}){
 const [panel,set]=useState(initial||'score')
 return <div className="auditBody">
 <div role="group" className="scoreTabs" aria-label="Score details">{[['score','Audit',q.score+' / 100'],['cost','Cost',amount(q.cost)],['stars','Stars',(q.stars?.toFixed(1)??'—')+' / 5']].map(([id,label,value])=>
 <button key={id} onClick={()=>set(id)} aria-pressed={panel===id}>{label}<b>{value}</b></button>)}</div>
 <div key={panel} className="scorePage">
 {panel==='cost'?<Receipt data={data} q={q} items={items}/>:panel==='stars'?<StarDetails q={q}/>:<>
  <div className="auditBanner">
   <Gauge score={q.score}/><div><h3>{q.title}</h3><p>{q.reason}</p></div>
  </div>
  {children}
 </>}
 {guide??<GradeGuide/>}
 </div>
 </div>
}

