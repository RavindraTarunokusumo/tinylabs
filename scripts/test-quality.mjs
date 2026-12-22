import assert from 'node:assert/strict'
import saved from '../app/axelrod.json' with {type:'json'}
import {quality,starsFor,amount,exact,scoreReport} from '../app/quality.js'
const test=quality(saved)
assert.deepEqual([test.score,test.stars,test.usable,test.total,test.variants,test.cleared,test.review,test.interval],[35,2.4,10,32,4,2,1,false])
assert.deepEqual(test.parts,[12.5,10,0,10,2.5])
assert.equal(amount(test.cost),'$0.000426')
assert.equal(exact(test.cost),'$0.00042619825')
assert.equal(scoreReport(saved).stars,2.4)
assert.equal(quality({...saved,cost:1}).score,test.score)
assert.equal(quality({...saved,cost:1}).stars,1.4)
assert.equal(quality({...saved,cost:0.5}).stars,1.9)
assert.equal(quality({...saved,cost:0}).stars,2.4)
assert.equal(quality({...saved,cost:null}).stars,null)
assert.equal(quality({...saved,main:{...saved.main,graded:0,diff:null}}).stars,0)
const best={...saved,id:1,cost:0,checks:saved.checks.map(()=>({pass:true,flag:'Clear',score:0.1})),plan:{...saved.plan,total:2040},main:{...saved.main,trials:2040,arms:Array(5).fill({n:408}),invalid:0,graded:2040,variants:Array(8).fill(0),diff:0,ci:[-.1,.1],success:false}}
assert.equal(quality(best).score,100)
assert.equal(quality(best).stars,5)
assert.equal(quality({...best,main:{...best.main,diff:1,ci:[.8,1],success:true}}).score,100)
assert.equal(quality({...best,review:null}).score,90)
assert.equal(quality({...best,main:{...best.main,ci:null}}).score,85)
assert.equal(quality({...best,main:{...best.main,graded:0,diff:null}}).score,0)
for(const phase of ['pilot','main','audit'])assert.equal(quality({...best,phase}),null)
for(let score=0;score<=100;score++)for(let cents=0;cents<=105;cents++){
 const rating=starsFor(score,cents/100)
 assert(rating>=0&&rating<=5)
 assert(rating>=starsFor(score,(cents+1)/100))
 assert(rating<=starsFor(score+1,cents/100))
}
console.log('Verified audit points, costs, star boundaries, missing data, null results and monotonicity')
