import { useEffect, useRef, useState } from 'react'
import { bustComparison } from '../data/bustComparison'
import SpinView from './SpinView'
import './BustJourney.css'

const endpoint='/api/bust-preview'

// Resize locally and discard the original file's metadata before uploading.
async function portrait(file:File) {
  if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>12*1024*1024) throw Error()
  const image=await createImageBitmap(file)
  const size=Math.min(1,1600/Math.max(image.width,image.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(image.width*size)
  canvas.height=Math.round(image.height*size)
  const context=canvas.getContext('2d')!
  context.fillStyle='white'
  context.fillRect(0,0,canvas.width,canvas.height)
  context.drawImage(image,0,0,canvas.width,canvas.height)
  image.close()
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(),'image/jpeg',.88))
}

function Example() {
  if(!bustComparison) return null
  const {subject,ai,lidar}=bustComparison
  return <details className="journey-example">
    <summary>Compare a photo model with a LiDAR scan</summary>
    <p>{subject} · Drag either model to rotate both. A photo model estimates the hidden surfaces. LiDAR measures the surfaces visible to the scanner.</p>
    <SpinView models={[{...ai,label:'Tripo AI'},{...lidar,label:'LiDAR scan'}]}/>
  </details>
}

export default function BustJourney({quote}:{quote:(preview:boolean)=>void}) {
  const [enabled,setEnabled]=useState<boolean>()
  const [verify,setVerify]=useState(false)
  const [email,setEmail]=useState('')
  const [code,setCode]=useState('')
  const [challenge,setChallenge]=useState('')
  const [sending,setSending]=useState(false)
  const [image,setImage]=useState<Blob>()
  const [source,setSource]=useState('')
  const [consent,setConsent]=useState(false)
  const [busy,setBusy]=useState('')
  const [progress,setProgress]=useState(0)
  const [error,setError]=useState('')
  const [model,setModel]=useState('')
  const active=useRef<AbortController>()
  useEffect(()=>{
    const check=new AbortController()
    fetch(endpoint,{signal:check.signal}).then(r=>r.json()).then(data=>{setVerify(!!data.verifyEmail); setEnabled(data.enabled===true)})
      .catch(()=>{if(!check.signal.aborted) setEnabled(false)})
    return ()=>{check.abort();active.current?.abort()}
  },[])
  useEffect(()=>{
    if(!image) return
    const url=URL.createObjectURL(image)
    setSource(url)
    return ()=>URL.revokeObjectURL(url)
  },[image])
  function reset() {
    setModel('')
    setConsent(false)
    setImage(undefined)
    setSource('')
    setError('')
    setProgress(0)
  }
  async function sendCode() {
    setError('')
    setSending(true)
    try {
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})})
      if(response.status===429) {setError('A code was already requested recently or the daily limit was reached.'); return}
      if(!response.ok) throw Error()
      setChallenge((await response.json()).challenge)
      setCode('')
    } catch { setError('Unable to send a code. Check your address or request a quote.') }
    finally { setSending(false) }
  }
  async function generate() {
    if(!image || !consent || busy || !enabled) return
    const controller=new AbortController()
    active.current=controller
    const signal=controller.signal
    setError('')
    setBusy('Sending your portrait…')
    setProgress(0)
    try {
      const start=await fetch(endpoint,{method:'POST',headers:{'X-Photo-Consent':'yes',...(verify?{'X-Challenge':challenge,'X-Code':code}:{})},body:image,signal})
      if(start.status===403 && verify) {setError('Check the code or request a new one. Codes expire after 10 minutes.'); return}
      if(start.status===429) { setError('Today’s free preview limit has been reached. Try tomorrow or request a quote.'); return }
      if(!start.ok) throw Error()
      const {ticket}=await start.json()
      if(!ticket) throw Error()
      setBusy('Waiting for Tripo AI…')
      for(let i=0;i<150;i++) {
        await new Promise(resolve=>setTimeout(resolve,4000))
        if(signal.aborted) return
        const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket}),signal})
        if(!response.ok) throw Error()
        const job=await response.json()
        if(job.state==='ready' && job.url) { setModel(job.url); return }
        if(job.state==='failed') throw Error()
        setBusy(job.state==='running'?'Building your 3D model…':'Waiting for Tripo AI…')
        setProgress(job.progress||0)
      }
      setError('The preview is taking longer than expected. You can still request a quote.')
    } catch {
      if(!signal.aborted) setError('We couldn’t finish the preview. Try again later or request a quote.')
    } finally {
      if(!signal.aborted) setBusy('')
    }
  }
  return <section className="journey">
    <p className="bust-label">XYZ / Portrait studio</p>
    <h1>{model?'Your 3D preview':'Generate from a photo'}</h1>
    {model ? <>
      <SpinView models={[{url:model,label:'Tripo AI · Drag to rotate'}]}/>
      <p>This is a temporary concept. I’ll review the likeness and prepare the final bust separately. Your preview isn’t attached to the quote email.</p>
      <button className="generate" onClick={()=>quote(true)}>I like it · Request a quote →</button>
      <button onClick={reset}>Try another photo</button>
    </> : <>
      <p>Preview a bust in 3D for free before you decide. Choose a well-lit, front-facing photo of one person, framed from the shoulders up.</p>
      {enabled===undefined ? <p role="status">Checking availability…</p> : !enabled ?
        <p className="journey-message">Free previews are currently unavailable. You can still request a custom bust from a photo or a 3D scan.</p> :
        <div className="journey-input">
          {source && <img src={source} alt="Your selected portrait"/>}
          <div>
            {!busy && <label>Choose a photo · JPG, PNG or WebP up to 12 MB
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{
                const file=e.target.files?.[0]
                if(!file) return
                e.target.value=''
                reset()
                setBusy('Preparing your photo…')
                try { setImage(await portrait(file)) }
                catch { setError('Choose a valid JPG, PNG or WebP under 12 MB.') }
                finally { setBusy('') }
              }}/>
            </label>}
            {!busy && verify && <div className="verification">
              <label>One free preview per email each day
                <input type="email" autoComplete="email" placeholder="Email address" value={email} disabled={sending}
                  onChange={e=>{setEmail(e.target.value); setChallenge(''); setCode('')}} />
              </label>
              <button disabled={sending || !email.includes('@')} onClick={sendCode}>{sending?'Sending…':challenge?'Resend code':'Email me a code'}</button>
              {challenge && <label>Enter the six-digit code sent to {email}
                <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
                  onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/>
              </label>}
            </div>}
            {!busy && <label className="permission">
              <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>
              I have permission to share this person’s photo and agree to send it to Tripo AI to generate a 3D preview.
            </label>}
            {busy ? <div role="status">{busy} {progress>0 && progress+'%'}
              <progress aria-label="Generation progress" value={progress||undefined} max={100}/>
              <p>Keep this window open to see the result.</p>
            </div> : <button className="generate" disabled={!image || !consent || sending || (verify && (!challenge || code.length!==6))} onClick={generate}>Generate for free →</button>}
            {error && <p role="alert">{error}</p>}
          </div>
        </div>}
      <button onClick={()=>quote(false)}>Request a quote without a preview →</button>
    </>}
    <Example/>
  </section>
}
