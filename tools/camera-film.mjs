// node tools/camera-preview.mjs && node tools/camera-film.mjs
// Set FFMPEG to a local ffmpeg executable if it isn't on PATH.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const fps=32
// Cue times are in sixteenths of a second. The second route repeats the flower walk.
const routes=[
  {length:176,keys:{0:'',12:'w',82:'',94:'s',164:''}},
  {length:296,keys:{0:'',6:'aw',49:'a',73:'sd',94:'',231:'sd',255:'s',287:''}}
]
const study=await readFile('docs/camera/study.html','utf8')
assert.ok(study.includes('URLSearchParams(location.search)'))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const encoder=spawn(process.env.FFMPEG||'ffmpeg',[
  '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',
  '-an','-c:v','libx264','-preset','medium','-threads','4','-crf','21','-g','32','-pix_fmt','yuv420p',
  '-movflags','+faststart','docs/camera/walk.mp4'
],{stdio:['pipe','ignore','inherit'],windowsHide:true})
const done=once(encoder,'close')
let count=0
try{
  const page=await browser.newPage({viewport:{width:960,height:928}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  // All three frames share a local, intercepted origin. No requests leave Chrome.
  await page.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname
    const body=path==='/'?'<canvas width="960" height="928"></canvas><iframe width="480" height="864" src="/a?camera=a#debug"></iframe><iframe width="480" height="864" src="/b#debug"></iframe>':study
    return route.fulfill({contentType:'text/html',body})
  })
  await page.addInitScript(()=>{
    if(window===parent)return
    window.requestAnimationFrame=cb=>{window.draw=cb;return 1}
    performance.now=()=>0
  })
  for(const route of routes){
    await page.goto('http://meadow.test/')
    await page.waitForFunction(()=>[...document.querySelectorAll('iframe')].every(el=>el.contentWindow.draw),
      null,{timeout:15000})
    await page.evaluate(()=>{
      const views=[frames[0],frames[1]]
      const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false})
      g.fillStyle='#192f2a'
      g.fillRect(0,0,960,64)
      for(const [i,name] of ['현재 버전','개선 시안'].entries()){
        const x=i*480
        g.fillStyle=i?'#eecd88':'#c9dbca'
        g.beginPath();g.roundRect(x+16,14,36,36,10);g.fill()
        g.fillStyle='#1d3530'
        g.font='bold 22px Arial';g.fillText(i?'B':'A',x+26,40)
        g.fillStyle='#fff9eb';g.font='bold 21px "Malgun Gothic"'
        g.fillText(name,x+66,40)
        g.fillStyle='#d4e1d6';g.font='16px "Malgun Gothic"'
        g.fillText(i?'32 m   /   추적 간격 1.2 m':'42 m   /   추적 간격 3.0 m',x+264,39)
      }
      let active=''
      window.capture=({input,time})=>{
        const states=views.map((w,i)=>{
          if(input!==undefined){
            for(const k of active)w.dispatchEvent(new w.KeyboardEvent('keyup',{code:'Key'+k.toUpperCase()}))
            for(const k of input)w.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Key'+k.toUpperCase()}))
          }
          w.draw(time)
          g.drawImage(w.document.querySelector('canvas'),i*480,64)
          return [w.readTraveler(),w.readPose()]
        })
        if(input!==undefined)active=input
        g.fillStyle='#192f2a';g.fillRect(478,64,4,864)
        return [states,canvas.toDataURL('image/jpeg',.98).split(',')[1]]
      }
    })
    for(let frame=0;frame<route.length*2;frame++){
      const input=route.keys[frame/2]
      const [[a,b],photo]=await page.evaluate(args=>capture(args),{input,time:(frame+1)*1000/fps})
      assert.deepEqual(a,b,'Timeline mismatch at '+count)
      assert.deepEqual(errors,[])
      const jpg=Buffer.from(photo,'base64')
      if(input!==undefined){
        console.log(count/fps,input||'rest',a[0])
      }
      if(!encoder.stdin.write(jpg))await once(encoder.stdin,'drain')
      count++
    }
  }
}finally{
  encoder.stdin.end()
  await browser.close()
}
assert.equal((await done)[0],0)
console.log(count+' paired frames verified')
