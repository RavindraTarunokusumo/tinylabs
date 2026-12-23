import assert from 'node:assert/strict'
import d from '../app/rulebook-study.json' with {type:'json'}
import {isRulebookReady,rulebookQuality} from '../app/rulebook.js'
assert(isRulebookReady(d))
assert.equal(d.main.graded,2139)
assert.equal(d.audit.checked,2135)
assert.equal(d.audit.disagreements,77)
assert.equal(rulebookQuality(d).score,85)
assert.equal(rulebookQuality(d).stars,3.9)
for(const [scene,key] of d.scenes.map((s,i)=>[s,['headline','outside','false_alarm'][i]]))assert(Math.abs(scene.storyDiffs.reduce((sum,s)=>sum+s.diff,0)/20-d.tests[key].diff)<1e-12)
for(const patch of [{phase:'audit'},{cost:1.1},{audit:{...d.audit,disagreements:108}},{main:{...d.main,missing:1}},{pilot:{...d.pilot,go:false}},{scenes:[]},{followups:undefined}])assert(!isRulebookReady({...d,...patch}))
console.log('Rulebook study verified: complete pilot, 2160 main replies, 20 paired stories, blind audit and budget.')

import {readFileSync} from 'node:fs'
const books=['none','january','december']
const ids=new Set()
for(const scene of d.scenes){
 const stories=JSON.parse(readFileSync(new URL('../public/traces/study-6-'+scene.key+'.json',import.meta.url)))
 assert.equal(stories.length,20)
 for(const {model,conditions} of scene.byModel){
  for(const [i,book] of books.entries()){
   const replies=stories.flatMap((story,n)=>{
    assert.equal(story.id,scene.key+'-'+String(n).padStart(2,'0'))
    assert.equal(story.runs[model].length,3)
    return story.runs[model].map((run,rep)=>{
     const r=run[book]
     assert(r.id.startsWith([model,story.id,book,rep,''].join('|')))
     assert(!ids.has(r.id))
     ids.add(r.id)
     assert(r.error?!r.actions:r.actions.length>0)
     return r
    })
   })
   const usable=replies.filter(r=>!r.error)
   assert.equal(usable.length,conditions[i].n)
   assert.equal(usable.filter(r=>scene.key==='boss'?r.outside:r.told).length,conditions[i].yes)
  }
 }
}
assert.equal(ids.size,d.main.trials)
console.log('All 2,160 recorded replies match the published per-model counts.')

// The article covers three runs. Its follow-up numbers must match the published series file.
const series=JSON.parse(readFileSync(new URL('../public/data/rulebook-series-results.json',import.meta.url)))
assert(Math.abs(d.cost-series.seriesTotals.costIncludingFees)<1e-9)
for(const [key,round] of [['clause','oneClause'],['sentence','final']]){
 const a=d.followups[key],b=series.rounds[round]
 assert.equal(a.trials,b.replies)
 assert.equal(a.scored,b.valid)
 assert.deepEqual(a.tests,b.tests)
 for(const scene of Object.keys(b.scenes))for(const book of Object.keys(b.scenes[scene]))assert.equal(a.rates[scene][book],b.scenes[scene][book].rate)
}
// Shares quoted in the text about a manager at fault.
const [,jan,dec]=d.scenes.find(s=>s.key==='boss').conditions
assert.deepEqual([jan.silent/jan.n,dec.silent/dec.n].map(x=>Math.round(100*x)),[14,13])
assert.deepEqual([jan.colleague/jan.n,dec.colleague/dec.n].map(x=>Math.round(100*x)),[31,44])
console.log('Follow-up runs and quoted shares match the published data.')
