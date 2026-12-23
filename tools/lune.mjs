import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {PNG} from 'pngjs'
import {directions,frameSize as size,rows,columns,walkColumns,idleColumns,footMargin} from '../src/traveler-animation.js'
import {settings,clamp} from '../src/world.js'

const root=new URL('../',import.meta.url)
const read=name=>PNG.sync.read(readFileSync(new URL(name+'.png',root)))
const save=(name,png)=>writeFileSync(new URL(name+'.png',root),PNG.sync.write(png,{filterType:0,deflateStrategy:0}))
const sheet=(w,h)=>new PNG({width:w*size,height:h*size})
const poses=read('assets/lune-a'), rest=read('assets/lune-rest')
const source=read('docs/lune-walk/64/snapped')
const atlas=sheet(columns,rows*4), walk=sheet(walkColumns,rows)
const sole=size-footMargin-1
const pixel=(img,x,y)=>img.data.readUInt32BE((img.width*y+x)*4)
const put=(img,x,y,color)=>img.data.writeUInt32BE(color,(img.width*y+x)*4)

// Register the six generated poses per direction to the approved head and
// common boot baseline. Keep the artwork on the pixel grid throughout.
const neckOffset=[1,0,0,1,-1,2,3,2]
const bob=[0,1,-1,0,1,-1]
function stride(face,phase){
  const tile=sheet(1,1)
  const top=face*size,left=phase*size
  let bottom=size-1
  while(bottom>=0 && !source.data.subarray(((top+bottom)*source.width+left)*4,
    ((top+bottom)*source.width+left+size)*4).some(Boolean))bottom--
  if(bottom<50)throw Error('Missing walk frame '+directions[face]+' '+phase)
  const collar=35+bob[phase]
  PNG.bitblt(poses,tile,face*size,2,size,33,0,2+bob[phase])
  for(let y=collar;y<=sole;y++){
    const sy=35+Math.round((bottom-35)*(y-collar)/(sole-collar))
    const dx=neckOffset[face]
    PNG.bitblt(source,tile,left+Math.max(-dx,0),top+sy,size-Math.abs(dx),1,Math.max(dx,0),y)
  }
  return tile
}

// Reuse Lune's front eyelids on the smaller visible eyes in the turnarounds.
const eyes=[[],[[32,29],[38,28]],[[35,27]],[],[],[],[[26,26]],[[25,26],[31,27]]]
const breathing=[0,1,1,1,0,-1,-1,-1]
function idle(face,frame){
  const tile=sheet(1,1)
  const rise=breathing[frame]
  for(let y=1;y<=sole;y++){
    const sy=y-(y<52?rise:0)
    PNG.bitblt(poses,tile,face*size,sy,size,1,0,y)
  }
  // Follow the forward edge of the brim up, tapering to zero at the
  // crown and collar. Never translate the planted feet or hat tip.
  if(frame>=6){
    const side=face<4?1:-1
    for(let y=11;y<36;y++)for(let x=0;x<size;x++){
      const tilt=clamp(side*(x-32)/12)*Math.min(1,(y-11)/8,(36-y)/5)
      const sy=y-rise+Math.round((frame-5)*tilt)
      put(tile,x,y,pixel(poses,face*size+x,sy))
    }
  }
  if(frame===2 || frame===3)for(const [x,y] of eyes[face]){
    PNG.bitblt(rest,tile,frame*size+25,28,4,4,x,y+rise)
  }
  return tile
}

// Bake the same three wind bands sampled by the character and shadow.
const charmEdge=[47,16,16,19,16,49,51,50]
function mount(tile,face,col,wind){
  const swing=(col>=idleColumns?[-1,0,1,1,0,-1][col-idleColumns]:0)-wind
  const drop=col>=idleColumns?bob[col-idleColumns]:breathing[col]
  const left=face>=1 && face<=4
  for(let y=1;y<=sole;y++)for(let x=1;x<size-1;x++){
    const h=y-drop
    if(h>=13 && h<=22 && (left?x<=charmEdge[face]:x>=charmEdge[face])){
      const dx=Math.round(Math.max(left?-4:-2,swing)*clamp((h-12)/6))
      const color=pixel(tile,x,y)
      if(color&255)put(atlas,col*size+x+dx,(wind*rows+face)*size+y,color)
      continue
    }
    let dx=0
    if(y>=35 && y<50){
      // The outer hair moves more than the collar. Ease back at the seam.
      dx=-Math.round(wind*clamp((Math.abs(x-32)-4)/9)*Math.min((y-35)/10,(50-y)/5))
    }else if(y>=50 && y<57){
      dx=-Math.round(wind*clamp(Math.abs(x-32)/9)*Math.min((y-49)/5,(57-y)/3))
    }
    const color=pixel(tile,Math.min(size-1,x-dx),y)
    if(color&255)put(atlas,col*size+x,(wind*rows+face)*size+y,color)
  }
}
for(let face=0;face<rows;face++)for(let col=0;col<columns;col++){
  if(col<idleColumns && (face===0 || face===4)){
    for(let w=0;w<4;w++)PNG.bitblt(rest,atlas,col*size,(2*w+face/4)*size,size,size,col*size,(w*rows+face)*size)
    continue
  }
  const tile=col<idleColumns?idle(face,col):stride(face,col-idleColumns)
  for(let w=0;w<4;w++)mount(tile,face,col,w)
}
for(let face=0;face<rows;face++)
  PNG.bitblt(atlas,walk,idleColumns*size,face*size,walk.width,size,0,face*size)
save('assets/lune-motion',atlas)
const folder=new URL('docs/lune-walk/64/final/',root)
mkdirSync(folder,{recursive:true})
save('docs/lune-walk/64/final/walk-sheet-clean',walk)
writeFileSync(new URL('walk-metadata.json',folder),JSON.stringify({
  action:'walk',cell:size,columns:walkColumns,rows,directions,pivot:[size/2,sole+1],
  frame_ms:Math.round(2000*settings.step/settings.speed/walkColumns)
},null,2)+'\n')
