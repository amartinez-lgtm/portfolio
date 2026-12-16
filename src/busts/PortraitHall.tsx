import { useEffect, useRef, useState } from 'react'
import { createHall, portraits } from './hall'
import SpinView from './SpinView'
import './PortraitHall.css'

export default function PortraitHall({covered=false}:{covered?:boolean}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const hall=useRef<ReturnType<typeof createHall>>()
  const [index,setIndex]=useState(-1)
  const [playing,setPlaying]=useState(false)
  const [status,setStatus]=useState('loading')
  const [idle,setIdle]=useState(false)
  const compare=useRef<HTMLDialogElement>(null)
  const [inspecting,setInspecting]=useState(-1)
  const [closeUp,setCloseUp]=useState(false)
  const [missing,setMissing]=useState<string[]>([])
  const inspected=portraits[inspecting]
  const resumeTimer=useRef<number>()
  function delayResume() {
    clearTimeout(resumeTimer.current)
    if(playing) resumeTimer.current=window.setTimeout(()=>compare.current?.close(),12000)
  }
  function inspect(i:number) {
    if(i<0) return
    hall.current?.cover(true)
    setInspecting(i)
    setPhoto(0)
    compare.current?.showModal()
    delayResume()
  }
  const [photo,setPhoto]=useState(0)
  const piece=portraits[index]
  const timer=useRef<number>()

  function wake() {
    setIdle(false)
    clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>setIdle(true),3500)
  }
  useEffect(()=>{
    try {
      hall.current=createHall(canvas.current!,(state,i,active,close)=>{
        setCloseUp(close)
        setIndex(i)
        setPlaying(active)
        setStatus(state)
      })
    } catch {
      setStatus('failed')
    }
    return ()=>{
      clearTimeout(timer.current)
      clearTimeout(resumeTimer.current)
      hall.current?.dispose()
    }
  },[])
  useEffect(()=>{ hall.current?.cover(covered || !!inspected) },[covered,inspected])
  useEffect(()=>{ if(status==='ready') wake() },[status])

  return <section className="hall" aria-label="Portrait tour"
    data-idle={idle && playing && status==='ready'}
    onPointerMove={wake} onPointerDown={wake} onFocus={wake}>
    <canvas ref={canvas} aria-label="Guided 3D tour of five portrait busts"
      onClick={e=>{
        const hit=hall.current?.pick(e.clientX,e.clientY)
        if(hit!==undefined && hit>=0) inspect(hit)
      }} />
    <nav aria-label="Shop">
      <a href="/store/">← Store</a>
      <a href="/gallery/#grid">Grid</a>
    </nav>
    <a className="hall-journey" href="/busts/#generate">Start your bust journey <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></a>
    {closeUp && piece?.photos[0] && !missing.includes(piece.photos[0]) &&
      <button className="print-peek" key={piece.id} onClick={()=>inspect(index)}>
        <img src={piece.photos[0]} alt={piece.title+' finished print'}
          onError={()=>setMissing(list=>[...list,piece.photos[0]])}/>
        <span>Actual print</span>
      </button>}
    <dialog className="print-dialog" ref={compare} aria-label="Inspect portrait"
      onPointerDown={()=>clearTimeout(resumeTimer.current)} onPointerUp={delayResume}
      onPointerCancel={delayResume} onKeyDown={delayResume} onClose={()=>{
        clearTimeout(resumeTimer.current)
        setInspecting(-1)
        wake()
      }}>
      {inspected && <>
        <button className="return-tour" onClick={()=>compare.current?.close()}>{playing?'Resume tour':'Back to hall'} ×</button>
        <div className="print-pair">
          <SpinView models={[{url:inspected.url,label:inspected.title,yaw:inspected.yaw}]}/>
          {!!inspected.photos.length && <figure>
            <img src={inspected.photos[photo]} alt={inspected.title+' finished print'} />
            <figcaption>Actual print</figcaption>
          </figure>}
        </div>
        {inspected.photos.length>1 && inspected.photos.map((src,i)=>
          <button key={src} aria-label={'Photo '+(i+1)} aria-pressed={photo===i} onClick={()=>setPhoto(i)}>{i+1}</button>)}
        <p>Drag to rotate{playing?' · Tour resumes after 12 seconds of inactivity':''}</p>
      </>}
    </dialog>
    {status==='ready' ? <div className="hall-controls">
      {piece && <button className="inspect-link" onClick={()=>inspect(index)}>Rotate portrait</button>}
      <strong>{index<0?'Portrait Hall':portraits[index].title}</strong>
      <div>
        <button aria-label="Return to entrance" title="Return to entrance" onClick={()=>hall.current?.jump(-1)}>
          <svg viewBox="0 0 24 24"><path d="M4 21V10a8 8 0 0 1 16 0v11M8 21V10a4 4 0 0 1 8 0v11M2 21h20"/></svg>
        </button>
        <button aria-label="Previous portrait" onClick={()=>hall.current?.step(-1)}>‹</button>
        <button className="tour-play" aria-label={playing?'Pause tour':'Play tour'} onClick={()=>hall.current?.toggle()}>
          <svg viewBox="0 0 24 24"><path d={playing?'M7 5h3v14H7zM14 5h3v14h-3z':'M7 4l13 8-13 8z'}/></svg>
        </button>
        <button aria-label="Next portrait" onClick={()=>hall.current?.step(1)}>›</button>
      </div>
    </div> : <div className="hall-status" role="status">
      {status==='loading'?'Loading portraits…':<>Tour unavailable. <a href="/gallery/#grid">View the gallery</a></>}
    </div>}
  </section>
}
