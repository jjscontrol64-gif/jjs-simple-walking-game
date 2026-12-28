import * as T from 'three'
import {move,settings,clamp,height} from './world.js'
import {start} from './framing.js'
import {terrain} from './terrain.js'
import {garden} from './garden.js'
import {traveler} from './traveler.js'
import {facingFor,walkingMotion} from './traveler-animation.js'
import {ambience} from './audio.js'
import {pieceFor} from './music.js'
import {air} from './air.js'
import {walkingEffects} from './walking-effects.js'
import {meadowLife} from './animals.js'
import {animalView} from './animal-view.js'
import {meadowRenderer} from './lighting.js'
import {originalRenderer} from './original.js'
import {skyKeeper,lookFor} from './sky.js'
import {fireflies,isOut} from './weather.js'
import {meeting} from './journal.js'
import {journal} from './journal-view.js'
import {windAt,travelerWind} from './wind.js'
import {angle,distance,footLine,follow,focusDistance,footVolume} from './camera.js'

const canvas=document.querySelector('canvas')
const status=document.querySelector('#status')
const tip=document.querySelector('#tip')
const stick=document.querySelector('#stick')
const nub=document.querySelector('#nub')
const keys=new Set(),p={...start}
let finger=null,dx=0,ds=0
function stop(){
  finger=null;dx=ds=0;keys.clear();stick.hidden=true
}
function controls(book){
  canvas.onpointerdown=e=>{
    if(finger || e.button!==0 || !e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    finger={id:e.pointerId,x:e.clientX,y:e.clientY}
    stick.hidden=false
    stick.style.left=finger.x+'px';stick.style.top=finger.y+'px'
    nub.style.transform=''
  }
  canvas.onpointermove=e=>{
    if(finger?.id!==e.pointerId)return
    const x=e.clientX-finger.x,y=e.clientY-finger.y
    const len=Math.hypot(x,y),k=26/Math.max(26,len)
    nub.style.transform='translate('+x*k+'px,'+y*k+'px)'
    dx=len>9?x:0;ds=len>9?-y:0
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(finger?.id===e.pointerId){finger=null;dx=ds=0;stick.hidden=true}
  }
  window.onkeydown=e=>{
    if(book.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
    if(e.target.type==='range' && e.code.startsWith('Arrow'))return
    if(/^(Key[WASD]|Arrow(Left|Right|Down|Up))$/.test(e.code)){
      e.preventDefault();keys.add(e.code)
    }
  }
  window.onkeyup=e=>keys.delete(e.code)
  for(const event of ['blur','pagehide','orientationchange'])window.addEventListener(event,stop)
  document.addEventListener('visibilitychange',stop)
}
const held=(a,b)=>Number(keys.has(a)||keys.has(b))
async function run(){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false})
  const fov=2*Math.atan(settings.viewHeight/(2*distance))*180/Math.PI
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(fov,1,1,110)
  const uniforms={time:{value:0},player:{value:new T.Vector2()},pixels:{value:1},sun:{value:new T.Vector4()},
    windPose:{value:new T.Vector3()},mistTint:{value:new T.Vector4()},motes:{value:new T.Vector4()}}
  const respond=travelerWind()
  const audio=ambience(document.querySelector('#sound'))
  const drawPerson=await traveler(scene,uniforms)
  const showTerrain=terrain(scene,uniforms)
  const placement=garden(scene,uniforms),{obstacles,flowers}=placement
  const life=meadowLife(placement),drawAnimals=animalView(scene,uniforms,life.actors)
  uniforms.trail.value.set(p.x,p.s)
  const effects=walkingEffects(scene,uniforms,flowers)
  air(scene,uniforms)
  const createView=ORIGINAL_VIEW ? originalRenderer : meadowRenderer
  const view=createView(renderer,scene,camera,uniforms)
  // Coming back after a while counts as a new visit, since phones keep the tab open.
  const visit=skyKeeper()
  const book=journal(stop),swarm=fireflies()
  let sky,left=0,strolled=0,around
  function arrive(){
    sky=visit()
    const look=lookFor(sky.phase,sky.rain)
    view.show(look)
    life.settle(sky.phase,sky.rain)
    audio.choose(pieceFor(sky))
    strolled=0
    around={life,sky,flies:look.fireflies[0]?swarm.filter(o=>isOut(o,look.fireflies[0])):[]}
  }
  arrive()
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)left=Date.now()
    else if(left && Date.now()-left>10*60000)arrive()
  })
  if(/\bdebug\b/.test(location.hash)){
    window.readSky=()=>({...sky})
    window.readTraveler=()=>({...p})
    window.readPose=()=>uniforms.pose.value.toArray()
    window.readAnimals=()=>Object.fromEntries(['butterflies','birds','rabbits'].map(kind=>
      [kind,life[kind].map(({x,s,lift,state,shown,asleep})=>({x,s,lift,state,shown:shown&&!asleep}))]))
  }
  controls(book)
  camera.rotation.x=-angle
  function resize(){
    stop()
    const w=canvas.clientWidth,h=canvas.clientHeight
    const scale=Math.min(devicePixelRatio,1.75,Math.sqrt(1900000/(w*h)))
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    const vh=settings.viewHeight
    uniforms.pixels.value=canvas.height/vh
    camera.setViewOffset(w,h,0,(footLine-.5)*h,w,h)
    view.resize(canvas.width,canvas.height)
  }
  resize();window.addEventListener('resize',resize)
  const motion=walkingMotion()
  let last=performance.now(),camY=height(p.x,p.s),offset=0
  function frame(now){
    const dt=clamp((now-last)*.001,0,.065)
    last=now
    const x=finger?dx:held('ArrowRight','KeyD')-held('ArrowLeft','KeyA')
    const s=finger?ds:held('ArrowUp','KeyW')-held('ArrowDown','KeyS')
    const oldX=p.x,oldS=p.s
    const walked=move(p,x,s,dt,obstacles)
    if(walked)p.face=facingFor(p.x-oldX,p.s-oldS,p.face)
    if(walked)tip.style.opacity=0
    uniforms.time.value+=dt;uniforms.player.value.set(p.x,p.s)
    const pose=motion(walked,uniforms.time.value)
    const wind=windAt(p.x,p.s,uniforms.time.value)
    uniforms.trail.value.lerp(uniforms.player.value,1-Math.exp(-dt*3.6))
    effects(p,p.x-oldX,p.s-oldS,pose,wind)
    uniforms.windPose.value.fromArray(respond(wind,dt))
    drawPerson(p,pose.frame)
    life.update(p,dt,uniforms.time.value)
    drawAnimals()
    strolled+=walked
    book.record(meeting(around,p,strolled))
    const ground=height(p.x,p.s)
    camY+=(ground-camY)*(1-Math.exp(-dt*6))
    offset=follow(offset,p.s-oldS)
    const center=p.s-offset,depth=focusDistance(offset,camY-ground)
    audio.update(p,uniforms.time.value,pose.step,wind,footVolume(depth),Number(sky.rain))
    camera.position.set(p.x,camY+Math.sin(angle)*distance,-center+Math.cos(angle)*distance)
    showTerrain(center)
    view.render(depth,camY,center)
    status.hidden=true
    requestAnimationFrame(frame)
  }
  frame(last)
}
run().catch(err=>{
  console.error(err)
  status.textContent='초원을 열 수 없어요. WebGL 2를 지원하는 브라우저에서 새로고침해 주세요.'
})
