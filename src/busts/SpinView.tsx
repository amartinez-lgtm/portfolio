import { useEffect, useRef, useState } from 'react'
import {
  Box3, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Object3D, type Texture,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import './SpinView.css'

export interface Model { url:string; label:string; yaw?:number }
export default function SpinView({models}:{models:Model[]}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const [state,setState]=useState('Loading model…')
  const rotate=useRef<(dx:number,dy:number)=>void>()
  const drag=useRef<{x:number;y:number}>()
  const labels=models.map(m=>m.label).join(' and ')
  const sources=JSON.stringify(models)
  useEffect(()=>{
    const items:Model[]=JSON.parse(sources)
    const node=canvas.current!
    const abort=new AbortController()
    let renderer:WebGLRenderer
    try { renderer=new WebGLRenderer({canvas:node,antialias:true,alpha:true}) }
    catch { setState('Enable WebGL to view this model.'); return }
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
    const scene=new Scene()
    const camera=new PerspectiveCamera(36,1,.01,50)
    const key=new DirectionalLight(0xffecd4,2.6)
    key.position.set(-4,5,4)
    const rim=new DirectionalLight(0xd2e1ff,2)
    rim.position.set(3,4,-3)
    scene.add(key,rim,new HemisphereLight(0xfff6ed,0x76665b,1.35))
    const mat=new MeshStandardMaterial({color:0xe9dfcf,roughness:.76})
    const pivots=items.map(()=>new Group())
    scene.add(...pivots)
    function draw() {
      if(abort.signal.aborted) return
      const w=node.clientWidth,h=node.clientHeight
      if(!w || !h) return
      const aspect=w/h
      const stacked=items.length>1 && aspect<1
      camera.aspect=aspect
      camera.position.z=3.7*Math.max(stacked?items.length:1,(stacked?1:items.length)/aspect)
      camera.updateProjectionMatrix()
      pivots.forEach((pivot,i)=>{
        const offset=(i-(items.length-1)/2)*2.28
        pivot.position.set(stacked?0:offset,stacked?-offset:0,0)
      })
      renderer.setSize(w,h,false)
      renderer.render(scene,camera)
    }
    rotate.current=(dx,dy)=>{
      for(const p of pivots) {
        p.rotation.y+=dx*.012
        p.rotation.x=Math.max(-1.3,Math.min(1.3,p.rotation.x+dy*.012))
      }
      draw()
    }
    const observer=new ResizeObserver(draw)
    observer.observe(node)
    function dispose(obj:Object3D) {
      obj.traverse(child=>{
        if(child instanceof Mesh) child.geometry.dispose()
      })
    }
    async function load(item:Model,i:number) {
      const response=await fetch(item.url,{signal:abort.signal,referrerPolicy:'no-referrer'})
      if(!response.ok) throw Error()
      const bytes=await response.arrayBuffer()
      if(abort.signal.aborted) return
      const obj=/\.stl($|\?)/i.test(item.url)
        ? new Mesh(new STLLoader().parse(bytes),mat)
        : (await new GLTFLoader().parseAsync(bytes,'')).scene
      obj.traverse(child=>{
        if(!(child instanceof Mesh)) return
        for(const old of [child.material].flat()) {
          if(old===mat) continue
          for(const value of Object.values(old)) if((value as Texture)?.isTexture) (value as Texture).dispose()
          old.dispose()
        }
        child.material=mat
      })
      if(abort.signal.aborted) { dispose(obj); return }
      const body=new Group()
      body.add(obj)
      body.rotation.y=item.yaw??0
      const bounds=new Box3().setFromObject(body)
      const size=bounds.getSize(new Vector3())
      const scale=1.85/Math.max(size.x,size.y,size.z)
      body.scale.setScalar(scale)
      body.position.copy(bounds.getCenter(new Vector3())).multiplyScalar(-scale)
      pivots[i].add(body)
    }
    setState('Loading model…')
    Promise.all(items.map(load)).then(()=>{
      if(!abort.signal.aborted) { setState(''); draw() }
    }).catch(()=>{if(!abort.signal.aborted) setState('Model unavailable. Please try again.')})
    return ()=>{
      abort.abort()
      observer.disconnect()
      dispose(scene)
      mat.dispose()
      renderer.dispose()
    }
  },[sources])
  return <div className="spin-view">
    <canvas ref={canvas} tabIndex={0} aria-label={labels+'. Drag or use arrow keys to rotate.'}
      onPointerDown={e=>{ e.currentTarget.setPointerCapture(e.pointerId); drag.current={x:e.clientX,y:e.clientY} }}
      onPointerMove={e=>{
        const prev=drag.current
        if(!prev) return
        rotate.current?.(e.clientX-prev.x,e.clientY-prev.y)
        drag.current={x:e.clientX,y:e.clientY}
      }}
      onLostPointerCapture={()=>{drag.current=undefined}}
      onKeyDown={e=>{
        if(!e.key.startsWith('Arrow')) return
        e.preventDefault()
        rotate.current?.(e.key==='ArrowLeft'?-14:e.key==='ArrowRight'?14:0,e.key==='ArrowUp'?-14:e.key==='ArrowDown'?14:0)
      }}/>
    {state ? <span role="status">{state}</span> : <div>{models.map(m=><span key={m.label}>{m.label}</span>)}</div>}
  </div>
}
