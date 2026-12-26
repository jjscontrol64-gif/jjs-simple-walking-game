import * as T from 'three'
import {height,pathDistance,random} from './world.js'
import {idleColumns} from './traveler-animation.js'

// Emit at planted feet, along the actual path after collision and sliding.
export function footfall(p,dx,ds,frame){
  const length=Math.hypot(dx,ds)
  if(!length)return
  const x=dx/length,s=ds/length,side=frame===idleColumns?.13:-.13
  const cx=p.x+side*s,cs=p.s-side*x
  if(pathDistance(cx,cs)<.68)return {cx,cs,x,s}
}

// Reuse a small ring of quads. Each attribute is constant across a quad.
function batch(scene,time,count,vertex,fragment){
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  geo.instanceCount=count
  const root=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  const params=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  for(let i=0;i<count;i++)root.setW(i,-10)
  geo.setAttribute('birth',root)
  geo.setAttribute('params',params)
  const mat=new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 birth,params;
      uniform float time;
      varying vec2 v;
      varying float age;
      varying vec3 tint;
      void main(){
        age=time-birth.w;
        v=uv;
        ${vertex}
      }`,
    fragmentShader:`
      varying vec2 v;
      varying float age;
      varying vec3 tint;
      void main(){${fragment}}`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  scene.add(mesh)
  let index=0
  return (x,y,s,a,b,c,d)=>{
    root.setXYZW(index,x,y,-s,time.value)
    params.setXYZW(index,a,b,c,d)
    root.needsUpdate=params.needsUpdate=true
    index=(index+1)%count
  }
}

export function walkingEffects(scene,{time},flowers){
  const rand=random(925)
  const print=batch(scene,time,12,`
    vec2 forward=params.xy;
    vec2 d=forward*position.y*.37+vec2(forward.y,-forward.x)*position.x*.23;
    vec3 p=birth.xyz+vec3(d.x,dot(d,params.zw),-d.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  `,`
    if(age>3.6)discard;
    vec2 d=floor(v*vec2(6.,10.));
    float x=abs(d.x-2.5);
    if(d.y==3. || (d.y<4. && x>2.) || (d.y==9. && x>1.) ||
       ((d.y==8. || d.y==4.) && x>2.))discard;
    gl_FragColor=vec4(.34,.18,.10,.39*(1.-smoothstep(.6,3.6,age)));
  `)
  const petal=batch(scene,time,24,`
    float t=min(age,1.25);
    float phase=params.z+t*7.;
    vec3 p=birth.xyz;
    p.xz+=params.xy*t+vec2(.07*sin(phase),.04*cos(phase));
    p.y+=t*(1.65-1.55*t);
    vec4 pt=modelViewMatrix*vec4(p,1.);
    vec2 q=position.xy*vec2(.125,.06+.045*sin(phase));
    pt.xy+=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*q;
    tint=params.w<21.?vec3(1.,.98,.79):params.w<22.?vec3(1.,.82,.30):
      params.w<23.?vec3(1.,.63,.43):vec3(.78,.69,1.);
    gl_Position=projectionMatrix*pt;
  `,`
    if(age>=1.25 || abs(v.x-.5)+abs(v.y-.5)>.76)discard;
    gl_FragColor=vec4(tint,1.-smoothstep(.68,1.25,age));
  `)
  let travel=0
  return (p,dx,ds,pose,wind)=>{
    if(pose.step){
      const foot=footfall(p,dx,ds,pose.frame)
      if(foot){
        const {cx,cs,x,s}=foot
        const slopeX=(height(cx+.1,cs)-height(cx-.1,cs))*5
        const slopeS=(height(cx,cs+.1)-height(cx,cs-.1))*5
        print(cx,height(cx,cs)+.018,cs,x,s,slopeX,slopeS)
      }
    }
    travel+=Math.hypot(dx,ds)
    if(travel<.24)return
    travel%=.24
    // Only brush real flowers. Give each stem time to recover before re-entry.
    for(const flower of flowers){
      const x=flower.x-p.x,s=flower.s-p.s
      if(x*x+s*s>.32 || time.value<flower.ready)continue
      flower.ready=time.value+2.4
      for(let i=0;i<3;i++){
        petal(flower.x,flower.y+flower.h*.6,flower.s,
          x+rand()-.5-.65*wind,s+rand()-.5,rand()*6.28,flower.id)
      }
      break
    }
  }
}
