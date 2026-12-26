import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {PNG} from 'pngjs'
import {build} from 'esbuild'
import {directions,frameSize as size,rows,columns,walkColumns,idleColumns,footMargin} from '../src/traveler-animation.js'
import {settings,clamp} from '../src/world.js'
import {drawStride} from './lune-stride.mjs'
import {writeHairPreview} from './hair-preview.mjs'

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

// Eye contours on the original turnarounds. Dots leave hair and cheek pixels intact.
// Each eye has a half lid, a closed lid and a raised gaze.
const ink={x:0x2c122cff,o:0x844a71ff,s:0xfcd7b9ff,r:0xeab19fff,w:0xf8f7f8ff}
const eyes={
  1:[[31,29,['.rrrs','oxxxx','.swxo','..rr.'],['.rrrs','rssso','.oxx.','..ss.'],['.xxwx','oxxxo','.rxxo','..ss.']],
     [38,28,['.rr','.xx','.o.','.s.'],['.rr','.so','ox.','.s.'],['.wx','.xo','.s.','.s.']]],
  7:[[25,26,['rr.','xx.','.o.','.s.'],['rr.','os.','.xo','.s.'],['xw.','xo.','.s.','.s.']],
     [31,27,['srr.','xxxx','oxws','rrs.'],['srr.','ssso','xxo.','sss.'],['wxx.','xxxo','oxr.','sss.']]],
  2:[[35,26,['..rr','.oxx','oxwx','sroo','..ss'],['..rr','.rss','oxxx','ssss','..ss'],['..xw','.xxx','oxxo','ssrr','..ss']]],
  6:[[26,26,['.rr.','.xx.','.xwo','.ss.'],['.rr.','.ss.','.xxo','.ss.'],['.wx.','.xx.','.xo.','.ss.']]]
}
const breathing=[0,1,1,1,0,-1,-2,-3]
// Compress only plain cloth near the crown. Carry the face, hair and
// brim as one piece, opening the collar below the jaw as the chin rises.
const neck=[0,35,34,34,0,34,33,35]
function idle(face,frame){
  const tile=sheet(1,1)
  const rise=breathing[frame]
  for(let y=1;y<=sole;y++){
    let sy=y-(y<52?rise:0)
    if(frame>=4){
      const collar=Number(y<neck[face])+Number(y<40)+Number(y<46)
      const lift=Math.min(-rise,Math.max(1,y-7),collar)
      sy=y+lift
    }
    PNG.bitblt(poses,tile,face*size,sy,size,1,0,y)
  }
  if(frame>=2)for(const [x,y,half,closed,up] of eyes[face]??[]){
    const lines=frame===2?half:frame===3?closed:up
    lines.forEach((line,j)=>[...line].forEach((c,i)=>{
      if(c!=='.')put(tile,x+i,y+rise+j,ink[c])
    }))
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
    for(let w=0;w<4;w++){
      const row=(w*rows+face)*size
      PNG.bitblt(rest,atlas,col*size,(2*w+face/4)*size,size,size,col*size,row)
      // Keep the front eyes intact through the four hand-drawn head lifts.
      if(face===0 && col>=4)PNG.bitblt(poses,atlas,24,26,15,6,col*size+24,row+26-(col-3))
    }
    continue
  }
  const tile=col<idleColumns?idle(face,col):stride(face,col-idleColumns)
  for(let w=0;w<4;w++)mount(tile,face,col,w)
}
// Capture the baseline once, before replacing the walk columns. Never
// reapply hair overlays to already animated braids on subsequent builds.
writeHairPreview(atlas)
const comparison=sheet(columns,4*rows*2)
PNG.bitblt(atlas,comparison,0,0,atlas.width,atlas.height,0,0)
for(let face=0;face<rows;face++)for(let w=0;w<4;w++){
  const y=(w*rows+face)*size
  for(let phase=0;phase<walkColumns;phase++){
    const x=(idleColumns+phase)*size
    for(let j=0;j<size;j++)atlas.data.fill(0,4*((y+j)*atlas.width+x),4*((y+j)*atlas.width+x+size))
    drawStride(face,phase,w,(u,v)=>pixel(poses,face*size+u,v),
      (u,v,c,behind)=>{
        if(!behind||!pixel(atlas,x+u,y+v))put(atlas,x+u,y+v,c)
      })
  }
}
PNG.bitblt(atlas,comparison,0,0,atlas.width,atlas.height,0,atlas.height)
for(let face=0;face<rows;face++)
  PNG.bitblt(atlas,walk,idleColumns*size,face*size,walk.width,size,0,face*size)
save('assets/lune-motion',atlas)
const folder=new URL('docs/lune-walk/64/final/',root)
mkdirSync(folder,{recursive:true})
const preview=await build({
  entryPoints:[fileURLToPath(new URL('tools/walk-preview.js',root))],
  bundle:true,write:false,minify:true,target:'es2020',
  define:{PREVIEW_SHEET:JSON.stringify('data:image/png;base64,'+PNG.sync.write(comparison,{filterType:0,deflateStrategy:0}).toString('base64'))}
})
const template=readFileSync(new URL('tools/walk-preview.html',root),'utf8')
writeFileSync(new URL('docs/lune-walk/compare.html',root),
  template.replace('<!-- player -->',()=>preview.outputFiles[0].text))
save('docs/lune-walk/64/final/walk-sheet-clean',walk)
writeFileSync(new URL('walk-metadata.json',folder),JSON.stringify({
  action:'walk',cell:size,columns:walkColumns,rows,directions,pivot:[size/2,sole+1],
  frame_ms:Math.round(2000*settings.step/settings.speed/walkColumns)
},null,2)+'\n')
