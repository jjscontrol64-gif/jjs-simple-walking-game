import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {settings} from '../src/world.js'
import {PNG} from 'pngjs'
import {travelerFrame, columns, frameSize, idleColumns, idleDuration, rows, footMargin} from '../src/traveler-animation.js'

const load=name=>PNG.sync.read(readFileSync(new URL('../assets/'+name+'.png',import.meta.url)))
const atlas=load('lune-motion')
function tile(png,x,y){
  const dest=new PNG({width:64,height:64})
  PNG.bitblt(png,dest,64*x,64*y,64,64,0,0)
  return dest.data
}

test('calm front and back match the original Lune pixels exactly',()=>{
  const original=load('lune')
  assert.equal(frameSize,64)
  assert.equal(rows,4)
  assert.equal(atlas.width,columns*frameSize)
  assert.equal(atlas.height,4*rows*frameSize)
  for(const face of [0,1])assert.deepEqual(tile(atlas,0,face),tile(original,face,0))
})

test('every pose stays anchored and fits inside the frame',()=>{
  for(let row=0;row<4*rows;row++)for(let col=0;col<columns;col++){
    const data=tile(atlas,col,row)
    let bottom=-1
    for(let i=0;i<4096;i++){
      const alpha=data[4*i+3]
      if(!alpha)continue
      assert.equal(alpha,255)
      assert.ok(i>=64 && i%64>0 && i%64<63)
      bottom=Math.floor(i/64)
    }
    assert.equal(bottom,64-footMargin-1)
  }
})

test('blink, skyward glance at six seconds, return and repeat',()=>{
  for(const [ms,frame] of [[0,0],[920,1],[1540,2],[1600,3],[1695,2],[1760,1],
    [5999,0],[6000,4],[6140,5],[6305,6],[6565,7],[7515,6],[8035,5],[8195,4],[8340,0]]){
    assert.equal(travelerFrame(0,ms),frame)
    assert.equal(travelerFrame(8,idleDuration+ms),frame)
  }
  for(const face of [0,2,3])assert.notDeepEqual(tile(atlas,1,face),tile(atlas,3,face))
  for(let face=0;face<rows;face++)assert.notDeepEqual(tile(atlas,0,face),tile(atlas,6,face))
})

test('eight walking frames follow distance with one footfall per step',()=>{
  const start=idleColumns
  assert.equal(columns,start+8)
  for(let i=0;i<24;i++){
    const distance=settings.step*(i+.5)/4
    assert.equal(travelerFrame(distance,null),start+i%8)
  }
  assert.equal(travelerFrame(settings.step,null),start+4)
  assert.equal(travelerFrame(settings.step*2,null),start)
  assert.equal(travelerFrame(settings.step,0),0)
})
