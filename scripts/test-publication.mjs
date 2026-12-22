import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {isReady} from '../app/publication.js'
import {stories} from '../app/stories.js'
import {quality} from '../app/quality.js'
import published from '../app/published.json' with {type:'json'}
const total=a=>a.reduce((x,y)=>x+y,0)
const ids=published.map(x=>x.id)
assert.deepEqual(ids,Object.keys(stories).map(Number))
assert(!isReady(null))
for(const row of published){
 const {id,main:m,counts:c,extra}=row
 assert(isReady(row))
 for(const change of [{id:139},{phase:'pilot'},{phase:'main'},{phase:'audit'},{block:'waiting'},{verdict:'Stop'},{cost:1.02},{cost:-1},{counts:{...c,audit:27}},{counts:{...c,pilot:c.pilot-1}},{counts:{...c,main:c.main-1}},{main:{...m,graded:0}},{main:{...m,invalid:m.invalid+1}},{main:{...m,diff:null}},{checks:[]},{review:''},{result:' '}])assert(!isReady({...row,...change}))
 const q=quality(row)
 assert(q.score>=0&&q.score<=100&&q.stars>=0&&q.stars<=5)
 const {title,lead,tldr,sections,teaser}=stories[id]
 assert(title&&lead&&tldr&&teaser&&sections.length===3)
 const words=[title,lead,tldr,...sections.flat()].join(' ').split(/\s+/).length
 assert(words>=330&&words<=465)
 if(id===1){
  assert.equal(total(m.arms.map(a=>a.n)),m.graded)
  m.arms.forEach(({n,value},i)=>{
    for(const groups of [extra.byModel,extra.byLabel]){
      assert.equal(total(groups.map(g=>g[i].n)),n)
      assert.equal(total(groups.map(g=>Math.round(g[i].n*g[i].value))),Math.round(n*value))
    }
  })
 }else if(id===5){
  assert.equal(row.events.length,m.graded)
 }else{
  assert.equal(total(extra.pairs),m.graded)
  assert.equal((extra.examples||extra.chains).length,m.graded)
  assert.equal(extra.pairs[2]+extra.pairs[3],Math.round(m.arms[0].value*m.graded))
  assert.equal(extra.pairs[1]+extra.pairs[3],Math.round(m.arms[1].value*m.graded))
 }
 console.log(id,words+' words',m.graded+'/'+m.trials+' usable',q.score+'/100',q.stars+' stars')
}
// Load the reader endpoint with an empty database. It may read a published trace only.
const api=readFileSync('app/api/lab/route.js','utf8')
 .replace("import {env} from 'cloudflare:workers'","const env={DB:{prepare:()=>({bind:()=>({all:()=>({results:[]})})})}}")
 .replace("import published from '../../published.json'","const published=globalThis.savedResults")
 .replaceAll("from '../../","from '"+pathToFileURL(resolve('app'))+"/")
globalThis.savedResults=published
const reader=await import('data:text/javascript;base64,'+Buffer.from(api).toString('base64'))
assert(!reader.POST)
const read=q=>reader.GET(new Request('https://localhost/api/lab'+q))
assert.deepEqual((await (await read('')).json()).map(x=>x.id),ids)
assert.equal((await read('?id=101')).status,404)
assert.equal((await read('?id='+ids[0]+'&full=1')).status,503)
for(const id of ids)assert.equal((await read('?id='+id)).status,200)
const first=published[0]
first.phase='audit'
assert.equal((await read('?id='+first.id)).status,404)
console.log('Reader accepts completed studies only.')
