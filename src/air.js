import * as T from 'three'
import {height,random,bank,streamWidth,pathDistance,riverDistance} from './world.js'
import {windGLSL} from './wind.js'
import {distance} from './camera.js'

// A single point batch for pollen, airborne petals, and glints on water and dew.
export function air(scene,uniforms){
  const rand=random(662),xyz=[],meta=[]
  function add(x,y,s,kind){
    xyz.push(x,y,-s)
    meta.push(rand()*64,kind)
  }
  for(let i=0;i<380;i++){
    const x=rand()*38-21,s=rand()*34-12
    add(x,height(x,s)+.3+rand()*2,s,0)
  }
  for(let i=0;i<65;i++){
    const x=rand()*6-9,s=rand()*6+1
    add(x,height(x,s)+.32,s,1)
  }
  // Smaller drifts catch the same wave between the stream and the fork.
  for(let i=0;i<44;i++){
    const s=rand()*8-2,x=rand()*(bank(s)+1)-1
    add(x,height(x,s)+.24,s,1)
  }
  for(let i=0;i<170;i++){
    const s=rand()*31-11,x=bank(s)+.28+rand()*(streamWidth(s)-.56)
    add(x,-.4,s,2)
  }
  // Dew on the grass, seen only in the morning.
  for(let i=0;i<420;i++){
    const x=rand()*30-21,s=rand()*34-13
    if(pathDistance(x,s)>.8 && riverDistance(x,s)>.5)add(x,height(x,s)+.08+rand()*.2,s,3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('meta',new T.Float32BufferAttribute(meta,2))
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:windGLSL+`
      uniform float pixels;
      uniform vec4 motes;
      attribute vec2 meta;
      varying float alpha,kind;
      void main(){
        vec3 p=position;
        kind=meta.y;
        float phase=time+meta.x;
        float age=windAge(vec2(p.x,-p.z),0.);
        float amount=windEnvelope(age);
        float size;
        if(kind<.5){
          alpha=pow(.5+.5*sin(phase*1.68),3.)*.8;
          p.x+=.6*sin(phase*.87)+.3*cos(phase*.33);
          p.y+=.31*sin(phase*1.25)+.18*amount;
          p.x-=.55*amount;
          size=.03+.05*alpha;
        }else if(kind<1.5){
          alpha=amount*.91;
          // Keep drifting downwind through the fade, reset only while invisible.
          float progress=windProgress(age);
          p.x-=progress*(2.2+1.3*sin(meta.x));
          p.y+=amount*(.85+.38*sin(phase*4.));
          p.z+=progress*.45;
          size=.08+.05*abs(sin(phase*3.));
        }else if(kind>2.5){
          alpha=pow(.5+.5*sin(phase*1.1),9.);
          size=.13*alpha+.02;
        }else{
          alpha=pow(.5+.5*sin(phase*3.3),16.-amount*11.);
          size=.18*alpha+.02;
        }
        float shown=kind<.5?motes.x:(kind<1.5?motes.y:(kind<2.5?motes.z:motes.w));
        alpha=min(1.,alpha*shown);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=max(1.,pixels*size*${distance.toFixed(1)}/gl_Position.w);
        if(shown==0.)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      varying float alpha,kind;
      void main(){
        vec2 d=abs(gl_PointCoord-.5);
        if(kind>1.5 && min(d.x,d.y)>.078 && d.x+d.y>.28)discard;
        if(kind<1.5 && d.x+d.y>.58) discard;
        gl_FragColor=vec4(kind>1.5?vec3(.88,1.,1.):vec3(1.,.98,.72),alpha);
      }`
  })
  const obj=new T.Points(geo,material)
  obj.renderOrder=3
  scene.add(obj)
}
