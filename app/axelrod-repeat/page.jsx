"use client"
import {useEffect,useRef,useState} from 'react'
export default function Pilot(){
 const [info,set]=useState(null),[auto,mode]=useState(false),running=useRef(false)
 async function check(run=false){
  try{const r=await fetch('/api/axelrod-repeat',{cache:'no-store',method:run?'POST':'GET',headers:{'x-axelrod-v4':'fixed'}})
  const data=await r.json();set(data);return data}
  catch{set({error:'Unable to reach the lab. Read the ledger before resuming.'});return null}
 }
 useEffect(()=>{check();return ()=>{running.current=false}},[])
 async function start(){
  if(running.current)return
  running.current=true;mode(true)
  async function lane(i){
   await new Promise(ok=>setTimeout(ok,800*i))
   while(running.current){
   const r=await check(true)
   if(!r||r.stop||r.error||['done','eligible'].includes(r.phase)){running.current=false;break}
   if(i>0&&(r.retry||r[r.phase]?.throttled>8&&r.phase!=='pilot'))break
   if(r.retry)await new Promise(ok=>setTimeout(ok,Math.max(3000,Math.min(60000,r.retry.after-Date.now()))))
   if(r.inflight>=4||r.busy&&r[r.phase]?.reserved>=r.planned)await new Promise(ok=>setTimeout(ok,2200))
   }

  }
  await Promise.all([0,1].map(lane))
  running.current=false;mode(false);await check()
 }
 const r=info?.pilot,v=info?.verification
 const pct=x=>(100*x).toFixed(2)+'%'
 return <main className="wrap innerpage" style={{paddingBottom:60}}><div className="pagetop"><a href="/#replications">Tiny Labs · Replications</a><h1>Axelrod’s Tournament</h1><a href="/axelrod-main"><u>Open main run and audit</u></a><p>Experiment 005 · Pilot 4 · $1 lifetime limit</p></div>
 <h2>{info?.stop?'Stopped':info?.phase==='eligible'?'Pilot passed':auto?'Running':'Run ledger'}</h2>
 <p style={{margin:'16px 0'}}>{info?.error||info?.stop||(info?.retry?'Rate limit cooldown. All completed calls are saved.':'Fresh pools and shorter JSON instructions. Inkling has 96 output tokens. Qwen and Solar have 32 each. This run stops after the pilot.')}</p>
 {info?.priorCheck&&<p><a href="/axelrod-pilot"><u>Pilot 3</u></a> stopped at 671 complete pools after one timeout. Its {info.priorCheck.receipts} saved responses used at most {info.priorCheck.maximum.join(' / ')} output tokens respectively. The interrupted pool remains fully reserved. No data carry over.</p>}
 {info?.phase==='ready'&&<p>1,344 pools · 4,032 replies · Up to ${info.reserve.toFixed(5)} for this pilot. All earlier charges count toward the same dollar.</p>}
 {r&&<><b>{info.phase} · {r.n} of {info.planned} strategy pools</b><progress style={{width:'100%',height:24}} value={r.n} max={info.planned}/><p>{r.good} complete · {r.failed} unresolved · ${((info?.paid||0)+(info?.prior||0)).toFixed(7)} committed to date</p></>}
 <div style={{margin:'20px 0',display:'flex',gap:12}}>{auto?<button className="outline" onClick={()=>running.current=false}>Pause after batch</button>:<>{info&&!info.stop&&!info.error&&!['eligible','done'].includes(info.phase)&&<button className="primary" onClick={start}>{info.phase==='ready'?'Start pilot':'Resume study'}</button>}<button className="outline" onClick={()=>check()}>Read ledger</button></>}</div>
 {v&&<section className="rep">
 <h2>Data quality</h2>
 <div className="rpNumbers" style={{background:'#c3e3ff'}}><div><b>31.25%</b>Original study</div><div><b>99.03%</b>Previous pilot</div><div><b>{pct(r.good/r.n)}</b>New pilot</div></div>
 <p>{v.uniqueReceipts.toLocaleString('en-US')} receipts replayed. Each complete pool contains three valid strategies. {v.groups.filter(g=>g.pass).length} of 16 groups met the 95% minimum. The overall and per-model minimum is 98%. No empty cells or unresolved failures are allowed.</p>
 <table><thead><tr><th>Model</th><th>Valid</th><th>At token limit</th></tr></thead><tbody>
 {['Inkling 2 Mini','Qwen4','Solar Mini'].map((m,i)=><tr key={m}><th>{m}</th><td>{r.models[i]} / 1,344</td><td>{v.totals[i].capHits}</td></tr>)}</tbody></table>
 <h3>Prompt comparison</h3>
 <p>Each row covers 84 pools. At least 80 must be complete. Prior counts are from the preceding pilot.</p>
 <table><thead><tr><th>Wording and cooperation label</th><th>Prior</th><th>New</th></tr></thead>
 <tbody>{v.groups.map((g,i)=><tr key={i}><th>{g.wave} · {g.wording} ({g.cooperate})</th><td>{[84,84,84,84,83,82,84,84,81,84,77,84,84,84,84,84][i]}</td><td>{g.good}{g.pass?'':' · Failed'}</td></tr>)}</tbody></table>
 <p>This measures response completeness only. Both the instructions and Inkling’s token limit changed. The pilot cannot isolate their effects or establish the cooperation result.</p>
 </section>}
 <p><a href="/axelrod-audit"><u>Previous pilot and audit</u></a></p>
 <details><summary>Quality and spending details</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(info,null,2)}</pre></details></main>
}
