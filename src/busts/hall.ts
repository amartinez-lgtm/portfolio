import {
  Box3, BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene,
  Raycaster, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { galleryPieces } from '../data/gallery'

// Front angles are calibrated for each scan's own coordinate system.
export const portraits = [
  { id:'tina', yaw:0, x:-2.52, z:2 }, { id:'noah', yaw:0, x:-2.52, z:-3 },
  { id:'papa', yaw:1.57, x:2.52, z:-3 }, { id:'nana', yaw:0, x:0, z:-6.5 },
  { id:'gf-mom', yaw:0, x:2.52, z:2 },
].flatMap(({id,yaw,x,z}) => {
  const piece = galleryPieces.find(p => p.id === id && !p.nsfw && p.status === 'available')
  const url = id==='nana' ? '/gallery/nana-portrait.glb' : piece?.model3d?.parts[0]?.url
  return piece && url ? [{ id, title:piece.title, url, yaw, x, z, facing:-Math.sign(x)*1.14 }] : []
})

export type View = 'Hall' | 'Portrait' | 'Detail'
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

export function createHall(canvas: HTMLCanvasElement, report: (status:Status) => void) {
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

  let selected = portraits.findIndex(p=>p.id==='nana')
  let view:View = 'Hall'
  let disposed = false
  let frame = 0
  let last = 0
  let angle = 0
  let pitch = 0
  let walking = false
  let transition = 0
  const start = new PerspectiveCamera()
  const keys = new Set<string>()
  const velocity = new Vector3()
  const destination = new PerspectiveCamera()
  const end = destination.position
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const pickable: Mesh[] = []
  // The uploaded assembly uses a 928.4-unit column and a 110.5-unit bust foot.
  const scale=2.65/928.4
  const heights=portraits.map(()=>.96)
  const statuses = portraits.map<Status>(() => 'loading')
  const abort = new AbortController()

  function walk(dt:number) {
    const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
    const motion=new Vector3(axis('d','a'),0,axis('s','w')).normalize()
    motion.applyAxisAngle(new Vector3(0,1,0),angle).multiplyScalar(3.4)
    velocity.lerp(motion,reduced.matches?1:1-Math.exp(-12*dt))
    end.addScaledVector(velocity,dt)
    // Slide along the plinths rather than walking through a sculpture.
    for(const item of portraits) {
      const dx=end.x-item.x, dz=end.z-item.z
      const distance=Math.hypot(dx,dz)
      if(distance>0 && distance<1.25) {
        end.x=item.x+dx*1.25/distance
        end.z=item.z+dz*1.25/distance
      }
    }
    end.x=Math.max(-3,Math.min(3,end.x))
    end.z=Math.max(-5.2,Math.min(10.8,end.z))
  }
  function draw(now:number) {
    frame = 0
    if(disposed) return
    const dt=Math.max(0,Math.min((now-last)/1000,.08))
    last=now
    const moving=keys.size>0 || velocity.lengthSq()>.001
    if(moving) walk(dt)
    if(transition>0 && !reduced.matches) {
      const t=Math.min(1,(now-transition)/1400)
      const ease=t*t*(3-2*t)
      camera.position.lerpVectors(start.position,end,ease)
      camera.quaternion.slerpQuaternions(start.quaternion,destination.quaternion,ease)
      if(t===1) transition=0
    } else {
      const amount=reduced.matches?1:1-Math.exp(-dt*15)
      camera.position.lerp(end,amount)
      camera.quaternion.slerp(destination.quaternion,amount)
    }
    renderer.render(scene,camera)
    if((transition && !reduced.matches) || moving || camera.position.distanceTo(end)+camera.quaternion.angleTo(destination.quaternion)>.0005) frame=requestAnimationFrame(draw)
  }
  function invalidate() {
    if (!frame && !disposed) {
      last=performance.now()
      frame=requestAnimationFrame(draw)
    }
  }
  function pose(snap=false) {
    const item=portraits[selected]
    const narrow=Math.max(0,Math.min(1,(1.3-camera.aspect)/.65))
    camera.fov=view==='Portrait' ? 65+8*narrow : 49+14*narrow
    camera.updateProjectionMatrix()
    if(view==='Hall') {
      const halfWidth=camera.aspect*Math.tan(camera.fov*Math.PI/360)
      if(!walking) end.set(0,2.12,2+Math.max(3.7,Math.min(8.8,3.76/halfWidth)))
      destination.rotation.set(pitch,angle,0,'YXZ')
    } else {
      const detail=view==='Detail'
      const height=heights[selected]
      const y=detail ? 2.65+height*.56 : (2.65+height)*.477
      const distance=(detail ? height*1.65 : (2.65+height)*1.245) * (1-.075*narrow)
      const yaw=item.facing+angle
      end.set(item.x+distance*Math.sin(yaw),y+.1+pitch,item.z+distance*Math.cos(yaw))
      destination.lookAt(item.x,y,item.z)
    }
    if(snap) { transition=0; camera.position.copy(end); camera.quaternion.copy(destination.quaternion) }
    invalidate()
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w || !h) return
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    pose(true)
  }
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
      if(selected===i && view!=='Hall') pose()
    } catch {
      if(disposed) return
      statuses[i]='failed'
    }
    if(selected===i) report(statuses[i])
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
    report('failed')
  })
  const stop=()=>keys.clear()
  window.addEventListener('blur',stop)
  return {
    pick(x:number,y:number) {
      const rect=canvas.getBoundingClientRect()
      const ray=new Raycaster()
      ray.setFromCamera(new Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera)
      const hit=ray.intersectObjects(pickable,false)[0]
      return hit ? exhibits.findIndex(exhibit=>exhibit===hit.object.parent) : -1
    },
    select(i:number,mode:View) {
      keys.clear()
      velocity.setScalar(0)
      transition=reduced.matches?0:performance.now()
      start.position.copy(camera.position)
      start.quaternion.copy(camera.quaternion)
      walking=false
      selected=i
      view=mode
      angle=pitch=0
      report(statuses[i])
      pose()
    },
    rotate(dx:number,dy:number) {
      if(view==='Hall') {
        walking=true
        angle+=dx
        pitch=Math.max(-1.2,Math.min(1.2,pitch+dy))
      } else {
        const limit=portraits[selected].x ? 1.28 : .95
        angle=Math.max(-limit,Math.min(limit,angle-dx))
        pitch=Math.max(-1,Math.min(1.35,pitch+dy))
      }
      pose()
    },
    move(key:string,pressed:boolean) {
      if(view!=='Hall') return
      if(pressed) {
        transition=0
        walking=true
        keys.add(key)
        invalidate()
      } else keys.delete(key)
    },
    stop,
    dispose() {
      window.removeEventListener('blur',stop)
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
