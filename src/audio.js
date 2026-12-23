import {clamp,bank,pathDistance} from './world.js'

import {playMusic} from './music.js'

function volumeControl(ctx,id){
  const slider=document.getElementById(id)
  const label=document.querySelector('output[for="'+id+'"]')
  const gain=ctx.createGain()
  gain.connect(ctx.destination)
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

// Local filtered noise, shared by the wind, running water and short footsteps.
export function ambience(button) {
  const adjust=document.querySelector('#adjust'),mix=document.querySelector('#mix')
  const caption=document.querySelector('#track-name span')
  let ctx,buffer,water,wind,rustle,music,nature,active=false,started=false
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
  button.addEventListener('click',async()=>{
    try {
      if(!ctx){
        ctx=new AudioContext()
        music=volumeControl(ctx,'music')
        nature=volumeControl(ctx,'nature')
        buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
        const data=buffer.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
        water=layer(1900,true);wind=layer(310,true);rustle=layer(940,true)
      }
      active=!active
      if(active){
        await ctx.resume()
        startMusic()
      }else await ctx.suspend()
      adjust.hidden=!active
      panel(active)
      button.setAttribute('aria-pressed',String(active))
      button.title=active?'소리 끄기':'소리 켜기'
      button.setAttribute('aria-label',button.title)
    } catch {
      active=false
      adjust.hidden=true
      panel(false)
      button.setAttribute('aria-pressed','false')
      button.title='이 브라우저에서는 소리를 사용할 수 없어요'
    }
  })
  document.addEventListener('visibilitychange',()=>{
    if(!active)return
    if(document.hidden)ctx.suspend()
    else ctx.resume()
  })
  return (p,t,step,amount)=>{
    if(!active||!water)return
    const now=ctx.currentTime
    wind.setTargetAtTime(.042+.074*amount,now,.10)
    rustle.setTargetAtTime(.033*amount*amount,now,.18)
    water.setTargetAtTime(.105*clamp(1-(bank(p.s)-p.x)/6)**2*(1+.12*Math.sin(t*4.1)),now,.21)
    if(step){
      const onPath=pathDistance(p.x,p.s)<.85
      const sound=layer((onPath?330:710)+Math.random()*80,false)
      sound.setValueAtTime(.001,now)
      sound.exponentialRampToValueAtTime(onPath?.36:.16,now+.014)
      sound.exponentialRampToValueAtTime(.001,now+.14)
    }
  }
}
