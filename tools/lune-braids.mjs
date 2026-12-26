import {PNG} from 'pngjs'
import {frameSize,rows,idleColumns,walkColumns} from '../src/traveler-animation.js'

export const diagonals=[5,3] // ↖, ↗
export const braids=['original','down','follow','flow']

// Bounds of the original coat and sleeves, relative to the unbobbled head.
// Outside these spans the six old poses include both braids and their ties.
const clothes={
  3:[[27,26,26,26,25,26,25,25,24,24,23,22,22],
     [35,35,37,37,38,38,39,39,40,40,41,41,42]],
  5:[[28,28,27,27,26,26,25,25,24,23,22,21],
     [36,36,37,37,38,38,39,39,39,40,41,43]]
}
const palette={
  d:0x2c122cff,p:0x694977ff,s:0x8d6aa2ff,m:0xab8abbff,
  l:0xccb1d2ff,h:0xd7bfd9ff,g:0xdb8d39ff,a:0xf9bf62ff
}
// Separate the plait, gold tie, and tuft. All offsets are in sprite pixels.
const strands=[
  'dmlhmd','dshlmd','dlhmsd','dmlmp','dshld','dlhmd','dmsd',
  'dgad','dmgd','dlhmd','dmlsd','dmsd','dd'
]

// Attachment points measured in each original facing. The far plait goes
// behind the shoulder. In profile only one plait is visible.
const roots=[[22,42],[24,39],[27,null],[24,38],[22,42],[26,40],[null,32],[25,40]]
export function drawBraids(face,phase,wind,bob,put,style=braids.indexOf('follow')){
  const travel=Math.sign(4-face)*(face===0?0:1)
  for(const [index,root] of roots[face].entries()){
    if(root===null)continue
    const side=index*2-1
    const near=!travel||side===(face===3||face===5?travel:-travel)
    braid(root,travel,near,phase,wind,side,style,bob,put)
  }
}
function braid(root,travel,near,phase,wind,side,style,bob,put){
  const follow=[0,0,2.7,4.6][style]
  const amplitude=[0,.75,1.35,2.1][style]
  const cycle=(phase+(travel<0?3:0))*Math.PI/3
  // Let the tip settle one beat after the hat. Shorten the projected strand
  // slightly as it swings out rather than stretching it sideways.
  const length=near?12:11
  const lift=style===3?1:0
  const delayed=style===1?0:[-1,0,0][phase%3]
  const height=length-bob+delayed-lift
  let last=root
  for(let i=0;i<=height;i++){
    const t=i/height
    // The root stays at the cap. Momentum builds down the braid, with the
    // nearer tip crossing its neutral point later than the far one.
    const swing=amplitude*Math.sin(cycle-t*1.65+(near?0:.75))
    const drag=-travel*follow*(near?1:.68)
    const breeze=-wind*(near?1:.8)
    const outward=side*(near?1.1:1.7)*Math.sin(t*Math.PI*.82)
    const bend=outward+(drag+breeze+swing)*t*t
    const x=Math.max(last-1,Math.min(last+1,root+Math.round(bend)))
    last=x
    const y=35+bob+i
    const stripe=strands[i===height?12:Math.round(i*length/height)]
    for(let j=0;j<stripe.length;j++){
      const u=x+j-Math.floor(stripe.length/2)
      put(u,y,palette[stripe[j]],!near)
    }
  }
}

export function diagonalPose(atlas,face,phase,wind,style){
  const tile=new PNG({width:frameSize,height:frameSize})
  PNG.bitblt(atlas,tile,(idleColumns+phase)*frameSize,(wind*rows+face)*frameSize,
    frameSize,frameSize,0,0)
  if(!style)return tile
  const [left,right]=clothes[face]
  const bob=[0,1,-1][phase%3]
  for(let i=0;i<left.length;i++){
    const y=35+bob+i
    for(let x=0;x<frameSize;x++){
      // Use the source coordinate of the existing wind band to mask the
      // old braid without moving the sleeve, boot or cape underneath.
      const falloff=Math.max(0,Math.min((y-35)/10,(50-y)/5))
      const offset=Math.round(wind*Math.min(1,Math.max(0,(Math.abs(x-32)-4)/9))*falloff)
      if(x+offset<left[i]||x+offset>right[i])tile.data.writeUInt32BE(0,4*(y*frameSize+x))
    }
  }
  drawBraids(face,phase,wind,bob,(x,y,c,behind)=>{
    const index=4*(y*frameSize+x)
    if(!behind||!tile.data[index+3])tile.data.writeUInt32BE(c,index)
  },style)
  return tile
}

export function braidSheet(atlas){
  const sheet=new PNG({width:frameSize*walkColumns,height:frameSize*4*diagonals.length*braids.length})
  for(const [style] of braids.entries())for(const [d,face] of diagonals.entries()){
    for(let wind=0;wind<4;wind++)for(let phase=0;phase<walkColumns;phase++){
      const tile=diagonalPose(atlas,face,phase,wind,style)
      PNG.bitblt(tile,sheet,0,0,frameSize,frameSize,phase*frameSize,((style*2+d)*4+wind)*frameSize)
    }
  }
  return sheet
}
