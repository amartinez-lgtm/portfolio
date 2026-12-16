import test from 'node:test'
import assert from 'node:assert/strict'
import {report} from '../scripts/tripo-usage.mjs'

test('usage summary reads only account data and omits task identifiers',async()=>{
  const result=await report('test',async(url:string,init:RequestInit)=>{
    assert.equal(init.method,'GET')
    assert.equal(init.redirect,'error')
    assert.equal(new Headers(init.headers).get('Authorization'),'Bearer test')
    assert.ok(url.startsWith('https://openapi.tripo3d.ai/v3/account/'))
    if(url.endsWith('/balance')) return Response.json({data:{balance:'97'}})
    assert.ok(url.endsWith('/usage?limit=50&offset=0'))
    return Response.json({items:[{task_id:'private',credits_consumed:'3'},{status:'failed',credits_consumed:null}]})
  })
  assert.deepEqual(result,{balance:97,recentTasks:2,failed:1,reportedCredits:3,tasksWithoutCreditData:1})
})
test('missing usage data cannot be mistaken for zero spend',async()=>{
  await assert.rejects(report('test',async()=>Response.json({balance:123})))
})
