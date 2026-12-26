import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:860},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(pathToFileURL('docs/camera/index.html').href)
  const video=page.locator('video')
  const time=()=>video.evaluate(v=>v.currentTime)
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.15,null,{timeout:8000})
  assert.deepEqual(await video.evaluate(v=>[v.videoWidth,v.videoHeight,v.duration]),[960,928,29.5])
  await page.locator('#play').click()
  assert.ok(await video.evaluate(v=>v.paused))
  await page.locator('button[data-at="5.125"]').click()
  await page.waitForFunction(()=>!document.querySelector('video').seeking)
  assert.equal(await time(),5.125)
  await page.locator('#next').click()
  assert.equal(await time(),5.125+1/32)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await time(),5.125)
  await page.locator('#slow').click()
  assert.equal(await video.evaluate(v=>v.playbackRate),.5)
  for(const [width,height] of [[1366,860],[390,844],[320,640],[844,390]]){
    await page.setViewportSize({width,height})
    for(const mode of ['both','a','b']){
      await page.locator('[data-view="'+mode+'"]').tap()
      assert.equal(await time(),5.125)
      assert.equal(await page.locator('.frame').getAttribute('data-mode'),mode)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(process.env.SHOTS && (width===1366 || width===390)){
        await page.evaluate(()=>window.scrollTo(0,0))
        await page.screenshot({path:'.checks/camera-'+width+'-'+mode+'.png',fullPage:true})
      }
    }
  }
  for(const cue of await page.locator('nav button').all()){
    await cue.click()
    await page.waitForFunction(()=>!document.querySelector('video').seeking)
    assert.equal(await time(),Number(await cue.getAttribute('data-at')))
    assert.equal(await cue.getAttribute('aria-current'),'true')
  }
  await page.locator('#play').click()
  await page.waitForFunction(()=>document.querySelector('video').currentTime>25.6)
  await page.goto(pathToFileURL('docs/camera/study.html').href+'#debug')
  await page.locator('#status').waitFor({state:'hidden',timeout:10000})
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.readTraveler().s>.3)
  await page.keyboard.up('w')
  assert.deepEqual(errors,[])
  console.log('PASS: 944-frame video, timed chapters, paired and solo modes, pause, stepping, speed and playable B')
}finally{await browser.close()}
