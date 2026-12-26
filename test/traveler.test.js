import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {settings} from '../src/world.js'
import {PNG} from 'pngjs'
import {facingFor,travelerFrame,walkingMotion,columns, frameSize, idleColumns, idleDuration, rows, footMargin} from '../src/traveler-animation.js'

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

test('diagonal blinks preserve hair and cheeks and the raised gaze moves as a unit',()=>{
  for(const [face,boxes] of [[1,[[31,30,5,4],[38,29,3,4]]],[7,[[25,27,3,4],[31,28,4,4]]]]){
    const px=(data,x,y)=>data.readUInt32BE(4*(64*y+x))
    const open=tile(atlas,1,face)
    for(const col of [2,3]){
      const blink=tile(atlas,col,face)
      for(let y=0;y<64;y++)for(let x=0;x<64;x++){
        if(!boxes.some(([u,v,w,h])=>x>=u && x<u+w && y>=v && y<v+h))
          assert.equal(px(blink,x,y),px(open,x,y))
      }
    }
    const gaze=tile(atlas,4,face)
    for(let col=5;col<=7;col++){
      const lifted=tile(atlas,col,face)
      for(let y=24;y<=32;y++)for(let x=23;x<=41;x++)
        assert.equal(px(gaze,x,y),px(lifted,x,y-(col-4)))
    }
  }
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
      const y=25+[0,0,-1][phase%3]
      assert.deepEqual(data.subarray(y*256,(y+9)*256),reference.subarray(25*256,34*256))
    }
    assert.equal(frames.size,6)
  }
})

test('new strides keep both boots out of the wind and limit head motion to one pixel',()=>{
  for(let face=0;face<rows;face++)for(let phase=0;phase<6;phase++){
    const calm=tile(atlas,idleColumns+phase,face)
    const windy=tile(atlas,idleColumns+phase,face+3*rows)
    assert.deepEqual(calm.subarray(56*256),windy.subarray(56*256))
    const top=Math.floor(calm.findIndex(v=>v!==0)/256)
    assert.ok(top===1||top===2)
  }
})

test('rear diagonal braid tips trail in opposite directions and respond to a westward gust',()=>{
  for(const face of [3,5]){
    const root=face===3?38:26
    const tip=(phase,wind)=>{
      const data=tile(atlas,idleColumns+phase,face+rows*wind)
      const y=45+[-1,0,0][phase%3]
      const xs=[]
      for(let x=root-10;x<=root+10;x++){
        const rgba=data.readUInt32BE((y*64+x)*4)
        if([0xccb1d2ff,0xab8abbff,0x8d6aa2ff].includes(rgba))xs.push(x)
      }
      assert.ok(xs.length)
      return xs.reduce((s,x)=>s+x,0)/xs.length
    }
    const calm=Array.from({length:6},(_,i)=>tip(i,0))
    const windy=Array.from({length:6},(_,i)=>tip(i,3))
    const average=a=>a.reduce((sum,n)=>sum+n,0)/a.length
    assert.ok((average(calm)-root)*(face===3?-1:1)>.5)
    assert.ok(average(windy)<average(calm)-.5)
    assert.ok(Math.max(...calm)-Math.min(...calm)>1)
  }
})

test('stopping settles silently, walking resumes promptly, footfalls track contact poses',()=>{
  const motion=walkingMotion()
  assert.deepEqual(motion(0,0),{frame:0,step:false})
  let contacts=0
  for(let i=1;i<=120;i++){
    const pose=motion(settings.speed/60,i/60)
    if(pose.step){
      contacts++
      assert.ok([8,11].includes(pose.frame))
    }
  }
  assert.equal(contacts,6)
  assert.deepEqual(motion(0,2.01),{frame:9,step:false})
  assert.deepEqual(motion(0,2.14),{frame:0,step:false})
  assert.deepEqual(motion(.03,2.15),{frame:9,step:false})
  motion(0,2.16)
  assert.equal(motion(.03,2.18).frame,9)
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
