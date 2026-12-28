import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {pieces,pieceFor,prepareLoop} from '../src/music.js'
import {looks} from '../src/sky.js'

test('stereo crossfade ends just before the next intro sample without replaying the intro',()=>{
  const left=[1,2,3,4,5,6,7,8,9,10,11,12]
  const channels=[left,left.map(x=>-x)]
  const start=prepareLoop({sampleRate:2,length:left.length,numberOfChannels:2,getChannelData:i=>channels[i]},{overlap:2.5,fadeIn:true})
  assert.equal(start,2.5)
  assert.deepEqual(left,[1,2,3,4,5,6,7,8,7.25,6.5,5.75,5])
  assert.deepEqual(channels[1],left.map(x=>-x))
  assert.equal(left[start*2],6)
})

test('a ringing end fades under an opening note at full strength',()=>{
  const data=[1,2,3,4,5,6,7,8,8,8,8,8]
  const start=prepareLoop({sampleRate:2,length:data.length,numberOfChannels:1,getChannelData:()=>data},{overlap:2.5})
  assert.equal(start,2.5)
  assert.deepEqual(data,[1,2,3,4,5,6,7,9,8,7,6,5])
  assert.equal(data[start*2],6)
})

test('every scene has its own piece, and rain has one at any hour',()=>{
  for(const phase of Object.keys(looks)){
    assert.equal(pieceFor({phase,rain:false}),phase)
    assert.equal(pieceFor({phase,rain:true}),'rain')
  }
  const files=Object.values(pieces).map(o=>o.file)
  assert.equal(new Set(files).size,Object.keys(looks).length+1)
  assert.ok(files.every(file=>existsSync(file)))
})
