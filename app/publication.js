import {getStudy} from './protocol.js'

// A finished attempt may have excluded replies. Every planned trial must still be accounted for.
export function isReady(d){
 if(!Number.isInteger(d?.id))return false
 const s=getStudy(d.id),m=d.main,c=d.counts
 if(!s||d.plan?.id!==s.id||d.phase!=='done'||d.block||d.verdict!=='Go')return false
 if(c?.pilot!==s.pilot||d.pilot?.trials!==s.pilot||!(d.pilot.graded>0)||d.pilot.failed!==0)return false
 if(c.main!==s.total||m?.trials!==s.total||m.graded<1||!Number.isFinite(m.diff))return false
 const counts=[m.graded,m.invalid,m.failed]
 if(!counts.every(n=>Number.isInteger(n)&&n>=0)||counts.reduce((a,b)=>a+b)!==s.total)return false
 if(m.arms?.length!==s.arms.length||!m.arms.slice(0,2).every(a=>a?.n>0&&Number.isFinite(a.value)))return false
 if(c.audit!==28||d.checks?.length!==8||!d.checks.every(c=>Number.isFinite(c?.score)&&c.flag&&c.flag!=='Pending'))return false
 if(!d.review?.trim()||!d.result?.trim())return false
 const amounts=['pilot','main','audit'].map(k=>d.spent?.[k])
 return Number.isFinite(d.cost)&&d.cost>=0&&d.cost<=1&&amounts.every(v=>Number.isFinite(v)&&v>=0)&&Math.abs(amounts.reduce((a,b)=>a+b)-d.cost)<1e-10
}
