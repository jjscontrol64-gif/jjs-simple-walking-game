import {settings,clamp} from './world.js'
import {tracking} from './framing.js'

export const angle=settings.angle*Math.PI/180
export const distance=tracking.distance
export const footLine=.267
const sin=Math.sin(angle),cos=Math.cos(angle)

// Move with the first fraction of a step, then match the walking speed at
// the edges of the framing band. Stopping never pulls the view back to centre.
export function follow(offset,delta){
  const {north,south,lead}=tracking
  const limit=delta>0?north:south
  const u=clamp((Math.sign(delta)*offset/limit-.65)/.35)
  return clamp(offset+delta*lead*(1-u*u*(3-2*u)),-south,north)
}
export function focusDistance(offset,altitude){
  return distance+offset*cos+altitude*sin
}
export function footVolume(depth){
  return 1+clamp((distance-depth)*.06,-.15,.15)
}
// Intersect the upper and lower screen rays with the terrain height range.
export function visibleRows(){
  function reach(edge,altitude){
    const slope=edge*settings.viewHeight/distance
    return (slope*distance-altitude*(cos+slope*sin))/(sin-slope*cos)
  }
  return {north:reach(1-footLine,-4),south:reach(-footLine,4)}
}
