"use client"
import {useState} from 'react'
import {Download,ChevronDown} from 'lucide-react'
import {plans,budget} from '../experiments/design.mjs'
import sensitivity from '../experiments/sensitivity.json'
import published from './published.json'
import {Art} from './art.jsx'

const fmt=n=>n.toLocaleString('en-US')
const usd=n=>'$'+n.toFixed(5)
const palette=['#cec7ff','#ffdbb0','#b9eadb','#ffe594','#c3e3ff']
const ledger=plans.map(s=>budget(s.id,published.find(d=>d.id===s.id).spent))
const changes=[
 'Two of eight prompt variants reversed the overall direction.',
 'A malformed bid could stop the auction before the final bidder answered.',
 'The original reviewer came from another family, so changing models could change the result.',
 'One malformed reply could interrupt both village histories.',
 'Only ten pools produced usable strategies. More simulated rounds cannot replace missing pools.'
]
export function Replications(){
 const [choice,select]=useState(1)
 const i=choice-1,s=plans[i],b=ledger[i],power=sensitivity[i],old=published.find(d=>d.id===choice).main
 return <section className="rep">
 <div className="pagetop"><div className="rpStatus">Protocol 2 · {choice===5?'Main study':'Planned'}</div>
 <h1>Replication plans</h1><p>Each study has one dollar across all attempts. We’ll use the remaining budget to repeat the comparison with different wording and check whether the result holds.</p></div>
 <div className="rpPicker" role="group" aria-label="Choose an experiment">{plans.map((p,j)=>
 <button key={p.id} aria-pressed={choice===p.id} onClick={()=>select(p.id)} style={{'--tint':palette[j]}}>
 <span><Art id={p.id}/></span>{p.title}</button>)}</div>
 <div aria-live="polite" className="rpStudy">
 <h2>{s.question}</h2><p><strong>First run · {fmt(old.graded)} of {fmt(old.trials)} graded. </strong>{changes[i]}</p>
 {choice===5&&<p><strong>Pilot passed · 1,344 of 1,344 usable.</strong> All 16 combinations met the 95% cutoff. <a href="https://tiny-labs-observatory.erbon9214.chatgpt.site/axelrod-repeat"><u>Hosted pilot results</u></a> · <a href="https://tiny-labs-observatory.erbon9214.chatgpt.site/axelrod-main"><u>Open hosted main run and audit</u></a> (requires access to the private lab)</p>}
 <div className="rpNumbers" style={{background:palette[i]}}>
 <div><b>{fmt(b.main)}</b><span>{s.unit} planned</span></div><div><b>{fmt(b.perWave)}</b><span>per wave</span></div><div><b>{fmt(b.calls)}</b><span>main calls at most</span></div></div>
 <h3>What changes</h3><p>{s.change}</p><h3>What we’ll measure</h3><p>{s.measure} {s.caution}</p>
 <details open><summary>{choice===5?'Original budget before the pilot':'Where the dollar goes'} <ChevronDown size={18}/></summary>
 <p>After the original runs and both decision model tests, the starting balance was <strong>{usd(b.remaining)}</strong>. These ceilings use archived prices. Actual charges can be lower.</p>
 <table><thead><tr><th>Phase</th><th>Spent</th><th>Available</th><th>Planned</th></tr></thead>
 <tbody>{['pilot','main','audit'].map((k,j)=><tr key={k}><th>{['Pilot','Main','Audit'][j]}</th><td>{usd(b.prior[k]/1e9)}</td><td>{usd(b.room[k]/1e9)}</td><td>{usd([b.pilotReserve,b.mainReserve,.085][j])}</td></tr>)}</tbody></table>
 <p>The pilot covers {fmt(b.pilot)} {s.unit}. Main funding buys the largest balanced set of two waves at the planning ceiling. Any savings can fund a separate replication, sized once before results are viewed. Audit funds stay protected.</p>
 </details>
 <details><summary>How small a difference could we detect? <ChevronDown size={18}/></summary>
 <p>In 50,000 simulations per scenario, a steady five percentage point effect passed the statistical checks about {Math.round(power.five*100)}% of the time. A steady ten-point effect passed over 99% of the time.</p>
 <p>This planning exercise assumes complete, independent pairs with high variability and approximates the interval cutoffs. Repeated prompts, missing answers and changes in service can reduce sensitivity. These figures are simulations, not model results.</p>
 </details>
 </div>
 <h2>When a finding holds up</h2>
 <ol><li><b>Check the pilot.</b> At least 98% of comparisons must be complete. Check every model, wording and condition separately. Stop if the full design no longer fits.</li>
 <li><b>Repeat with new wording.</b> Resample whole comparisons 10,000 times. Both waves’ 95% intervals and the combined 99% interval must exclude zero in the same direction. At least seven of eight variants must agree.</li>
 <li><b>Account for missing answers.</b> Keep partial records and check the worst case for either side. If the direction could reverse, report the uncertainty.</li>
 <li><b>Review the write-up.</b> Test Gemini Decision 2 and Jev 1.16 against 320 fresh examples per study. Check disagreements manually and have two reviewers examine the method without seeing our prediction.</li></ol>
 <a className="rpDownload" href={import.meta.env.BASE_URL+"dollarlabs-replication-kit.zip"} download><Download size={18}/>Download protocol and tests</a>
 <p className="rpSmall">Offline kit · Includes schedules, scoring code, simulation assumptions and test fixtures. No paid calls.</p>
 </section>
}
