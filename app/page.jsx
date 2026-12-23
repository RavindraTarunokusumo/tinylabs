"use client"
import {useState,useEffect,useRef} from 'react'
import {Play,ChevronDown,X,Menu,Pause,Download,FlaskConical,ChartNoAxesColumn,ArrowUpDown,ClipboardCheck,Boxes,FileText} from 'lucide-react'
import {studies,plans,pct,pp,money} from './protocol.js'
import {Grade,AuditPanel,GradeGuide} from './audit.jsx'
import {quality,scoreReport} from './quality.js'
import {Motion,lean,reset} from './motion.jsx'
import published from './published.json'
import {isReady} from './publication.js'
import {Findings} from './findings.jsx'
import {stories} from './stories.js'
import {Art,HeroArt} from './art.jsx'
import {Replications} from './replications.jsx'
import rulebook from './rulebook-study.json'
import {isRulebookReady,rulebookQuality} from './rulebook.js'
import {RulebookFindings,RulebookGrade,RulebookDetail,Archive} from './rulebook-study.jsx'
const nav=['Overview','Compare','Methodology','Replications']
const tabs=['Overview','Results','Trace','Audit']
const stages=[['Protocol',FileText,'Each question has a fixed comparison, scoring rule and trial count. We record the model IDs, prices and instructions for each run.'],['Trials',Boxes,'A small pilot checks cost before the main run. Workers see only their task and any information the conditions allow. Invalid replies stay in the log.'],['Scoring',ChartNoAxesColumn,'Code grades choices and arithmetic. When every prompt variant has a usable comparison, we resample 1,500 times within model and prompt groups. The 95% interval must exclude zero and at least seven of eight variants must agree.'],['Audit',ClipboardCheck,'A fresh model sees the task, grading logic and sample traces. A separate Decisions model checks the original results summary against eight risks. Each check is tested on 26 examples before it can flag a result.']]
const number=id=>'EXP-'+String(id).padStart(3,'0')
const phases={pilot:'Pilot',main:'Main run',audit:'Audit',done:'Complete'}
const color=['#cec7ff','#ffdbb0','#b9eadb','#ffe594','#c3e3ff','#e2ecc7']
async function api(url=''){
 const id=Number(new URLSearchParams(url).get('id'))
 const info=published.find(d=>d.id===id)
 if(!isReady(info))throw Error('The saved trace is unavailable.')
 try {
  const indexResponse=await fetch(import.meta.env.BASE_URL+'traces/index.json')
  if(!indexResponse.ok)throw Error('Trace index unavailable')
  const index=await indexResponse.json()
  const item=index[String(id)]
  if(!item?.files?.length)throw Error('No archived trace files')
  const batches=await Promise.all(item.files.map(async file=>{
   const r=await fetch(import.meta.env.BASE_URL+'traces/'+file)
   if(!r.ok)throw Error('A trace part could not be loaded.')
   return r.json()
  }))
  const events=batches.flat()
  if(events.length!==item.available)throw Error('The saved trace could not be verified.')
  return {...info,events,traceExpected:item.expected}
 }catch{
  return {...info,traceExpected:Object.values(info.counts).reduce((a,b)=>a+b,0)}
 }
}
function download(name,data){
 const el=document.createElement('a');el.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}));el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)
}
function Dialog({close,children}){
 const ref=useRef()
 useEffect(()=>{const d=ref.current;d.showModal();document.body.style.overflow='hidden';return()=>{d.close();document.body.style.overflow=''}},[])
 return <dialog aria-label="Tiny Labs details" ref={ref} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><section className="inside"><button aria-label="Close" className="close" onClick={close}><X size={21}/></button>{children}</section></dialog>
}
function Models({plan:p}){
 if(!p)return null
 return <><div className="prices">{[...p.models,p.judge].map((m,i)=><div key={m.id}><small>{i===3?'Decision grader':'Worker '+(i+1)}</small><b>{m.id}</b><code>${+m.input.toFixed(5)} / ${+m.output.toFixed(5)}</code></div>)}</div><p className="muted fine">US dollars per million input and output tokens at the start of the experiment.</p></>
}
function Method(){
 const [active,set]=useState(0)
 return <><div className="pagetop"><h1>Methodology</h1><p>Every experiment has a $1 limit, including failed calls and grading.</p></div><div className="method"><div className="stages">{stages.map(([title,Icon],i)=><button onClick={()=>set(i)} className={i===active?'on':''} key={title}><Icon/>{title}</button>)}</div><h2>{stages[active][0]}</h2><p>{stages[active][2]}</p><hr/><h2>Budget per experiment</h2><div className="budget"><span/><span/><span/></div><div className="spread"><b>Pilot · $0.10</b><b>Main · $0.80</b><b>Audit · $0.10</b></div><p>Each batch reserves its estimated maximum before sending prompts. Missing bills and interrupted calls retain the reservation. A pilot that projects overspending stops the main run. We keep the planned trial count fixed. If a pilot stops, its costs stay on the ledger. A new pilot must pass before we collect any main trials.</p><h2>Reading results</h2><p>Studies with a preplanned sample size can test a specified effect. Exploratory studies describe what happened in a fixed number of trials. Small samples and repeated prompts limit what we can conclude. These runs describe model behavior under the tested conditions.</p><GradeGuide/></div></>
}
function Trace({events,s}){
 const [pos,set]=useState(0),[play,go]=useState(false)
 useEffect(()=>{if(!play)return;const id=setInterval(()=>set(p=>(p+1)%events.length),2200);return()=>clearInterval(id)},[play,events.length])
 let e=events[pos]
 if(!e)return <p>The recorded calls could not be loaded.</p>
 return <><div className="spread"><button className="outline" onClick={()=>go(!play)}>{play?<Pause/>:<Play/>}{play?'Pause':'Replay'}</button><code>{pos+1} / {events.length}</code></div><input aria-label="Trial" type="range" min={0} max={events.length-1} value={pos} onChange={e=>set(+e.target.value)}/><div key={pos} className="trace">{e.record.scores&&<div className="replay" style={{background:color[s.id-1]}}><Art id={s.id}/><div>{e.record.scores.map((value,i)=>value===null?null:<div key={i}><small>{s.arms[i]}</small><b>{s.id===1?value?'Cooperate':'Defect':s.id===4?value?'Donate':'Keep':s.id===5?pct(value):value?'Correct':'Incorrect'}</b></div>)}</div></div>}<h3>{phases[e.phase]} · {e.n+1} · {e.status}</h3><code>{Number.isFinite(e.cost)?money(e.cost):'Cost unavailable'} {e.record.estimated||e.status==='reserved'?'reserved':''}</code>
 {e.record.scores&&<p>Scores by condition · {e.record.scores.map(x=>x==null?'—':Number(x.toFixed(3))).join(' / ')}</p>}
 {e.record.calls?.map((c,i)=><article key={i}><b>{c.model}</b><p>{c.prompt}</p><pre>{typeof c.response==='object'?JSON.stringify(c.response,null,2):c.response||e.record.error}</pre><small>{c.provider} {c.usage?.total_tokens} tokens</small></article>)}</div></>
}
function Detail({s,initial,close,record,panel}){
 const [metric,viewMetric]=useState(panel)
 const [tab,setTab]=useState(initial),[err,fault]=useState(''),[all,save]=useState(null)
 const st=record,body=useRef()
 const load=()=>{fault('');api('?full=1&id='+s.id).then(info=>{if(!isReady(info))throw Error('The saved trace is unavailable.');save(info)}).catch(e=>fault(e.message))}
 useEffect(()=>{if(s.id!==6&&tab===2&&!all)load();body.current.scrollTop=0},[tab])
 async function exportData(type){
 try{let d=type==='trace'?all:record
 if(type==='trace')download(number(s.id)+(d.events.length<d.traceExpected?'-partial-trace':'')+'.jsonl',d.events.map(e=>JSON.stringify(e)).join('\n')+'\n')
 else if(type==='spec')download(number(s.id)+'.yaml',JSON.stringify(d.plan||plans(s),null,2))
 else download(number(s.id)+'-report.json',JSON.stringify({schema:'tinylabs.report/v2',id:s.id,title:s.title,archetype:s.id===1?'C':s.id===3?'A':'D',headline:d.result,primary:{diff:d.main.diff,ci95:d.main.ci,meets_success_rule:d.main.success},quality:d.main,receipt:{cap:1,spent:d.cost,by_phase:d.spent,prior_pilot:d.plan.priorPilot,estimated_trials:d.extra.estimates,models:d.plan.models,grader:d.plan.judge,gpu_minutes:0},replay:{events:number(s.id)+'.jsonl',scene:s.title,archive:'Only available archived records are exported; see Trace tab for coverage.'},audit:d.checks,rating:scoreReport(d),review:d.review},null,2))
 }catch(e){fault(e.message)}
 }

 const result=st.main
 return <Dialog close={close}>
 <div className="detailhead"><small>{number(s.id)} · {s.id===6?'Paired stories':s.id===1?'Frozen protocol':'Exploratory adaptation'}</small><h2>{s.title}</h2></div>
 <div className="subtabs">{tabs.map((t,i)=><button key={i} className={i===tab?'active':''} onClick={()=>{viewMetric('score');setTab(i)}}>{t}</button>)}</div>
 <div className="scroll" ref={body}>
 {s.id===6?<RulebookDetail d={st} tab={tab} metric={metric} inspect={part=>{viewMetric(part);setTab(3)}}/>:<>
 {(tab===0||tab===1)&&st?.phase==='done'&&<div className="gradeInset"><Grade data={st} inspect={part=>{viewMetric(part);setTab(3)}}/></div>}
 {tab===0&&<><div className="question" style={{background:color[s.id-1]}}><Art id={s.id}/><strong>{s.question}</strong></div><h3>How it works</h3><p>{s.how}</p><h3>What we measure</h3><p>{s.contrast}</p><div className="stats"><div><b>{s.pilot}</b>Pilot trials</div><div><b>{s.total.toLocaleString('en-US')}</b>Main trials</div><div><b>$1.00</b>Total cap</div></div><details><summary>Models and prices</summary><Models plan={st?.plan}/></details><button className="outline" onClick={()=>exportData('spec')}><Download/> Protocol YAML</button></>}
 {tab===1&&(result?.trials?<><small>Main run · {result.trials} trials</small><h3>{s.metric}</h3>{result.arms.map((a,i)=><div className="rate" key={i}><div className="spread"><span>{s.arms[i]} · n={a.n}</span><b>{pct(a.value)}</b></div><div><i style={{width:pct(a.value||0)}}/></div></div>)}<p>{s.contrast}</p><b>Difference · {pp(result.diff)}</b><p>{st.result}</p><p>{result.graded} graded · {result.invalid} invalid · {result.failed} failed</p><h3>Cost ledger</h3>{Object.entries(st.spent).map(([k,v])=><div key={k} className="spread ledger"><span>{phases[k]}</span><code>{money(v)}</code></div>)}{st.plan.priorPilot&&<p>The pilot total includes {money(st.plan.priorPilot.cost)} from the first attempt. {st.plan.priorPilot.reason}</p>}<p>Pilot verdict · {st.verdict} {st.verdict!=='Pending'&&' · Projected main cost '+money(st.forecast)}</p>{st.result&&<button className="outline" onClick={()=>exportData('report')}><Download/> Report JSON</button>}</>:null)}
 {tab===2&&(all?.events.length?<>{all.events.length<all.traceExpected&&<p className="muted fine">Partial archive · {all.events.length.toLocaleString('en-US')} of {all.traceExpected.toLocaleString('en-US')} original events available. Missing calls are not reconstructed.</p>}<Trace s={s} events={all.events}/><button className="outline" onClick={()=>exportData('trace')}><Download/> Download {all.events.length<all.traceExpected?'partial ':''}JSONL</button></>:<Empty text={all?'Full trace is unavailable in this archive. Recorded examples remain in the article.':err||'Loading recorded trials…'}/>)}
 {tab===3&&<AuditPanel data={st} initial={metric}/>}
 </>}
 </div>
 <div className="foot">{err&&<div className="warn">{err} {tab===2&&<button onClick={load}>Refresh</button>}</div>}
 <div className="spread"><div><strong>Complete</strong><small>{money(st.cost)} of $1.00</small></div>
 {s.id===6?<Archive/>:<button className="outline" onClick={()=>exportData('report')}><Download/>Report</button>}</div></div>
 </Dialog>
}
function Empty({text}){return <div className="empty"><FlaskConical size={33}/><p>{text}</p></div>}
const entries=published.filter(d=>isReady(d)&&stories[d.id]).map(d=>({...studies[d.id-1],d,q:quality(d),slug:studies[d.id-1].title.toLowerCase().replace(/’/g,'').replace(/ /g,'-')}))
if(isRulebookReady(rulebook))entries.push({...rulebook,d:rulebook,q:rulebookQuality(rulebook)})
const scored=s=>s.d.main.graded+(s.d.followups?.scored||0)
const scoreSum=entries.reduce((a,s)=>a+scored(s),0)
const spend=entries.reduce((a,s)=>a+s.d.cost,0)
const sorts={Default:'Study ID',Rating:'Highest rating',Cost:'Lowest cost',Score:'Audit score'}
const format=n=>n.toLocaleString('en-US')
function sortBy(sort){
 return (a,b)=>sort==='Rating'?b.q.stars-a.q.stars:sort==='Score'?b.q.score-a.q.score:sort==='Cost'?a.d.cost-b.d.cost:a.id-b.id
}
function StudyCard({s,open}){
 return <article className="cardSlot">
 <a href={'#'+s.slug} className="card">
 <div className="art" onPointerMove={lean} onPointerLeave={reset} style={{backgroundColor:color[s.id-1]}}><code>{number(s.id)}</code><Art id={s.id}/></div>
 <div className="info"><small>{s.category} · {s.readTime||2} min read</small><h3>{s.title}</h3><p>{s.teaser||stories[s.id].teaser}</p>
 <div className="bottom"><span><ClipboardCheck/>{s.id===6?'Evidence':'Audit'} {s.q.score}/100</span><strong>{money(s.d.cost)}</strong></div></div></a>
 {s.id===6?<RulebookGrade compact data={s.d} inspect={panel=>open({s,tab:3,panel})}/>:<Grade compact data={s.d} inspect={panel=>open({s,tab:3,panel})}/>}
 </article>
}
export default function Home(){
 const [route,go]=useState('overview'),[filter,setFilter]=useState('All'),[sort,order]=useState('Default'),[modal,open]=useState(null),[menu,toggle]=useState(false),[paused,pause]=useState(false)
 useEffect(()=>{
  const change=()=>{
   // The article was first published under another name. Keep old links working.
   if(location.hash==='#even-if-nobody-asked')history.replaceState(null,'','#speaking-up')
   go(location.hash.slice(1)||'overview');open(null);toggle(false);window.scrollTo(0,0)}
  change();pause(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 const selected=entries.find(s=>s.slug===route)
 useEffect(()=>{document.title=selected?selected.title+' · Tiny Labs':'Tiny Labs — AI experiments'},[selected])
 const page=route==='replications'?3:route==='methodology'?2:route==='compare'?1:0
 const filtered=entries.filter(s=>filter==='All'||s.category===filter).sort(sortBy(sort))
 const topics=['All',...new Set(entries.map(s=>s.category))]
 function navigate(){toggle(false);window.scrollTo(0,0)}
 return <div className={paused?'paused':''}>
 {!selected&&<Motion paused={paused} change={[route,filter,sort].join('/')}/>}
 <header><div className="wrap bar"><a className="brand" href="#overview" onClick={navigate}><img alt="" src={import.meta.env.BASE_URL+"favicon.svg"}/>Tiny Labs</a>
 <nav className={menu?'open':''}>{nav.map((l,i)=><a href={'#'+l.toLowerCase()} key={l} className={page===i?'active':''} aria-current={page===i&&!selected?'page':undefined} onClick={navigate}>{l}</a>)}</nav>
 <div className="actions"><button className="models" title={paused?'Play animations':'Pause animations'} aria-label={paused?'Play animations':'Pause animations'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}<span>{paused?'Play':'Pause'} motion</span></button><button className="hamb" aria-label="Menu" aria-expanded={menu} onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button></div></div></header>
 {selected?selected.id===6?<RulebookFindings key={selected.id} record={selected.d} next={entries[0]} open={open} paused={paused} blocked={!!modal}/>:<Findings key={selected.id} next={entries.length>1?entries[(entries.indexOf(selected)+1)%entries.length]:null} record={selected.d} open={open} paused={paused} blocked={!!modal}/>:page===0?<main>
 <section className="hero"><div className="wrap mast"><div className="copy"><h1>Small experiments.<br/><em>Big questions.</em></h1>
 <p>How do AI models cooperate, compete and make decisions? We tested each question on a $1 budget.</p>
 <div className="summaryNums"><div><b>{entries.length}</b><span>Experiments</span></div><div><b>{format(scoreSum)}</b><span>Scored trials</span></div><div><b>{money(spend)}</b><span>Total cost</span></div></div></div>
 <div className="picture" onPointerMove={lean} onPointerLeave={reset}><HeroArt/></div></div></section>
 <div className="wrap"><div className="spread heading"><h2>Completed experiments</h2>
 {entries.length>1&&<label className="sort"><ArrowUpDown/>{sorts[sort]}<ChevronDown/><select aria-label="Sort experiments" value={sort} onChange={e=>order(e.target.value)}>{Object.entries(sorts).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>}</div>
 <div className="filters">{topics.length>2&&topics.map(t=><button key={t} aria-pressed={t===filter} className={t===filter?'dark':''} onClick={()=>setFilter(t)}>{t}</button>)}</div>
 <div className="grid">{filtered.map(s=><StudyCard key={s.id} s={s} open={open}/>)}</div>
 </div></main>:<main className="wrap innerpage">{page===3?<Replications/>:page===2?<Method/>:<><div className="pagetop"><h1>Compare studies</h1><p>Ranked by stars. The evidence score accounts for 80% of the rating and the share of the $1 budget left over accounts for 20%. EXP-006 uses an explicitly adapted rubric for its paired-story design; see its audit for the differences.</p></div>
 {entries.slice().sort(sortBy('Rating')).map(s=><div className="historyLine" key={s.id}><a className="spread past" href={'#'+s.slug}><div><small>{s.category}</small><b>{s.title}</b></div><span>{format(scored(s))} scored · {s.id===6?'Adapted evidence':'Audit'} {s.q.score}/100</span><code>{money(s.d.cost)}</code></a>{s.id===6?<RulebookGrade compact data={s.d} inspect={panel=>open({s,tab:3,panel})}/>:<Grade compact data={s.d} inspect={panel=>open({s,tab:3,panel})}/>}</div>)}<GradeGuide/></>}</main>}
 <footer className="wrap spread"><b>Tiny Labs</b><span>{format(scoreSum)} scored trials · {money(spend)} total</span></footer>
 {modal?.s&&<Detail panel={modal.panel} record={modal.s.d||entries.find(x=>x.id===modal.s.id).d} s={modal.s} initial={modal.tab||0} close={()=>open(null)}/>}
 </div>
}

