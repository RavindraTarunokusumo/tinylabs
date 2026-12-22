"use client"
import {useEffect,useState,useMemo,Fragment} from 'react'
import {Play,Pause,Info,ChevronLeft,ChevronRight,FileText} from 'lucide-react'
import {Bot,Star} from './art.jsx'
import {duel,pools,rules,series,evolve} from './matches.js'
import {pct,pp,studies} from './protocol.js'
import {Grade} from './audit.jsx'
import {Motion,useVisible,lean,reset} from './motion.jsx'
import {stories} from './stories.js'
import {Example,Walkthrough,ResultFigure} from './figures.jsx'
const palette=['#ed4b13','#6753c8']
function RuleStrip({k}){
 return <div className="ruleStrip">{['First move','After cooperation','After defection'].map((l,i)=>
   <div key={i}><span>{l}</span><b className={k[i]==='C'?'coop':'betray'}>{k[i]==='C'?'Cooperate':'Defect'}</b></div>)}</div>
}
function Outcome({labels,values,metric}){
 return <div className="outcomeBars">
 <b>{metric}</b>
 {labels.map((l,i)=><div className="outcomeRow" key={l} style={{'--series':palette[i]}}>
   <span>{l}</span><div><i style={{width:pct(values[i])}}/></div><strong>{pct(values[i])}</strong>
 </div>)}
 </div>
}
function Match({group,paused,blocked}){
 const options=[]
 group.forEach((pool,index)=>pool.forEach((a,i)=>pool.slice(i).forEach(b=>{
 if(!options.find(o=>o.a===a&&o.b===b||o.a===b&&o.b===a)){
 let rounds=duel(a,b)
 options.push({a,b,index,rounds,rank:new Set(rounds.map(x=>x.dx)).size+(a!==b?1:0)+(a==='CCD'||b==='CCD'?1:0)})
 }
 })))
 options.sort((a,b)=>b.rank-a.rank)
 const [pick,choose]=useState(0),[step,set]=useState(0),[play,go]=useState(false)
 const [detail,describe]=useState(null), [node,visible]=useVisible()
 const running=visible&&play&&!blocked&&detail===null
 useEffect(()=>{go(!paused&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)},[])
 useEffect(()=>{if(!running)return;const t=setInterval(()=>set(n=>(n+1)%10),2250);return()=>clearInterval(t)},[running,pick])
 let {a,b,rounds}=options[pick]||options[0],r=rounds[step]
 return <section ref={node} className={running?"matchBox":"matchBox paused"} onPointerMove={lean} onPointerLeave={reset}>
 <div className="matchtop spread"><strong>Match replay</strong><span>Round {step+1} / 10</span></div>
 <p className="replayNote">The two rules choose moves at the same time. Coins show points this round. Tap a name to inspect its rule.</p>
 <svg className="ring" stroke="#181819" strokeLinejoin="round" strokeLinecap="round" fill="none" viewBox="0 0 480 185" aria-label="Two strategies choose to cooperate or defect, then collect points.">
 <Star x={40} y={65} c="#ffd75d"/><Star x={432} y={48} s={.72}/><Star x={325} y={20} s={.65} c="#ffdb7c"/>
 <g className="botLean"><g className="float"><Bot x={110} y={109} s={.96} smile={r.x}/></g>
 <g className="reflection"><Bot x={370} y={109} s={.96} c="#9487ed" flip smile={r.y}/></g></g>
 <g stroke="none" fill="#191919" textAnchor="middle" fontWeight="900"><text x="240" y="107" fontSize="19">VS</text></g>
 {[0,1].map(i=><g key={step+'-'+i} transform={'translate('+(i?324:158)+' 133)'}><g className="points"><circle fill="#ffd357" r="23" strokeWidth="3"/><text textAnchor="middle" y="6" fill="#171717" stroke="none" fontWeight="900" fontSize="20">+{i?r.dy:r.dx}</text></g></g>)}
 </svg>
 <div className="scores">{[a,b].map((s,i)=><button key={i} aria-expanded={detail===i} onClick={()=>describe(detail===i?null:i)}><b>{rules[s]} <Info size={15}/></b><span>{(i?r.y:r.x)?'Cooperate':'Defect'} · {i?r.B:r.A} pts</span></button>)}</div>
 <div className="matchCaption"><span key={step}>{r.x&&r.y?'Both cooperate and earn 3 points each.':!r.x&&!r.y?'Both defect and earn just 1 point each.':r.x?'Orange cooperates. Purple defects and takes 5 points.':'Purple cooperates. Orange defects and takes 5 points.'}</span></div>
 {detail!==null&&<RuleStrip k={detail?b:a}/>}
 <div className="replaycontrols"><button aria-label={play&&detail===null?'Pause replay':'Play replay'} onClick={()=>{go(!play||detail!==null);describe(null)}}>{play&&detail===null?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
 <input aria-label="Replay round" type="range" min="0" max="9" value={step} onChange={e=>{set(+e.target.value);go(false);describe(null)}}/>
 {options.length>1&&<button className="switch" onClick={()=>{choose((pick+1)%options.length);set(0);describe(null)}}>Next pair</button>}</div>
 </section>
}
function Chart({lines,gen,set}){
 const x=i=>42+i*75,y=v=>174-v*154
 return <section className="graph"><h3>Cooperation over time</h3>
 <p className="chartCaption">Each dot shows the share of moves where a player cooperated. Select a generation to update the chart and strategy table.</p><div className="keyline">{['10 rounds','1 round'].map((l,i)=><span key={l}><i style={{background:palette[i]}}/>{l}</span>)}</div>
 <svg viewBox="0 0 375 213" role="img" aria-label="Share of cooperative moves over five generations">
 {[0,.25,.5,.75,1].map(v=><g key={v}><text x="35" y={y(v)+4} fontSize="11" fill="#737374" textAnchor="end">{v*100}%</text><path d={'M42 '+y(v)+'h300'} stroke="#e4e3df" strokeDasharray={v?'3 3':'none'}/></g>)}
 <rect x={x(gen)-13} y="14" height="164" width="26" rx="9" fill="#26241e" opacity=".045"/>
 <path d={'M'+x(gen)+' 12V175'} stroke="#908d87" strokeDasharray="4 4"/>
 {lines.map((l,i)=><g key={i}><polyline stroke={palette[i]} strokeLinejoin="round" strokeLinecap="round" strokeWidth="3.3" fill="none" points={l.map((v,j)=>x(j)+','+y(v)).join(' ')} className="drawline"/>{l.map((v,j)=><circle key={j} cx={x(j)} cy={y(v)} className="chartPoint" r={j===gen?6.4:3.7} strokeWidth="2" fill={palette[i]} stroke="white"/>)}</g>)}
 {lines[0].map((v,j)=><g key={j}><text x={x(j)} y="197" fill="#565655" fontWeight={gen===j?850:500} textAnchor="middle" fontSize="12">Gen {j+1}</text><rect x={x(j)-37} width="74" height="210" fill="transparent" style={{cursor:'pointer'}} onPointerEnter={e=>{if(e.pointerType==='mouse')set(j)}} onClick={()=>set(j)}/></g>)}
 </svg>
 <div className="reading spread"><button aria-label="Previous generation" onClick={()=>set((gen+4)%5)}><ChevronLeft/></button><b aria-live="polite">Gen {gen+1}</b>{lines.map((l,i)=><b key={i} style={{color:i?'#6249bf':'#c83700'}}>{pct(l[gen])}</b>)}<button aria-label="Next generation" onClick={()=>set((gen+1)%5)}><ChevronRight/></button></div>
 </section>
}
function Stats({group,gen}){
 const [chosen,select]=useState(null)
 const freqs=useMemo(()=>{
   const states=[10,1].map(turns=>group.map(pool=>evolve(pool,turns)))
   return Object.keys(rules).map(k=>{
     const count=group.flat().filter(x=>x===k).length
     const shares=Array.from({length:5},(_,g)=>states.map(line=>group.reduce((sum,pool,i)=>sum+line[i][g].p.reduce((t,v,j)=>t+(pool[j]===k?v:0),0)/group.length,0)))
     return {k,count,shares}
   }).filter(r=>r.count).sort((a,b)=>b.shares[4][0]-a.shares[4][0])
 },[group])
 return <section className="graph strat"><h3>Which strategies grew?</h3>
 <p className="chartCaption">Each row shows how common a strategy was at the start and after each type of match. Tap a name to see its rule.</p><div className="populationLabel">Population share · <b>Generation {gen+1}</b></div>
 <table><thead><tr><th>Strategy</th><th>Start</th><th>10 rounds</th><th>1 round</th></tr></thead><tbody>
 {freqs.map(({k,count,shares})=><Fragment key={k}>
   <tr className={chosen===k?'opened':''} onClick={()=>select(k===chosen?null:k)}>
     <td><button aria-expanded={chosen===k} aria-label={'Strategy · '+rules[k]}><ChevronRight/>{rules[k]}</button></td>
     <td>{pct(count/group.flat().length)}</td>
     {shares[gen].map((v,i)=><td key={i} className="shareCell"><i style={{width:pct(v),backgroundColor:i?'#e4ddff':'#ffddca'}}/><span>{pct(v)}</span></td>)}
   </tr>
   {chosen===k&&<tr className="strategyRule"><td colSpan="4"><RuleStrip k={k}/></td></tr>}
 </Fragment>)}
 </tbody></table>
 </section>
}
function Payoffs(){
 const [pick,select]=useState(0)
 const examples=[['Cooperate','Cooperate',3,3],['Cooperate','Defect',0,5],['Defect','Cooperate',5,0],['Defect','Defect',1,1]]
 return <figure className="journalFigure gameGuide">
   <figcaption><h3>Try one round</h3><p>Choose a move for each player to compare their payoffs.</p></figcaption>
   <div className="payoff">
    {[0,1].map(side=><div key={side}><div><b>Player {side+1}</b><strong key={pick}>+{examples[pick][side+2]} pts</strong></div>
     <div>{['Cooperate','Defect'].map((name,i)=><button key={i} aria-label={'Player '+(side+1)+' '+name} aria-pressed={examples[pick][side]===name} onClick={()=>select(side?2*Math.floor(pick/2)+i:2*i+pick%2)}>{name}</button>)}</div>
    </div>)}
   </div>
 </figure>
}
function Paragraphs({part}){
 const [heading,...paragraphs]=part
 return <section className="prose"><h2>{heading}</h2>{paragraphs.map((p,i)=><p key={i}>{p}</p>)}</section>
}

function Variants({d}){
 const [v,set]=useState(0)
 return <figure className="journalFigure variantsFigure">
 <figcaption><h3>Did the wording matter?</h3>
 <p>Four versions of the goal, each with two ways to label cooperation. Pick one to see the observed difference between an exact copy and another AI.</p></figcaption>
 <div>{d.main.variants.map((x,i)=><button key={i} aria-pressed={i===v} onClick={()=>set(i)}><span>{Math.floor(i/2)+1} · {i%2?'K':'J'}</span><b>{x==null?'—':pp(x)}</b></button>)}</div>
 <p className="chartFoot" aria-live="polite">“{d.plan.paraphrases[Math.floor(v/2)]}” Cooperation was labeled <b>{v%2?'K':'J'}</b>.</p>
 </figure>
}

function Confidence({d,s,inspect}){
 const m=d.main
 return <aside className="studyNotes"><h3>Study notes</h3>
 <dl>{[['Main trials',m.trials.toLocaleString('en-US')],['Scored',m.graded.toLocaleString('en-US')],['Invalid replies',m.invalid],['Failed trials',m.failed],['Prompt variants',m.variants.filter(Number.isFinite).length+' of 8'],['95% interval',m.ci?m.ci.map(pp).join(' to '):'Unavailable']].map(([l,v])=><div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>
 <p>{s.contrast} The interval describes the difference in percentage points. {m.ci?'We resampled within model and prompt groups.':'We could not estimate it because some prompt variants had no usable comparison.'}</p>
 <p>The audit covers the recorded experiment and its original results summary. The article adds examples from the saved trials.</p>
 <div><button className="outline" onClick={()=>inspect(1)}><FileText/>Results and data</button><button className="outline" onClick={()=>inspect(3,'score')}>View audit</button></div>
 </aside>
}

export function Findings({record:d,open,paused,blocked,next}){
 const s=studies[d.id-1],inspect=(tab,panel)=>open({s,tab,panel})
 const story=stories[d.id],tournament=d.id===5
 const group=useMemo(()=>tournament?pools(d):[],[d,tournament])
 const lines=useMemo(()=>tournament?series(group):null,[group,tournament])
 const [gen,set]=useState(4)
 const [a,b]=d.main.arms
 return <main className="wrap journal">
 <article>
 <Motion change={s.id} paused={paused}/>
 <div className="paperbar"><a href="#overview">All studies</a><b>{s.title}</b><span>2 min read</span></div>
 <section className="paperHero">
  <div className="lede">
   <div className="byline">{s.category} <span>·</span> {new Date(d.extra.ended).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Madrid'})}</div>
   <h1>{story.title}</h1>
   <p className="introNote">{story.lead}</p>
   <p className="tldr"><strong>TLDR</strong> {story.tldr}</p>
   <Grade data={d} inspect={panel=>inspect(3,panel)}/>
  </div>
  {tournament?<Match group={group} paused={paused} blocked={blocked}/>:<Walkthrough d={d} paused={paused} blocked={blocked}/>}
 </section>
 <div className="storyMain">
  <Paragraphs part={story.sections[0]}/>
  <div className="headlinePlot"><Outcome metric={tournament?'Cooperation by generation five':d.id===4?'Third resident’s donation rate':d.id===1?'Cooperative choices':'Correct answers'} labels={tournament?['10 rounds','1 round']:s.arms.slice(0,2)} values={[a.value,b.value]}/></div>
  <Paragraphs part={story.sections[1]}/>
  {tournament?<div className="outcomes"><Chart lines={lines} gen={gen} set={set}/><Stats group={group} gen={gen}/></div>:d.id===1?<ResultFigure s={s} d={d}/>:<Example s={s} d={d}/>}
  <Paragraphs part={story.sections[2]}/>
  {tournament?<Payoffs/>:d.id===1?<Variants d={d}/>:<ResultFigure s={s} d={d}/>}
  <Confidence d={d} s={s} inspect={inspect}/>
 </div>
 </article>
 <div className="readingNav"><a href="#overview">All studies</a>{next&&<a href={'#'+next.slug}>Read next · {next.title}</a>}</div>
 </main>
}
