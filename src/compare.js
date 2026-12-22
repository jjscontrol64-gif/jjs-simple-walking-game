import {looks} from './looks.js'

export function compare(view){
  const panel=document.querySelector('#compare')
  const options=document.querySelector('#looks')
  const details=document.querySelector('#details')
  const fold=document.querySelector('#fold')
  const light=document.querySelector('#light')
  const name=document.querySelector('#look-name')
  const rate=document.querySelector('#fps')
  const buttons=[]
  const labels=['원본','A','B','C','D','B+C']
  let current=-1,start=0,frames=0

  function select(i){
    if(i===current)return
    current=i
    view.select(i)
    light.hidden=i!==0
    name.textContent=looks[i].name
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    start=frames=0
    rate.textContent='– FPS'
  }
  for(const i of [1,2,3,4,5,0]){
    const b=document.createElement('button')
    b.type='button'
    b.textContent=labels[i]
    b.title=(i?labels[i]+' · ':'')+looks[i].name+' ('+i+')'
    b.setAttribute('aria-label',b.title)
    b.setAttribute('aria-keyshortcuts',String(i))
    // Non-primary touches need not fire a click while the joystick is held.
    b.onpointerdown=e=>{if(e.pointerType==='touch')select(i)}
    b.onclick=()=>select(i)
    buttons[i]=b
    options.append(b)
  }
  fold.onclick=()=>{
    const open=options.hidden
    options.hidden=details.hidden=!open
    fold.setAttribute('aria-expanded',open)
    fold.title=open?'비교 접기 (H)':'비교 펼치기 (H)'
    fold.setAttribute('aria-label',fold.title)
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
    // With Num Lock off, the middle keypad key reports Clear.
    const key=e.code==='Numpad5' && e.key==='Clear'?'5':e.key
    if(/^[0-5]$/.test(key))select(Number(key))
    if(e.code==='KeyH')fold.click()
  })
  document.addEventListener('visibilitychange',()=>{start=frames=0})
  const startLook=()=>select(location.hash==='#bc'?5:2)
  window.addEventListener('hashchange',startLook)
  startLook()
  panel.hidden=false
  return now=>{
    if(!start){start=now;return}
    frames++
    if(now-start<1000)return
    rate.textContent=Math.round(frames*1000/(now-start))+' FPS'
    start=now
    frames=0
  }
}
