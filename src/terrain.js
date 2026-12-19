import * as T from 'three'
import { height, pathDistance, riverDistance, shade, random, settings, clamp } from './world.js'

export const breeze = `
uniform float time;
float gust(vec2 p){
  float v=fract(time/${settings.windPeriod.toFixed(1)}+p.x*.036+p.y*.011+.016*sin(p.y*2.));
  return smoothstep(.0,.08,v)*(1.-smoothstep(.08,.2,v));
}
vec3 mist(vec3 c,float depth){
  return mix(c,vec3(.83,.89,.76),smoothstep(49.,67.,depth)*.66);
}
`
export function terrain(scene,time) {
  const geo=new T.PlaneGeometry(96,80,384,320)
  geo.rotateX(-Math.PI/2)
  geo.translate(0,0,-9)
  const pos=geo.attributes.position, data=[]
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),s=-pos.getZ(i)
    pos.setY(i,height(x,s))
    data.push(pathDistance(x,s),riverDistance(x,s),shade(x,s))
  }
  geo.setAttribute('details',new T.Float32BufferAttribute(data,3))
  const rand=random(177)
  const noise=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>rand()*256),256,256)
  noise.wrapT=noise.wrapS=T.RepeatWrapping
  noise.minFilter=noise.magFilter=T.LinearFilter
  noise.needsUpdate=true
  const material=new T.ShaderMaterial({
    uniforms:{time,noiseMap:{value:noise}},
    vertexShader:`
    attribute vec3 details;
    varying vec3 info, world;
    varying float depth;
    void main(){
      info=details; world=position;
      vec4 pt=modelViewMatrix*vec4(position.x,max(-.43,position.y),position.z,1.);
      depth=-pt.z;
      gl_Position=projectionMatrix*pt;
    }`,
    fragmentShader:breeze+`
    uniform sampler2D noiseMap;
    varying vec3 info,world;
    varying float depth;
    float n(vec2 p){return texture2D(noiseMap,(p+.5)/256.).r;}
    void main(){
      vec2 p=floor(vec2(world.x,-world.z)*26.)/26.;
      float grit=n(p*26.);
      float small=n(p*vec2(9.,16.));
      float clump=n(p*1.66);
      float light=n(p*.37);
      float f=.42*light+.28*clump+.19*small+.11*grit;
      float wave=gust(p);
      vec3 c;
      if(world.y<-.43){
        float ripple=n(vec2(p.x*3.,p.y*18.+time*3.));
        float flow=n(p*vec2(1.3,5.)+vec2(0.,time*1.4));
        float bank=smoothstep(-.7,.15,info.y);
        c=mix(vec3(.065,.39,.45),vec3(.28,.75,.76),flow*.5+light*.35+bank*.36);
        c+=vec3(.24,.19,.11)*(ripple-.45);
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
      }
      gl_FragColor=vec4(mist(c,depth),1.);
    }`
  })
  scene.add(new T.Mesh(geo,material))
  // Each grid row is contiguous. Skip rows outside the fixed camera's view,
  // allowing a margin for the hills and low stream bed.
  const {widthSegments:cols,heightSegments:rows,height:span}=geo.parameters
  const row=s=>Math.floor(clamp((9+span/2-s)/span)*rows)
  return (s,camera)=>{
    const slope=Math.sin(settings.angle*Math.PI/180)
    const first=row(s+(camera.top+4)/slope)
    const end=Math.min(rows,row(s+(camera.bottom-4)/slope)+1)
    geo.setDrawRange(first*cols*6,(end-first)*cols*6)
  }
}

