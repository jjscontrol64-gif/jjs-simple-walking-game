import atlas from '../assets/traveler-a64.json' with {type:'json'}
import {settings} from './world.js'

const {idle,walk}=atlas
export const {frameSize}=atlas
export const columns=idle.columns+walk.columns
export const rows=atlas.directions.length
export const footMargin=frameSize-atlas.anchor[1]

// A null idle time means walking. Keep phase tied to the same distance as audio.
export function travelerFrame(distance,idleMs){
  if(idleMs===null){
    const stride=distance/(settings.step*walk.stepsPerCycle)
    return idle.columns+Math.floor(stride*walk.columns)%walk.columns
  }
  let time=idleMs%idle.durationMs
  for(const {frame,durationMs} of idle.sequence){
    if(time<durationMs)return frame
    time-=durationMs
  }
  return 0
}
