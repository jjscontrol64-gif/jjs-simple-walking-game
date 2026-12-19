import test from 'node:test'
import assert from 'node:assert/strict'
import {bank,height,bounds,move,pathDistance,settings,tree,west} from '../src/world.js'

test('all headings walk at the same speed, and release stops immediately',()=>{
  for(const [dx,ds] of [[1,0],[0,1],[1,1],[-.3,.8]]){
    const p={x:0,s:0}
    for(let i=0;i<60;i++)move(p,dx,ds,1/60)
    assert.ok(Math.abs(Math.hypot(p.x,p.s)-settings.speed)<1e-8)
    assert.equal(move(p,0,0,1/60),0)
  }
})
test('central shortcut stops at trunk, then can back out',()=>{
  const p={x:0,s:0}
  for(let i=0;i<300;i++)move(p,0,1,1/50)
  assert.equal(p.s,tree.s-tree.radius)
  assert.equal(move(p,0,1,.02),0)
  assert.ok(move(p,0,-1,.02)>0)
})
test('both routes can be walked, including behind the tree',()=>{
  const route=[[0,0],[-6,4],[-3,9],[0,11],[3,9],[5.9,4],[2,1.5],[0,0]]
  for(const stops of [route,[...route].reverse()]){
    const p={x:0,s:0}
    for(const [x,s] of stops){
      for(let k=0;k<300&&Math.hypot(p.x-x,p.s-s)>.04;k++)move(p,x-p.x,s-p.s,.03)
      assert.ok(Math.hypot(p.x-x,p.s-s)<.05)
    }
  }
})
test('river, north and south bounds contain oblique steps; all terrain data are finite',()=>{
  for(let s=bounds.south;s<=bounds.north;s+=.05){
    const edge=bank(s)-settings.bankMargin
    assert.ok(Math.hypot(edge,s)>=2)
    for(let x=west(s);x<edge;x+=.4){
      assert.ok(Number.isFinite(height(x,s)+pathDistance(x,s)))
    }
    for(const sign of [-1,1]){
      const p={x:edge,s}
      for(let i=0;i<12;i++){
        move(p,1,sign,.065)
        assert.ok(p.s>=bounds.south&&p.s<=bounds.north)
        assert.ok(p.x<=bank(p.s)-settings.bankMargin+1e-7)
      }
    }
  }
})
