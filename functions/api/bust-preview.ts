interface Env {
  TRIPO_API_KEY?:string
  BUST_PREVIEWS_DISABLED?:string
}
type Context={request:Request; env:Env}
function previewKey(env:Env) {
  return env.BUST_PREVIEWS_DISABLED==='true' ? undefined : env.TRIPO_API_KEY?.trim()
}
function reply(body:object,status=200) {
  return Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
}
export function onRequestGet({env}:Context) {
  return reply({enabled:!!previewKey(env)})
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
// The browser holds an authenticated, encrypted task reference. No visitor
// record, photo, model URL or account identifier is persisted by the site.
const encoder=new TextEncoder()
async function receiptKey(key:string) {
  const bytes=await crypto.subtle.digest('SHA-256',encoder.encode('leva/bust-preview/v1/'+key))
  return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
}
async function issue(key:string,task:string) {
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const payload=encoder.encode(JSON.stringify({task,expires:Date.now()+2*60*60*1000}))
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await receiptKey(key),payload)
  return btoa(String.fromCharCode(...iv,...new Uint8Array(data)))
}
async function redeem(key:string,ticket:unknown) {
  if(typeof ticket!=='string' || ticket.length>2048) return
  try {
    const bytes=Uint8Array.from(atob(ticket),c=>c.charCodeAt(0))
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await receiptKey(key),bytes.slice(12))
    const {task,expires}=JSON.parse(new TextDecoder().decode(data))
    if(expires>Date.now() && typeof task==='string') return task
  } catch {
    // Invalid receipts never reach the provider.
    return
  }
}
export async function onRequestPost({request,env}:Context) {
  const fail=(status:number)=>reply({state:'unavailable'},status)
  const key=previewKey(env)
  if(!key) return fail(503)
  if(request.headers.get('origin')!==new URL(request.url).origin) return fail(403)
  const type=request.headers.get('content-type')
  let stage='status'
  try {
    if(type==='application/json') {
      if(Number(request.headers.get('content-length'))>4096) return fail(413)
      const body=await request.json().catch(()=>null)
      const task=await redeem(key,body?.ticket)
      if(!task) return fail(404)
      const job=await tripo(key,'tasks/'+encodeURIComponent(task))
      if(job.status==='success') {
        const url=job.output?.model_url??job.output?.model
        if(typeof url!=='string' || new URL(url).protocol!=='https:') return fail(502)
        return reply({state:'ready',url})
      }
      if(!['queued','running'].includes(job.status)) return reply({state:'failed'})
      return reply({state:job.status,progress:Math.max(0,Math.min(99,Number(job.progress)||0))})
    }
    if(type!=='image/jpeg' || request.headers.get('x-photo-consent')!=='yes') return fail(400)
    const max=4*1024*1024
    const size=Number(request.headers.get('content-length'))
    if(!size || size>max) return fail(413)
    const bytes=new Uint8Array(await request.arrayBuffer())
    if(bytes.length!==size || bytes[0]!==255 || bytes[1]!==216 || bytes[2]!==255 ||
       bytes.at(-2)!==255 || bytes.at(-1)!==217) return fail(400)
    stage='upload'
    const form=new FormData()
    form.append('file',new Blob([bytes],{type:'image/jpeg'}),'portrait.jpg')
    const upload=await tripo(key,'files',form)
    if(!upload.file_token) return fail(502)
    stage='generation'
    const job=await tripo(key,'generation/image-to-model',JSON.stringify({
      input:upload.file_token,model:'v3.1-20260211',texture:false,pbr:false
    }))
    if(typeof job.task_id!=='string' || !job.task_id) return fail(502)
    console.info('bust_preview_submitted')
    const ticket=await issue(key,job.task_id)
    return reply({ticket,state:'queued'},202)
  } catch {
    console.error('bust_preview_error',stage)
    return fail(502)
  }
}
