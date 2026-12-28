import test from 'node:test'
import assert from 'node:assert/strict'
import {entries,journalKeeper,meeting,reach} from '../src/journal.js'
import {picture} from '../src/journal-art.js'
import {fireflies,isOut} from '../src/weather.js'
import {looks,lookFor} from '../src/sky.js'
import {placeGarden} from '../src/garden.js'
import {meadowLife} from '../src/animals.js'
import {start} from '../src/framing.js'

const garden=placeGarden()
const swarm=fireflies()
function visit(phase,rain=false){
  const life=meadowLife(garden),amount=lookFor(phase,rain).fireflies[0]
  life.settle(phase,rain)
  return {life,sky:{phase,rain},flies:amount?swarm.filter(o=>isOut(o,amount)):[]}
}
function memory(){
  const data=new Map()
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}
}
// Stand still at each place and collect everyone met there.
function stand(around,places,seconds=12){
  const met=new Set()
  let time=0
  for(const p of places)for(let i=0;i<seconds*30;i++){
    time+=1/30
    around.life.update(p,1/30,time)
    for(const id of meeting(around,p,0))met.add(id)
  }
  return met
}

test('every page has a name, a hint, a note and two full pictures',()=>{
  assert.equal(new Set(entries.map(o=>o.id)).size,entries.length)
  for(const {id,name,hint,note} of entries){
    assert.ok(name && hint && note)
    const [empty,known]=[false,true].map(state=>picture(id,state))
    for(const grid of [empty,known]){
      assert.equal(grid[0].length*3,grid.length*4,id)
      for(const row of grid){
        assert.equal(row.length,grid[0].length)
        for(const colour of row)assert.match(colour,/^#[0-9a-f]{6}$/,id)
      }
    }
    assert.notDeepEqual(empty,known)
  }
})

test('every animal and every phase has a page',()=>{
  const ids=entries.map(o=>o.id)
  for(const {kind} of meadowLife(garden).actors)assert.ok(ids.includes(kind),kind)
  for(const phase of Object.keys(looks))assert.ok(ids.includes(phase),phase)
})

test('nothing is recorded before the first step',()=>{
  for(const phase of Object.keys(looks))for(const rain of [false,true]){
    assert.deepEqual([...stand(visit(phase,rain),[start],30)],[])
  }
})

test('all six animals can be met by day, and only by coming close',()=>{
  for(const kind of ['butterflies','birds'])for(const index of visit('day').life[kind].keys()){
    const around=visit('day'),{x,s,kind:id}=around.life[kind][index]
    assert.ok(stand(around,[{x:x+.5,s:s-.5}]).has(id),id)
  }
  // Rabbits hide while someone is near, so wait farther off first.
  const around=visit('day'),rabbit=around.life.rabbits[0],{x,s}=rabbit.bush().seat
  assert.ok(!stand(around,[{x:x+5,s}]).has('rabbit'))
  assert.equal(rabbit.state,'sit')
  assert.ok(stand(around,[{x:x+reach.rabbit-.1,s}],1).has('rabbit'))
})

test('sleeping animals are not recorded, fireflies only at night',()=>{
  const night=visit('night'),places=night.life.birds.map(({x,s})=>({x,s}))
  assert.ok(![...stand(night,places,2)].some(id=>/bird|tit|butterfly/.test(id)))
  const fly=night.flies[0]
  assert.ok(meeting(night,fly,1).includes('firefly'))
  assert.ok(!meeting(visit('dusk'),fly,1).includes('firefly'))
  const wet=visit('night',true).flies.length
  assert.ok(wet>0 && wet<night.flies.length/2)
})

test('scenery is recorded after a short walk, rain along with the hour',()=>{
  const far={x:-19,s:-10.5}
  const scenery=(phase,rain,walked)=>meeting(visit(phase,rain),far,walked).filter(id=>id!=='firefly')
  assert.deepEqual(scenery('dusk',false,reach.stroll-.1),[])
  assert.deepEqual(scenery('dusk',false,reach.stroll),['dusk'])
  assert.deepEqual(scenery('dawn',true,reach.stroll),['dawn','rain'])
})

test('the first meeting is kept, and survives a new visit',()=>{
  const store=memory(),keeper=journalKeeper(()=>store)
  assert.deepEqual(keeper.record(['rabbit','day'],100).map(o=>o.id),['rabbit','day'])
  assert.deepEqual(keeper.record(['rabbit'],200),[])
  const later=journalKeeper(()=>store)
  assert.deepEqual(later.found,{rabbit:100,day:100})
  assert.deepEqual(later.record(['rabbit','tit'],300).map(o=>o.id),['tit'])
})

test('broken or blocked storage still lets the walk be recorded',()=>{
  for(const text of ['{','null','[]','{"rabbit":"x","dragon":5}']){
    assert.deepEqual(journalKeeper(()=>({getItem:()=>text,setItem(){}})).found,{})
  }
  const blocked=journalKeeper(()=>{throw new Error('denied')})
  assert.equal(blocked.record(['tit'],1).length,1)
  assert.deepEqual(blocked.found,{tit:1})
})
