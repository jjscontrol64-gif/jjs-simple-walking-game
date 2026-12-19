// x is east, s is north. World distances are in metres.
export const settings = { speed: 1.8, angle: 35, viewHeight: 14.4, windPeriod: 10, step: .46, bankMargin: .44 }
export const tree = { x: 0, s: 9, radius: .74 }
export const clamp = (x, lo=0, hi=1) => Math.max(lo, Math.min(hi,x))
export const mix = (a,b,t) => a+(b-a)*t
export const sq = a => a*a
export function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296)
}
export function bank(s) {
  return 5.9 + 1.55*Math.sin(s*.52-1.05) + .56*Math.sin(s*1.02-1.4)
    + 9*clamp((s-7)/10)**2 - 2.61*Math.exp(-sq((s-1.48)/1.85))
}
export function streamWidth(s) { return 2.5+.45*Math.cos(s*.78) }
export function riverDistance(x,s) {
  const d=x-bank(s)
  return Math.max(-d,d-streamWidth(s))
}
export function height(x,s) {
  const ground=.06*Math.cos(x*1.32+s*.53)+.085*Math.sin(s*.79-x*.42)
    +.82*Math.exp(-(sq(x)+sq(s-9))/13)
    +.43*Math.sin(x*.54+s*.28)*clamp((Math.abs(x)-4)/6)
    +1.6*clamp((s-11)/8)*(1+.43*Math.sin(.7*x))
  const d=riverDistance(x,s)
  return mix(-.78,ground,clamp((d+.45)/1.25))
}
export function pathDistance(x,s) {
  if(s<0) return Math.abs(x-.8*Math.sin(s*.76))
  if(s>=13)return Math.hypot(x,s-13)
  const spread=4.55*Math.max(0,Math.sin(s*Math.PI/13))**.78
  const bend=.75*Math.sin(.55*s)+.42*Math.sin(.93*s)
  return Math.min(Math.abs(x+spread+.46*Math.sin(.84*s)),
    Math.abs(x-spread+.65-bend*.43), Math.hypot(x,s))
}
export function shade(x,s) {
  const r=sq((x-1.28)/3.65)+sq((s-8.32)/2.25)
  return clamp((1-r)*3.2+.15*Math.sin(x*9+s*7)+.1*Math.cos(x*5-s*11))
}
export const bounds={west:-20, south:-11,north:19}
export const west=s=>bounds.west+.65*Math.sin(s)
export function move(p, dx, ds, dt) {
  const len=Math.hypot(dx,ds)
  if (!len || dt<=0) return 0
  const distance=settings.speed*dt
  let x=p.x+dx/len*distance, s=p.s+ds/len*distance
  // Project the desired step onto the tangent at a curved bank.
  s=clamp(s,bounds.south,bounds.north)
  const edge=bank(s)-settings.bankMargin
  if (x>edge) {
    const slope=(bank(s+.01)-bank(s-.01))*50
    s=clamp(s+(x-edge)*slope/(1+slope*slope),bounds.south,bounds.north)
    x=Math.min(x,bank(s)-settings.bankMargin)
  }
  if(x<west(s)){
    const slope=.65*Math.cos(s)
    s=clamp(s+(x-west(s))*slope/(1+slope*slope),bounds.south,bounds.north)
    x=Math.max(x,west(s))
  }
  const radius=Math.hypot(x-tree.x,s-tree.s)
  if(radius<tree.radius) {
    x=tree.x+(x-tree.x)*tree.radius/radius
    s=tree.s+(s-tree.s)*tree.radius/radius
  }
  const actual=Math.hypot(x-p.x,s-p.s)
  if(actual<.00001) return 0
  p.x=x; p.s=s
  return actual
}
