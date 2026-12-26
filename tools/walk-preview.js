import {settings,random} from '../src/world.js'
import {walkingMotion,travelerFrame,idleColumns,rows} from '../src/traveler-animation.js'
import {travelerWind,windAt} from '../src/wind.js'

const $=id=>document.getElementById(id)
const panels=[...document.querySelectorAll('canvas')]
const counters=document.querySelectorAll('output')
const sheet=new Image()
const rate=settings.speed/settings.step
const originalRate=2.1/.46
const active=id=>$(id).getAttribute('aria-pressed')==='true'
function set(id,value){$(id).setAttribute('aria-pressed',String(value))}
let motion=walkingMotion()
const wind=travelerWind()
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let elapsed=0,walkTime=0,restStart=0,windTime=0,levels=[0,0,0],last=0
let frames=[idleColumns,idleColumns+1]
const pairs=[[5,3],[7,1],[6,2],[4,0]]
const directions=['정면 ↓','오른쪽 아래 ↘','오른쪽 →','오른쪽 위 ↗','뒷모습 ↑','왼쪽 위 ↖','왼쪽 ←','왼쪽 아래 ↙']
const tabs=[...document.querySelectorAll('nav button')]
let faces=pairs[0]
function selectPair(index){
  faces=pairs[index]
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)))
  document.querySelectorAll('.scenes b').forEach((title,i)=>title.textContent=directions[faces[i]])
  panels.forEach((panel,i)=>panel.setAttribute('aria-label',
    (i%2?'개선 ':'기존 ')+directions[faces[Math.floor(i/2)]]))
  paint()
}
tabs.forEach((tab,i)=>tab.onclick=()=>selectPair(i))

// Paint at integer sprite scale, then crop the landscape to the panel width.
function meadow(canvas){
  const zoom=Math.max(2,Math.floor(canvas.clientHeight/74))
  const w=canvas.width=Math.round(canvas.clientWidth/zoom)
  const h=canvas.height=Math.round(canvas.clientHeight/zoom)
  const g=canvas.getContext('2d'),rand=random(317)
  const box=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),a,b)}
  box(0,0,w,h,'#eddaa5')
  for(let x=0;x<w;x++){
    const edge=h*.32+2*Math.sin(x*.06)+Math.sin(x*.16)
    box(x,edge-rand()*7,1,h,'#d4cf86')
    box(x,edge+3-rand()*3,1,h,'#b5bf70')
    box(x,h*.65+Math.sin(x*.12)*2+rand()*2,1,h,'#f1d295')
    box(x,h*.93+Math.sin(x*.09)*3+rand()*2,1,h,'#b9bd61')
  }
  for(let i=0;i<w*2;i++){
    const x=rand()*w,y=h*(.39+rand()*.24)
    box(x,y,1,2,rand()>.5?'#9bad5e':'#c8d478')
    box(x-1,y+1,1,1,'#91a55e')
    if(rand()<.09){
      box(x-1,y-1,3,1,'#fff9d4');box(x,y-2,1,3,'#fff9d4');box(x,y-1,1,1,'#efad48')
    }
    box(rand()*w,h*(.69+rand()*.2),2,1,rand()<.5?'#e9c78b':'#f8dca1')
  }
  const x=Math.floor(w/2),y=Math.floor((h-64)/2)
  for(let i=-3;i<=3;i++){
    const r=15-i*i
    box(x-r,y+60+i,r*2,1,'#69463444')
  }
  const bg=g.getImageData(0,0,w,h)
  return (frame,bands)=>{
    g.putImageData(bg,0,0)
    for(const [top,bottom,row] of [[0,28,bands[0]],[28,50,bands[1]],[50,64,bands[2]]]){
      const offset=panels.indexOf(canvas)
      const line=((offset%2)*4+row)*rows+faces[Math.floor(offset/2)]
      g.drawImage(sheet,frame*64,line*64+top,64,bottom-top,x-32,y+top,64,bottom-top)
    }
  }
}
let draw=[]
function paint(){
  draw.forEach((render,i)=>render(frames[i%2],levels))
  counters.forEach((label,i)=>{
    label.textContent=frames[i]<idleColumns?'대기':(frames[i]-idleColumns+1)+' / 6'
  })
}
function labels(){
  $('play').textContent=paused?'▶　재생':'Ⅱ　일시정지'
  $('rest').textContent=active('rest')?'걷기 시작':'멈춰 서기'
  $('oldRate').textContent=active('sync')?'개선안과 같은 박자':'2.1 m/s · 초당 4.57걸음'
  $('newRate').textContent=settings.speed+' m/s · 초당 '+rate.toFixed(2)+'걸음'
  $('note').textContent=active('sync')?'같은 컷에서 팔의 위치와 머리 높이를 비교해 보세요.':'두 버전의 실제 걸음 수로 재생합니다. 같은 박자를 누르면 동작이 맞춰집니다.'
}
function run(dt){
  elapsed+=dt
  const rest=active('rest')
  if(!rest)walkTime+=dt
  const next=motion(rest?0:dt*settings.speed,elapsed)
  const old=rest?travelerFrame(0,(elapsed-restStart)*1000):idleColumns+Math.floor(walkTime*originalRate*3)%6
  frames=[active('sync')&&!rest?next.frame:old,next.frame]
  if(active('wind')){
    windTime+=dt
    levels=wind(windAt(0,0,windTime+2.1),dt)
  }else levels=wind(0,dt)
  paint()
}
function tick(now){
  const dt=Math.min(.065,(now-last)*.001)
  last=now
  if(!paused&&dt>0)run(dt*(active('slow')?.5:1))
  requestAnimationFrame(tick)
}
function mode(sync){
  set('sync',sync);set('actual',!sync)
  if(sync&&!active('rest'))frames[0]=frames[1]
  labels();paint()
}
$('actual').onclick=()=>mode(false)
$('sync').onclick=()=>mode(true)
$('play').onclick=()=>{
  paused=!paused
  labels()
}
for(const id of ['slow','wind'])$(id).onclick=()=>{
  set(id,!active(id))
  if(id==='wind'){
    windTime=0
    if(paused){levels=active(id)?[3,3,3]:[0,0,0];paint()}
  }
}
$('rest').onclick=()=>{
  set('rest',!active('rest'))
  if(active('rest'))restStart=elapsed
  else walkTime=0
  paused=false;labels()
}
function step(delta){
  paused=true;set('rest',false)
  const frame=frames[1]<idleColumns?0:frames[1]-idleColumns
  frames.fill(idleColumns+(frame+delta+6)%6)
  const phase=frames[1]-idleColumns
  walkTime=phase/(originalRate*3)
  motion=walkingMotion()
  motion(((phase+5)%6+.001)*settings.step/3,elapsed)
  mode(true)
}
$('prev').onclick=()=>step(-1)
$('next').onclick=()=>step(1)
window.addEventListener('keydown',e=>{
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();step(e.code==='ArrowLeft'?-1:1)
  }
})
sheet.onload=()=>{
  const icon=document.createElement('canvas')
  icon.width=icon.height=64
  icon.getContext('2d').drawImage(sheet,0,0,64,64,0,0,64,64)
  $('icon').src=icon.toDataURL()
  function resize(){draw=panels.map(meadow);paint()}
  window.addEventListener('resize',resize)
  selectPair(0);labels();resize();requestAnimationFrame(tick)
}
sheet.src=PREVIEW_SHEET
