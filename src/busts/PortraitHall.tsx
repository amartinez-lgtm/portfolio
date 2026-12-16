import { useEffect, useRef, useState } from 'react'
import { createHall, portraits } from './hall'
import './PortraitHall.css'

export default function PortraitHall({covered=false}:{covered?:boolean}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const hall=useRef<ReturnType<typeof createHall>>()
  const [index,setIndex]=useState(-1)
  const [playing,setPlaying]=useState(false)
  const [status,setStatus]=useState('loading')
  const [idle,setIdle]=useState(false)
  const timer=useRef<number>()

  function wake() {
    setIdle(false)
    clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>setIdle(true),3500)
  }
  useEffect(()=>{
    try {
      hall.current=createHall(canvas.current!,(state,i,active)=>{
        setIndex(i)
        setPlaying(active)
        setStatus(state)
      })
    } catch {
      setStatus('failed')
    }
    return ()=>{
      clearTimeout(timer.current)
      hall.current?.dispose()
    }
  },[])
  useEffect(()=>{ hall.current?.cover(covered) },[covered])
  useEffect(()=>{ if(status==='ready') wake() },[status])

  return <section className="hall" aria-label="Portrait tour"
    data-idle={idle && playing && status==='ready'}
    onPointerMove={wake} onPointerDown={wake} onFocus={wake}>
    <canvas ref={canvas} aria-label="Guided 3D tour of five portrait busts"
      onClick={e=>{
        const hit=hall.current?.pick(e.clientX,e.clientY)
        if(hit!==undefined && hit>=0) hall.current?.jump(hit)
      }} />
    <nav aria-label="Shop">
      <a href="/store/">← Store</a>
      <a href="/gallery/#grid">Grid</a>
      <a href="/busts/#commission">Request a bust</a>
    </nav>
    {status==='ready' ? <div className="hall-controls">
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
