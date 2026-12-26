import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {start} from '../src/framing.js'
import {settings} from '../src/world.js'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(pathToFileURL('docs/lune-walk/compare.html').href)
  await page.waitForFunction(()=>document.querySelector('output').textContent.includes('/'))
  await page.locator('#sync').tap()
  const labels=[]
  for(const tab of await page.locator('nav button').all()){
    await tab.tap()
    labels.push(...await page.locator('.scenes b').allTextContents())
    await page.locator('#next').tap()
    const images=await page.locator('canvas').evaluateAll(panels=>panels.map(c=>c.toDataURL()))
    assert.equal(new Set(images).size,4)
  }
  assert.equal(new Set(labels).size,8)
  for(const [width,height] of [[390,844],[844,390],[1024,860]]){
    await page.setViewportSize({width,height})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.locator('#next').tap()
    const frame=()=>page.locator('output').allTextContents()
    const pair=await frame()
    assert.equal(pair[0],pair[1])
    await page.locator('#prev').tap()
    assert.notDeepEqual(await frame(),pair)
    await page.locator('#next').tap()
    assert.deepEqual(await frame(),pair)
  }
  await page.locator('#wind').tap()
  await page.locator('#rest').tap()
  await page.waitForFunction(()=>[...document.querySelectorAll('output')].every(o=>o.textContent==='대기'))
  await page.locator('#rest').tap()
  await page.locator('#actual').tap()
  await page.waitForFunction(()=>new Set([...document.querySelectorAll('output')].map(o=>o.textContent)).size===2)

  // Advance the local game by fixed ticks, independent of GPU speed in CI.
  const game=await browser.newPage({viewport:{width:390,height:700},hasTouch:true,isMobile:true})
  game.on('pageerror',e=>errors.push(e.message))
  game.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await game.addInitScript(()=>{
    window.requestAnimationFrame=callback=>{window.drawTick=callback;return 1}
  })
  const url=pathToFileURL('index.html')
  url.hash='debug'
  await game.goto(url.href)
  await game.locator('#status').waitFor({state:'hidden'})
  const tick=n=>game.evaluate(n=>{
    window.clock??=performance.now()+100
    for(let i=0;i<n;i++)window.drawTick(window.clock+=50)
    return {...window.readTraveler(),frame:window.readPose()[0]}
  },n)
  assert.deepEqual(await game.evaluate(()=>window.readTraveler()),start)
  await game.keyboard.down('ArrowUp')
  const fork=await tick(Math.round(-start.s/(settings.speed*.05)))
  await game.keyboard.up('ArrowUp')
  assert.ok(Math.abs(fork.s)<.05 && fork.x===start.x)
  await game.keyboard.down('ArrowLeft')
  const stopped=await tick(32)
  assert.ok(stopped.x> -1.3&&stopped.x< -1.2)
  assert.equal(stopped.frame,0)
  assert.deepEqual(await tick(4),stopped)
  await game.keyboard.up('ArrowLeft')
  await game.keyboard.down('ArrowUp')
  const north=await tick(7)
  assert.ok(north.s>.5&&north.face===4&&north.frame>=8)
  await game.keyboard.up('ArrowUp')
  const settled=await tick(4)
  assert.equal(settled.frame,0)
  assert.equal(settled.s,north.s)
  await game.setViewportSize({width:844,height:390})
  const session=await game.context().newCDPSession(game)
  const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  await touch('touchStart',[{x:300,y:195}])
  await touch('touchMove',[{x:400,y:195}])
  const east=await tick(6)
  assert.ok(east.x>north.x&&east.face===2&&east.frame>=8)
  await touch('touchCancel',[])
  const end=await tick(4)
  assert.equal(end.x,east.x)
  assert.equal(end.frame,0)
  await game.reload()
  await game.locator('#status').waitFor({state:'hidden'})
  // Turn in a small loop without interrupting the stride at sector changes.
  const turns=['w','wa','a','as','s','sd','d','dw']
  for(const [i,keys] of turns.entries()){
    for(const key of keys)await game.keyboard.down(key)
    const pose=await tick(4)
    assert.equal(pose.face,(4+i)%8)
    assert.ok(pose.frame>=8&&pose.frame<14)
    for(const key of keys)await game.keyboard.up(key)
  }
  const idle=await tick(5)
  assert.equal(idle.face,3)
  assert.equal(idle.frame,0)
  assert.deepEqual(errors,[])
  console.log('PASS: comparison, frame stepping, stop/restart, post, slide, keyboard and touch cancel')
}finally{await browser.close()}
