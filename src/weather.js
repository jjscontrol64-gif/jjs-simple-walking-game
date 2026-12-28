import * as T from 'three'
import {height,bank,streamWidth,riverDistance,waterLevel,random} from './world.js'
import {distance} from './camera.js'

// Drawn over the graded picture, so fireflies stay bright at night and rain
// stays sharp. The scene's depth hides whatever is behind trees or the traveler.
const covered=`
  uniform sampler2D zMap;
  uniform vec2 screen;
  bool covered(){return gl_FragCoord.z>texture2D(zMap,gl_FragCoord.xy/screen).r;}
`

// The spot each firefly drifts around. The journal looks here as well.
export function fireflies(){
  const rand=random(409),list=[]
  const add=(x,s)=>list.push({x,s,y:Math.max(waterLevel,height(x,s))+.35+rand()*1.15,
    phase:rand()*50,size:.55+.45*rand()})
  for(let i=0;i<130;i++)add(rand()*27-20,rand()*33-12)
  // They gather along the brook, in the flowers and under the oak.
  for(let i=0;i<56;i++){
    const s=rand()*28-10
    add(bank(s)-1.3+rand()*(streamWidth(s)+1.6),s)
  }
  for(const [cx,cs,r,n] of [[-6,4,3,22],[.4,8,2.6,16],[.3,-4,2.2,9]]){
    for(let i=0;i<n;i++)add(cx+(rand()*2-1)*r,cs+(rand()*2-1)*r)
  }
  return list
}
// Fewer come out when it rains. Mirrors the step() in the shader below.
export const isOut=(fly,amount)=>fly.phase*7.31%1<=amount

function swarm({time,player,pixels},shared){
  const list=fireflies()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(list.flatMap(o=>[o.x,o.y,-o.s]),3))
  geo.setAttribute('meta',new T.Float32BufferAttribute(list.flatMap(o=>[o.phase,o.size]),2))
  const obj=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{...shared,time,player,pixels},
    transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time,pixels,fireflies;
      uniform vec2 player;
      attribute vec2 meta;
      varying float glow;
      void main(){
        vec3 p=position;
        float t=time*.55+meta.x;
        p.x+=.7*sin(t*.9)+.35*sin(t*2.3+meta.x);
        p.y+=.22*sin(t*1.7)+.10*sin(t*3.9);
        p.z+=.5*cos(t*.8+meta.x*.4)+.2*sin(t*2.);
        // Drift aside and up as the traveler comes close.
        vec2 away=vec2(p.x,-p.z)-player;
        float near=1.-smoothstep(.2,1.5,length(away));
        away*=inversesqrt(.05+dot(away,away))*near*.75;
        p+=vec3(away.x,near*.45,-away.y);
        float pulse=pow(.5+.5*sin(time*1.5*meta.y+meta.x*3.),2.5);
        // Fewer come out when it rains.
        glow=(.08+.92*pulse)*step(fract(meta.x*7.31),fireflies);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=pixels*.80*meta.y*${distance.toFixed(1)}/gl_Position.w;
        if(glow==0.)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:covered+`
      varying float glow;
      void main(){
        if(covered())discard;
        vec2 d=abs(floor(gl_PointCoord*17.)-8.);
        float core=step(d.x+d.y,1.);
        float halo=max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor=vec4(mix(vec3(.70,.90,.16),vec3(1.,.97,.50),core)*(core+.62*halo*halo)*glow,1.);
      }`
  }))
  return obj
}

// Every drop keeps its own patch of ground: it falls, then rings on landing.
function shower({time},shared){
  const rand=random(871),beat=random(52),count=3800,brook=600
  const root=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    // The brook gets extra drops, since its rings show best.
    const s=rand()*58-23,x=i<brook?bank(s)+rand()*streamWidth(s):rand()*52-27
    root.set([x,Math.max(waterLevel,height(x,s))+.05,-s,beat()+(riverDistance(x,s)<-.1?1:0)],i*4)
  }
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  geo.instanceCount=count
  geo.setAttribute('root',new T.InstancedBufferAttribute(root,4))
  return new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{...shared,time},
    transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      uniform float time;
      attribute vec4 root;
      varying vec2 v;
      varying float ring,alpha;
      void main(){
        v=uv;
        float wet=step(1.,root.w),seed=fract(root.w);
        float beat=time*(.85+.3*seed)+seed*37.;
        float t=fract(beat),turn=floor(beat);
        // A new spot in the same patch each time.
        vec3 p=root.xyz+vec3(.3*sin(turn*2.4+seed*9.),0.,.3*cos(turn*1.7+seed*5.));
        ring=step(.7,t);
        vec4 pt;
        if(ring<.5){
          float high=(1.-t/.7)*7.5+uv.y*.52;
          pt=modelViewMatrix*vec4(p+vec3(.10*high,high,0.),1.);
          pt.x+=position.x*.022;
          alpha=.46*smoothstep(0.,.12,t);
        }else{
          float age=(t-.7)/.3,size=mix(.10,mix(.26,.62,wet),age);
          pt=modelViewMatrix*vec4(p+vec3(position.x,0.,-position.y)*size,1.);
          alpha=mix(.42,.8,wet)*(1.-age);
        }
        gl_Position=projectionMatrix*pt;
      }`,
    fragmentShader:covered+`
      uniform vec3 rainColour;
      varying vec2 v;
      varying float ring,alpha;
      void main(){
        if(covered())discard;
        float a=alpha;
        if(ring>.5)a*=smoothstep(.27,.38,length(v-.5))*(1.-smoothstep(.42,.5,length(v-.5)));
        else a*=1.-.7*v.y;
        gl_FragColor=vec4(rainColour,a);
      }`
  }))
}

export function weather(uniforms,zMap){
  const scene=new T.Scene()
  const shared={zMap:{value:zMap},screen:{value:new T.Vector2()},
    fireflies:{value:0},rainColour:{value:new T.Color()}}
  const flies=swarm(uniforms,shared),rain=shower(uniforms,shared)
  flies.frustumCulled=rain.frustumCulled=false
  scene.add(flies,rain)
  return {
    resize(width,height){shared.screen.value.set(width,height)},
    show(look){
      shared.fireflies.value=look.fireflies[0]
      flies.visible=look.fireflies[0]>0
      rain.visible=look.rain[0]>0
      // Lit by the same sky as the rest of the meadow.
      const bright=Math.min(1,.2+.85*look.tint[2])
      shared.rainColour.value.setRGB(.86*bright,.93*bright,bright)
      scene.visible=flies.visible||rain.visible
    },
    render(renderer,camera){
      if(!scene.visible)return
      renderer.autoClear=false
      renderer.render(scene,camera)
      renderer.autoClear=true
    }
  }
}
