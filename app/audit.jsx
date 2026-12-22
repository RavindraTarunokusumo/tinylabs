"use client"
import {useState} from 'react'
import {ChevronDown, Check, CircleAlert, CircleHelp, Info, ShieldCheck, ScanSearch, ClipboardCheck, FileText, Clock3, CircleDashed} from 'lucide-react'
import {quality,scale,points} from './quality.js'
import {labels,pct,pp,flaws} from './protocol.js'

import {GradeGuide,ScoreDetails} from './scoreboard.jsx'
export {Grade,GradeGuide} from './scoreboard.jsx'
function AuditSection({label,summary,visual,state,children,q,i}){
 const Icon=state==='ok'?Check:state==='limit'?CircleAlert:state==='info'?Info:ScanSearch
 return <details className={'auditSection signal-'+state}>
   <summary><span className="auditIcon"><Icon/></span><span className="auditName"><strong>{label}</strong><span>{summary}</span></span>
   <span className="auditViz">{i!=null&&q.comparison?<><b>{points(q.parts[i])} <small>/ {scale[i][1]}</small></b><span className="scoreLine"><i style={{width:pct(q.parts[i]/scale[i][1])}}/></span></>:visual}</span><ChevronDown/></summary>
   <div className="auditInner">{children}</div>
 </details>
}
const flagged=flag=>flag==='Review'||flag==='Flagged'
function Checks({data}){
 const [chosen,set]=useState(Math.max(0,data.checks.findIndex(q=>flagged(q.flag))))
 const item=data.checks[chosen]
 if(!item)return <p>No writing checks recorded.</p>
 return <>
 <p>The grader reviewed the run summary against eight possible flaws. We tested each check with three known examples of that flaw and 23 other cases.</p>
 <div className="checker">{data.checks.map((q,i)=>{
   let I=flagged(q.flag)?CircleAlert:q.flag==='Clear'?Check:CircleDashed
   return <button key={i} aria-pressed={i===chosen} onClick={()=>set(i)} className={'checkChip '+q.flag}><I/>{labels[i]}</button>
 })}</div>
 <div className="checkPanel" key={chosen}>
   <div className="spread"><b>{labels[chosen]}</b><span className={item.flag}>{item.flag}</span></div>
   <p>{flaws[chosen]}</p>
   <div className="probability"><i style={{left:pct(item.score??0)}}/></div>
   <div className="spread"><span>Flaw signal</span><strong>{pct(item.score)}</strong></div>
   <div className="spread"><span>Known flaws caught</span><b>{item.hits} / 3</b></div>
   <div className="spread"><span>False alarms</span><b>{item.fp} / 23</b></div>
   <p>{item.pass?'This check passed validation.':'Advisory only. This check failed validation.'} {flagged(item.flag)?'Read the summary before drawing a conclusion.':''}</p>
 </div>
 <p>A check must catch all three examples with at most two false alarms. Signals from 30% to 70% need review. The signal comes from the model and can be unreliable.</p>
 <small>{data.plan?.judge?.id}</small></>
}
function BeforeAudit({data}){
 const count=data?.counts?.audit||0
 return <div className="auditBody">
 <div className="awaitAudit">
 <span><Clock3/></span><strong>{count?'Audit in progress':'Awaiting audit'}</strong>
 <p>{count?count+' of 28 steps recorded.':'The score appears after the main run and audit finish.'}</p>
 </div>
 <div className="auditPath">{[[ClipboardCheck,'Test the grader',26],[ScanSearch,'Blind review',27],[ShieldCheck,'Review the summary',28]].map(([Icon,name,end])=>
 <div key={name}><Icon/><b>{name}</b>{count>=end?<Check className="ok"/>:<CircleDashed/>}</div>)}</div>
 <GradeGuide/>
 </div>
}

export function AuditPanel({data,initial}){
 if(!data)return <div className="empty" role="status">Loading audit…</div>
 const q=quality(data)
 if(!q)return <BeforeAudit data={data}/>
 const {main:m,checks=[],plan}=data
 const lost=q.total-q.usable,missing=Math.max(0,lost-m.invalid-m.failed)
 return <ScoreDetails q={q} data={data} initial={initial}>
   <AuditSection q={q} i={0} label="Usable trials" summary={q.usable+' of '+q.total+' included'} state={q.ratio<.5?'limit':q.ratio<=.9?'warn':'ok'}
     visual={<div className="auditBar"><i style={{width:pct(q.ratio)}}/></div>}>
     <div className="trialKey"><div><b>{q.usable}</b>Usable</div><div><b>{m.invalid}</b>Invalid</div><div><b>{m.failed}</b>Failed</div>{missing>0&&<div><b>{missing}</b>Missing</div>}</div>
     <p>{lost?lost+' planned trials could not be scored. If certain prompts produce more invalid replies, the usable trials can give a skewed picture.':'Every planned trial contributed a score.'}</p>
     {data.id===5&&<p>Each model had to return exactly three letters. A single invalid strategy excluded that set from both game lengths.</p>}
   </AuditSection>
   <AuditSection q={q} i={1} label="Prompt coverage" summary={q.variants+' of 8 variants scored'} state={q.variants<8?'limit':'ok'}
     visual={<div className="miniBlocks">{m.variants.map((v,i)=><i key={i} className={v!=null?'filled':''}/>)}</div>}>
     <p>We tested four phrasings in two orders each. Each cell shows the difference between conditions in percentage points (pp).</p>
     <div className="variantGrid"><span>Wording</span><b>Order 1</b><b>Order 2</b>{Array.from({length:4},(_,i)=>
     <div key={i}><span>{i+1}</span>{m.variants.slice(i*2,i*2+2).map((v,j)=><span key={j} className={v==null?'unscored':'scored'}>{v==null?'Missing':pp(Math.abs(v)<1e-10?0:v)}</span>)}</div>)}</div>
   </AuditSection>
   <AuditSection q={q} i={2} label="Uncertainty" summary={q.interval?'95% interval available':'95% interval unavailable'} state={q.interval?'ok':'limit'}
     visual={<span className="stateTag">{q.interval?'Available':'Missing'}</span>}>
     <p>{q.interval?'The 95% interval runs from '+pp(m.ci[0])+' to '+pp(m.ci[1])+'. We resampled trials within each model and variant.':'The planned calculation needs a comparison for every prompt variant. Without it, we can describe the observed gap but cannot tell how stable it is.'}</p>
   </AuditSection>
   <AuditSection q={q} i={3} label="Study design" summary={q.families+' families · '+(data.id===1?'Preplanned':'Exploratory')} state={!q.safeguards?'warn':data.id===1?'ok':'info'}
      visual={<span className="stateTag">{!q.safeguards?'Review':data.id===1?'Planned':'Exploratory'}</span>}>
      <p>Ten points require a successful pilot, at least two model families, every planned trial logged, no failed trials and an unchanged protocol. Five more require the preplanned sample target.</p>
      <div className="spread ledger">Pilot decision<b>{data.verdict}</b></div>
      <div className="spread ledger">Budget<b>{data.cost<=1?'Within $1 cap':'Over $1 cap'}</b></div>
      {plan?.models?.map(m=><div key={m.id} className="ledger">{m.id}</div>)}
      <p>{data.id===1?'Mirror Match plans 408 choices per condition and requires at least 392 usable choices in each.':'This exploratory study uses a fixed trial count and has no statistical power target.'}</p>
   </AuditSection>
   <AuditSection q={q} i={4} label="Writing checks" summary={q.cleared+' of 8 validated and clear'} state={q.review||!q.audited||!q.calibrated?'warn':q.calibrated<8?'info':'ok'}
     visual={<div className="miniBlocks checks">{checks.map((c,i)=><i key={i} className={flagged(c.flag)?'alert':c.pass?'filled':''}/>)}</div>}>
      <p>Each validated check that clears the summary earns 1.25 points. This requires a complete review.</p>
      <Checks data={data}/>
   </AuditSection>
   <AuditSection label="Blind review" summary={data.review?'Automated reviewer notes':'No review recorded'} state={data.review?'info':'warn'} visual={<FileText/>}>
     <p>The reviewer saw the task, grading logic and sample traces. The review must be present for writing points. Its wording does not affect the score.</p>
     <p className="blindNotes">{data.review||'No review available.'}</p>
   </AuditSection>
 </ScoreDetails>
}
