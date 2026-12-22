import {clamp,settings} from './world.js'

// Seconds since the front arrived. Positive X is east, so the brook feels it first.
// Keep the front faster than the traveler, even when walking with the wind.
const period=settings.windPeriod
const start=2.1, east=.31, north=.07, bend=.1
const crest=1.05, end=2.8
function smooth(x){
  const v=clamp(x)
  return v*v*(3-2*v)
}
export function windAt(x,s,time){
  const t=time-start+x*east+s*north+bend*Math.sin(2*s)
  const age=t-period*Math.floor(t/period)
  return smooth(age/crest)*(1-smooth((age-crest)/(end-crest)))
}

// Hair and cloth keep their momentum across steps, stops and direction changes.
// Hysteresis keeps the pixel poses stable at a threshold.
export function travelerWind(){
  const parts=[.055,.14,.29].map(tau=>({tau,value:0,level:0}))
  const levels=[0,0,0]
  return (amount,dt)=>{
    for(let i=0;i<parts.length;i++){
      const p=parts[i]
      p.value+=(amount-p.value)*(1-Math.exp(-dt/p.tau))
      while(p.level<3 && p.value>.16+.29*p.level)p.level++
      while(p.level>0 && p.value<.10+.29*(p.level-1))p.level--
      levels[i]=p.level
    }
    return levels
  }
}

// Same coordinates and timing in vertex and fragment shaders. Always sample
// anchored positions, never already-displaced tips or camera coordinates.
export const windGLSL=`
uniform float time;
float windAge(vec2 p,float lag){
  float t=time-${start}+p.x*${east}+p.y*${north}+${bend}*sin(2.*p.y)-lag;
  return mod(t,${period.toFixed(3)});
}
float windEnvelope(float age){
  return smoothstep(0.,${crest},age)*(1.-smoothstep(${crest},${end},age));
}
float gust(vec2 p,float lag){
  return windEnvelope(windAge(p,lag));
}
float windProgress(float age){
  return clamp(age/${end},0.,1.);
}
`
