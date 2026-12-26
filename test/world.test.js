import test from 'node:test'
import assert from 'node:assert/strict'
import {bank,height,bounds,move,pathDistance,settings,streamWidth,tree,waterLevel,west} from '../src/world.js'
import {placeGarden} from '../src/garden.js'

const {obstacles,rigid,plants}=placeGarden()

test('low meadow stays dry while the stream bed remains submerged',()=>{
  for(let s=bounds.south;s<=bounds.north;s+=.25){
    const left=bank(s),right=left+streamWidth(s)
    assert.ok(height((left+right)/2,s)<waterLevel)
    for(let x=Math.ceil(west(s)*4)/4;x<=left-.8;x+=.25){
      assert.ok(height(x,s)>waterLevel,`unexpected puddle at ${x}, ${s}`)
    }
  }
})

test('the post and boulders hold their ground, pebbles are decorative',()=>{
  assert.ok(plants.every(o=>o.sway>0))
  const sign=rigid.find(o=>o.id===25)
  const blocked=o=>obstacles.some(b=>b.x===o.x&&b.s===o.s)
  assert.ok(blocked(sign))
  assert.ok(rigid.filter(o=>o.h<.42).every(o=>!blocked(o)))
  const rock=rigid.find(o=>o.h>.5&&o.x>2&&o.x<2.4&&o.s>.3&&o.s<.5)
  assert.ok(blocked(rock))
  for(const obj of [sign,rock]){
    const p={x:0,s:obj===sign?0:rock.s}
    const dir=Math.sign(obj.x)
    for(let i=0;i<100;i++)move(p,dir,0,1/60,obstacles)
    assert.equal(move(p,dir,0,1/60,obstacles),0)
    assert.ok(Math.abs(p.x)<Math.abs(obj.x))
    assert.ok(move({...p},0,1,.04,obstacles)>0)
    assert.ok(move(p,-dir,0,1/60,obstacles)>0)
    assert.ok(move(p,dir,1,1/60,obstacles)>0)
  }
})

test('holding right along the bank slides southeast without entering a stone',()=>{
  const p={x:0,s:0}
  for(let i=0;i<100;i++){
    move(p,1,0,1/60,obstacles)
    assert.ok(obstacles.every(o=>Math.hypot(p.x-o.x,p.s-o.s)>=o.radius-1e-8))
  }
  assert.ok(p.s<-.2&&p.x>1.8)
})

test('the meadow circuit clears the actual stones in both directions',()=>{
  const route=[[0,0],[-6,4],[-3,9],[0,11],[3,9],[5.9,4],[3.6,3.5],[1.5,2],[1.2,1],[0,0]]
  for(const stops of [route,[...route].reverse()]){
    const p={x:0,s:0}
    for(const [x,s] of stops){
      for(let k=0;k<300&&Math.hypot(p.x-x,p.s-s)>.04;k++){
        move(p,x-p.x,s-p.s,.03,obstacles)
        assert.ok(obstacles.every(o=>Math.hypot(p.x-o.x,p.s-o.s)>=o.radius-1e-8))
      }
      assert.ok(Math.hypot(p.x-x,p.s-s)<.05)
    }
  }
})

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
