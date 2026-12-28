import test from 'node:test'
import assert from 'node:assert/strict'
import {looks,lookFor,nextVisit,phaseAt} from '../src/sky.js'
import {random} from '../src/world.js'
import {placeGarden} from '../src/garden.js'
import {meadowLife} from '../src/animals.js'

test('each hour belongs to the phase outside the window',()=>{
  const hours={night:[0,4,20,23],dawn:[5,8],day:[9,12,16],dusk:[17,19]}
  for(const [phase,list] of Object.entries(hours))for(const hour of list)assert.equal(phaseAt(hour),phase)
})

test('the first visit follows the clock and stays dry',()=>{
  for(const hour of [6,13,18,22]){
    assert.deepEqual(nextVisit(undefined,hour,0),{seen:[phaseAt(hour)],rain:false})
  }
})

test('someone who always plays at night still sees every phase, never the same twice',()=>{
  let visit,last
  const seen=[]
  for(let i=0;i<12;i++){
    visit=nextVisit(visit,22,.9)
    assert.notEqual(visit.seen[0],last)
    seen.push(last=visit.seen[0])
  }
  assert.deepEqual(seen.slice(0,6),['night','dawn','night','day','night','dusk'])
  assert.equal(new Set(visit.seen).size,visit.seen.length)
})

test('a new hour is greeted by its own light',()=>{
  assert.equal(nextVisit({seen:['night','day']},7,.9).seen[0],'dawn')
})

test('it rains now and then, never on two visits in a row',()=>{
  const rand=random(5)
  let visit,count=0
  for(let i=0;i<600;i++){
    const before=visit?.rain
    visit=nextVisit(visit,12,rand())
    if(visit.rain){count++;assert.equal(before,false)}
  }
  assert.ok(count>100&&count<200,`${count} rainy visits`)
})

test('every look fills the same uniforms, and rain leaves the originals alone',()=>{
  const before=JSON.stringify(looks)
  const shape=look=>Object.entries(look).map(([key,list])=>[key,list.length]).sort()
  for(const phase of Object.keys(looks))for(const rain of [false,true]){
    const look=lookFor(phase,rain)
    assert.deepEqual(shape(look),shape(looks.day))
    assert.ok(Object.values(look).flat().every(Number.isFinite))
    assert.equal(look.rain[0],Number(rain))
    // The renderer treats a zero key light as the plain debug view.
    assert.ok(look.sun[0]>0)
  }
  assert.equal(JSON.stringify(looks),before)
})

test('at night only the rabbits are about, and the others wake up again',()=>{
  const life=meadowLife(placeGarden()),p={x:.8,s:-6.3}
  const awake=()=>['butterflies','birds','rabbits'].map(kind=>life[kind].filter(o=>!o.asleep).length)
  const all=awake()
  life.settle('night',false)
  assert.deepEqual(awake(),[0,0,all[2]])
  life.update({x:-1.6,s:0},.05,1)
  assert.ok(life.birds.every(o=>o.state==='perch'))
  life.settle('day',true)
  assert.deepEqual(awake(),[0,all[1],all[2]])
  life.settle('dawn',false)
  assert.deepEqual(awake(),all)
  life.update(p,.05,2)
})
