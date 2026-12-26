import * as T from 'three'
import {height,shade,settings,bank} from '../../../src/world.js'
import {terrain} from '../../../src/terrain.js'
import {garden} from '../../../src/garden.js'
import {air} from '../../../src/air.js'
import {traveler} from '../../../src/traveler.js'
import {meadowRenderer} from '../../../src/lighting.js'
window.prepareCast=async function(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,110)
 const u={time:{value:1.4},player:{value:new T.Vector2()},pixels:{value:64},sun:{value:new T.Vector4()},windPose:{value:new T.Vector3()}}
 const right={...u}
 const front=await traveler(scene,u),back=await traveler(scene,right)
 const ground=terrain(scene,u)
 garden(scene,u);air(scene,u)
 const view=meadowRenderer(renderer,scene,camera,u)
 const angle=settings.angle*Math.PI/180
 camera.rotation.x=-angle
 let old=''
 return function render(id,place,time,w=1280,h=922,vh=14.4){
   const [x,s]=[[0,1.95],[1.78,7.43],[bank(3.75)-2.22,3.75]][place]
   const level=height(x,s),key=[w,h,vh].join()
   if(old!==key){
    renderer.setSize(w,h,false)
    camera.top=vh>=12?vh*.733:vh*.50+.88
    camera.bottom=camera.top-vh
    camera.right=vh*w/(2*h);camera.left=-camera.right
    camera.updateProjectionMatrix()
    u.pixels.value=h/vh
    view.resize(w,h)
    old=key
   }
   u.player.value.set(x,s);u.time.value=time
   camera.position.set(x,level+Math.sin(angle)*42,-s+Math.cos(angle)*42)
   front({x:x-1.32,s,face:0},0,false)
   back({x:x+1.32,s,face:1},0,false)
   u.pose.value.set(0,id,1-.19*shade(x-1.32,s))
   right.pose.value.set(1,id,1-.19*shade(x+1.32,s))
   ground(s,camera)
   view.render(42,level)
 }
}
