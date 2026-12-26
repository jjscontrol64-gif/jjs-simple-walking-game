import {settings} from './world.js'

// Sheet order starts toward the camera, then turns toward screen right.
export const directions=['south','south-east','east','north-east','north','north-west','west','south-west']
export const frameSize=64, footMargin=4, rows=directions.length
export const idleColumns=8, walkColumns=6, columns=idleColumns+walkColumns

// Keep the current pose for an extra four degrees near a sector boundary
// to avoid rapid changes of facing when dragging. Movement stays continuous.
export function facingFor(x,s,previous){
  if(!x&&!s)return previous
  const angle=Math.atan2(x,-s)*4/Math.PI
  const delta=Math.abs(angle-previous)
  if(Math.min(delta,Math.abs(8-delta))<.5+4/45)return previous
  return (Math.round(angle)+8)%8
}

// Half-lidded frames lead into and out of a blink. A skyward glance
// starts after six quiet seconds, then settles back into breathing.
const blink=[[2,60],[3,95],[2,65]]
const idle=[
  [0,920],[1,620],...blink,[1,380],[0,1440],
  [1,1050],[0,740],...blink,[0,410],
  [4,140],[5,165],[6,260],[7,950],[6,520],[5,160],[4,145],
  [0,1140],[1,520],...blink,[1,570],[0,1470],[1,1140],[0,630],
  ...blink,[0,650],[1,1220],[0,1050]
]
export const idleDuration=idle.reduce((total,[,ms])=>total+ms,0)

// Two steps per stride. A stride interrupts even the longest idle pose.
export function travelerFrame(distance,idleMs){
  if(idleMs===null)return idleColumns+Math.floor(distance/settings.step*(walkColumns/2))%walkColumns
  let time=idleMs%idleDuration
  for(const [frame,ms] of idle){
    if(time<ms)return frame
    time-=ms
  }
  return 0
}

// Start with the feet passing, then sound each planted foot on poses 0 and 3.
// Resting never advances position or emits an extra footfall.
export const settleMs=120
export function walkingMotion(){
  let distance=0,lastMove=0,walking=false,lastPhase=0
  return (walked,now)=>{
    if(walked>0){
      if(!walking)distance=settings.step/3
      const before=Math.floor(distance/settings.step)
      distance+=walked
      walking=true
      lastMove=now
      const frame=travelerFrame(distance,null)
      lastPhase=frame-idleColumns
      return {frame,step:Math.floor(distance/settings.step)>before}
    }
    if(walking){
      walking=false
      lastMove=now
    }
    const ms=(now-lastMove)*1000
    if(distance && ms<settleMs){
      return {frame:idleColumns+(lastPhase<3?1:4),step:false}
    }
    return {frame:travelerFrame(0,ms),step:false}
  }
}
