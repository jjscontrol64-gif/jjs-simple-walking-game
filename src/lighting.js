import * as T from 'three'
import {settings} from './world.js'
import {distance,footLine} from './camera.js'
import {weather} from './weather.js'

// Colours and strengths come from the current look in sky.js.
// Light comes from upper left at every hour.

const vertexShader=`
  varying vec2 v;
  void main(){
    v=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`

// Keep the base colour and the highlights in one low-resolution buffer.
const downsample=`
  uniform sampler2D image;
  uniform vec2 texel;
  varying vec2 v;
  vec4 readLight(vec2 p){
    vec3 c=texture2D(image,p).rgb;
    return vec4(c,smoothstep(.65,.98,dot(c,vec3(.29,.60,.11))));
  }
  void main(){
    vec2 d=texel*vec2(1.,-1.);
    gl_FragColor=.25*(readLight(v+texel)+readLight(v-texel)+readLight(v+d)+readLight(v-d));
  }`

const diffuse=`
  uniform sampler2D image;
  uniform vec2 axis;
  varying vec2 v;
  void main(){
    vec2 a=axis*1.385, b=axis*3.231;
    gl_FragColor=.227*texture2D(image,v)
      +.3162*(texture2D(image,v-a)+texture2D(image,v+a))
      +.0703*(texture2D(image,v-b)+texture2D(image,v+b));
  }`

const compose=`
  varying vec2 v;
  uniform sampler2D image,soft,zMap;
  uniform vec3 focus,air;
  uniform vec4 grade;
  uniform vec2 clipRange,worldSize,origin;
  uniform vec3 tint,lift,shadeTint,lightTint,warm,haze,haloTint;
  uniform float focusDepth,time,drift;

  // Bands of light stay anchored in the world as the camera tracks the player.
  float shafts(vec2 p){
    float t=p.x+.57*p.y+.13*sin(time*.31+p.x*.22);
    float wide=.5+.5*sin(t*1.58+.52*sin(t*2.7));
    float fine=.5+.5*sin(5.1*t+1.2*sin(t*.87+time*.2));
    return (.33+.67*wide)*(.55*pow(wide,4.)+.33*pow(fine,6.)+.12*pow(.5+.5*sin(t*12.),8.));
  }

  // Slow banks of morning fog, anchored like the shafts.
  float fogBank(vec2 p){
    float a=.5+.5*sin(p.x*.55+time*.11+1.3*sin(p.y*.42-time*.06));
    float b=.5+.5*sin(p.y*.85-time*.05+1.1*sin(p.x*.37+time*.08));
    return .25+.75*a*b;
  }

  void main(){
    vec3 base=texture2D(image,v).rgb;
    vec4 blur=texture2D(soft,v);
    float depth=clipRange.x*clipRange.y/(clipRange.y-texture2D(zMap,v).r*(clipRange.y-clipRange.x));
    float z=depth-focusDepth;
    float distanceToFocus=abs(z)*(z<0.?2.35:1.);
    float coc=smoothstep(focus.x,focus.y,distanceToFocus)*focus.z;
    vec3 c=mix(base,blur.rgb,coc);
    float luma=dot(c,vec3(.26,.64,.1));
    float farMist=smoothstep(3.,15.,z);
    vec2 p=(v-vec2(.5,${footLine}))*worldSize*(depth/${distance.toFixed(1)})+origin;
    float beam=shafts(p)*air.x*pow(v.y,1.35);
    float sun=1.-smoothstep(.0,.85,length((v-vec2(.18,1.06))*vec2(.92,1.25)));
    // By day, cool shade and clear water under peach light. Keep the near plane crisp.
    float shade=1.-smoothstep(.15,.63,luma);
    float light=smoothstep(.36,.85,luma);
    c=c*tint+lift;
    c+=shade*shadeTint+light*lightTint;

    float gray=dot(c,vec3(.26,.64,.1));
    c=mix(vec3(gray),c,grade.y);
    c=(c-.43)*grade.x+.43;
    c=mix(c,haze,air.y*farMist);
    // The fog thins out around the traveler's feet.
    if(drift>0.)c=mix(c,haze,drift*fogBank(p)*mix(.3,1.,smoothstep(.8,6.,abs(z))));
    // Screen blend keeps bright flowers and water sparkles from clipping.
    vec3 glow=warm*(beam+sun*grade.w)+blur.a*grade.z*mix(warm,blur.rgb,.55);
    // Tint the halo around bright petals and glints, preserving their white cores.
    float halo=blur.a*(1.-smoothstep(.48,.96,luma));
    glow+=haloTint*halo;
    c+=max(vec3(0.),1.-c)*glow;
    float edge=smoothstep(.25,.72,length(v-vec2(.5,.51)));
    gl_FragColor=vec4(c*(1.-air.z*edge),1.);
  }`

export function meadowRenderer(renderer,scene,camera,uniforms){
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
  const small=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const temp=small.clone()
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),null)
  quad.frustumCulled=false
  const screen=new T.Camera()
  const pass=(fragmentShader,inputs)=>new T.ShaderMaterial({
    vertexShader,fragmentShader,depthTest:false,depthWrite:false,uniforms:inputs
  })
  const image={value:target.texture}
  const texel={value:new T.Vector2()}
  const down=pass(downsample,{image,texel})
  const horizontal=pass(diffuse,{image:{value:small.texture},axis:{value:new T.Vector2()}})
  const vertical=pass(diffuse,{image:{value:temp.texture},axis:{value:new T.Vector2()}})
  const output=pass(compose,{
    image,soft:{value:small.texture},zMap:{value:target.depthTexture},
    time:uniforms.time,focus:{value:new T.Vector3()},
    grade:{value:new T.Vector4()},air:{value:new T.Vector3()},drift:{value:0},
    ...Object.fromEntries(['tint','lift','shadeTint','lightTint','warm','haze','haloTint']
      .map(name=>[name,{value:new T.Vector3()}])),
    clipRange:{value:new T.Vector2(camera.near,camera.far)},
    worldSize:{value:new T.Vector2()},origin:{value:new T.Vector2()},focusDepth:{value:0}
  })
  const u=output.uniforms
  const sky=weather(uniforms,target.depthTexture)
  function draw(material,destination){
    quad.material=material
    renderer.setRenderTarget(destination)
    renderer.render(quad,screen)
  }
  return {
    show(look){
      uniforms.sun.value.fromArray(look.sun)
      uniforms.mistTint.value.fromArray(look.mist)
      uniforms.motes.value.fromArray(look.motes)
      for(const name of ['focus','grade','air','tint','lift','warm','haze'])u[name].value.fromArray(look[name])
      u.shadeTint.value.fromArray(look.shade)
      u.lightTint.value.fromArray(look.light)
      u.haloTint.value.fromArray(look.halo)
      u.drift.value=look.drift[0]
      sky.show(look)
    },
    resize(width,height){
      target.setSize(width,height)
      sky.resize(width,height)
      const w=Math.ceil(width/4),h=Math.ceil(height/4)
      small.setSize(w,h)
      temp.setSize(w,h)
      texel.value.set(1/width,1/height)
      u.worldSize.value.set(settings.viewHeight*camera.aspect,settings.viewHeight)
      const step=Math.max(.56,height/1030)
      horizontal.uniforms.axis.value.set(step/w,0)
      vertical.uniforms.axis.value.set(0,step/h)
    },
    render(focusDepth,groundY,center){
      u.focusDepth.value=focusDepth
      const angle=-camera.rotation.x
      u.origin.value.set(uniforms.player.value.x,
        center*Math.sin(angle)+groundY*Math.cos(angle))
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      draw(down,small)
      draw(horizontal,temp)
      draw(vertical,small)
      draw(output,null)
      sky.render(renderer,camera)
    }
  }
}
