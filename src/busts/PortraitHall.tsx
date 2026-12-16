import { useEffect, useRef, useState } from 'react'
import { createHall, portraits, type View } from './hall'
import './PortraitHall.css'

const movement:Record<string,string>={arrowup:'w',arrowdown:'s',w:'w',a:'a',s:'s',d:'d'}

export default function PortraitHall() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const hall = useRef<ReturnType<typeof createHall>>()
  const [index,setIndex] = useState(Math.floor(portraits.length/2))
  const [view,setView] = useState<View>('Hall')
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

  function step(delta:number) {
    setIndex(i => (i+delta+portraits.length)%portraits.length)
    setView('Portrait')
  }
  const current = portraits[index]
  return <section className="hall" aria-label="Portrait hall">
    <div className="hall-stage">
      <canvas ref={canvas} tabIndex={0} aria-label="Drag to look around. Walk with WASD or up and down arrows. Left and right arrows select portraits."
        onKeyDown={e=>{
          if(e.key==='ArrowRight') step(1)
          if(e.key==='ArrowLeft') step(-1)
          const key=movement[e.key.toLowerCase()]
          if(key && view==='Hall') {
            e.preventDefault()
            hall.current?.move(key,true)
          }
        }}
        onKeyUp={e=>hall.current?.move(movement[e.key.toLowerCase()],false)}
        onBlur={()=>hall.current?.stop()}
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
          hall.current?.rotate((e.clientX-last.x)*.005,(e.clientY-last.y)*.005)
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
      {view==='Hall' && <div className="hall-walk">
        {([['w','Forward','↑'],['s','Backward','↓']] as const).map(([key,label,arrow])=>
          <button key={key} aria-label={label} onPointerDown={e=>{
            e.currentTarget.setPointerCapture(e.pointerId)
            hall.current?.move(key,true)
          }} onLostPointerCapture={()=>hall.current?.move(key,false)}
          onKeyDown={e=>{ if(e.key===' ' || e.key==='Enter') hall.current?.move(key,true) }}
          onKeyUp={()=>hall.current?.move(key,false)} onBlur={()=>hall.current?.stop()}>{arrow}</button>)}
      </div>}
      <div className="hall-caption" aria-live="polite">
        <strong>{view==='Hall'?'Portrait Hall':current.title}</strong>
        <span>{state==='ready' ? (view==='Hall'?'Drag to look · Hold ↑ ↓ to walk · Tap a bust':'Drag to orbit · Select Hall to walk') :
          state==='loading' ? 'Loading sculpture…' : state==='failed' ? 'Model unavailable. Try another portrait.' :
          '3D requires WebGL. You can still request a quote below.'}</span>
      </div>
    </div>
    <div className="hall-list">
      {portraits.map((item,i)=><button key={item.id} aria-label={`View ${item.title}`} aria-pressed={view!=='Hall' && i===index} onClick={()=>{setIndex(i); setView('Portrait')}}>{item.title}</button>)}
    </div>
    <p className="hall-note">3D preview · Scale and finish are approximate.</p>
  </section>
}
