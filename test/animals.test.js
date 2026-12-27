import test from 'node:test'
import assert from 'node:assert/strict'
import {placeGarden} from '../src/garden.js'
import {bloom,burrows,manners,meadowLife} from '../src/animals.js'
import {frames,paintAnimals,cell,atlasRows} from '../src/animal-art.js'
import {move,random,riverDistance} from '../src/world.js'
import {start} from '../src/framing.js'

const garden=placeGarden()
const apart=(a,b)=>Math.hypot(a.x-b.x,a.s-b.s)
const far={x:-19,s:-10.5}
function live(p,seconds,{life=meadowLife(garden),fps=60,from=0,watch=()=>{}}={}){
  const steps=Math.round(seconds*fps)
  for(let i=1;i<=steps;i++){
    const time=from+i/fps
    life.update(p,1/fps,time)
    watch(life,time)
  }
  return life
}

test('every picture fits its cell and uses a known colour',()=>{
  const dots=new Set()
  paintAnimals((x,y,colour)=>{
    assert.match(colour,/^#[0-9a-f]{6}$/)
    assert.ok(x>=0 && y>=0 && x<cell.width*cell.columns && y<cell.height*atlasRows)
    const spot=x+','+y
    assert.ok(!dots.has(spot))
    dots.add(spot)
  })
  assert.equal(Object.keys(frames).length,27)
})

test('nobody is startled before the first step',()=>{
  const life=live({...start},30)
  assert.ok(life.birds.every(o=>o.state==='perch'))
  assert.ok(life.butterflies.every(o=>o.state!=='circle'))
  assert.ok(life.rabbits.every(o=>o.state!=='flee'))
  // One rabbit comes out to be noticed from the opening view.
  assert.equal(life.rabbits.filter(o=>o.shown).length,1)
})

test('a butterfly circles the traveler for a while, then rests out of reach',()=>{
  for(const index of meadowLife(garden).butterflies.keys()){
    const life=meadowLife(garden),b=life.butterflies[index]
    const p={x:b.x+.9,s:b.s}
    let circled=0,rested=false
    live(p,40,{life,watch:(_,time)=>{
      if(b.state==='circle'){circled++;assert.ok(apart(b,p)<2.6)}
      if(circled && b.state==='rest'){
        rested=true
        assert.ok(apart(b,p)>=manners.butterfly.notice)
      }
      assert.ok(b.lift>.1 && b.lift<2.4)
    }})
    assert.ok(circled>60*2,`butterfly ${index} circled for ${circled} frames`)
    assert.ok(rested,`butterfly ${index} never came to rest`)
  }
})

test('two butterflies never share a flower, and the resting ones ride it in the wind',()=>{
  const p={...far},life=live(p,120)
  const resting=life.butterflies.filter(o=>o.state==='rest')
  assert.ok(resting.length>4)
  assert.equal(new Set(resting.map(o=>o.x+','+o.s)).size,resting.length)
  for(const o of resting)assert.ok(garden.flowers.some(f=>{
    const spot=bloom(f,120)
    return Math.abs(spot.x-o.x)+Math.abs(spot.s-o.s)+Math.abs(spot.lift-o.lift)<1e-9
  }))
})

test('a flock leaves together, stays away while she waits, and returns to its perches',()=>{
  for(const group of [0,1,2,3]){
    const life=meadowLife(garden),flock=life.birds.filter(o=>o.group===group)
    const home=flock.map(({x,s,lift})=>({x,s,lift}))
    const p={x:home[0].x+1,s:home[0].s-1}
    live(p,1,{life})
    assert.ok(flock.every(o=>o.state==='fly'))
    assert.ok(life.birds.filter(o=>o.group!==group).every(o=>o.state==='perch'||apart(o,p)<9))
    live(p,60,{life,from:1})
    assert.ok(flock.every(o=>o.state==='away' && !o.shown))
    live(far,6,{life,from:61})
    assert.ok(flock.every((o,i)=>o.state==='perch' && o.shown && apart(o,home[i])<1e-9 && o.lift===home[i].lift))
  }
})

test('a bird gliding home turns away again if the traveler steps in',()=>{
  const life=meadowLife(garden),[bird]=life.birds
  const p={x:bird.x+1,s:bird.s}
  live(p,30,{life})
  live(far,1.5,{life,from:30})
  assert.equal(bird.state,'land')
  live(p,.2,{life,from:31.5})
  assert.equal(bird.state,'fly')
})

test('rabbit routes stay clear of the water, trunks and boulders',()=>{
  const nodes=burrows(garden)
  assert.ok(nodes.length>20)
  assert.ok(nodes.filter(o=>o.runs.length).length>nodes.length*.7)
  for(const from of nodes)for(const to of [from,...from.runs])for(let i=0;i<=40;i++){
    const x=from.seat.x+(to.hide.x-from.seat.x)*i/40,s=from.seat.s+(to.hide.s-from.seat.s)*i/40
    assert.ok(riverDistance(x,s)>.4)
    assert.ok(garden.obstacles.every(o=>Math.hypot(o.x-x,o.s-s)>=o.radius-.02 || apart(o,to.hide)<.75))
  }
})

test('a rabbit comes out, watches, runs away from her and hides before showing again',()=>{
  const life=meadowLife(garden),[rabbit]=life.rabbits
  const p={x:rabbit.x+1,s:rabbit.s-4.5}
  const seen=[rabbit.state]
  live(p,14,{life,watch:(_,time)=>{
    if(seen.at(-1)!==rabbit.state)seen.push(rabbit.state)
    if(rabbit.state==='sit' && time>3)p.s=Math.min(p.s+1.8/60,rabbit.s-1)
    if(rabbit.state==='flee')assert.ok(apart(rabbit,p)>1.5)
  }})
  assert.deepEqual(seen.slice(0,5),['hidden','emerge','sit','flee','hidden'])
})

test('long wandering walks keep every animal finite, off the traveler and in the meadow',()=>{
  for(const fps of [16,30,60]){
    const life=meadowLife(garden),rand=random(fps),p={...start}
    let dx=0,ds=1,runs=0,flights=0,circles=0
    const last=new Map()
    live(p,300,{life,fps,watch:()=>{
      if(rand()<.6/fps){const a=rand()*6.28;dx=Math.cos(a);ds=Math.sin(a)}
      if(rand()<.1/fps)dx=ds=0
      move(p,dx,ds,1/fps,garden.obstacles)
      for(const o of life.actors){
        assert.ok([o.x,o.s,o.lift,o.frame].every(Number.isFinite),o.state)
        assert.ok(o.lift>=0 && o.lift<16 && Math.abs(o.flip)===1)
        if(last.get(o)!==o.state){
          last.set(o,o.state)
          if(o.state==='flee')runs++
          if(o.state==='fly')flights++
          if(o.state==='circle')circles++
        }
      }
      for(const o of life.rabbits)if(o.shown)assert.ok(riverDistance(o.x,o.s)>.4)
      for(const o of life.rabbits)if(o.state==='sit')assert.ok(apart(o,p)>=manners.rabbit.flee-.15)
      assert.equal(new Set(life.rabbits.map(o=>o.bush())).size,life.rabbits.length)
    }})
    assert.ok(runs && flights && circles,`${fps} fps: ${runs} runs, ${flights} flights, ${circles} circles`)
  }
})
