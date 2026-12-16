import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { openingSeconds, portraitSeconds, tourPath } from '../src/busts/tourPath.ts'

const exhibits=[
  [0,-6.5,.96],[2.52,-3,.77],[2.52,2,.76],[-2.52,2,.88],[-2.52,-3,1.03],
].map(([x,z,height])=>({x,z,height,facing:-Math.sign(x)*1.14}))

for(const aspect of [390/844,16/9]) {
  test('continuous camera and gaze around all five portraits at aspect '+aspect,()=>{
    const path=tourPath(exhibits,aspect)
    const position=new Vector3(), aim=new Vector3()
    const last=new Vector3(), direction=new Vector3()
    for(let frame=-openingSeconds*60;frame<=portraitSeconds*exhibits.length*60;frame++) {
      const time=frame/60
      const slot=Math.max(0,Math.floor(time/portraitSeconds))%exhibits.length
      path.sample(slot,time%portraitSeconds,position,aim)
      aim.sub(position).normalize()
      if(frame> -openingSeconds*60) {
        const speed=position.distanceTo(last)*60
        assert.ok(speed>.03 && speed<5,'camera speed at '+time)
        assert.ok(direction.angleTo(aim)*60<1,'turn speed at '+time)
      }
      for(const item of exhibits) {
        assert.ok(Math.hypot(position.x-item.x,position.z-item.z)>.9,'clearance at '+time)
      }
      if(time>=0 && time%portraitSeconds===portraitSeconds/2) {
        const item=exhibits[slot]
        const face=new Vector3(item.x,2.65+item.height*.57,item.z)
        assert.ok(aim.angleTo(face.sub(position))<.001)
      }
      last.copy(position)
      direction.copy(aim)
    }
  })
}
