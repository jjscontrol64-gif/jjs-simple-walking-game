import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {windAt,travelerWind} from '../src/wind.js'
import {bank,settings} from '../src/world.js'
import {PNG} from 'pngjs'
import {frameSize,rows,columns} from '../src/traveler-animation.js'

test('each wave crosses the brook, fork and flowers in order, with a calm interval',()=>{
  let last=-1
  for(const [x,s] of [[bank(4),4],[0,0],[-6,4]]){
    let first,peak=0,calm=0
    for(let t=0;t<settings.windPeriod;t+=.05){
      const amount=windAt(x,s,t)
      assert.ok(amount>=0 && amount<=1)
      assert.ok(Math.abs(windAt(x,s,t+settings.windPeriod)-amount)<1e-8)
      if(amount>.5)first??=t
      if(!amount)calm+=.05
      peak=Math.max(peak,amount)
    }
    assert.ok(first>last && peak>.99 && calm>5)
    last=first
  }
})

test('pendant, braids and cape respond in order and settle at different frame rates',()=>{
  for(const fps of [16,30,60,120]){
    const respond=travelerWind()
    const peaks=[0,0,0]
    let pose
    for(let i=0;i<7*fps;i++){
      pose=respond(windAt(0,0,i/fps),1/fps)
      pose.forEach((level,j)=>{if(level===3 && !peaks[j])peaks[j]=i})
    }
    assert.ok(peaks[0]>0 && peaks[0]<peaks[1] && peaks[1]<peaks[2])
    assert.deepEqual(pose,[0,0,0])
  }
})

test('the wind reaches the traveler walking either with or against it',()=>{
  for(const direction of [-1,1]){
    const respond=travelerWind()
    let peak=0
    // Cross the fork at the crest. Walking west prolongs the gust.
    for(let i=0;i<90;i++){
      const time=2+i/30
      const x=direction*settings.speed*(time-3.15)
      const pose=respond(windAt(x,0,time),1/30)
      peak=Math.max(peak,pose[2])
    }
    assert.equal(peak,3)
  }
})

test('wind reaches all three layers without moving the soles in any pose',()=>{
  const png=PNG.sync.read(readFileSync(new URL('../assets/lune-motion.png',import.meta.url)))
  for(let face=0;face<rows;face++)for(let frame=0;frame<columns;frame++){
    const slice=(level,from,to)=>{
      const dest=new PNG({width:frameSize,height:to-from})
      PNG.bitblt(png,dest,frame*frameSize,(face+level*rows)*frameSize+from,frameSize,to-from,0,0)
      return dest.data
    }
    for(const [start,end] of [[0,28],[28,50],[50,56]]){
      assert.ok(!slice(0,start,end).equals(slice(3,start,end)),`face ${face}, frame ${frame}, band ${start}`)
    }
    // The back hem dips to y=56 on the two down beats.
    for(let wind=1;wind<=3;wind++)assert.ok(slice(0,57,64).equals(slice(wind,57,64)))
  }
})
