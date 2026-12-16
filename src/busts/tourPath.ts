import { CatmullRomCurve3, Vector3 } from 'three'

type Exhibit = { x:number; z:number; facing:number; height:number }
export const openingSeconds=10
export const portraitSeconds=15

// Each pass shares its final waypoint and tangent with the following pass.
// Separate eye and focus curves let the gaze lead the turn into the next alcove.
export function tourPath(items:Exhibit[],aspect:number) {
  const narrow=Math.max(0,Math.min(1,(1.25-aspect)/.75))
  const fov=49+17*narrow
  const eyes:Vector3[]=[]
  const angles:Vector3[]=[]
  items.forEach(({x,z,facing,height},i)=>{
    const last=items[(i+items.length-1)%items.length]
    const between=(z+last.z)/2
    const sameSide=x===last.x
    const across=x*last.x<0
    // Bow away from the wall between two pieces on the same side.
    const crossX=sameSide ? -Math.sign(x)*.32 : -(x+last.x)*.36
    const crossZ=across ? Math.max(z,last.z)+2.9 : between+(sameSide ? .22 : .86)
    eyes.push(new Vector3(crossX,2.44+.16*Math.cos(i*2),crossZ))
    angles.push(new Vector3((last.facing+facing)/2,.14,0))
    for(let j=-2;j<=2;j++) {
      const yaw=facing+j*(x===0 ? -.46 : .46)
      const distance=height*(1.48+.15*j*j)*(1+.29*narrow)
      const rise=.58+j*.095*(i%2 ? -1 : 1)
      eyes.push(new Vector3(x+distance*Math.sin(yaw),2.65+height*rise,z+distance*Math.cos(yaw)))
      angles.push(new Vector3(yaw,Math.atan2(height*(.57-rise),distance),0))
    }
  })
  const loop=(points:Vector3[])=>new CatmullRomCurve3(points,true,'catmullrom',.5)
  const eye=loop(eyes)
  const focus=loop(angles)
  const entrance=2+Math.max(4,Math.min(8.8,3.76/(aspect*Math.tan(fov*Math.PI/360))))
  // Four introductory spans, with a fifth control point matching the orbit.
  function intro(points:Vector3[],a:Vector3,b:Vector3,c:Vector3,d:Vector3) {
    const tangent=d.clone().add(points[1]).sub(points[points.length-1])
    return new CatmullRomCurve3([a,b,c,d,points[0],tangent],false,'catmullrom',.5)
  }
  const entry=intro(eyes,new Vector3(0,2.12,entrance),new Vector3(.65,1.85,3.05),new Vector3(-.74,2.16,-.45),new Vector3(.22,2.42,-2.95))
  const gaze=intro(angles,new Vector3(),new Vector3(.13,.055,0),new Vector3(-.12,.1,0),new Vector3(.19,.14,0))
  return {
    fov,
    sample(slot:number,time:number,position:Vector3,aim:Vector3) {
      if(time<0) {
        const t=(1+time/openingSeconds)*.8
        entry.getPoint(t,position)
        gaze.getPoint(t,aim)
      } else {
        const t=(slot+time/portraitSeconds)/items.length
        eye.getPoint(t,position)
        focus.getPoint(t,aim)
      }
      const {x:yaw,y:pitch}=aim
      aim.set(-Math.sin(yaw),Math.tan(pitch),-Math.cos(yaw)).add(position)
    }
  }
}
