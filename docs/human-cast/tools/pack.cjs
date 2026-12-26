const fs=require('fs'),{PNG}=require('pngjs')
const dir='docs/human-cast/'
const sheet=new PNG({width:128,height:768}), preview=new PNG({width:4*128*3,height:3*64*3})
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const heights=[56,55,53,58,56,51,55,55,52,58,55,53]
function render(src,i,f){
 const {width:w,height:h,data:d}=src
 const th=i===9?213:156,flip=i===4&&f
 const L=f*w/2,R=L+w/2
 let left=R,right=L,top=h,bottom=0
 const has=(x,y)=>x>=L&&x<R&&y>=0&&y<h&&d[(y*w+x)*4+3]>=th
 for(let y=0;y<h;y++)for(let x=L;x<R;x++)if(has(x,y)){
  left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
 }
 let foot=[]
 for(let y=bottom-45;y<=bottom;y++)for(let x=left;x<=right;x++)if(has(x,y))foot.push(x)
 const cx=foot.reduce((s,k)=>s+k,0)/foot.length
 const scale=Math.max((bottom-top+1)/heights[i],(right-left+1)/59)
 const center=clamp(cx,right-29.6*scale,left+29.6*scale)
 const px=[]
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const samples=[]
  for(let yy=-2;yy<=2;yy++)for(let xx=-2;xx<=2;xx++){
   let sx=Math.floor(center+((flip?63-x:x)-31.5+xx*.186)*scale),sy=Math.floor(bottom+1+(y-59.5+yy*.186)*scale)
   if(!has(sx,sy))continue
   const k=4*(sy*w+sx)
   samples.push([d[k],d[k+1],d[k+2]])
  }
  if(samples.length>=12){
   const med=[0,1,2].map(k=>samples.map(c=>c[k]).sort((a,b)=>a-b)[samples.length>>1])
   px.push({x,y,c:med})
  }
 }
 const grid=new Map(px.map(p=>[p.y*64+p.x,p])), valid=new Set(),q=[32*64+32]
 while(q.length){
   const n=q.pop()
   if(!grid.has(n)||valid.has(n))continue
   valid.add(n)
   for(const k of [1,-1,64,-64,63,-63,65,-65])q.push(n+k)
 }
 if(valid.size<px.length*.94)throw Error('bad alpha '+i+' '+valid.size+' '+px.length)
 const use=px.filter(p=>valid.has(p.y*64+p.x))
 for(const p of use)if([1,-1,64,-64].some(k=>!valid.has(p.y*64+p.x+k))){
   if(p.c[1]>46||p.c[0]>104)p.c=[47,22,45]
 }
 return use
}
const dist=(a,b)=>(a[0]-b[0])**2+1.4*(a[1]-b[1])**2+(a[2]-b[2])**2
function palette(arr){
 const pal=[[42,19,39],[255,249,232]]
 while(pal.length<48){
  let best=0,pick
  for(const p of arr){
    const d=p.d=Math.min(p.d??dist(p.c,pal[0]),dist(p.c,pal.at(-1)))
    if(d>best){best=d;pick=p.c}
  }
  if(!best)break
  pal.push(pick)
 }
 for(let k=0;k<10;k++){
   const groups=pal.map(()=>[])
   for(const p of arr){
     let best=1e9
     pal.forEach((c,i)=>{let dd=dist(c,p.c);if(dd<best){best=dd;p.idx=i}})
     groups[p.idx].push(p.c)
   }
   groups.forEach((g,i)=>{if(g.length)pal[i]=[0,1,2].map(j=>Math.round(g.reduce((s,c)=>s+c[j],0)/g.length))})
 }
 return pal
}
for(let i=0;i<12;i++){
 const id=String(i+1).padStart(2,'0')
 const src=PNG.sync.read(fs.readFileSync(dir+'art/'+id+'.png')),pair=new PNG({width:128,height:64})
 const poses=[render(src,i,0),render(src,i,1)]
 const pal=palette(poses.flat())
 // Preserve single-pixel eye reflections that straddle the imported grid.
 const glint=[[27,36,24],[28,36,25],[28,35,26],[27,34,28],[28,35,21],[27,36,30],[28,35,25],[28,35,23],null,[27,36,21],[27,36,23],[27,35,27]][i]
 const lightest=pal.reduce((a,c,j)=>c[1]+c[2]>pal[a][1]+pal[a][2]?j:a,0)
 if(glint)for(const p of poses[0])if(p.y===glint[2]&&(p.x===glint[0]||p.x===glint[1]))p.idx=lightest
 for(const [f,px] of poses.entries()){
  for(const {x,y,idx} of px){
    if(x<1||x>62||y<1||y>59)throw Error('cell bound '+id)
    const color=[...pal[idx],255],col=f*64+x
    pair.data.set(color,(y*128+col)*4)
    sheet.data.set(color,((y+i*64)*128+col)*4)
    for(let dy=0;dy<3;dy++)for(let dx=0;dx<3;dx++)
     preview.data.set(color,(((Math.floor(i/4)*64+y)*3+dy)*preview.width+(i%4*128+col)*3+dx)*4)
  }
 }
 fs.mkdirSync(dir+'sprites',{recursive:true})
 fs.writeFileSync(dir+'sprites/'+id+'.png',PNG.sync.write(pair))
}
for(let k=0;k<preview.data.length;k+=4)if(!preview.data[k+3])preview.data.set([247,240,220,255],k)
fs.mkdirSync('.checks',{recursive:true})
fs.writeFileSync('.checks/cast-grid.png',PNG.sync.write(preview))
fs.writeFileSync(dir+'cast.png',PNG.sync.write(sheet))
