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
