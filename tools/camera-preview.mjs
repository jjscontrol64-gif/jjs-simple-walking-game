// Build the camera study in isolation. Neither the game entry nor index.html is written.
import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {tracking} from '../src/framing.js'

const folder=fileURLToPath(new URL('../docs/camera/',import.meta.url))
const read=path=>readFile(path,'utf8')
const study={
  name:'camera-study',
  setup(builder){
    // Both comparison routes start at the original fork, independent of the game spawn.
    builder.onLoad({filter:/[\\/]src[\\/]framing\.js$/},()=>({
      contents:`
        export const start={x:0,s:0,face:4}
        export const tracking=new URLSearchParams(location.search).get('camera')==='a'
          ? {distance:42,north:3,south:1.8,lead:5/6}
          : ${JSON.stringify(tracking)}
      `
    }))
    // The study carries the afternoon piece only.
    builder.onLoad({filter:/[\\/]src[\\/]music\.js$/},async({path})=>({
      contents:(await read(path)).replace(/(pieceFor=).*/,"$1()=>'day'")
    }))
  }
}
const {outputFiles}=await build({
  define:{ORIGINAL_VIEW:'false'},entryPoints:['src/game.js'],bundle:true,minify:true,write:false,
  loader:{'.png':'dataurl'},legalComments:'none',target:'es2020',plugins:[study]
})
const template=await read('src/page.html')
const license=await read('node_modules/three/LICENSE')
const audio=(await readFile('assets/sunlit-dungeon-path.mp3')).toString('base64')
const html=template.replace(/<title>.*?<\/title>/,'<title>루네의 산책 · 카메라 비교</title>')
  .replace('<!-- music -->',()=>`<script id="track-day" type="text/plain">data:audio/mpeg;base64,${audio}</script>`)
  .replace('<!-- bundle -->',()=>`<!-- Three.js\n${license}-->\n<script>${outputFiles[0].text.replaceAll('</script','<\\/script')}</script>`)
await mkdir(folder,{recursive:true})
await writeFile(folder+'/study.html',html)
console.log('Camera comparison built in docs/camera/study.html')
