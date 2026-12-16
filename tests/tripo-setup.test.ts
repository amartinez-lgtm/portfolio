import {test} from 'node:test'
import assert from 'node:assert/strict'
import {configure} from '../scripts/setup-tripo.mjs'

const input={account:'a'.repeat(32),token:'cf-local-test',key:'tripo-local-test',all:5,perIP:1}
const project={
  domains:['levallc.com'],production_branch:'main',
  canonical_deployment:{environment:'production',id:'current',latest_stage:{status:'success'}},
  deployment_configs:{production:{d1_databases:{OTHER:{id:'existing'}}}},
}
const result=(data:unknown)=>Response.json({success:true,result:data})

test('setup checks the account and cancellation sends no writes',async()=>{
  const request=async(url:string,init:RequestInit)=>{
    assert.equal(init.method,'GET')
    if(url.endsWith('/balance')) return Response.json({code:0,data:{balance:100}})
    if(url.endsWith('/portfolio')) return result(project)
    return result([])
  }
  assert.equal(await configure({...input,request,confirm:async()=>false}),false)
  await assert.rejects(configure({...input,request,all:0}),/positive/)
  await assert.rejects(configure({...input,request:async()=>Response.json({balance:0})}),/credits/)
})
test('guided setup only writes production settings and checks the deployment',async()=>{
  const writes:string[]=[]
  const request=async(url:string,init:RequestInit={})=>{
    const path=new URL(url).pathname
    const auth=new Headers(init.headers).get('Authorization')
    if(url.startsWith('https://levallc.com/')) {
      assert.equal(auth,null)
      return Response.json({enabled:true})
    }
    if(url.startsWith('https://openapi.tripo3d.ai/')) {
      assert.equal(auth,'Bearer '+input.key)
      assert.equal(path,'/v3/account/balance')
      return Response.json({data:{balance:100}})
    }
    assert.equal(auth,'Bearer '+input.token)
    if(init.method!=='GET') writes.push(path.split('/').pop()!)
    const body=JSON.parse(String(init.body??'{}'))
    if(init.method==='PATCH'){
      assert.deepEqual(Object.keys(body.deployment_configs),['production'])
      const {d1_databases,env_vars}=body.deployment_configs.production
      assert.deepEqual(d1_databases,{OTHER:{id:'existing'},BUST_DB:{id:'new-db'}})
      assert.deepEqual(env_vars.TRIPO_API_KEY,{type:'secret_text',value:input.key})
      assert.equal(env_vars.BUST_PER_IP_LIMIT.value,'1')
      assert.equal(env_vars.BUST_DAILY_LIMIT.value,'5')
      return result(body)
    }
    if(path.endsWith('/portfolio')) return result(project)
    if(path.endsWith('/database')) return result(init.method==='GET'?[]:{uuid:'new-db'})
    if(path.endsWith('/query')) return result([{success:true}])
    if(path.endsWith('/retry')) return result({id:'new-deploy'})
    if(path.endsWith('/new-deploy')) return result({latest_stage:{name:'deploy',status:'success'}})
    throw Error('Unexpected request')
  }
  assert.equal(await configure({...input,request,confirm:async()=>true}),true)
  assert.deepEqual(writes,['database','query','query','query','portfolio','retry'])
})
