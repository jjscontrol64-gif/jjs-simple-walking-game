import * as T from 'three'
import { height, pathDistance, riverDistance, waterLevel, shade, random, clamp } from './world.js'
import {distance,visibleRows} from './camera.js'
import {frameSize,footMargin} from './traveler-animation.js'
import {travelerGLSL} from './traveler-wind.js'
import {windGLSL} from './wind.js'

export const mist = `
uniform vec4 mistTint;
vec3 mist(vec3 c,float depth){
  return mix(c,mistTint.rgb,smoothstep(${(distance+7).toFixed(1)},${(distance+25).toFixed(1)},depth)*mistTint.a);
}
`
export function terrain(scene,uniforms) {
  const center=15
  const geo=new T.PlaneGeometry(96,92,384,368)
  geo.rotateX(-Math.PI/2)
  geo.translate(0,0,-center)
  const pos=geo.attributes.position, data=[]
  for(let i=0;i<pos.count;i++) {
    // Widen only the distant skirt for landscape phones and wide monitors.
    const raw=pos.getX(i),x=raw+Math.sign(raw)*Math.max(0,Math.abs(raw)-26)*1.5
    pos.setX(i,x)
    const s=-pos.getZ(i)
    pos.setY(i,height(x,s))
    data.push(pathDistance(x,s),riverDistance(x,s),shade(x,s))
  }
  geo.setAttribute('details',new T.Float32BufferAttribute(data,3))
  geo.computeVertexNormals()
  const rand=random(177)
  const noise=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>rand()*256),256,256)
  noise.wrapT=noise.wrapS=T.RepeatWrapping
  noise.minFilter=noise.magFilter=T.LinearFilter
  noise.needsUpdate=true
  const material=new T.ShaderMaterial({
    uniforms:{...uniforms,noiseMap:{value:noise}},
    vertexShader:`
    attribute vec3 details;
    varying vec3 info, world;
    varying float depth,slopeLight;
    void main(){
      slopeLight=dot(normal,vec3(-.8,0.,-.6));
      info=details; world=position;
      vec4 pt=modelViewMatrix*vec4(position.x,max(${waterLevel},position.y),position.z,1.);
      depth=-pt.z;
      gl_Position=projectionMatrix*pt;
    }`,
    fragmentShader:windGLSL+mist+travelerGLSL+`
    uniform sampler2D noiseMap;
    uniform vec4 sun;
    uniform vec2 player;
    varying vec3 info,world;
    varying float depth,slopeLight;
    float n(vec2 p){return texture2D(noiseMap,(p+.5)/256.).r;}
    // Project this frame's alpha onto the receiving ground, anchored at the soles.
    float castShadow(vec2 offset){
      float rise=-offset.y/(.6*sun.y);
      float across=(offset.x-rise*.8*sun.y)*.5+.5;
      float up=rise*(1.-2.*${footMargin}./${frameSize}.)+${footMargin}./${frameSize}.;
      if(min(across,up)<0.||max(across,up)>=1.)return 0.;
      float a=travelerPixel(vec2(across,1.-up)*${frameSize}.).a;
      return a*(1.-.33*up);
    }
    void main(){
      vec2 p=floor(vec2(world.x,-world.z)*26.)/26.;
      float grit=n(p*26.);
      float small=n(p*vec2(9.,16.));
      float clump=n(p*1.66);
      float light=n(p*.37);
      float f=.42*light+.28*clump+.19*small+.11*grit;
      float wave=gust(p,.04);
      vec3 c;
      if(world.y<${waterLevel}){
        float ripple=n(vec2(p.x*3.+wave*1.7,p.y*18.+time*3.));
        float flow=n(p*vec2(1.3,5.)+vec2(0.,time*1.4));
        float bank=smoothstep(-.7,.15,info.y);
        c=mix(vec3(.065,.39,.45),vec3(.28,.75,.76),flow*.5+light*.35+bank*.36);
        c+=vec3(.24,.19,.11)*(ripple-.45);
        c+=wave*vec3(.26,.24,.15)*smoothstep(.56,.88,ripple);
        c+=vec3(.45,.38,.24)*step(.82,ripple)*smoothstep(.45,.8,flow);
        c+=vec3(.6,.55,.45)*smoothstep(.92,.99,cos(p.y*11.+time*3.+p.x))*step(.78,small);
        c=mix(c,vec3(.83,.97,.83),smoothstep(.04,.19,info.y+ripple*.1)*.72);
      }else{
        float edge=info.x+.3*(clump-.5)+.33*(small-.5)+.21*(grit-.5);
        float path=1.-smoothstep(.65,.97,edge);
        vec3 grass=mix(vec3(.14,.38,.22),vec3(.55,.71,.25),smoothstep(.15,.61,f));
        grass=mix(grass,vec3(.83,.84,.37),smoothstep(.53,.88,f));
        grass+=vec3(.045,.03,.005)*step(.77,small);
        grass+=vec3(.105,.088,.018)*wave;
        vec3 earth=mix(vec3(.63,.40,.22),vec3(1.,.86,.54),f);
        earth+=.09*step(.72,small)-.07*step(.84,grit);
        earth+=.065*(1.-smoothstep(.0,.67,edge));
        c=mix(grass,earth,path);
        c=mix(c,vec3(.46,.41,.29)+.24*(f-.5),1.-smoothstep(.16,.66,info.y+.16*small));
        float shadow=info.z*(.77+.23*step(.28,small));
        c=mix(c,c*vec3(.38,.60,.73)+vec3(.012,.014,.06),shadow);
        c*=.89+.16*smoothstep(.15,.6,light);
        if(sun.x>0.){
          float leaves=n(p*2.1+vec2(.065*sin(time*1.5)+.32*gust(p,.32),.03*cos(time)));
          float dapples=smoothstep(.47,.67,leaves)*info.z;
          c+=sun.x*dapples*vec3(.21,.14,.045);
          c*=1.+sun.x*(.44*slopeLight+.19*(light-.5));
          c=mix(c,c*vec3(.32,.42,.57),sun.z*castShadow(vec2(world.x,-world.z)-player)*(1.-.8*info.z));
        }
      }
      gl_FragColor=vec4(mist(c,depth),1.);
    }`
  })
  scene.add(new T.Mesh(geo,material))
  // Each grid row is contiguous. Skip rows outside the fixed camera's view,
  // allowing a margin for the hills and low stream bed.
  const {widthSegments:cols,heightSegments:rows,height:span}=geo.parameters
  const row=s=>Math.floor(clamp((center+span/2-s)/span)*rows)
  const {north,south}=visibleRows()
  return s=>{
    const first=row(s+north)
    const end=Math.min(rows,row(s+south)+1)
    geo.setDrawRange(first*cols*6,(end-first)*cols*6)
  }
}

