// No images are stored in D1. A random, short-lived ticket scopes polling to one job.
interface Statement {
  bind(...values:(string|number)[]):Statement
  run():Promise<{meta:{changes:number}}>
  first():Promise<{task:string}|null>
}
interface Env {
  TRIPO_API_KEY?:string
  BUST_DAILY_LIMIT?:string
  BUST_PER_IP_LIMIT?:string
  BUST_DB?:{prepare(sql:string):Statement}
}
type Context={request:Request; env:Env}
function limits(env:Env) {
  const all=Number(env.BUST_DAILY_LIMIT), perIP=Number(env.BUST_PER_IP_LIMIT)
  if(env.TRIPO_API_KEY && env.BUST_DB && Number.isSafeInteger(all) && all>0 &&
      Number.isSafeInteger(perIP) && perIP>0 && perIP<=all) {
    return {all,perIP,db:env.BUST_DB,key:env.TRIPO_API_KEY}
  }
}
function reply(body:object,status=200) {
  return Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
}
export function onRequestGet({env}:Context) {
  return reply({enabled:!!limits(env)})
}
async function tripo(key:string,path:string,body?:FormData|string) {
  const headers=new Headers({Authorization:'Bearer '+key})
  if(typeof body==='string') headers.set('Content-Type','application/json')
  const response=await fetch('https://openapi.tripo3d.ai/v3/'+path,{
    method:body?'POST':'GET',headers,body,redirect:'error',signal:AbortSignal.timeout(25000)
  })
  if(!response.ok) throw Error()
  const result=await response.json()
  if((result.code!=null && result.code!==0) || result.status==='error') throw Error()
  return result.data??result
}
async function hash(input:string) {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
export async function onRequestPost({request,env}:Context) {
  const fail=(status:number)=>reply({state:'unavailable'},status)
  const settings=limits(env)
  if(!settings) return fail(503)
  if(request.headers.get('origin')!==new URL(request.url).origin) return fail(403)
  const {db,key,all,perIP}=settings
  const type=request.headers.get('content-type')
  const day=new Date().toISOString().slice(0,10)
  const yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10)
  try {
    if(type==='application/json') {
      const {ticket}=await request.json()
      if(typeof ticket!=='string' || !/^[0-9a-f-]{36}$/.test(ticket)) return fail(400)
      const row=await db.prepare('SELECT task FROM bust_previews WHERE ticket=? AND day>=?')
        .bind(await hash(ticket),yesterday).first()
      if(!row?.task) return fail(404)
      const job=await tripo(key,'tasks/'+encodeURIComponent(row.task))
      if(job.status==='success') {
        const url=job.output?.model_url??job.output?.model
        if(typeof url!=='string' || new URL(url).protocol!=='https:') return fail(502)
        return reply({state:'ready',url})
      }
      if(!['queued','running'].includes(job.status)) return reply({state:'failed'})
      return reply({state:job.status,progress:Math.max(0,Math.min(99,Number(job.progress)||0))})
    }
    if(type!=='image/jpeg' || request.headers.get('x-photo-consent')!=='yes') return fail(400)
    const ip=request.headers.get('cf-connecting-ip')
    if(!ip) return fail(403)
    const max=4*1024*1024
    const size=Number(request.headers.get('content-length'))
    if(!size || size>max) return fail(413)
    const bytes=new Uint8Array(await request.arrayBuffer())
    if(bytes.length!==size || bytes[0]!==255 || bytes[1]!==216 || bytes[2]!==255 ||
       bytes.at(-2)!==255 || bytes.at(-1)!==217) return fail(400)
    const ticket=crypto.randomUUID()
    const id=await hash(ticket)
    const visitor=await hash(key+'|'+day+'|'+ip)
    await db.prepare('DELETE FROM bust_previews WHERE day<?').bind(yesterday).run()
    // Reserve atomically before any billable work. Failed attempts still count.
    const reservation=await db.prepare(`INSERT INTO bust_previews(ticket,day,visitor)
      SELECT ?,?,? WHERE (SELECT count(*) FROM bust_previews WHERE day=?) < ?
      AND (SELECT count(*) FROM bust_previews WHERE day=? AND visitor=?) < ?`)
      .bind(id,day,visitor,day,all,day,visitor,perIP).run()
    if(!reservation.meta.changes) return fail(429)
    const form=new FormData()
    form.append('file',new Blob([bytes],{type:'image/jpeg'}),'portrait.jpg')
    const upload=await tripo(key,'files',form)
    if(!upload.file_token) return fail(502)
    const job=await tripo(key,'generation/image-to-model',JSON.stringify({
      input:upload.file_token,model:'v3.1-20260211',texture:false,pbr:false
    }))
    if(typeof job.task_id!=='string' || !job.task_id) return fail(502)
    await db.prepare('UPDATE bust_previews SET task=? WHERE ticket=?').bind(job.task_id,id).run()
    return reply({ticket,state:'queued'},202)
  } catch {
    return fail(502)
  }
}
