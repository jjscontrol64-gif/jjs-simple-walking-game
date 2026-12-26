import {drawBraids} from './lune-braids.mjs'

// Six key poses. The first three carry weight on one boot, then swap.
// Pixel spans are inclusive coordinates in the approved 64 px standing pose.
const rise=[0,0,-1,0,0,-1]

// Crop each facing at the hairline, and pivot the sleeves separately from
// the coat. The rear diagonals show just one sleeve in front of the cloak.
// Fields: left/right bounds for y=35..49, sleeve spans, last coat row.
const costume={
  0:{left:[26,25,25,25,24,24,23,23,22,22,21,21,21,21,21],
     right:[37,37,38,38,39,39,40,40,41,41,42,42,42,42,42],
     arms:[[21,27],[36,42]],hem:54},
  1:{left:[27,27,27,27,26,26,26,26,25,24,23,23,23,23,22],
     right:[36,37,37,38,38,39,39,39,39,40,40,41,41,41,41],
     arms:[[23,30],[38,41]],hem:54},
  3:{left:[27,26,26,25,25,25,24,24,24,24,23,22,22,22,21],
     right:[35,36,37,37,37,37,38,38,39,39,40,40,40,40,40],
     arms:[[32,40]],hem:53},
  5:{left:[29,27,27,27,27,26,26,25,25,25,25,25,24,24,23],
     right:[37,38,38,39,39,39,39,39,40,40,41,41,42,43,43],
     arms:[[24,31]],hem:53},
  6:{left:[28,27,27,26,26,27,27,26,26,26,25,25,25,24,24],
     right:[36,36,37,38,38,38,36,37,37,38,38,39,40,40,41],
     arms:[[29,36]],hem:54},
  7:{left:[28,27,27,26,26,26,25,25,25,24,24,23,23,24,23],
     right:[37,38,38,38,38,39,39,39,40,41,41,41,41,41,42],
     arms:[[23,28],[34,41]],hem:53}
}

function coat(face,phase,wind,span,put,read,swing,lag){
  const {left,right,arms,hem}=costume[face]
  const bob=rise[phase]
  const profile=face===6
  const front=face===0||face===1||face===7
  const east=face===1||face===3
  for(let y=35;y<=49;y++){
    const lo=left[y-35],hi=right[y-35]
    const width=Math.min(8,5+Math.floor((y-40)/3))
    const center=face===1?33:face===7?31:32
    if(y>=40)for(let x=center-width;x<=center+width;x++){
      put(x,y+bob,Math.abs(x-center)===width?0x2c122cff:0x522a51ff)
    }
    for(let x=lo;x<=hi;x++){
      if(y>=40&&arms.some(([l,r])=>x>=l&&x<=r))continue
      const c=read(x,y)
      if(c&255)put(x,y+bob,c)
    }
  }
  for(let y=50;y<=hem;y++){
    const dx=Math.round((lag*.65-wind*.7)*(y-49)/(hem-49))
    span(16,47,y,dx)
  }
  for(const [l,r] of arms){
    const leading=!front||(l<31)===(face===1)
    const reach=swing*(leading?1:-1)
    for(let y=40;y<=50;y++){
      const t=(y-40)/10
      const extent=profile?1:leading ? .58 : .18
      const dx=face===0?0:Math.round((east?1:-1)*reach*t*extent)
      const dy=profile?0:Math.round((front?1:-1)*reach*t*.4)
      const sy=y-dy
      if(sy>49)continue
      span(Math.max(l,left[sy-35]),Math.min(r,right[sy-35]),sy,dx,bob+dy)
    }
  }
  drawBraids(face,phase,wind,bob,put)
}

export function drawStride(face,phase,wind,read,put){
  const side=face===2||face===6
  const diagonal=face%2===1
  const travel=face<4?1:-1
  const front=face===0||face===1||face===7
  const bob=rise[phase]
  const trail=[0,1,1,0,-1,-1][phase]
  const swing=[-3,-1,2,3,1,-2][phase]
  const ink=0x2c122cff, shade=0x3f1e40ff, violet=0x522a51ff
  const leather=0xa06b3dff, trim=0xdb8d39ff
  const span=(lo,hi,y,dx=0,dy=bob)=>{
    for(let x=lo;x<=hi;x++){
      const c=read(x,y)
      if(c&255)put(x+dx,y+dy,c)
    }
  }
  function boot(near){
    const k=(phase+(near?0:3))%6
    const shift=travel*(side?[6,1,-4,-6,-1,4][k]:diagonal?[3,1,-2,-3,-1,2][k]:0)
    const lift=side?[0,0,0,1,3,2][k]:front?[0,0,1,3,3,0][k]:[3,2,0,0,0,2][k]
    const end=59-lift
    const left=face===1||face===4||face===5
    const hip=side?31:(near===left?28:35)
    const center=hip+shift
    // Join the moving ankle to the hip under the hem. The sole stays flat.
    for(let y=50+bob;y<=end-3;y++){
      const t=(y-50-bob)/(end-3-50-bob)
      const cx=hip+Math.round(shift*t+(side&&k>=3?travel*Math.sin(Math.PI*t)*1.5:0))
      for(let i=-2;i<=2;i++)put(cx+i,y,Math.abs(i)===2?ink:y===end-4?trim:leather)
    }
    for(let y=end-3;y<=end;y++){
      const toe=(side||diagonal)&&y>=end-1?3:2
      for(let i=-2;i<=toe;i++){
        const edge=i===-2||i===toe||y===end||y===end-3
        put(center+travel*i,y,edge?ink:near?violet:shade)
      }
    }
  }
  boot(false);boot(true)
  if(costume[face]){
    coat(face,phase,wind,span,put,read,swing,trail)
  }else if(side){
    // The visible sleeve swings across a continuous purple underlayer.
    for(let y=35;y<=54;y++){
      const hem=Math.max(0,(y-49)/5)
      const drift=Math.round(hem*(wind+trail*.65))
      if(y>=41&&y<=50)for(let x=28;x<=34;x++)put(x,y+bob,x===28?ink:violet)
      if(y<41)span(30,43,y)
      else if(y<=49)span(35,43,y)
      if(y===49)span(24,27,y)
      if(y>=50){
        span(21,32,y,-drift)
        span(33,43,y)
        for(let x=33-drift;x<33;x++)put(x,y+bob,read(32,y))
      }
    }
    for(let y=41;y<=50;y++){
      const dx=Math.round(swing*(y-40)/10)
      const lo=[29,29,28,28,27,27,27,27,28,29][y-41]
      const hi=[34,34,34,34,34,34,34,33,32,31][y-41]
      span(lo,hi,y,dx,bob-(Math.abs(swing)===3&&y>47?1:0))
    }
  }else{
    for(let y=35;y<=55;y++){
      const arm=y>=40&&y<=49
      if(arm){
        for(let x=25;x<=38;x++)put(x,y+bob,x===25||x===38?ink:violet)
        // Sample each destination row so a lowered sleeve has no gaps.
        for(const sign of [1,-1]){
          const sy=y+Math.round(sign*swing*(y-40)/24)
          if(sy>49)continue
          const left=[25,24,24,23,22,21,21,21,21,21][sy-40]
          if(sign===1)span(left,28,sy,0,bob+y-sy)
          else span(35,63-left,sy,0,bob+y-sy)
        }
      }
      if(y<=39)span(25,38,y)
      else if(y<50)span(28,35,y)
      else span(21,42,y,Math.round((trail*.65-wind*.6)*(y-49)/6))
    }
  }
  // The braid tips lag the shoulders. Keep the wind off sleeves and boots.
  if(!costume[face])for(let y=35;y<=48;y++){
    const dx=Math.round((trail-wind*.8)*(y-35)/14)
    if(side)span(22,y<38?29:y<42?28:27,y,dx)
    else{
      span(16,y<39?24:y<43?23:21,y,dx)
      span(y<39?39:y<43?41:42,47,y,dx)
    }
  }
  // Keep the face and brim intact. Only the dangling pendant moves.
  const edge=[47,16,16,19,16,49,51,50][face]
  for(let y=1;y<35;y++){
    if(y>=14&&y<=22){
      const left=face>=1&&face<=4
      const dx=Math.round((trail*.6-wind)*Math.min(1,(y-14)/5))
      span(1,left?edge:edge-1,y,left?dx:0)
      span(left?edge+1:edge,62,y,left?0:dx)
    }else span(1,62,y)
  }
}
