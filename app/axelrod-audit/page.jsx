"use client"
import {useEffect,useState,useRef} from 'react'
import {starsFor} from '../quality.js'
const pct=n=>Number.isFinite(n)?(100*n).toFixed(2)+'%':'Unavailable'
const pp=n=>Number.isFinite(n)?(100*n).toFixed(2)+' pp':'Unavailable'
const usd=n=>'$'+n.toFixed(7)
const items=['Task scope','Model scope','Mechanism','Uncertainty','Null finding','Limitations','Selected examples','Human inference']
function assessment(checks){
 if(!checks)return []
 return checks[1].map((c,k)=>{
  const j=checks[0][k]
  return !c.pass?'Advisory':c.p>=.30||j.p>=.30?'Review':'Clear'
 })
}
function Diagnosis({data,pilot}){
 if(!data)return null
 const {groups,rejected}=data
 const missed=groups.filter(g=>!g.pass)
 return <>
 <h3>Why the pilot stopped</h3>
 <p>The share of usable pools rose by <strong>{pp(pilot.graded/pilot.n-10/32)}</strong> compared with the first study. The pilot cleared the overall 98% requirement. {16-missed.length} of 16 wording and label combinations cleared the separate 95% requirement.</p>
 {missed.map(g=><p key={g.wave+g.variant}>In wave {g.wave}, “{g.wording}” with {g.cooperate} for cooperation produced <strong>{g.good} of {g.n}</strong> usable pools ({pct(g.good/g.n)}). It needed {g.minimum}. Swapping the labels gave {groups.find(x=>x.wave===g.wave&&x.wording===g.wording&&x.cooperate!==g.cooperate)?.good} of {g.n}.</p>)}
 <p>Each pool needs one valid strategy from each model. Inkling 2 Mini, Qwen4 and Solar Mini returned {pilot.quality.byModel.map(pct).join(', ')} valid strategies respectively. These rates measure data quality. The original cooperation estimate remains unconfirmed and the rating stays at 35/100 · 2.4/5.</p>
 <details><summary>All 16 wording and label combinations</summary>
 <table><thead><tr><th>Wave and wording</th><th>Cooperate</th><th>Usable</th></tr></thead><tbody>
 {groups.map(g=><tr key={g.wave+g.variant}><th>{g.wave} · {g.wording}</th><td>{g.cooperate}</td><td>{g.good}/{g.n}{g.pass?'':' · Below 95%'}</td></tr>)}
 </tbody></table></details>
 <details><summary>Inspect {rejected.length} rejected replies</summary>
 <p>Original output as recorded, with a limit of 64 tokens per response. No rejected reply was resubmitted or rescored.</p>
 {rejected.map(r=><p key={r.key+r.model}><strong>{r.wave}{r.variant} · {r.model.split('/')[1]} · {r.tokens} tokens</strong><br/><code style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(r.reply)}</code></p>)}
 </details></>
}
export default function Report(){
 const [info,set]=useState(null),[auto,mode]=useState(false),running=useRef(false)
 async function read(){try{set(await(await fetch('/api/axelrod-audit',{cache:'no-store'})).json())}catch{set({error:'Read interrupted. Reload to reconcile.'})}}
 useEffect(()=>{read();return ()=>{running.current=false}},[])
 async function start(){
  if(running.current)return
  running.current=true;mode(true)
  try{while(running.current){
   const audit=await(await fetch('/api/axelrod-audit',{method:'POST',headers:{'x-axelrod-v2':'audit'}})).json()
   if(audit.error||audit.waiting||audit.n===644)break
   set(old=>({...old,audit}))
  }}finally{running.current=false;mode(false);await read()}
 }
 const {stats,s,audit,post}=info||{},p=stats?.pilot,m=stats?.main,a=m?.analysis,ext=stats?.extension
 const finished=audit?.checks&&audit.reviews?.length===2,flags=assessment(audit?.checks)
 const cost=(s?.paid||0)+(s?.prior||0)+(audit?.cost||0)/1e9
 const score=m&&finished&&a?.ci95&&m.quality.pass?Math.round(40*m.graded/m.n+20+15+10+10*flags.filter(f=>f==='Clear').length/8):null
 return <main className="wrap innerpage rep" style={{paddingBottom:80}}>
 <div className="pagetop"><a href="/#replications">Tiny Labs · Replications</a><h1>Axelrod’s Tournament</h1><a href="/axelrod-repeat"><u>Open revised pilot and current spending</u></a><p>{!info?'Replaying recorded strategy pools…':info.error||s?.stop||(finished?'Audit collected · Review the findings':'Independent audit')}</p></div>
 {p&&<>
 <h2>{m?'Main comparison':'Pilot diagnostic'}</h2>
 <div className="rpNumbers" style={{background:'#c3e3ff'}}><div><b>31.25%</b>Original usable</div><div><b>{pct(p.graded/p.n)}</b>Pilot usable</div><div><b>{m?pct(m.graded/m.n):'Blocked'}</b>Main usable</div></div>
 <table><thead><tr><th>Phase</th><th>Usable</th><th>Planned</th><th>Cost¹</th></tr></thead><tbody>
 <tr><th>Earlier work</th><td>10</td><td>32</td><td>{usd(s.prior)}</td></tr>
 {[p,m,ext].filter(Boolean).map(r=><tr key={r.phase}><th>{r.phase}</th><td>{r.graded}</td><td>{r.n}</td><td>{usd(s[r.phase].cost/1e9)}</td></tr>)}
 <tr><th>Audit</th><td>{audit.n}</td><td>644 calls</td><td>{usd(audit.cost/1e9)}</td></tr>
 </tbody></table>
 <p>¹ Committed through pilot 2 and its audit <strong>{usd(cost)}</strong> of $1. Includes previous decision tests and rounded reservations.</p>
 {!m&&!p.quality.pass&&<Diagnosis data={info.diagnostics} pilot={p}/>}
 {m&&<><h3>Cooperation in generation five</h3><p>Ten rounds {pct(m.arms[0])} · One round {pct(m.arms[1])}. The weighted difference is <strong>{pp(a.diff)}</strong>. The 95% interval is {a.ci95?.map(pp).join(' to ')}. The 99% interval is {a.ci99?.map(pp).join(' to ')}.</p>
 <p>{a.agree} of 8 variants agree. {a.consistent?'The consistency checks passed.':'The effect did not meet every consistency check.'} The original 10 complete pools suggested +42.43 points with no usable interval.</p>
 <p>We observed {m.distinctPools} distinct normalized pools. Each policy remembers only the opponent’s last move. Fresh draws from fixed prompts may repeat. The result is limited to this model panel and game.</p></>}
 {ext&&<p>The additional replication gave an unadjusted paired difference of {pp(ext.rawDiff)} across {ext.graded} complete pools. It is separate from the primary estimate.</p>}
 <h2>Independent review</h2>
 <p>Gemini Decision 2 and Jev 1.16 each evaluate the same 320 synthetic examples and the new summary. These examples use shared templates. Two fresh model sessions also check the scoring code and sampled traces.</p>
 {audit.error&&<p>{audit.error}</p>}
 {!finished&&!audit.error&&!auto&&<button className="primary" onClick={start}>{audit.n?'Resume audit':'Start audit'}</button>}
 {auto&&<progress value={audit.n} max={644} style={{width:'100%'}}/>}
 {finished&&<>
 {score!==null&&<p>Under the original scoring weights, the estimated score is <b>{score}/100 · {starsFor(score,cost).toFixed(1)}/5</b>, compared with 35/100 and 2.4/5. This keeps the original five-point sample bonus exclusive to Mirror Match. The larger validation set makes this a qualified comparison.</p>}
 <table><thead><tr><th>Check</th><th>Gemini</th><th>Jev</th><th>Verdict</th></tr></thead><tbody>
 {flags.map((f,i)=><tr key={f+i}><th>{items[i]}</th>{[1,0].map(k=><td key={k}>{audit.checks[k][i].tp} / {audit.checks[k][i].fp}</td>)}<td>{f}</td></tr>)}</tbody></table>
 <p>Each cell shows true positives out of 40 and false positives out of 280. Gemini must detect at least 32 with at most 28 false alarms. Check any flagged or uncertain statement by hand.</p>
 {!m&&<><h3>What the review established</h3>
 <p>Gemini met the accuracy thresholds for five checks and Jev for three. Both struggled to detect generalizations about models, missing uncertainty and reliance on selected examples. The validation cases share templates, so these results are preliminary. The pilot summary limits its claims to three models, uses all pools as the denominator and explicitly says no main estimate or interval is available. That addresses the uncertainty flag.</p>
 <p>The blind reviewers saw six examples of rejected replies. They raised questions about parsing and scoring. The parser accepts newlines and requires a strategy value. A separate calculation agreed in all 4,096 tests across 512 ordered strategy pools, two label mappings and four game lengths. The score counts each player’s cooperative moves during generation five, including moves against a defector.</p>
 <p>There were {p.distinctPools} distinct normalized strategy pools among {p.graded} complete observations. Repeated draws can give identical strategies. The ledger reports planned pools as counts, paid amounts in dollars and integer costs in billionths of a dollar. The first review ends mid-sentence.</p></>}
 {audit.reviews.map((v,i)=><details key={i}><summary>Blind review {i+1}</summary><p style={{whiteSpace:'pre-line'}}>{v}</p></details>)}</>}
 <details><summary>Full audit, receipts and sensitivity checks</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(info,null,2)}</pre></details>
 <a href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(info,null,2))} className="rpDownload" download="axelrod-replication-summary.json">Save audit summary</a>
 </>}
 <button className="outline" style={{margin:14}} disabled={auto} onClick={read}>Refresh</button>
 </main>
}
