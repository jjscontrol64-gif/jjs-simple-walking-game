import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {settings} from '../src/world.js'
import {PNG} from 'pngjs'
import {facingFor,travelerFrame, columns, frameSize, idleColumns, idleDuration, rows, footMargin} from '../src/traveler-animation.js'

const load=name=>PNG.sync.read(readFileSync(new URL('../assets/'+name+'.png',import.meta.url)))
const atlas=load('lune-motion')
function tile(png,x,y){
  const dest=new PNG({width:64,height:64})
  PNG.bitblt(png,dest,64*x,64*y,64,64,0,0)
  return dest.data
}

test('all calm headings match the approved A pixels exactly',()=>{
  const original=load('lune-a')
  assert.equal(frameSize,64)
  assert.equal(rows,8)
  assert.equal(atlas.width,columns*frameSize)
  assert.equal(atlas.height,4*rows*frameSize)
  for(let face=0;face<rows;face++)assert.deepEqual(tile(atlas,0,face),tile(original,face,0))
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
  for(const face of [0,1,2,6,7])assert.notDeepEqual(tile(atlas,1,face),tile(atlas,3,face))
  for(let face=0;face<rows;face++)assert.notDeepEqual(tile(atlas,0,face),tile(atlas,6,face))
})

test('six walking frames follow distance with one footfall per step',()=>{
  const start=idleColumns
  assert.equal(columns,start+6)
  for(let i=0;i<24;i++){
    const distance=settings.step*(i+.5)/3
    assert.equal(travelerFrame(distance,null),start+i%6)
  }
  assert.equal(travelerFrame(settings.step,null),start+3)
  assert.equal(travelerFrame(settings.step*2,null),start)
  assert.equal(travelerFrame(settings.step,0),0)
})

test('each heading has six distinct strides and keeps the reference face during motion',()=>{
  for(let face=0;face<rows;face++){
    const reference=tile(atlas,0,face)
    const frames=new Set()
    for(let phase=0;phase<6;phase++){
      const data=tile(atlas,idleColumns+phase,face)
      frames.add(data.subarray(40*64*4).toString('base64'))
      const y=25+[0,1,-1][phase%3]
      assert.deepEqual(data.subarray(y*256,(y+9)*256),reference.subarray(25*256,34*256))
    }
    assert.equal(frames.size,6)
  }
})

test('drag directions wrap around the front and stay stable near boundaries and at rest',()=>{
  for(let face=0;face<8;face++){
    const turn=(degrees,from)=>facingFor(Math.sin(degrees*Math.PI/180),-Math.cos(degrees*Math.PI/180),from)
    assert.equal(turn(45*face,(face+4)%8),face)
    assert.equal(turn(45*face+25,face),face)
    assert.equal(turn(45*face+27,face),(face+1)%8)
    assert.equal(turn(45*face-25,face),face)
    assert.equal(facingFor(0,0,face),face)
  }
})
