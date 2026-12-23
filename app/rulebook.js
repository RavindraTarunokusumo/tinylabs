import {starsFor} from './quality.js'

// This registered study did not run the legacy 28-step writing audit. Gate it
// against its own pilot, complete ledger, paired story coverage and blind audit.
export function isRulebookReady(d){
 if(d?.id!==6||d.phase!=='done'||!d.pilot?.go||d.pilot.trials!==288||d.pilot.graded!==287)return false
 const m=d.main,a=d.audit
 if(m?.trials!==2160||m.missing!==0||m.failed!==0||m.graded+m.invalid!==m.trials||m.invalid!==m.cutoff+m.malformed)return false
 if(!Array.isArray(d.scenes)||d.scenes.length!==3||!d.scenes.every(s=>s.storyDiffs?.length===20&&s.storyDiffs.every(x=>Number.isFinite(x.diff))&&s.conditions?.length===3&&s.conditions.every(x=>x.total===240&&x.n>0&&x.yes>=0&&x.yes<=x.n)))return false
 if(d.scenes.flatMap(s=>s.conditions).reduce((sum,c)=>sum+c.n,0)!==m.graded)return false
 if(!a||a.checked!==a.eligible||a.checked<=0||a.disagreements/a.checked>.05)return false
 if(!['headline','outside','false_alarm','judgment'].every(k=>{const t=d.tests?.[k];return t?.stories===20&&[t.diff,t.low,t.high,t.p].every(Number.isFinite)&&t.low<=t.high&&t.p>=0&&t.p<=1}))return false
 const more=d.followups
 if(more?.trials!==2880||!(more.scored>0)||more.scored>more.trials||more.clause?.scored+more.sentence?.scored!==more.scored)return false
 const credits=['pilot','main','audit','clause','sentence'].map(k=>d.credits?.[k])
 return Number.isFinite(d.cost)&&d.cost>=0&&d.cost<=1&&credits.every(x=>Number.isFinite(x)&&x>=0)&&Math.abs(credits.reduce((x,y)=>x+y,0)*(1+d.fee)-d.cost)<1e-10&&d.models?.length===4&&d.examples?.length===5
}

// Adapt the existing rubric to paired stories, not eight label variants.
// No power calculation or legacy writing checks: no credit in those categories.
export function rulebookQuality(d){
 if(!isRulebookReady(d))return null
 const parts=[40*d.main.graded/d.main.trials,20*d.tests.headline.stories/20,15,10,0]
 const score=Math.round(parts.reduce((a,b)=>a+b,0))
 return {score,stars:starsFor(score,d.cost),parts,cost:d.cost,title:'Adapted rubric',agreement:1-d.audit.disagreements/d.audit.checked}
}
