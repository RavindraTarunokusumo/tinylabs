"use client"
import {useEffect,useRef,useState} from 'react'
export default function Pilot(){
 const [info,set]=useState(null),[auto,mode]=useState(false),running=useRef(false)
 async function check(run=false){
  try{const r=await fetch('/api/axelrod-run',{cache:'no-store',method:run?'POST':'GET',headers:{'x-axelrod-v2':'fixed'}})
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
   if(!r||r.stop||r.error||['done','audit'].includes(r.phase)){running.current=false;break}
   if(i>0&&(r.retry||r[r.phase]?.throttled>8&&r.phase!=='pilot'))break
   if(r.retry)await new Promise(ok=>setTimeout(ok,Math.max(3000,Math.min(60000,r.retry.after-Date.now()))))
   if(r.inflight>=4||r.busy&&r[r.phase]?.reserved>=r.planned)await new Promise(ok=>setTimeout(ok,2200))
   }

  }
  await Promise.all([0,1].map(lane))
  running.current=false;mode(false);await check()
 }
 const r=info?.[info?.phase]
 return <main className="wrap innerpage" style={{paddingBottom:60}}><div className="pagetop"><a href="/#replications">Tiny Labs · Replications</a><h1>Axelrod’s Tournament</h1><p>Experiment 005 · Two waves · $1 lifetime limit</p></div>
 <h2>{info?.stop?'Stopped':info?.phase==='audit'?'Ready for audit':auto?'Running':'Run ledger'}</h2>
 <p style={{margin:'16px 0'}}>{info?.error||info?.stop||(info?.retry?'Rate limit cooldown. All completed calls are saved.':'Quality checks protect the main run. Results stay hidden during sampling.')}</p>
 {r&&<><b>{info.phase} · {r.n} of {info.planned} strategy pools</b><progress style={{width:'100%',height:24}} value={r.n} max={info.planned}/><p>{r.good} complete · {r.failed} failed · ${((info?.paid||0)+(info?.prior||0)).toFixed(7)} committed to date</p></>}
 <div style={{margin:'20px 0',display:'flex',gap:12}}>{auto?<button className="outline" onClick={()=>running.current=false}>Pause after batch</button>:<>{info&&!info.stop&&!info.error&&!['audit','done'].includes(info.phase)&&<button className="primary" onClick={start}>{info.phase==='ready'?'Start pilot':'Resume study'}</button>}<button className="outline" onClick={()=>check()}>Read ledger</button></>}</div>
 {info?.phase==='audit'||info?.stop?<p><a href="/axelrod-audit">Open audit and comparison</a></p>:null}
 <details><summary>Quality and spending details</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(info,null,2)}</pre></details></main>
}
