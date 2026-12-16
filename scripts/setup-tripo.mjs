// Run locally with Node 22+. No keys are written to disk or passed as CLI arguments.
import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'

const project='/pages/projects/portfolio'
const site='https://levallc.com'
const dbName='leva-bust-previews'

export async function configure({account,token,key,all,perIP,identity="ip",confirm,request=fetch}) {
  if(!/^[a-f0-9]{32}$/i.test(account) || !token || !key) throw Error('Provide the Cloudflare account ID and both credentials.')
  if(!Number.isSafeInteger(all) || !Number.isSafeInteger(perIP) || perIP<1 || all<perIP)
    throw Error('Use positive whole numbers with the per-IP cap no higher than the total.')

  async function call(url,secret,method='GET',data) {
    const response=await request(url,{
      method,redirect:'error',signal:AbortSignal.timeout(30000),
      headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},
      body:data ? JSON.stringify(data) : undefined,
    })
    const body=await response.json().catch(()=>null)
    if(!response.ok || !body || body.success===false)
      throw Error(method+' '+new URL(url).pathname+' failed (HTTP '+response.status+'). Check credentials and permissions.')
    return body
  }
  const cf=async(path,method,data)=>(await call('https://api.cloudflare.com/client/v4/accounts/'+account+path,token,method,data)).result
  const check=await call('https://openapi.tripo3d.ai/v3/account/balance',key)
  if(check.status==='error' || (check.code!=null && check.code!==0) || !(Number((check.data??check).balance)>0))
    throw Error('Tripo reported no available credits or could not verify the key. No changes made.')
  const info=await cf(project)
  if(!info.domains?.includes('levallc.com') || info.production_branch!=='main')
    throw Error('This Pages project does not match levallc.com on main.')
  const production=info.deployment_configs.production
  if(!['email','ip'].includes(identity)) throw Error('Choose email or IP verification.')
  if(identity==='email' && (!production.env_vars?.RESEND_API_KEY || !production.env_vars?.RESEND_FROM))
    throw Error('Email codes need RESEND_API_KEY and RESEND_FROM in production Pages settings. Set those first or choose IP mode.')
  const deployment=info.canonical_deployment
  if(!deployment?.id || deployment.environment!=='production' || deployment.latest_stage?.status!=='success')
    throw Error('Wait for a successful production deployment first.')
  const databases=production.d1_databases??{}
  let id=databases.BUST_DB?.id
  if(!id) {
    const list=await cf('/d1/database?name='+dbName)
    id=list.find(db=>db.name===dbName)?.uuid
  }
  const sql=(await Promise.all(['0001_bust_previews','0002_bust_codes'].map(name=>
    readFile(new URL('../migrations/'+name+'.sql',import.meta.url),'utf8')))).join('\n')
  if(!await confirm({all,perIP,create:!id})) return false
  if(!id) id=(await cf('/d1/database','POST',{name:dbName})).uuid
  if(!id) throw Error('D1 did not return a database ID.')
  for(const statement of sql.split(';').map(s=>s.trim()).filter(Boolean)) {
    const rows=await cf('/d1/database/'+id+'/query','POST',{sql:statement})
    if(!rows?.[0]?.success) throw Error('The D1 migration failed.')
  }
  const update=await cf(project,'PATCH',{deployment_configs:{production:{
    wrangler_config_hash:production.wrangler_config_hash,
    d1_databases:{...databases,BUST_DB:{id}},
    env_vars:{
      TRIPO_API_KEY:{type:'secret_text',value:key},
      BUST_DAILY_LIMIT:{type:'plain_text',value:String(all)},
      BUST_PER_IP_LIMIT:{type:'plain_text',value:String(perIP)},
      BUST_IDENTITY:{type:'plain_text',value:identity},
    },
  }}})
  const applied=update.deployment_configs?.production
  if(applied?.d1_databases?.BUST_DB?.id!==id || applied.env_vars?.TRIPO_API_KEY?.type!=='secret_text')
    throw Error('Cloudflare did not confirm the production bindings. Check Pages settings.')
  const current=await cf(project)
  if(current.canonical_deployment?.id!==deployment.id) throw Error('Production changed. Check the latest deployment before retrying.')
  const retry=await cf(project+'/deployments/'+deployment.id+'/retry','POST')
  if(!retry?.id) throw Error('Check the production deployment in Cloudflare Pages.')
  for(let i=0;i<60;i++) {
    const run=await cf(project+'/deployments/'+retry.id)
    if(run.latest_stage?.status==='failure') throw Error('Cloudflare build failed. Check Pages deployment logs.')
    if(run.latest_stage?.name==='deploy' && run.latest_stage.status==='success') {
      const status=await request(site+'/api/bust-preview',{cache:'no-store',signal:AbortSignal.timeout(10000)})
      if(status.ok && (await status.json()).enabled===true) return true
    }
    await wait(5000)
  }
  throw Error('Cloudflare has not confirmed activation yet. Check the deployment and API status.')
}

async function main() {
  if(!process.stdin.isTTY) throw Error('Run from an interactive terminal.')
  let muted=false
  const output=new Writable({write(chunk,_,done){ if(!muted) process.stdout.write(chunk); done() }})
  const rl=createInterface({input:process.stdin,output,terminal:true,historySize:0})
  async function ask(label,hidden=false) {
    process.stdout.write(label+' ')
    muted=hidden
    try { return (await rl.question('')).trim() }
    finally { muted=false; if(hidden) console.log() }
  }
  try {
    console.log('Leva LLC · Production setup for '+site+'/create')
    console.log('Use a scoped Cloudflare token with Pages Edit and D1 Edit. Secret input stays hidden.')
    const account=process.env.CLOUDFLARE_ACCOUNT_ID || await ask('Cloudflare account ID')
    const token=process.env.CLOUDFLARE_API_TOKEN || await ask('Cloudflare API token',true)
    const key=process.env.TRIPO_API_KEY || await ask('Tripo API key',true)
    const all=Number(process.env.BUST_DAILY_LIMIT || await ask('Maximum attempts per UTC day'))
    const perIP=1
    console.log('Email mode uses your existing Resend settings. IP mode shares one attempt across a network.')
    const identity=(await ask('One attempt per UTC day. Type email for verified email or ip for IP address')).toLowerCase()
    const ok=await configure({account,token,key,all,perIP,identity,confirm:async({create})=>{
      console.log('Tripo key and Pages project verified. No model generation requested.')
      console.log((create?'Create':'Reuse')+' D1, set production bindings and redeploy. Visitors can spend Tripo credits up to '+all+' attempts daily, '+perIP+' per '+identity+'.')
      return await ask('Type ENABLE to proceed')==='ENABLE'
    }})
    console.log(ok?'Preview endpoint enabled. Test one approved photo at '+site+'/create':'Cancelled before making changes.')
  } finally { rl.close() }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  main().catch(error=>{console.error(error.message);process.exitCode=1})
}
