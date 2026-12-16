import test from 'node:test'
import assert from 'node:assert/strict'
import { onRequestGet, onRequestPost } from '../functions/api/bust-preview.ts'

const origin='https://example.com'
function request(ip='203.0.113.5',consent='yes',ticket?:string) {
  const bytes=new Uint8Array([255,216,255,0,255,217])
  return new Request(origin+'/api/bust-preview',{method:'POST',headers:{
    origin,'content-type':ticket?'application/json':'image/jpeg',
    'content-length':String(bytes.length),'cf-connecting-ip':ip,'x-photo-consent':consent,
  },body:ticket?JSON.stringify({ticket}):bytes})
}
const env={TRIPO_API_KEY:'test'}
test('only the key is required and the emergency switch disables generation',async()=>{
  assert.deepEqual(await onRequestGet({request:request(),env}).json(),{enabled:true})
  for(const config of [{},{TRIPO_API_KEY:' '},{...env,BUST_PREVIEWS_DISABLED:'true'}]){
    const ctx={request:request(),env:config}
    assert.deepEqual(await onRequestGet(ctx).json(),{enabled:false})
    assert.equal((await onRequestPost(ctx)).status,503)
  }
})
test('unlimited submissions with consent and private expiring receipts',async t=>{
  const post=(request:Request)=>onRequestPost({env,request})
  let calls=0
  t.mock.method(globalThis,'fetch',async (url:string,init:RequestInit)=>{
    calls++
    assert.equal(new Headers(init.headers).get('Authorization'),'Bearer test')
    if(url.endsWith('/files')) {
      assert.ok(init.body instanceof FormData && init.body.has('file'))
      return Response.json({data:{file_token:'file_example'}})
    }
    if(url.endsWith('/image-to-model')) {
      assert.equal(JSON.parse(String(init.body)).input,'file_example')
      return Response.json({task_id:'test-job'})
    }
    if(url.endsWith('/tasks/test-job')) return Response.json(calls===3
      ?{status:'running',progress:45}:{status:'success',output:{model_url:origin+'/sample.glb'}})
    throw Error()
  })
  assert.equal((await post(request(undefined,'no'))).status,400)
  assert.equal(calls,0)
  const start=await post(request())
  assert.equal(start.status,202)
  const {ticket}=await start.json()
  assert.equal((await post(request(undefined,'yes',crypto.randomUUID()))).status,404)
  assert.deepEqual(await (await post(request(undefined,'yes',ticket))).json(),{state:'running',progress:45})
  assert.deepEqual(await (await post(request(undefined,'yes',ticket))).json(),{state:'ready',url:origin+'/sample.glb'})
  assert.equal(ticket.includes('test-job'),false)
  const changed=(ticket[0]==='a'?'b':'a')+ticket.slice(1)
  assert.equal((await post(request(undefined,'yes',changed))).status,404)
  assert.equal((await onRequestPost({request:request(undefined,'yes',ticket),env:{TRIPO_API_KEY:'other'}})).status,404)
  const later=Date.now()+7200001
  t.mock.method(Date,'now',()=>later)
  assert.equal((await post(request(undefined,'yes',ticket))).status,404)
  assert.equal(calls,4)
  for(let i=0;i<12;i++) assert.equal((await post(request())).status,202)
  assert.equal(calls,28)
})
test('reject cross-origin posts and malformed photos before calling Tripo',async t=>{
  const api=t.mock.method(globalThis,'fetch',()=>{throw Error()})
  const other=request()
  other.headers.set('origin','https://elsewhere.example')
  assert.equal((await onRequestPost({request:other,env})).status,403)
  const invalid=request()
  invalid.headers.set('content-length','3')
  assert.equal((await onRequestPost({request:invalid,env})).status,400)
  assert.equal(api.mock.callCount(),0)
})
