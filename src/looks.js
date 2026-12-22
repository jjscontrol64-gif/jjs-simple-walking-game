import * as T from 'three'

// Shared by the terrain, vegetation and traveler. Light comes from upper left.
// sun = key strength, cast length in metres, cast opacity, contact strength.
// focus = sharp band, blur limit (metres), blur mix. grade = contrast, saturation, bloom, sun wash.
// air = shafts, distant haze, vignette.
export const looks=[
  {name:'원본',sun:[0,0,0,1]},
  {name:'자연광',sun:[.42,1.12,.29,1],focus:[2.7,11,.36],grade:[1.035,1.04,.12,.07],air:[.09,.12,.09]},
  {name:'시네마틱',sun:[1,2.25,.53,1.08],focus:[1.65,10,.62],grade:[1.14,.96,.26,.24],air:[.46,.19,.31]},
  {name:'동화풍',sun:[.52,1.30,.32,.92],focus:[1.9,10,.50],grade:[.94,.92,.48,.09],air:[.16,.24,.11]},
  {name:'디오라마',sun:[.76,1.0,.60,1.38],focus:[.85,7.6,.93],grade:[1.13,1.14,.16,.12],air:[.03,.08,.23]},
  {name:'살구빛 오후',sun:[1,2.25,.50,1.08],focus:[1.65,10,.62],grade:[1.085,.97,.46,.22],air:[.46,.25,.22]}
]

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
  uniform float focusDepth,time,style;

  // Bands of light stay anchored in the world as the camera tracks the player.
  float shafts(vec2 p){
    float t=p.x+.57*p.y+.13*sin(time*.31+p.x*.22);
    float wide=.5+.5*sin(t*1.58+.52*sin(t*2.7));
    float fine=.5+.5*sin(5.1*t+1.2*sin(t*.87+time*.2));
    return (.33+.67*wide)*(.55*pow(wide,4.)+.33*pow(fine,6.)+.12*pow(.5+.5*sin(t*12.),8.));
  }

  void main(){
    vec3 base=texture2D(image,v).rgb;
    vec4 blur=texture2D(soft,v);
    float z=mix(clipRange.x,clipRange.y,texture2D(zMap,v).r)-focusDepth;
    float distanceToFocus=abs(z)*(z<0.?2.35:1.);
    float coc=smoothstep(focus.x,focus.y,distanceToFocus)*focus.z;
    vec3 c=mix(base,blur.rgb,coc);
    float luma=dot(c,vec3(.26,.64,.1));
    float farMist=smoothstep(3.,15.,z);
    vec2 p=(v-vec2(.5,.267))*worldSize+origin;
    float beam=shafts(p)*air.x*pow(v.y,1.35);
    float sun=1.-smoothstep(.0,.85,length((v-vec2(.18,1.06))*vec2(.92,1.25)));
    vec3 warm=vec3(1.,.78,.39);
    vec3 haze=vec3(.80,.87,.72);

    if(style==2.){
      // Warm pools of late sun above cooler, ink-blue shade.
      float shadow=1.-smoothstep(.14,.64,luma);
      c=c*vec3(1.03,.94,.82)+vec3(.04,.015,0.)*luma;
      c+=shadow*vec3(-.04,.012,.12);
      haze=vec3(.66,.80,.85);
      warm=vec3(1.,.68,.26);
    }else if(style==3.){
      c=c*vec3(1.035,.97,1.)+vec3(.078,.032,.073);
      c+=vec3(.045,-.012,.03)*(1.-luma);
      warm=vec3(1.,.72,.58);
      haze=vec3(1.,.83,.78);
    }else if(style==4.){
      c*=vec3(1.03,1.02,.98);
      c.b+=.05*(1.-luma);
    }else if(style==5.){
      // Cool shade and clear water under peach light. Keep the near plane crisp.
      float shade=1.-smoothstep(.15,.63,luma);
      float light=smoothstep(.36,.85,luma);
      c=c*vec3(1.04,.96,.92)+vec3(.028,.012,.02);
      c+=shade*vec3(.005,.015,.102)+light*vec3(.067,.009,.048);
      warm=vec3(1.,.705,.50);
      haze=vec3(1.,.785,.775);
    }else{
      c*=vec3(.99,1.025,1.04);
      c+=vec3(.01,.015,.018);
    }

    float gray=dot(c,vec3(.26,.64,.1));
    c=mix(vec3(gray),c,grade.y);
    c=(c-.43)*grade.x+.43;
    c=mix(c,haze,air.y*farMist);
    // Screen blend keeps bright flowers and water sparkles from clipping.
    vec3 glow=warm*(beam+sun*grade.w)+blur.a*grade.z*mix(warm,blur.rgb,.55);
    if(style==5.){
      // Tint the halo around bright petals and glints, preserving their white cores.
      float halo=blur.a*(1.-smoothstep(.48,.96,luma));
      glow+=vec3(.26,.085,.14)*halo;
    }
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
    time:uniforms.time,style:{value:0},focus:{value:new T.Vector3()},
    grade:{value:new T.Vector4()},air:{value:new T.Vector3()},
    clipRange:{value:new T.Vector2(camera.near,camera.far)},
    worldSize:{value:new T.Vector2()},origin:{value:new T.Vector2()},focusDepth:{value:0}
  })
  const u=output.uniforms
  function draw(material,destination){
    quad.material=material
    renderer.setRenderTarget(destination)
    renderer.render(quad,screen)
  }
  return {
    select(index){
      const look=looks[index]
      uniforms.sun.value.fromArray(look.sun)
      u.style.value=index
      if(!index)return
      u.focus.value.fromArray(look.focus)
      u.grade.value.fromArray(look.grade)
      u.air.value.fromArray(look.air)
    },
    resize(width,height){
      target.setSize(width,height)
      const w=Math.ceil(width/4),h=Math.ceil(height/4)
      small.setSize(w,h)
      temp.setSize(w,h)
      texel.value.set(1/width,1/height)
      u.worldSize.value.set(camera.right-camera.left,camera.top-camera.bottom)
      const step=Math.max(.56,height/1030)
      horizontal.uniforms.axis.value.set(step/w,0)
      vertical.uniforms.axis.value.set(0,step/h)
    },
    render(focusDepth,groundY){
      if(!u.style.value){
        renderer.render(scene,camera)
        return
      }
      u.focusDepth.value=focusDepth
      const angle=-camera.rotation.x
      u.origin.value.set(uniforms.player.value.x,
        uniforms.player.value.y*Math.sin(angle)+groundY*Math.cos(angle))
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      draw(down,small)
      draw(horizontal,temp)
      draw(vertical,small)
      draw(output,null)
    }
  }
}
