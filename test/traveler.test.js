import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {settings} from '../src/world.js'
import {travelerFrame, columns, frameSize} from '../src/traveler-animation.js'

const idle=JSON.parse(readFileSync(new URL('../docs/traveler-variants/a64/idle-front.json',import.meta.url)))

test('the atlas has four rows of 64px frames with the approved idle timing',()=>{
  const png=readFileSync(new URL('../assets/traveler-a64.png',import.meta.url))
  assert.equal(frameSize,idle.width)
  assert.equal(png.readUInt32BE(16),columns*frameSize)
  assert.equal(png.readUInt32BE(20),4*frameSize)
  let elapsed=0
  for(const {frame,durationMs} of idle.sequence){
    for(const time of [elapsed,elapsed+durationMs-1]){
      assert.equal(travelerFrame(.32,time),frame)
      assert.equal(travelerFrame(1.8,time+idle.durationMs),frame)
    }
    elapsed+=durationMs
  }
  assert.equal(elapsed,idle.durationMs)
  assert.equal(travelerFrame(99,elapsed),0)
})

test('eight walking frames follow distance with one footfall per step',()=>{
  const start=idle.columns
  assert.equal(columns,start+8)
  for(let i=0;i<24;i++){
    const distance=settings.step*(i+.5)/4
    assert.equal(travelerFrame(distance,null),start+i%8)
  }
  assert.equal(travelerFrame(settings.step,null),start+4)
  assert.equal(travelerFrame(settings.step*2,null),start)
  assert.equal(travelerFrame(settings.step,0),0)
})
