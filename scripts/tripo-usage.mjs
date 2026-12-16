import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'
import {pathToFileURL} from 'node:url'

export async function report(key, request=fetch) {
  if (!key?.trim()) throw Error('Missing key')
  async function read(path) {
    const response=await request('https://openapi.tripo3d.ai/v3/account/'+path,{
      method:'GET',redirect:'error',headers:{Authorization:'Bearer '+key.trim()},
      signal:AbortSignal.timeout(15000)
    })
    if (!response.ok) throw Error('Account request failed')
    const result=await response.json()
    if (result.code!=null && result.code!==0) throw Error('Account request failed')
    return result.data??result
  }
  const [account,usage]=await Promise.all([read('balance'),read('usage?limit=50&offset=0')])
  const rows=usage.items??usage
  const numeric=value=>(typeof value==='number'||(typeof value==='string'&&value.trim()!=='')) && Number.isFinite(Number(value))
  if (!numeric(account.balance)||!Array.isArray(rows)) throw Error('Unexpected account response')
  const credits=rows.map(row=>row.credits_consumed).filter(numeric)
  return {
    balance:Number(account.balance),recentTasks:rows.length,
    failed:rows.filter(row=>row.status==='failed').length,
    reportedCredits:credits.reduce((total,value)=>total+Number(value),0),
    tasksWithoutCreditData:rows.length-credits.length
  }
}

async function promptKey() {
  if (!process.stdin.isTTY) throw Error('Interactive terminal required')
  const output=new Writable({write(_chunk,_encoding,done){done()}})
  const rl=createInterface({input:process.stdin,output,terminal:true,historySize:0})
  process.stdout.write('Tripo API key (hidden) ')
  try { return await rl.question('') }
  finally { rl.close(); console.log() }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const summary=await report(process.env.TRIPO_API_KEY || await promptKey())
    console.log('Tripo account balance and latest 50 tasks across all projects')
    console.table(summary)
  } catch {
    console.error('Could not read usage. Check your Tripo API key and connection.')
    process.exitCode=1
  }
}
