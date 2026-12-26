import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out='docs/human-cast/'
const bundle=await build({entryPoints:['docs/human-cast/tools/scene.mjs'],bundle:true,minify:true,write:false,loader:{'.png':'dataurl'},plugins:[{name:'paired-view',setup(b){
 b.onLoad({filter:/traveler-wind\.js$/},()=>({contents:`
   export const travelerGLSL=\`
     uniform vec3 pose;
     uniform sampler2D sheet;
     vec4 castPixel(vec2 pixel,float side){
        vec2 uv=(vec2(side,pose.y)*64.+pixel)/vec2(128.,768.);
        return texture2D(sheet,vec2(uv.x,1.-uv.y));
     }
     vec4 travelerPixel(vec2 pixel){return castPixel(pixel,pose.x);}
   \`
 `}))
 b.onLoad({filter:/lune-motion\.png$/},async()=>({contents:await readFile(out+'cast.png'),loader:'dataurl'}))
 b.onLoad({filter:/terrain\.js$/},async({path})=>({contents:(await readFile(path,'utf8'))
   .replace('float castShadow(vec2 offset){','float castShadow(vec2 offset,float side){offset.x-=mix(-1.32,1.32,side);')
   .replace('castShadow(vec2(world.x,-world.z)-player)','max(castShadow(vec2(world.x,-world.z)-player,0.),castShadow(vec2(world.x,-world.z)-player,1.))')
   .replace('float a=travelerPixel(','float a=castPixel(').replace('frameSize}.).a;', 'frameSize}.,side).a;')}))
 b.onLoad({filter:/garden\.js$/},async({path})=>({contents:(await readFile(path,'utf8')).replace('distance(player,p)','length(vec2(abs(player.x-p.x)-1.32,player.y-p.y))')}))
}}]})
const script=bundle.outputFiles[0].text
await writeFile(out+'scene.js','/* Three.js\n'+await readFile('node_modules/three/LICENSE','utf8')+'*/\n'+script)
await mkdir(out+'views',{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 const errors=[]
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,600));errors.push(m.text())}})
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent('<canvas></canvas>')
 await p.addScriptTag({content:script})
 await p.evaluate(async()=>{window.render=await window.prepareCast(document.querySelector('canvas'))})
 for(let n=0;n<3;n++)for(let i=0;i<12;i++){
   if(process.argv.includes('test')&&i!==0)continue
   const data=await p.evaluate(([i,n])=>{
    render(i,n,1.3)
    const c=document.createElement('canvas');c.width=400;c.height=232
    c.getContext('2d').drawImage(document.querySelector('canvas'),-440,-502)
    return c.toDataURL('image/webp',.96).split(',')[1]
   },[i,n])
   assert.deepEqual(errors,[])
   await writeFile(out+'views/'+n+'-'+String(i+1).padStart(2,'0')+'.webp',Buffer.from(data,'base64'))
 }
}finally{await b.close()}
