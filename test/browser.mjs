import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {start as spawn} from '../src/framing.js'
import {pieces,pieceFor} from '../src/music.js'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  const tracks=[]
  page.on('response',res=>{if(res.url().endsWith('.mp3'))tracks.push(res)})
  await page.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(target,...args){
      if(target===this.context.destination && this instanceof GainNode)window.master=this
      return connect.call(this,target,...args)
    }
    const ramp=AudioParam.prototype.linearRampToValueAtTime
    window.fades=[]
    AudioParam.prototype.linearRampToValueAtTime=function(target,end){
      if(this===window.master?.gain)window.fades.push([target,Math.round(1000*(end-master.context.currentTime))])
      return ramp.call(this,target,end)
    }
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.duration>160){
        window.musicStarts=(window.musicStarts||0)+1
        window.musicSource=this
        window.meter=this.context.createAnalyser()
        this.connect(window.meter)
      }
      return start.apply(this,args)
    }
  })
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const session=await page.context().newCDPSession(page)
  const touch=(type,...points)=>session.send('Input.dispatchTouchEvent',{
    type,touchPoints:points.map(([x,y],id)=>({x,y,id}))
  })
  const position=()=>page.evaluate(()=>window.readTraveler())
  const assertPlayScreen=async()=>{
    assert.equal(await page.locator('#compare,#looks,#fold,#fps,#light').count(),0)
    assert.equal(await page.locator('button:visible').count(),await page.locator('#adjust').isVisible()?3:2)
    assert.equal(await page.locator('#sound').isVisible(),true)
  }
  const stopped=async()=>{
    const before=await position()
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    assert.deepEqual(await position(),before)
  }
  const url=new URL(process.argv[2] || pathToFileURL('index.html'))
  // Animal checks need daylight. The visits themselves are tested at the end.
  url.hash='debug-day'
  const response=await page.goto(url.href)
  if(url.protocol!=='file:'){
    assert.equal(response.status(),200)
    assert.ok((await response.body()).equals(readFileSync('.checks/web-release/index.html')),'Deployment differs from the web build')
  }
  await page.locator('#status').waitFor({state:'hidden',timeout:10000})
  await assertPlayScreen()
  const before=await position()
  for(const key of ['2','5','3','4','0','1','h','Numpad5'])await page.keyboard.press(key)
  await assertPlayScreen()
  assert.deepEqual(await position(),before)
  await page.touchscreen.tap(100,240)
  await stopped()
  assert.deepEqual(await position(),spawn)
  assert.equal(tracks.length,0)
  await page.locator('#sound').tap()
  await page.waitForSelector('#sound[aria-pressed=true]')
  await page.waitForFunction(()=>{
    if(!window.meter)return false
    const data=new Float32Array(window.meter.fftSize)
    window.meter.getFloatTimeDomainData(data)
    return data.some(v=>Math.abs(v)>.001)
  },null,{timeout:20000})
  assert.deepEqual(await page.evaluate(()=>[musicSource.loop,musicSource.loopStart,musicSource.context.state]),[true,2.5,'running'])
  const dispatch=(...events)=>page.evaluate(events=>{
    for(const name of events)window.dispatchEvent(new Event(name))
  },events)
  const audioReady=()=>page.waitForFunction(()=>master.context.state==='running' && master.gain.value>.99)
  const audioSilent=()=>page.waitForFunction(()=>master.context.state==='suspended' && master.gain.value===0)
  await audioReady()
  await dispatch('blur','pagehide')
  await audioSilent()
  await dispatch('pageshow','focus')
  await audioReady()
  await dispatch('blur','focus','blur','focus')
  await audioReady()
  assert.equal(await page.evaluate(()=>musicStarts),1)
  const fades=await page.evaluate(()=>window.fades)
  for(const [gain,ms] of [[0,40],[1,200]]){
    assert.ok(fades.some(([v,t])=>v===gain && Math.abs(t-ms)<6))
  }
  if(url.protocol!=='file:'){
    assert.equal(tracks.length,1)
    assert.ok((await tracks[0].body()).equals(readFileSync(pieces.day.file)))
  }
  assert.equal(await page.locator('#music').inputValue(),'12')
  assert.equal(await page.locator('#nature').inputValue(),'100')
  if(process.env.CAPTURE_MIX)await page.screenshot({path:'.checks/mobile-mix.png'})
  await page.locator('#music').press('ArrowRight')
  await page.locator('#nature').press('ArrowLeft')
  assert.equal(await page.locator('output[for=music]').innerText(),'13%')
  assert.equal(await page.locator('output[for=nature]').innerText(),'99%')
  await stopped()
  await page.locator('#adjust').tap()
  assert.equal(await page.locator('#mix').isVisible(),false)
  await page.locator('#adjust').tap()
  assert.equal(await page.locator('#mix').isVisible(),true)
  await touch('touchStart',[120,450])
  assert.equal(await page.locator('#mix').isVisible(),false)
  await touch('touchMove',[120,360])
  await page.waitForFunction(s=>window.readTraveler().s>s,spawn.s)
  const moving=await position()
  await touch('touchStart',[120,360],[35,35])
  await page.waitForFunction(s=>window.readTraveler().s>s,moving.s,{timeout:3000})
  await touch('touchEnd')
  await stopped()
  await touch('touchStart',[120,450])
  await touch('touchMove',[120,360])
  await touch('touchStart',[120,360],[260,500])
  await touch('touchMove',[120,360],[340,500])
  assert.equal((await position()).x,spawn.x)
  await touch('touchEnd')
  await stopped()
  assert.equal(await page.locator('#tip').evaluate(el=>el.style.opacity),'0')
  await touch('touchStart',[120,450])
  await touch('touchMove',[40,450])
  await page.waitForFunction(x=>window.readTraveler().x<x,spawn.x)
  await touch('touchCancel')
  await stopped()
  await touch('touchStart',[120,450])
  await touch('touchMove',[220,450])
  await page.setViewportSize({width:844,height:390})
  await page.locator('#stick').waitFor({state:'hidden'})
  await stopped()
  await touch('touchEnd')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.readTraveler().face===4)
  const north=await position()
  await page.waitForFunction(s=>window.readTraveler().s>s,north.s,{timeout:3000})
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true')
  await page.keyboard.up('w')
  await stopped()
  await page.keyboard.down('ArrowDown')
  await page.waitForFunction(()=>window.readTraveler().face===0)
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await stopped()
  await page.keyboard.up('ArrowDown')
  await page.setViewportSize({width:320,height:640})
  await assertPlayScreen()
  await page.locator('#sound').tap()
  await page.waitForSelector('#sound[aria-pressed=false]')
  await audioSilent()
  await dispatch('pagehide','pageshow')
  assert.equal(await page.evaluate(()=>musicSource.context.state),'suspended')
  await page.locator('#sound').tap()
  await page.waitForSelector('#sound[aria-pressed=true]')
  assert.equal(await page.evaluate(()=>window.musicStarts),1)
  await page.reload()
  await page.locator('#status').waitFor({state:'hidden'})
  await assertPlayScreen()
  assert.deepEqual(await position(),spawn)
  // Check the rendered cell as well as player state. In particular, a
  // diagonal drag must not snap to a cardinal pose when released.
  const travel=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]]
  for(const [face,[dx,dy]] of travel.entries()){
    await touch('touchStart',[160,320])
    await touch('touchMove',[160+dx*55,320+dy*55])
    await page.waitForFunction(n=>{
      const [col,row]=window.readPose()
      return col>=8&&col<14&&row===n
    },face,{timeout:3000})
    await touch('touchEnd')
    await page.waitForFunction(()=>window.readPose()[0]===0)
    assert.equal((await position()).face,face)
  }
  await page.keyboard.down('w')
  await page.keyboard.down('d')
  await page.waitForFunction(()=>window.readPose()[1]===3&&window.readPose()[0]>=8)
  await page.keyboard.up('d')
  await page.keyboard.up('w')
  // From the opening view: one rabbit shows itself, then the bird on the
  // signpost leaves as the traveler reaches the fork.
  await page.reload()
  await page.locator('#status').waitFor({state:'hidden'})
  const animals=()=>page.evaluate(()=>window.readAnimals())
  assert.ok((await animals()).birds.every(o=>o.state==='perch'))
  await page.waitForFunction(()=>window.readAnimals().rabbits.some(o=>o.state==='sit'&&o.shown),null,{timeout:10000})
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.readAnimals().birds[0].state==='fly',null,{timeout:20000})
  await page.keyboard.up('w')
  await stopped()
  // The bird, and the afternoon itself after a few metres, are now in the journal.
  const recorded=()=>page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('meadow.journal'))||{}))
  const book=page.locator('#book'),known=page.locator('#pages button:not([aria-label^=아직])')
  assert.ok((await recorded()).includes('bluebird')&&(await recorded()).includes('day'))
  assert.equal(await page.locator('#journal.fresh').count(),1)
  await page.locator('#journal').tap()
  assert.equal(await page.locator('#pages button').count(),12)
  assert.equal(await known.count(),(await recorded()).length)
  assert.equal(await page.locator('#page-count').innerText(),(await recorded()).length+' / 12')
  // Walking keys do nothing while reading, nor does a drag across the page.
  const reading=await position()
  await page.keyboard.down('s')
  await page.waitForTimeout(200)
  await page.keyboard.up('s')
  await touch('touchStart',[160,300])
  await touch('touchMove',[160,220])
  await touch('touchEnd')
  await stopped()
  assert.deepEqual(await position(),reading)
  await page.locator('#pages button[aria-label^=아직]').first().tap()
  assert.equal(await page.locator('#page-name').innerText(),'아직 만나지 못했어요')
  assert.equal(await page.locator('#page-date').innerText(),'')
  await page.keyboard.press('Escape')
  await book.waitFor({state:'hidden'})
  await page.locator('#journal:not(.fresh)').waitFor({timeout:3000})
  await page.locator('#journal').tap()
  await page.locator('#close-book').tap()
  await book.waitFor({state:'hidden'})
  await page.locator('#journal').tap()
  await page.touchscreen.tap(4,320)
  await book.waitFor({state:'hidden'})
  const pages=await recorded()
  await page.reload()
  await page.locator('#status').waitFor({state:'hidden'})
  await page.locator('#journal').tap()
  assert.equal(await known.count(),pages.length)
  await page.locator('#close-book').tap()
  // Every look draws without errors. The hash alone does not reload the page.
  const open=async hash=>{
    url.hash=hash
    await page.goto('about:blank')
    await page.goto(url.href)
    await page.locator('#status').waitFor({state:'hidden'})
    return page.evaluate(()=>window.readSky?.())
  }
  for(const phase of ['dawn','day','dusk','night'])for(const rain of [false,true]){
    assert.deepEqual(await open('debug-'+phase+(rain?'-rain':'')),{phase,rain})
  }
  const birds=await animals()
  assert.ok(birds.birds.every(o=>!o.shown)&&birds.butterflies.every(o=>!o.shown))
  // Reviewing a scene leaves no trace. Real visits are remembered and differ.
  assert.equal(await page.evaluate(()=>localStorage.getItem('meadow.visits')),null)
  const first=await open('debug'),second=await open('debug')
  assert.equal(first.rain,false)
  assert.notEqual(second.phase,first.phase)
  // A tab left open for a while greets its owner with another scene.
  const away=minutes=>page.evaluate(async minutes=>{
    const now=Date.now
    const turn=hidden=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
      document.dispatchEvent(new Event('visibilitychange'))
    }
    turn(true)
    Date.now=()=>now()+minutes*60000
    turn(false)
    Date.now=now
    delete document.hidden
    return window.readSky()
  },minutes)
  assert.deepEqual(await away(2),second)
  assert.notEqual((await away(30)).phase,second.phase)
  // Each scene plays its own piece, and only that one is downloaded.
  const heard=async scene=>{
    await page.waitForFunction(name=>document.querySelector('#track-name span').textContent===name,pieces[scene].name,{timeout:20000})
    assert.ok(Math.abs(await page.evaluate(()=>musicSource.loopStart)-pieces[scene].overlap)<.001)
    return page.evaluate(()=>musicSource.buffer.duration)
  }
  const lengths=new Set()
  for(const scene of ['dawn','day','dusk','night','rain','night-rain']){
    tracks.length=0
    await open('debug-'+scene)
    assert.equal(tracks.length,0)
    await page.locator('#sound').tap()
    lengths.add(await heard(scene==='night-rain'?'rain':scene))
    if(url.protocol!=='file:'){
      const {file}=pieces[scene==='night-rain'?'rain':scene]
      assert.equal(tracks.length,1)
      assert.ok((await tracks[0].body()).equals(readFileSync(file)))
    }
  }
  assert.equal(lengths.size,Object.keys(pieces).length)
  // A new visit with the sound still on stops the old piece and starts another.
  const scene=pieceFor(await open('debug'))
  await page.locator('#sound').tap()
  await heard(scene)
  await page.evaluate(()=>{window.oldSource=musicSource;oldSource.onended=()=>{window.oldEnded=true}})
  const starts=await page.evaluate(()=>musicStarts)
  await away(2)
  await audioReady()
  assert.equal(await page.evaluate(()=>musicStarts),starts)
  const next=pieceFor(await away(30))
  assert.notEqual(next,scene)
  await heard(next)
  await page.waitForFunction(()=>window.oldEnded)
  await audioReady()
  assert.equal(await page.evaluate(()=>musicStarts),starts+1)
  url.hash='bc'
  await page.goto(url.href)
  await page.reload()
  await page.locator('#status').waitFor({state:'hidden'})
  await assertPlayScreen()
  assert.deepEqual(errors,[])
  console.log('PASS:',url.host || 'local HTML','eight directions, multi-touch, release, cancel, resize, WASD, arrows, blur, BGM playback, a piece for every scene, mix, mute, resume, animals, journal, sky and weather, repeat visits, restart and WebGL compilation')
} finally {
  await browser.close()
}
