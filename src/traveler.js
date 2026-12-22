import * as T from 'three'
import sheet from '../assets/traveler-wind.png'
import {height, shade} from './world.js'
import {frameSize, footMargin, travelerFrame} from './traveler-animation.js'
import {windColumn,travelerGLSL} from './traveler-wind.js'

export async function traveler(scene,uniforms){
  const image=await new T.TextureLoader().loadAsync(sheet)
  image.magFilter=image.minFilter=T.NearestFilter
  image.generateMipmaps=false
  const pose=new T.Vector3(0,1,1)
  uniforms.sheet={value:image}
  uniforms.pose={value:pose}
  const material=new T.ShaderMaterial({
    // Draw above scenery, but store the traveler's own depth for focus.
    transparent:true,depthFunc:T.AlwaysDepth,depthWrite:true,
    uniforms,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        vec4 foot=modelViewMatrix*vec4(0.,0.,0.,1.);
        foot.xy+=(uv-vec2(.5,${footMargin}./${frameSize}.))*2.;
        foot.z+=.085;
        gl_Position=projectionMatrix*foot;
      }`,
    fragmentShader:`
      varying vec2 v;
      ${travelerGLSL}
      uniform vec4 sun;
      void main(){
        vec2 pixel=floor(vec2(v.x,1.-v.y)*${frameSize}.)+.5;
        vec4 col=travelerPixel(pixel);
        if(col.a<.5)discard;
        vec3 c=col.rgb*vec3(pose.z,pose.z,.6+.4*pose.z);
        if(sun.x>0.){
          float rim=1.-travelerPixel(pixel-vec2(1.)).a;
          float lit=smoothstep(.81,1.,pose.z)*smoothstep(.1,.9,v.y);
          c+=sun.x*lit*(1.-c)*vec3(1.,.72,.27)*(.11+.46*rim);
          c*=1.-sun.x*.13*(1.-v.y);
        }
        gl_FragColor=vec4(c,1.);
      }`
  })
  const person=new T.Mesh(new T.PlaneGeometry(),material)
  person.renderOrder=5
  person.frustumCulled=false
  const shadow=new T.Mesh(new T.PlaneGeometry(1.34,.85),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{sun:uniforms.sun},
    vertexShader:`varying vec2 v;void main(){
      v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 v;uniform vec4 sun;void main(){
      gl_FragColor=vec4(.075,.055,.09,.68*sun.w*(1.-smoothstep(.18,.5,length(v-.5))));
    }`
  }))
  shadow.rotation.x=-Math.PI/2;shadow.renderOrder=1
  scene.add(person,shadow)
  let idleStart=0
  return (p,dist,moving)=>{
    const y=height(p.x,p.s)
    const now=uniforms.time.value
    if(moving)idleStart=now
    const frame=travelerFrame(dist,moving?null:(now-idleStart)*1000)
    pose.set(windColumn(frame),p.face,1-.19*shade(p.x,p.s))
    person.position.set(p.x,y+.018,-p.s)
    shadow.position.set(p.x+.045,y+.035,-p.s)
    shadow.rotation.z=Math.atan((height(p.x+.2,p.s)-height(p.x-.2,p.s))/.4)
  }
}
