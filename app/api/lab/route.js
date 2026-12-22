import {env} from 'cloudflare:workers'
import published from '../../published.json'
import {isReady} from '../../publication.js'
import {stories} from '../../stories.js'
export const dynamic='force-dynamic'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})

// Reading a study never starts a model call. Only audited, published studies have routes.
export async function GET(req){
 try{
  const params=new URL(req.url).searchParams
  const allowed=published.filter(d=>isReady(d)&&stories[d.id])
  if(!params.has('id'))return json(allowed.map(({id,phase,counts,cost})=>({id,phase,counts,cost})))
  const article=allowed.find(row=>row.id===Number(params.get('id')))
  if(!article)return json({error:'No published study here.'},404)
  if(!params.has('full'))return json(article)
  const dbId=article.id<3?article.id+100:article.id
  const rows=(await env.DB.prepare('select * from events where id=? order by created,n').bind(dbId).all()).results
  const events=rows.map(e=>({...e,id:article.id,record:JSON.parse(e.record)}))
  if(events.length!==Object.values(article.counts).reduce((a,b)=>a+b,0)||events.some(e=>e.status==='reserved'))return json({error:'The original trace is unavailable.'},503)
  return json({...article,events})
 }catch{return json({error:'Unable to read the trial archive.'},503)}
}
