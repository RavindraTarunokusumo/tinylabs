"use client"
import {useEffect,useRef,useState} from 'react'
const names={ready:'Ready for main run',main:'Main run',lock:'Setting replication size',extension:'Separate replication',analysis:'Verifying receipts',audit:'Independent audit',done:'Review collected'}
const fmt=n=>n.toLocaleString('en-US')
const money=x=>'$'+(x/1e9).toFixed(7)
const pp=x=>Number.isFinite(x)?(100*x).toFixed(2)+' pp':'Unavailable'
const wait=t=>new Promise(r=>setTimeout(r,t))
export default function Live(){
 const [info,set]=useState(null),[auto,mode]=useState(false),running=useRef(false)
 async function read(write=false){
  try{
   const r=await fetch('/api/axelrod-main',{method:write?'POST':'GET',headers:{'x-ax-main':'frozen'},cache:'no-store'})
   const x=await r.json();set(x);return x
  }catch{const x={error:'Connection interrupted. Read the ledger before resuming.'};set(x);return x}
 }
 useEffect(()=>{read();return ()=>{running.current=false}},[])
 async function start(){
  if(running.current)return
  running.current=true;mode(true)
  let state=info,failure=null
  const stop=x=>{if(x.error||x.stop||x.phase==='done'){running.current=false;failure=x.error;return true}return false}
  try{
   if(state.phase==='ready'){state=await read(true);if(stop(state))return}
   async function lane(i){
    if(i)await wait(1250*i)
    while(running.current&&['main','extension','lock'].includes(state.phase)){
     const x=await read(true)
     if(stop(x))break
     state=x
     const a=x[x.phase]
     if(x.retry)await wait(Math.max(1000,Math.min(16000,x.retry.after-Date.now())))
     else if(a?.busy>=3||a?.busy&&(a.reserved===x.planned||a.reserved===x.planned/2))await wait(1800)
    }
   }
   await Promise.all([0,1,2].map(lane))
   while(running.current){
    const x=await read(true)
    if(stop(x))break
    if(x.audit?.waiting){failure='A reviewer has an open reservation. Check the ledger.';break}
   }
  }finally{running.current=false;mode(false);if(failure)set({error:failure});else await read()}
 }
 const s=info||{},p=s.phase,r=s[p],a=s.audit,m=s.stats?.main,z=m?.analysis,total=(s.prior||0)+(s.paid||0)+(a?.cost||0)
 return <main className="wrap innerpage rep" style={{paddingBottom:80}}>
 <div className="pagetop"><a href="/#replications">Tiny Labs · Replications</a><h1>Axelrod’s Tournament</h1>
 <p>Experiment 005 · <a href="/axelrod-repeat"><u>Verified pilot</u></a> · $1 lifetime limit</p></div>
 <h2>{s.error||s.stop?'Paused for review':names[p]||'Reading ledger…'}</h2>
 <p>{s.stop||s.error||(p==='done'?'Collection and review are complete. Check the findings before publication.':'Two waves of 5,520 pools each. The replication uses the remaining main budget and stays separate. Results stay hidden during sampling.')}</p>
 {p&&<><div className="rpNumbers" style={{background:'#c3e3ff'}}>
 <div><b>{fmt(s.main?.n||0)}</b>of 11,040 main pools</div>
 <div><b>{fmt(s.extension?.n||0)}</b>{s.extension?'of '+fmt(s.planned):'Additional'} replication pools</div>
 <div><b>{a?.n||0}</b>of 644 audit calls</div></div>
 <p>Committed across attempts <strong>{money(total)}</strong> · Main and replication ceiling {money(s.cap)} · Audit ceiling $0.079193876</p>
 {r?.reserved!=null&&<><p>Wave {r.n>=s.planned/2?'B':'A'} · {r.busy||0} batches in flight. {s.retry?'Waiting for the provider rate limit to clear.':''}</p><progress value={r.n} max={s.planned} style={{width:'100%'}}/></>}
 </>}
 {p!=='done'&&<><p>Keep this tab open during collection. If interrupted, resume from saved batches. A missing receipt pauses the run.</p>
 {auto?<button className="outline" onClick={()=>running.current=false}>Pause after active batches</button>:<>
 {p&&!s.stop&&!s.error&&<button className="primary" onClick={start}>{p==='ready'?'Start main run and audit':'Resume run and audit'}</button>}
 <button className="outline" style={{margin:12}} onClick={()=>read()}>Read ledger</button></>}</>}
 {m&&<>
 <h2>{s.blocked?'Main quality checks failed':'Generation-five cooperation'}</h2>
 <p>{s.post.split('POST: ')[1]}</p>
 <p>{fmt(m.graded)} usable pools · {fmt(m.distinctPools)} distinct strategy combinations. Results apply to these three models in this game.</p>
 {!s.blocked&&<><p>99% interval {z.ci99.map(pp).join(' to ')}. {z.agree} of 8 variants agree. Missing-data bounds {z.bounds.map(pp).join(' to ')}.</p>
 <p>Wave A {pp(z.waveDiff[0])} · Wave B {pp(z.waveDiff[1])} · Separate replication {pp(s.stats.extension?.rawDiff)}</p></>}
 <h3>Independent review</h3><p>The decision models evaluated 320 synthetic examples built from shared templates. Each row gives hits out of 40 and false alarms out of 280. Treat checks with fewer than 32 hits or more than 28 false alarms as advisory. Review disagreements manually.</p>
 <table><thead><tr><th>Check</th><th>Gemini</th><th>Jev</th></tr></thead><tbody>
 {['Task scope','Model scope','Cause','Uncertainty','Null finding','Limitations','Selected examples','Human inference'].map((name,i)=><tr key={name}><th>{name}</th>{[1,0].map(k=>{const c=a.checks[k][i];return <td key={k}>{c.tp} / {c.fp}{c.pass?'':' · Advisory'}</td>})}</tr>)}</tbody></table>
 {a.reviews.map((v,i)=><details key={i}><summary>Blind review {i+1}</summary><p style={{whiteSpace:'pre-line'}}>{v}</p></details>)}</>}
 <details><summary>Run ledger and checks</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(s,null,2)}</pre></details>
 </main>
}
