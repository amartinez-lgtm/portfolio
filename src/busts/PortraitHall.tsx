import { useEffect, useRef, useState } from 'react'
import { createHall, portraits, type View } from './hall'

export default function PortraitHall() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const hall = useRef<ReturnType<typeof createHall>>()
  const [index,setIndex] = useState(Math.floor(portraits.length/2))
  const [view,setView] = useState<View>(()=>window.innerWidth>760 ? 'Hall' : 'Portrait')
  const [state,setState] = useState<'loading'|'ready'|'failed'|'unavailable'>('loading')
  const drag = useRef<{id:number;x:number;y:number;moved:boolean} | null>(null)

  useEffect(() => {
    try {
      hall.current = createHall(canvas.current!,setState)
    } catch {
      setState('unavailable')
    }
    return () => hall.current?.dispose()
  },[])
  useEffect(() => { hall.current?.select(index,view) },[index,view])

  const step = (delta:number) => setIndex(i => (i+delta+portraits.length)%portraits.length)
  const current = portraits[index]
  return <section className="hall" aria-label="Portrait hall">
    <div className="hall-stage">
      <canvas ref={canvas} tabIndex={0} aria-label="3D portrait. Use left and right arrows to walk, A and D to rotate."
        onKeyDown={e=>{
          if(e.key==='ArrowRight') step(1)
          if(e.key==='ArrowLeft') step(-1)
          if(e.key==='a' || e.key==='d') hall.current?.rotate(e.key==='a' ? -.24 : .24,0)
        }}
        onPointerDown={e=>{
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
        }}
        onPointerUp={e=>{
          if(!drag.current || drag.current.moved) return
          const hit=hall.current?.pick(e.clientX,e.clientY)
          if(hit!==undefined && hit>=0) {
            setIndex(hit)
            setView(view==='Portrait' && index===hit ? 'Detail' : 'Portrait')
          }
        }}
        onLostPointerCapture={()=>{drag.current=null}}
        onPointerMove={e=>{
          const last=drag.current
          if(!last || e.pointerId!==last.id) return
          if(!last.moved && Math.hypot(e.clientX-last.x,e.clientY-last.y)<4) return
          last.moved=true
          hall.current?.rotate((e.clientX-last.x)*.013,(e.clientY-last.y)*.012)
          last.x=e.clientX
          last.y=e.clientY
        }}
      />
      <div className="hall-views">
        {(['Hall','Portrait','Detail'] as const).map(mode=>
          <button key={mode} aria-pressed={view===mode} onClick={()=>{
            setView(mode)
            if(view===mode) hall.current?.select(index,mode)
          }}>{mode}</button>)}
      </div>
      <button className="hall-prev" aria-label="Previous portrait" onClick={()=>step(-1)}>←</button>
      <button className="hall-next" aria-label="Next portrait" onClick={()=>step(1)}>→</button>
      <div className="hall-caption" aria-live="polite">
        <strong>{current.title}</strong>
        <span>{state==='ready' ? 'Select a bust · Drag to rotate · Use arrows to walk' :
          state==='loading' ? 'Loading sculpture…' : state==='failed' ? 'Model unavailable. Try another portrait.' :
          '3D requires WebGL. You can still request a quote below.'}</span>
      </div>
    </div>
    <div className="hall-list">
      {portraits.map((item,i)=><button key={item.id} aria-label={`View ${item.title}`} aria-pressed={i===index} onClick={()=>setIndex(i)}>{item.title}</button>)}
    </div>
  </section>
}
