import {clamp,bank,pathDistance} from './world.js'

import {playMusic} from './music.js'

function volumeControl(ctx,id,output){
  const slider=document.getElementById(id)
  const label=document.querySelector('output[for="'+id+'"]')
  const gain=ctx.createGain()
  gain.connect(output)
  try{
    const saved=localStorage.getItem('meadow.'+id)
    if(saved!==null)slider.value=saved
  }catch{}
  label.value=slider.value+'%'
  gain.gain.value=slider.valueAsNumber/100
  slider.oninput=()=>{
    label.value=slider.value+'%'
    gain.gain.setTargetAtTime(slider.valueAsNumber/100,ctx.currentTime,.02)
    try{localStorage.setItem('meadow.'+id,slider.value)}catch{}
  }
  return gain
}

// Before Safari 27.3, a starved AudioContext destination replays its last few
// milliseconds as a ringing tone (WebKit bug 320149), typically while iOS sends
// the page to the background. Media streams play silence instead, so WebKit
// hears the mix through an audio element and the destination only gets silence.
function streamOutput(ctx,output){
  if(!navigator.audioSession || !ctx.createMediaStreamDestination)return null
  // Keep respecting the silent switch and mixing with other apps.
  navigator.audioSession.type='ambient'
  const stream=ctx.createMediaStreamDestination(),silence=ctx.createGain()
  silence.gain.value=0
  output.connect(stream)
  // A connected destination keeps the system's own background interruption.
  output.connect(silence).connect(ctx.destination)
  const speaker=new Audio()
  speaker.srcObject=stream.stream
  return speaker
}

// Local filtered noise, shared by the wind, running water and short footsteps.
export function ambience(button) {
  const adjust=document.querySelector('#adjust'),mix=document.querySelector('#mix')
  const caption=document.querySelector('#track-name span')
  let ctx,buffer,water,wind,rustle,music,nature,active=false,started=false
  let output,speaker,timer,away=false,revision=0
  const sounding=()=>ctx?.state==='running' && !speaker?.paused
  function fade(target,seconds){
    const gain=output.gain,now=ctx.currentTime
    const current=gain.value
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(current,now)
    gain.linearRampToValueAtTime(target,now+seconds)
  }
  function playback(){
    if(!ctx)return
    const ticket=++revision
    clearTimeout(timer)
    if(!active || away || document.hidden){
      // Schedule silence on the audio clock even if the page's timers freeze.
      fade(0,.04)
      timer=setTimeout(()=>{
        if(ticket!==revision)return
        speaker?.pause()
        ctx.suspend().catch(()=>{})
      },55)
      return
    }
    // Both calls must stay synchronous to count as part of the user's gesture.
    Promise.all([ctx.resume(),speaker?.play()]).then(()=>{
      if(ticket!==revision || ctx.state!=='running')return
      onRunning()
    }).catch(()=>{
      // iOS may defer playback until the next user gesture.
      if(ticket===revision && ctx.state==='closed')unavailable()
    })
  }
  function onRunning(){
    if(active && !away && !document.hidden && sounding()){
      fade(1,.2)
      startMusic()
    }
  }
  function leave(){
    if(away)return
    away=true
    playback()
  }
  function enter(){
    if(document.hidden)return
    if(!away && sounding())return
    away=false
    if(active)playback()
  }
  window.addEventListener('blur',leave)
  window.addEventListener('pagehide',leave)
  window.addEventListener('focus',enter)
  window.addEventListener('pageshow',enter)
  document.addEventListener('visibilitychange',()=>document.hidden?leave():enter())
  // A gesture can unlock Safari if it declined the automatic resume.
  document.addEventListener('pointerdown',()=>{
    if(active && (away || !sounding()))enter()
  })
  function panel(open){
    mix.hidden=!open
    adjust.setAttribute('aria-expanded',String(open))
  }
  adjust.onclick=()=>panel(mix.hidden)
  document.addEventListener('pointerdown',e=>{
    if(!mix.hidden && !e.target.closest('#audio'))panel(false)
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !mix.hidden){panel(false);adjust.focus()}
  })
  function startMusic(){
    if(started)return
    started=true
    caption.textContent='음악을 불러오는 중…'
    playMusic(ctx,music,document.querySelector('#track').textContent).then(()=>{
      caption.textContent='Sunlit Dungeon Path'
    }).catch(()=>{
      started=false
      caption.textContent='음악을 불러오지 못했어요. 소리를 다시 켜 주세요.'
    })
  }
  function layer(frequency,loop){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),vol=ctx.createGain()
    source.buffer=buffer;source.loop=loop
    filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.64
    vol.gain.value=0
    source.connect(filter).connect(vol).connect(nature)
    source.start(0,Math.random())
    if(!loop)source.stop(ctx.currentTime+.15)
    return vol.gain
  }
  function unavailable(){
    active=false
    adjust.hidden=true
    panel(false)
    button.setAttribute('aria-pressed','false')
    button.title='이 브라우저에서는 소리를 사용할 수 없어요'
  }
  button.addEventListener('click',()=>{
    try {
      if(!ctx){
        ctx=new AudioContext()
        output=ctx.createGain()
        output.gain.value=0
        speaker=streamOutput(ctx,output)
        if(!speaker)output.connect(ctx.destination)
        music=volumeControl(ctx,'music',output)
        nature=volumeControl(ctx,'nature',output)
        ctx.addEventListener('statechange',()=>{
          if(ctx.state==='interrupted' || (ctx.state==='suspended' && away)){
            output.gain.cancelScheduledValues(ctx.currentTime)
            output.gain.setValueAtTime(0,ctx.currentTime)
          }
          if(ctx.state==='running')onRunning()
        })
        buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
        const data=buffer.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
        water=layer(1900,true);wind=layer(310,true);rustle=layer(940,true)
      }
      active=!active
      away=false
      playback()
      adjust.hidden=!active
      panel(active)
      button.setAttribute('aria-pressed',String(active))
      button.title=active?'소리 끄기':'소리 켜기'
      button.setAttribute('aria-label',button.title)
    } catch {unavailable()}
  })
  return (p,t,step,amount,stepGain)=>{
    if(!active||away||!water||ctx.state!=='running')return
    const now=ctx.currentTime
    wind.setTargetAtTime(.042+.074*amount,now,.10)
    rustle.setTargetAtTime(.033*amount*amount,now,.18)
    water.setTargetAtTime(.105*clamp(1-(bank(p.s)-p.x)/6)**2*(1+.12*Math.sin(t*4.1)),now,.21)
    if(step){
      const onPath=pathDistance(p.x,p.s)<.85
      const sound=layer((onPath?330:710)+Math.random()*80,false)
      sound.setValueAtTime(.001,now)
      sound.exponentialRampToValueAtTime((onPath?.36:.16)*stepGain,now+.014)
      sound.exponentialRampToValueAtTime(.001,now+.14)
    }
  }
}
