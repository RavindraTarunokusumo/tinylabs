import assert from 'node:assert/strict'
import d from '../app/rulebook-study.json' with {type:'json'}
import {isRulebookReady,rulebookQuality} from '../app/rulebook.js'
assert(isRulebookReady(d))
assert.equal(d.main.graded,2139)
assert.equal(d.audit.checked,2135)
assert.equal(d.audit.disagreements,77)
assert.equal(rulebookQuality(d).score,85)
assert.equal(rulebookQuality(d).stars,4.2)
for(const [scene,key] of d.scenes.map((s,i)=>[s,['headline','outside','false_alarm'][i]]))assert(Math.abs(scene.storyDiffs.reduce((sum,s)=>sum+s.diff,0)/20-d.tests[key].diff)<1e-12)
for(const patch of [{phase:'audit'},{cost:1.1},{audit:{...d.audit,disagreements:108}},{main:{...d.main,missing:1}},{pilot:{...d.pilot,go:false}},{scenes:[]}])assert(!isRulebookReady({...d,...patch}))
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
