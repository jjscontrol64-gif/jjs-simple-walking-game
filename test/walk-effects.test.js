import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {distance,follow,focusDistance,footVolume} from '../src/camera.js'
import {footfall,walkingEffects} from '../src/walking-effects.js'
import {idleColumns} from '../src/traveler-animation.js'

test('camera lags the first three metres, holds at rest and follows within bounds',()=>{
  for(const fps of [20,30,60]){
    let offset=0
    for(let i=0;i<fps*2;i++)offset=follow(offset,1.5/fps)
    assert.ok(offset>1 && offset<1.2)
    assert.equal(follow(offset,0),offset)
    for(let i=0;i<fps*12;i++)offset=follow(offset,1.8/fps)
    assert.ok(offset>1.15 && offset<=1.2)
    const far=focusDistance(offset,0)
    assert.ok(distance/far>.96 && distance/far<.98 && footVolume(far)<.95)
    for(let i=0;i<fps*12;i++)offset=follow(offset,-1.8/fps)
    assert.ok(offset>=-1 && offset<-.95)
    const near=focusDistance(offset,0)
    assert.ok(distance/near>1.02 && distance/near<1.03 && footVolume(near)>1.04)
  }
})

test('alternating prints point along the walk and stay off the grass',()=>{
  const p={x:0,s:0}
  const a=footfall(p,0,-.03,idleColumns)
  const b=footfall(p,0,-.03,idleColumns+3)
  assert.equal(a.cx,-b.cx)
  assert.equal(a.s,-1)
  assert.equal(footfall(p,0,0,idleColumns),undefined)
  assert.equal(footfall({x:0,s:4},0,.03,idleColumns),undefined)
})

test('stationary feet emit nothing and brushed flowers need time to recover',()=>{
  const scene=new Scene(),time={value:1},flower={x:.3,s:0,h:.45,y:0,id:18}
  const update=walkingEffects(scene,{time},[flower])
  const count=()=>scene.children.map(mesh=>{
    const attr=mesh.geometry.getAttribute('birth')
    let n=0
    for(let i=0;i<attr.count;i++)if(attr.getW(i)>0)n++
    return n
  })
  const p={x:.3,s:0},pose={frame:idleColumns,step:true}
  update(p,0,0,pose,0)
  assert.deepEqual(count(),[0,0])
  update(p,.3,0,pose,0)
  assert.deepEqual(count(),[1,3])
  time.value+=1
  update(p,.3,0,{step:false},1)
  assert.deepEqual(count(),[1,3])
  time.value+=2
  update(p,.3,0,{step:false},1)
  assert.deepEqual(count(),[1,6])
})
