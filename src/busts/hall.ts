import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene,
  Raycaster, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { galleryPieces } from '../data/gallery'

// Front angles are calibrated for each scan's own coordinate system.
export const portraits = [
  { id:'tina', yaw:0 }, { id:'noah', yaw:0 }, { id:'papa', yaw:1.57 },
  { id:'nana', yaw:0 }, { id:'gf-mom', yaw:0 },
].flatMap(({id,yaw}) => {
  const piece = galleryPieces.find(p => p.id === id && !p.nsfw && p.status === 'available')
  const url = piece?.model3d?.parts[0]?.url
  return piece && url ? [{ id, title:piece.title, url, yaw }] : []
})

export type View = 'Hall' | 'Portrait' | 'Detail'
type Status = 'loading' | 'ready' | 'failed'
const spacing = 3.65
const center = (portraits.length - 1) / 2
const position = (i:number) => (i-center)*spacing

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
  scene.fog = new Fog(0x151625,7,24)
  const camera = new PerspectiveCamera(39,1,.05,45)
  const warm = new DirectionalLight(0xffe1b9,2.35)
  warm.position.set(-4,6,4)
  const rim = new DirectionalLight(0xc9dbff,2.1)
  rim.position.set(3,3,-3)
  scene.add(new HemisphereLight(0xeaf1ff,0x998070,1.05),warm,rim)

  const stone = new MeshStandardMaterial({color:0x343341, roughness:.64})
  const dark = new MeshStandardMaterial({color:0x181a24})
  const bronze = new MeshStandardMaterial({color:0xc9a46c, metalness:.38, roughness:.35})
  const marble = new MeshStandardMaterial({color:0xede1ce,roughness:.78})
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
  const plaques: MeshBasicMaterial[] = []
  const hall = new Group()
  scene.add(hall)
  part(hall,new BoxGeometry(48,14,.4),dark,0,5,-1.7)
  part(hall,new BoxGeometry(48,.15,22),tile,0,-.075,8)
  for(let i=-10;i<=10;i++) {
    part(hall,new BoxGeometry(.015,.006,20),dark,i*spacing/2,0,8)
    part(hall,new BoxGeometry(42,.006,.015),dark,0,0,i*spacing/2)
  }
  // Repeated recessed bays, vaulted moldings, fluted columns and individual plinths.
  for(let i=-2;i<portraits.length+2;i++) {
    const bay = new Group()
    bay.position.x = position(i)
    hall.add(bay)
    const edge = spacing/2
    part(bay,new PlaneGeometry(3.5,5.4),halo,0,2.35,-1.46)
    for(const [radius,width,material] of [[1.54,.14,stone],[1.37,.022,bronze],[1.29,.012,light]] as const) {
      part(bay,new TorusGeometry(radius,width,8,64,Math.PI),material,0,2.85,-1.2)
      for(const dir of [-1,1]) part(bay,new CylinderGeometry(width,width,2.85,10),material,dir*radius,1.425,-1.2)
    }
    part(bay,new CylinderGeometry(.215,.25,4.6,32),stone,edge,2.3,-.91)
    for(let j=0;j<9;j++) {
      const angle = Math.PI*j/8
      part(bay,new CylinderGeometry(.028,.03,4.28,8),stone,edge+.23*Math.cos(angle),2.3,-.91+.23*Math.sin(angle))
    }
    for(const y of [.12,.3,4.3]) part(bay,new CylinderGeometry(.32,.34,.095,32),bronze,edge,y,-.91)
    part(bay,new BoxGeometry(spacing,.2,.42),stone,0,.1,-1.25)
    part(bay,new PlaneGeometry(3.4,2.2),shade,0,.009,0).rotation.x = -Math.PI/2
    if(!portraits[i]) continue
    for(const [r,h,y,mat] of [[.83,.12,.06,stone],[.74,.08,.16,bronze],[.66,1.02,.71,dark],
      [.69,.035,1.215,bronze],[.76,.1,1.28,stone],[.71,.018,1.34,light],[.71,.05,1.374,dark]] as const) {
      part(bay,new CylinderGeometry(r,r,h,64),mat,0,y,0)
    }
    part(bay,new PlaneGeometry(1.36,1.36),shade,0,1.402,0).rotation.x = -Math.PI/2
    const plate = document.createElement('canvas')
    plate.width=384
    plate.height=100
    const ctx=plate.getContext('2d')!
    ctx.fillStyle='#d7b477'
    ctx.fillRect(0,0,384,100)
    ctx.fillStyle='#211b17'
    ctx.font='bold 52px Georgia, serif'
    ctx.textAlign='center'
    ctx.fillText(portraits[i].title.toUpperCase(),192,68)
    const label=new MeshBasicMaterial({ map:new CanvasTexture(plate) })
    plaques.push(label)
    part(bay,new BoxGeometry(.61,.16,.025),label,0,.89,.663)
  }

  let selected = Math.floor(center)
  let view:View = 'Portrait'
  let disposed = false
  let frame = 0
  let last = 0
  let angle = 0
  let pitch = 0
  const target = new Vector3()
  const end = new Vector3()
  const aim = new Vector3()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const statues: Array<Mesh | undefined> = []
  const statuses = portraits.map<Status>(() => 'loading')
  const abort = new AbortController()

  // Only render when moving, resizing or loading geometry.
  function draw(now:number) {
    frame = 0
    if(disposed) return
    const amount = reduced.matches ? 1 : 1-Math.exp(-Math.min(now-last,100)*.006)
    last = now
    camera.position.lerp(end,amount)
    aim.lerp(target,amount)
    camera.lookAt(aim)
    renderer.render(scene,camera)
    if(camera.position.distanceTo(end)+aim.distanceTo(target)>.002) invalidate()
  }
  function invalidate() {
    if (!frame && !disposed) frame=requestAnimationFrame(draw)
  }
  function pose(snap=false) {
    const x = position(selected)
    const wide = view === 'Hall'
    const distance = (wide ? Math.min(11, Math.max(7.5,26.8/camera.aspect)) : view === 'Detail' ? 2.42 : 4.55) * Math.max(1,.67/camera.aspect)
    const y = wide ? 2.06 : view === 'Detail' ? 2.89 : 2.33
    target.set(x,y,0)
    end.set(x+(wide ? -.42 : 0),y+(wide ? 1.06 : .13)+pitch,distance)
    if(snap) { camera.position.copy(end); aim.copy(target) }
    last=performance.now()
    invalidate()
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w || !h) return
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    pose(true)
  }
  const size = new ResizeObserver(resize)
  size.observe(canvas)
  resize()

  async function load(i:number) {
    const item=portraits[i]
    try {
      const response=await fetch(item.url,{signal:abort.signal})
      if(!response.ok) throw new Error('Model unavailable')
      const bytes=await response.arrayBuffer()
      if(disposed) return
      const geometry=new STLLoader().parse(bytes)
      geometry.center()
      geometry.computeBoundingBox()
      const height=geometry.boundingBox!.getSize(new Vector3()).y
      const mesh=new Mesh(geometry,marble)
      mesh.scale.setScalar(2/height)
      mesh.position.set(position(i),2.4,0)
      mesh.rotation.y=item.yaw+(selected===i ? angle : 0)
      statues[i]=mesh
      scene.add(mesh)
      statuses[i]='ready'
    } catch {
      if(disposed) return
      statuses[i]='failed'
    }
    if(selected===i) report(statuses[i])
    invalidate()
  }
  // Give the central portrait priority over neighboring exhibits.
  void load(selected).then(() => {
    if(!disposed) portraits.forEach((_,i) => { if(statuses[i]==='loading') void load(i) })
  })
  return {
    pick(x:number,y:number) {
      const rect=canvas.getBoundingClientRect()
      const ray=new Raycaster()
      ray.setFromCamera(new Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera)
      const hit=ray.intersectObjects(statues.filter((m):m is Mesh => !!m),false)[0]
      return hit ? statues.findIndex(mesh=>mesh===hit.object) : -1
    },
    select(i:number,mode:View) {
      const prev=statues[selected]
      if(prev) prev.rotation.y=portraits[selected].yaw
      selected=i
      view=mode
      angle=pitch=0
      report(statuses[i])
      pose()
    },
    rotate(dx:number,dy:number) {
      angle+=dx
      pitch=Math.max(-.95,Math.min(1.45,pitch+dy))
      const mesh=statues[selected]
      if(mesh) mesh.rotation.y=portraits[selected].yaw+angle
      pose(true)
    },
    dispose() {
      disposed=true
      abort.abort()
      size.disconnect()
      cancelAnimationFrame(frame)
      scene.traverse(obj=>{if(obj instanceof Mesh) obj.geometry.dispose()})
      for(const material of [stone,dark,bronze,marble,light,tile,halo,shade]) material.dispose()
      for(const material of plaques) {
        material.map?.dispose()
        material.dispose()
      }
      glow.dispose()
      renderer.dispose()
    },
  }
}
