import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { onRequestGet, onRequestPost } from '../functions/api/bust-preview.ts'

const origin='https://example.com'
function request(ip='203.0.113.5',consent='yes',ticket?:string) {
  const bytes=new Uint8Array([255,216,255,0,255,217])
  return new Request(origin+'/api/bust-preview',{method:'POST',headers:{
    origin,'content-type':ticket?'application/json':'image/jpeg',
    'content-length':String(bytes.length),'cf-connecting-ip':ip,'x-photo-consent':consent,
  },body:ticket?JSON.stringify({ticket}):bytes})
}
function fixture() {
  const db=new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('../migrations/0001_bust_previews.sql',import.meta.url),'utf8'))
  db.exec(readFileSync(new URL('../migrations/0002_bust_codes.sql',import.meta.url),'utf8'))
  const BUST_DB={prepare(sql:string){
    const statement=db.prepare(sql)
    return {bind(...args:(number|string)[]){
      return {
        async run(){return {meta:{changes:Number(statement.run(...args).changes)}}},
        async first(){return statement.get(...args) as {task:string}|null},
      }
    }}
  }}
  return {TRIPO_API_KEY:'test',BUST_DB,BUST_DAILY_LIMIT:'2',BUST_PER_IP_LIMIT:'1'}
}
test('generation stays off without credentials, DB and both caps',async()=>{
  const ctx={request:request(),env:{}}
  assert.deepEqual(await onRequestGet(ctx).json(),{enabled:false})
  assert.equal((await onRequestPost(ctx)).status,503)
  assert.equal((await onRequestPost({...ctx,env:{...fixture(),BUST_DAILY_LIMIT:'0'}})).status,503)
})
test('consent, atomic budgets, private progress and result lookup',async t=>{
  const env=fixture()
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
  assert.equal((await post(request())).status,429)
  assert.equal((await post(request('203.0.113.6'))).status,202)
  assert.equal((await post(request('203.0.113.7'))).status,429)
  assert.equal(calls,6)
})

test('verified email quota survives a change of network',async t=>{
  const env={...fixture(),BUST_IDENTITY:'email',RESEND_API_KEY:'fake',RESEND_FROM:'test@example.org'}
  const post=(request:Request)=>onRequestPost({request,env})
  let pin=''
  t.mock.method(globalThis,'fetch',async(url:string,init:RequestInit)=>{
    if(url.endsWith('/emails')) {
      pin=JSON.parse(String(init.body)).text.match(/\d{6}/)[0]
      return Response.json({id:'sent'})
    }
    return Response.json(url.endsWith('/files')?{file_token:'test'}:{task_id:'test-id'})
  })
  const send=()=>post(new Request(origin+'/api/bust-preview',{method:'POST',
    headers:{origin,'content-type':'application/json','cf-connecting-ip':'203.0.113.5'},
    body:JSON.stringify({email:'Visitor@Example.org'})}))
  const {challenge}=await (await send()).json()
  assert.equal(pin.length,6)
  assert.equal((await send()).status,429)
  const submit=(ip:string,code:string)=>{
    const r=request(ip)
    r.headers.set('x-code',code)
    r.headers.set('x-challenge',challenge)
    return post(r)
  }
  assert.equal((await post(request())).status,403)
  assert.equal((await submit('203.0.113.5',pin==='000000'?'111111':'000000')).status,403)
  assert.equal((await submit('203.0.113.5',pin)).status,202)
  assert.equal((await submit('203.0.113.6',pin)).status,429)
})
