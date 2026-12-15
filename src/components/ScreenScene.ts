import {
  AmbientLight, BoxGeometry, BufferGeometry, DirectionalLight, Float32BufferAttribute,
  Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Scene, SRGBColorSpace,
  TextureLoader, TorusGeometry, TorusKnotGeometry, WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// One scene and one WebGL context for the whole reel selector.
export function mountScreen(host: HTMLElement, poster: string, onReady: (ready: boolean) => void) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  const canvas = renderer.domElement
  host.append(canvas)
  const scene = new Scene()
  const camera = new PerspectiveCamera(34, 1, .1, 60)
  const display = new Group()
  scene.add(display)
  const frame = new MeshStandardMaterial({color: 0x344262, metalness: .65, roughness: .28})
  const rim = new MeshStandardMaterial({color: 0xa9caff, metalness: .48, roughness: .3})
  const glass = new MeshBasicMaterial({color: 0x050916})
  const cyan = new MeshBasicMaterial({color: 0x74ddff})
  const violet = new MeshBasicMaterial({color: 0xb594ff})
  scene.add(new AmbientLight(0xdbeaff, 1.1))
  for (const [x,y,z,color] of [[-4,4,2,0x8fdcff],[4,0,-2,0x9876ff]]) {
    const light = new DirectionalLight(color, 3.5)
    light.position.set(x,y,z)
    scene.add(light)
  }
  const box = (w: number,h: number,d: number, radius: number, mat: Mesh['material'],z: number) => {
    const part = new Mesh(new RoundedBoxGeometry(w,h,d,3,radius),mat)
    part.position.z = z
    display.add(part)
    return part
  }
  // The screen follows the source aspect ratio, including portrait phone footage.
  let disposed = false
  let loaded = false
  let active = false
  let raf = 0
  let time = 0
  let previous = 0
  let pointerX = 0, pointerY = 0
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const texture = new TextureLoader().load(poster, image => {
    if (disposed) return
    const aspect = image.image.width / image.image.height
    const h = Math.min(3.36, 5.24 / aspect)
    const w = h * aspect
    box(w+.32,h+.32,.22,.105,frame,0)
    box(w+.29,h+.29,.075,.037,rim,.088)
    box(w+.25,h+.25,.05,.025,glass,.119)
    const panel = new Mesh(new PlaneGeometry(w,h),new MeshBasicMaterial({map:image}))
    panel.position.z = .15
    display.add(panel)
    box(.28,.022,.01,.004,cyan,.15).position.y = -h/2-.067
    const key = new Mesh(new BoxGeometry(.035,.35,.08),rim)
    key.position.set(w/2+.16,h*.22,0)
    display.add(key)
    loaded = true
    refresh()
  })
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy())

  const knot = new Mesh(new TorusKnotGeometry(.52,.15,112,10),
    new MeshBasicMaterial({wireframe:true,color:0x8a79ff,transparent:true,opacity:.42}))
  knot.position.set(3.04,1.19,-.64)
  const gem = new Mesh(new IcosahedronGeometry(.53),new MeshBasicMaterial({wireframe:true,color:0x72deff}))
  gem.position.set(-2.98,-1.12,.44)
  scene.add(knot,gem)
  for (const [i,mat] of [cyan,violet].entries()) {
    const ring = new Mesh(new TorusGeometry(3.65+i*.28,.007,6,144),mat)
    ring.rotation.set(1.25,i ? -.28 : .38,0,'YXZ')
    ring.rotation.z = .4
    ring.position.z = -4
    scene.add(ring)
  }
  const stars = new BufferGeometry()
  stars.setAttribute('position',new Float32BufferAttribute(Array.from({length:420},(_,i) =>
    (Math.sin(i*i*37.81)*.5)*(i%3 === 0 ? 14 : 7)),3))
  const dust = new Points(stars,new PointsMaterial({size:.023,color:0x96cfff}))
  dust.position.z = -4
  scene.add(dust)

  function render(now: number) {
    const dt = previous ? Math.min((now-previous)/1000,.08) : 0
    if (!motion.matches && dt && dt < .03) {
      raf = requestAnimationFrame(render)
      return
    }
    previous = now
    time += dt
    const still = motion.matches
    const pan = still ? 0 : Math.sin(time*.62)*.28+pointerX*.42
    const tilt = still ? 0 : Math.sin(time*.46)*.12+pointerY*.22
    camera.position.set(pan*3,tilt*3,Math.max(8.1,12.7/camera.aspect))
    camera.lookAt(0,0,0)
    display.rotation.set(-.1+tilt*.25,-.26-pan*.68,.055-pan*.12)
    display.position.y = .08*Math.sin(time*1.1)
    knot.rotation.set(time*.23,time*.42,.6)
    gem.rotation.set(.55,time*.54,time*.28)
    renderer.render(scene,camera)
    if (!still) raf = requestAnimationFrame(render)
  }
  function refresh() {
    cancelAnimationFrame(raf)
    previous = 0
    if (!active || !loaded || disposed || document.hidden || renderer.getContext().isContextLost()) return
    render(performance.now())
    onReady(true)
  }
  function resize() {
    const {clientWidth:w,clientHeight:h} = host
    if (!w || !h) return
    renderer.setSize(w,h,false)
    camera.aspect = w/h
    camera.updateProjectionMatrix()
    refresh()
  }
  function move(e: PointerEvent) {
    const rect = host.getBoundingClientRect()
    pointerX = (e.clientX-rect.left)/rect.width-.5
    pointerY = .5-(e.clientY-rect.top)/rect.height
  }
  function reset() { pointerX = pointerY = 0 }
  function lost() { cancelAnimationFrame(raf); onReady(false) }
  const size = new ResizeObserver(resize)
  const visibility = new IntersectionObserver(([entry]) => { active = entry.isIntersecting; refresh() })
  size.observe(host)
  visibility.observe(host)
  resize()
  host.addEventListener('pointermove',move)
  host.addEventListener('pointerleave',reset)
  canvas.addEventListener('webglcontextlost',lost)
  canvas.addEventListener('webglcontextrestored',refresh)
  document.addEventListener('visibilitychange',refresh)
  motion.addEventListener('change',refresh)
  return () => {
    disposed = true
    cancelAnimationFrame(raf)
    size.disconnect()
    visibility.disconnect()
    host.removeEventListener('pointermove',move)
    host.removeEventListener('pointerleave',reset)
    canvas.removeEventListener('webglcontextlost',lost)
    canvas.removeEventListener('webglcontextrestored',refresh)
    motion.removeEventListener('change',refresh)
    document.removeEventListener('visibilitychange',refresh)
    scene.traverse(obj => {
      if (obj instanceof Mesh || obj instanceof Points) {
        obj.geometry.dispose()
        obj.material.dispose()
      }
    })
    texture.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}
