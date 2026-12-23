import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareLoop} from '../src/music.js'

test('stereo crossfade ends just before the next intro sample without replaying the intro',()=>{
  const left=[1,2,3,4,5,6,7,8,9,10,11,12]
  const channels=[left,left.map(x=>-x)]
  const start=prepareLoop({sampleRate:2,length:left.length,numberOfChannels:2,getChannelData:i=>channels[i]})
  assert.equal(start,2.5)
  assert.deepEqual(left,[1,2,3,4,5,6,7,8,7.25,6.5,5.75,5])
  assert.deepEqual(channels[1],left.map(x=>-x))
  assert.equal(left[start*2],6)
})
