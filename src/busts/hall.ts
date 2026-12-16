import {
  Box3, BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene,
  Raycaster, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { tourPath, openingSeconds, portraitSeconds } from './tourPath'
import { galleryPieces } from '../data/gallery'

// Front angles are calibrated for each scan's own coordinate system.
export const portraits = [
  { id:'tina', yaw:0, x:-2.52, z:2 }, { id:'noah', yaw:0, x:-2.52, z:-3 },
  { id:'papa', yaw:1.57, x:2.52, z:-3 }, { id:'nana', yaw:0, x:0, z:-6.5 },
  { id:'gf-mom', yaw:0, x:2.52, z:2 },
].flatMap(({id,yaw,x,z}) => {
  const piece = galleryPieces.find(p => p.id === id && !p.nsfw && p.status === 'available')
  const url = id==='nana' ? '/gallery/nana-portrait.glb' : piece?.model3d?.parts[0]?.url
  return piece && url ? [{ id, title:piece.title, photos:piece.images ?? (piece.image ? [piece.image] : []), url, yaw, x, z, facing:-Math.sign(x)*1.14 }] : []
})

type Status = 'loading' | 'ready' | 'failed'

function glowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(128,128,0,128,128,128)
  gradient.addColorStop(0,'#fff')
  gradient.addColorStop(.45,'#ffffff62')
  gradient.addColorStop(1,'#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,256,256)
  return new CanvasTexture(canvas)
}

export function createHall(canvas: HTMLCanvasElement, report: (status:Status,index:number,playing:boolean) => void) {
  const renderer = new WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.setClearColor(0x12121a)
  const scene = new Scene()
  scene.fog = new Fog(0x151625,10,32)
  const camera = new PerspectiveCamera(39,1,.05,45)
  const warm = new DirectionalLight(0xffe1b9,2.35)
  warm.position.set(-4,6,4)
  const rim = new DirectionalLight(0xc9dbff,2.1)
  rim.position.set(3,3,-3)
  scene.add(new HemisphereLight(0xeaf1ff,0x998070,1.05),warm,rim)

  const stone = new MeshStandardMaterial({color:0x343341, roughness:.64})
  const dark = new MeshStandardMaterial({color:0x181a24})
  const bronze = new MeshStandardMaterial({color:0xc9a46c, metalness:.38, roughness:.35})
  const printMaterial = new MeshStandardMaterial({color:0xede1ce,roughness:.78})
  const light = new MeshBasicMaterial({color:0xffdd98})
  const tile = new MeshStandardMaterial({color:0x282934})
  const glow = glowTexture()
  const halo = new MeshBasicMaterial({map:glow,color:0xffaf56,transparent:true,opacity:.35,depthWrite:false})
  const shade = new MeshBasicMaterial({map:glow,color:0x000000,transparent:true,opacity:.95,depthWrite:false})
  function part(parent:Group, geo:Mesh['geometry'], material:Mesh['material'], x:number,y:number,z:number) {
    const mesh = new Mesh(geo,material)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }

  const hall = new Group()
  scene.add(hall)
  // The long axis is Z. The central aisle stays clear all the way to Nana.
  part(hall,new BoxGeometry(8,.16,20),tile,0,-.08,2)
  part(hall,new BoxGeometry(8,.2,20),dark,0,6.1,2)
  for(let z=-8;z<=12;z+=1.25) part(hall,new BoxGeometry(8,.006,.016),dark,0,0,z)
  for(let x=-3.75;x<=3.75;x+=1.25) part(hall,new BoxGeometry(.016,.006,20),dark,x,0,2)
  for(const side of [-1,1]) {
    part(hall,new BoxGeometry(8,.2,.2),bronze,0,.1,side*9.9+2)
    part(hall,new BoxGeometry(8,6,.2),dark,0,3,side*10+2)
    part(hall,new BoxGeometry(.2,6,20),dark,side*4,3,2)
    for(const x of [1.22,1.32]) part(hall,new BoxGeometry(.024,.01,20),bronze,x*side,0,2)
    for(const y of [.18,4.58,5.72]) part(hall,new BoxGeometry(.32,.09,20),bronze,3.8*side,y,2)
    part(hall,new BoxGeometry(.42,.34,20),stone,3.77*side,4.81,2)
    part(hall,new BoxGeometry(.12,.04,20),light,3.55*side,4.98,2)
    for(let z=-8;z<=12;z+=5) {
      const x=side*3.5
      part(hall,new CylinderGeometry(.23,.29,4.6,32),stone,x,2.3,z)
      for(const y of [.12,.32,4.28,4.48]) part(hall,new CylinderGeometry(.36,.36,.105,32),bronze,x,y,z)
      if(side===1) {
        for(const [r,mat] of [[3.52,stone],[3.32,bronze]] as const) {
          const arch=part(hall,new TorusGeometry(r,mat===stone ? .18 : .033,10,64,Math.PI),mat,0,4.45,z)
          arch.scale.y=.43
        }
        part(hall,new BoxGeometry(2,.06,3.8),bronze,0,5.96,z+2.5)
        part(hall,new BoxGeometry(1.84,.06,3.64),light,0,5.93,z+2.5)
      }
    }
  }
  function alcove(x:number,z:number,yaw:number) {
    const bay=new Group()
    bay.position.set(x,0,z)
    bay.rotation.y=yaw
    hall.add(bay)
    part(bay,new PlaneGeometry(4.9,5.6),halo,0,2.35,.02)
    for(const [radius,width,material] of [[1.78,.14,stone],[1.58,.028,bronze],[1.49,.014,light]] as const) {
      part(bay,new TorusGeometry(radius,width,8,64,Math.PI),material,0,2.65,.16)
      for(const dir of [-1,1]) part(bay,new CylinderGeometry(width,width,2.65,10),material,dir*radius,1.325,.16)
    }
  }
  for(const side of [-1,1]) {
    alcove(0,2+side*9.9,side===1?Math.PI:0)
    for(let z=-5.5;z<12;z+=5) alcove(side*3.9,z,-side*Math.PI/2)
  }
  const exhibits=portraits.map(item=>{
    const exhibit=new Group()
    exhibit.position.set(item.x,0,item.z)
    exhibit.rotation.y=item.facing
    hall.add(exhibit)
    part(exhibit,new PlaneGeometry(1.9,1.9),shade,0,.009,0).rotation.x=-Math.PI/2
    return exhibit
  })

  const order=['nana','papa','gf-mom','tina','noah']
    .map(id=>portraits.findIndex(item=>item.id===id)).filter(i=>i>=0)
  let selected=order[0]
  let disposed=false
  let frame=0
  let last=0
  let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
  let covered=false
  let elapsed=-openingSeconds
  let transition=0
  const start=new PerspectiveCamera()
  const aim=new Vector3()
  const pickable: Mesh[] = []
  const scale=2.65/928.4
  const heights=portraits.map(()=>.96)
  const statuses = portraits.map<Status>(() => 'loading')
  const abort = new AbortController()

  const smooth=(v:number)=>v*v*(3-2*v)
  let route=order
  function makePath() {
    return tourPath(route.map(i=>({...portraits[i],height:heights[i]})),camera.aspect)
  }
  let path=makePath()
  function neighbor(delta:number) {
    const ready=order.filter(i=>statuses[i]==='ready')
    return ready[(ready.indexOf(selected)+delta+ready.length)%ready.length] ?? selected
  }
  function compose() {
    camera.fov=path.fov
    camera.updateProjectionMatrix()
    path.sample(route.indexOf(selected),elapsed,camera.position,aim)
    camera.lookAt(aim)
    if(transition>0) {
      const t=smooth(transition/1.5)
      camera.position.lerp(start.position,t)
      camera.quaternion.slerp(start.quaternion,t)
    }
  }
  function notify() {
    report(statuses[selected],elapsed<0 ? -1 : selected,playing)
  }
  function draw(now:number) {
    frame=0
    if(disposed || covered || document.hidden) return
    const dt=last ? Math.min(.35,(now-last)/1000) : 0
    last=now
    const touring=playing && statuses[selected]==='ready'
    if(transition>0) transition=Math.max(0,transition-dt)
    else if(touring) {
      const intro=elapsed<0
      elapsed+=dt
      if(elapsed>=portraitSeconds) {
        selected=neighbor(1)
        elapsed-=portraitSeconds
        notify()
      } else if(intro && elapsed>=0) notify()
    }
    compose()
    renderer.render(scene,camera)
    if(touring || transition>0) frame=requestAnimationFrame(draw)
  }
  function invalidate() {
    if(frame || disposed || covered || document.hidden) return
    last=0
    frame=requestAnimationFrame(draw)
  }
  function jump(i:number) {
    start.position.copy(camera.position)
    start.quaternion.copy(camera.quaternion)
    transition=matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1.5
    selected=i<0 ? (route.find(j=>statuses[j]==='ready') ?? route[0]) : i
    elapsed=i<0 ? -openingSeconds : playing ? 3 : portraitSeconds/2
    notify()
    invalidate()
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w || !h) return
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    path=makePath()
    invalidate()
  }
  function visibility() {
    last=0
    invalidate()
  }
  document.addEventListener('visibilitychange',visibility)
  const size = new ResizeObserver(resize)
  size.observe(canvas)
  resize()

  async function geometryFor(url:string) {
    const response=await fetch(url,{signal:abort.signal})
    if(!response.ok) throw new Error('Model unavailable')
    const bytes=await response.arrayBuffer()
    if(disposed) return
    if(url.endsWith('.stl')) return new STLLoader().parse(bytes)
    const {scene}=await new GLTFLoader().parseAsync(bytes,'')
    const model=scene.children[0] as Mesh
    if(disposed) { model.geometry.dispose(); return }
    return model.geometry
  }

  async function load(i:number) {
    const item=portraits[i]
    try {
      const geometry=await geometryFor(item.url)
      if(!geometry || disposed) return
      geometry.computeBoundingBox()
      const bounds=geometry.boundingBox!
      let ratio=scale
      if(item.id==='nana') {
        // Keep the original horizontal offset from the assembled print.
        geometry.translate(0,-bounds.min.y,0)
      } else {
        // Align by the bottom contact patch, independent of hair and shoulders.
        const foot=new Box3()
        const vertices=geometry.getAttribute('position')
        const point=new Vector3()
        for(let j=0;j<vertices.count;j++) {
          if(vertices.getY(j)<=bounds.min.y+.001) foot.expandByPoint(point.fromBufferAttribute(vertices,j))
        }
        ratio=scale*110.5/(foot.max.x-foot.min.x)
        const center=foot.getCenter(point)
        geometry.translate(-center.x,-bounds.min.y,-center.z)
      }
      heights[i]=bounds.getSize(new Vector3()).y*ratio
      const mesh=part(exhibits[i],geometry,printMaterial,0,2.65,0)
      mesh.scale.setScalar(ratio)
      mesh.rotation.y=item.yaw
      pickable.push(mesh)
      statuses[i]='ready'
    } catch {
      if(disposed) return
      statuses[i]='failed'
    }
    const ready=order.filter(j=>statuses[j]==='ready')
    if(ready.length && !statuses.includes('loading')) route=ready
    path=makePath()
    if(statuses[selected]==='failed' && ready.length) {
      selected=neighbor(1)
      elapsed=0
    }
    notify()
    invalidate()
  }

  async function installPedestals() {
    const geometry=await geometryFor('/gallery/pedestal.glb')
    if(!geometry || disposed) return
    for(const exhibit of exhibits) {
      const stand=part(exhibit,geometry,printMaterial,0,0,0)
      stand.scale.setScalar(scale)
      pickable.push(stand)
    }
    invalidate()
    const first=selected
    await load(first)
    if(!disposed) portraits.forEach((_,i)=>{ if(i!==first) void load(i) })
  }
  void installPedestals().catch(()=>{
    if(disposed) return
    statuses.fill('failed')
    notify()
  })
  notify()
  return {
    pick(x:number,y:number) {
      const rect=canvas.getBoundingClientRect()
      const ray=new Raycaster()
      ray.setFromCamera(new Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera)
      const hit=ray.intersectObjects(pickable,false)[0]
      const i=hit ? exhibits.findIndex(exhibit=>exhibit===hit.object.parent) : -1
      return statuses[i]==='ready' ? i : -1
    },
    portraitStill() {
      const front=camera.clone()
      path.sample(route.indexOf(selected),portraitSeconds/2,front.position,aim)
      front.lookAt(aim)
      renderer.render(scene,front)
      const image=canvas.toDataURL('image/jpeg',.92)
      renderer.render(scene,camera)
      return image
    },
    jump,
    step(delta:number) { jump(neighbor(delta)) },
    toggle() {
      playing=!playing
      notify()
      invalidate()
    },
    cover(value:boolean) {
      covered=value
      visibility()
    },
    dispose() {
      document.removeEventListener('visibilitychange',visibility)
      disposed=true
      abort.abort()
      size.disconnect()
      cancelAnimationFrame(frame)
      const geometries=new Set<Mesh['geometry']>()
      scene.traverse(obj=>{if(obj instanceof Mesh) geometries.add(obj.geometry)})
      geometries.forEach(geometry=>geometry.dispose())
      for(const material of [stone,dark,bronze,printMaterial,light,tile,halo,shade]) material.dispose()
      glow.dispose()
      renderer.dispose()
    },
  }
}
