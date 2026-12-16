// No images are stored in D1. A random, short-lived ticket scopes polling to one job.
interface Statement {
  bind(...values:(string|number)[]):Statement
  run():Promise<{meta:{changes:number}}>
  first():Promise<{task?:string; visitor?:string; digest?:string}|null>
}
interface Env {
  TRIPO_API_KEY?:string
  BUST_IDENTITY?:string
  RESEND_API_KEY?:string
  RESEND_FROM?:string
  BUST_DAILY_LIMIT?:string
  BUST_PER_IP_LIMIT?:string
  BUST_DB?:{prepare(sql:string):Statement}
}
type Context={request:Request; env:Env}
function limits(env:Env) {
  const all=Number(env.BUST_DAILY_LIMIT), perIP=Number(env.BUST_PER_IP_LIMIT)
  const byEmail=env.BUST_IDENTITY==='email'
  if(byEmail && (!env.RESEND_API_KEY || !env.RESEND_FROM)) return
  if(env.TRIPO_API_KEY && env.BUST_DB && Number.isSafeInteger(all) && all>0 &&
      Number.isSafeInteger(perIP) && perIP>0 && perIP<=all) {
    return {all,perIP,byEmail,db:env.BUST_DB,key:env.TRIPO_API_KEY}
  }
}
function reply(body:object,status=200) {
  return Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
}
export function onRequestGet({env}:Context) {
  const settings=limits(env)
  return reply(settings ? {enabled:true,verifyEmail:settings.byEmail} : {enabled:false})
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
      const {ticket,email}=await request.json()
      if(settings.byEmail && typeof email==='string') {
        const address=email.trim().toLowerCase()
        const ip=request.headers.get('cf-connecting-ip')
        if(!ip || address.length>254 || !/^[a-z0-9_.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(address)) return fail(400)
        const visitor=await hash(key+'|'+day+'|email|'+address)
        const sender=await hash(key+'|'+day+'|ip|'+ip)
        const challenge=crypto.randomUUID()
        const pin=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0')
        const digest=await hash(key+'|'+challenge+'|'+pin)
        const now=Date.now()
        await db.prepare('DELETE FROM bust_codes WHERE created<?').bind(now-86400000).run()
        const issued=await db.prepare(`INSERT INTO bust_codes(id,visitor,sender,digest,created)
          SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM bust_codes WHERE visitor=? AND created>?)
          AND (SELECT count(*) FROM bust_codes WHERE visitor=?)<4
          AND (SELECT count(*) FROM bust_codes WHERE sender=?)<12
          AND (SELECT count(*) FROM bust_codes)<?
          AND NOT EXISTS (SELECT 1 FROM bust_previews WHERE visitor=?)
          AND (SELECT count(*) FROM bust_previews WHERE day=?)<?`)
          .bind(challenge,visitor,sender,digest,now,visitor,now-60000,visitor,sender,all*5,visitor,day,all).run()
        if(!issued.meta.changes) return fail(429)
        const mail=await fetch('https://api.resend.com/emails',{
          method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
          body:JSON.stringify({from:env.RESEND_FROM,to:[address],subject:'Your Leva LLC portrait preview code',
            text:'Your verification code is '+pin+'. It expires in 10 minutes. If you did not request a preview, ignore this email.'}),
          signal:AbortSignal.timeout(12000)
        })
        return mail.ok ? reply({challenge}) : fail(502)
      }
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
    let visitor=await hash(key+'|'+day+'|'+ip)
    if(settings.byEmail) {
      const challenge=request.headers.get('x-challenge')
      const code=request.headers.get('x-code')
      if(!challenge || !code || !/^[0-9a-f-]{36}$/.test(challenge) || !/^\d{6}$/.test(code)) return fail(403)
      const digest=await hash(key+'|'+challenge+'|'+code)
      const cutoff=Math.max(Date.parse(day),Date.now()-600000)
      const row=await db.prepare(`UPDATE bust_codes SET tries=tries+1
        WHERE id=? AND created>=? AND tries<5 RETURNING visitor,digest`).bind(challenge,cutoff).first()
      if(!row?.visitor || row.digest!==digest) return fail(403)
      visitor=row.visitor
    }
    await db.prepare('DELETE FROM bust_previews WHERE day<?').bind(yesterday).run()
    // Reserve atomically before any billable work. Failed attempts still count.
    const reservation=await db.prepare(`INSERT INTO bust_previews(ticket,day,visitor)
      SELECT ?,?,? WHERE (SELECT count(*) FROM bust_previews WHERE day=?) < ?
      AND (SELECT count(*) FROM bust_previews WHERE day=? AND visitor=?) < ?`)
      .bind(id,day,visitor,day,all,day,visitor,settings.byEmail?1:perIP).run()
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
