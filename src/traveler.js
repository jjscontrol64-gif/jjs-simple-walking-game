import * as T from 'three'
import sheet from '../traveler_base_48.png'
import {height, shade, settings} from './world.js'

export async function traveler(scene,uniforms){
  const image=await new T.TextureLoader().loadAsync(sheet)
  image.magFilter=image.minFilter=T.NearestFilter
  image.generateMipmaps=false
  const pose=new T.Vector4(1,0,0,1)
  const material=new T.ShaderMaterial({
    // The player never goes indoors. Keep the small silhouette legible even
    // when scenery outside the playable boundary overlaps the camera.
    transparent:true,depthTest:false,depthWrite:false,
    uniforms:{...uniforms,sheet:{value:image},pose:{value:pose}},
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        vec4 foot=modelViewMatrix*vec4(0.,0.,0.,1.);
        foot.xy+=(uv-vec2(.5,3./48.))*2.;
        foot.z+=.085;
        gl_Position=projectionMatrix*foot;
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform vec4 pose;
      uniform sampler2D sheet;
      vec4 samplePixel(vec2 p){
        return texture2D(sheet,(vec2(48.*pose.x,48.)+vec2(p.x,-p.y))/vec2(192.,48.));
      }
      void main(){
        vec2 p=floor(vec2(v.x,1.-v.y)*48.)+.5;
        vec4 col;
        if(p.y<38.) {
          col=samplePixel(p);
        } else if(pose.x<2.){
          // Keep the supporting boot planted. Raise the other by up to two pixels.
          float side=p.x<24.?1.:-1.;
          p.y+=floor(max(0.,side*pose.y)*2.+.5);
          col=samplePixel(p);
        } else {
          float offset=floor(pose.z*4.+.5)*smoothstep(37.,42.,p.y);
          vec4 rear=samplePixel(p+vec2(offset,max(0.,-pose.y)*2.));
          vec4 front=samplePixel(p+vec2(-offset,max(0.,pose.y)*2.));
          col=front.a>.5?front:rear*vec4(.7,.7,.76,1.);
        }
        if(col.a<.5)discard;
        gl_FragColor=vec4(col.rgb*vec3(pose.w,pose.w,.6+.4*pose.w),1.);
      }`
  })
  const person=new T.Mesh(new T.PlaneGeometry(),material)
  person.renderOrder=5
  person.frustumCulled=false
  const shadow=new T.Mesh(new T.PlaneGeometry(1.34,.85),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){
      v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 v;void main(){
      gl_FragColor=vec4(.075,.055,.09,.68*(1.-smoothstep(.18,.5,length(v-.5))));
    }`
  }))
  shadow.rotation.x=-Math.PI/2;shadow.renderOrder=1
  scene.add(person,shadow)
  return (p,dist,moving)=>{
    const y=height(p.x,p.s)
    const phase=dist/settings.step*Math.PI
    const step=moving?Math.sin(phase):0
    pose.set(p.face,step,moving?Math.cos(phase):0,1-.19*shade(p.x,p.s))
    person.position.set(p.x,y+.018+Math.abs(step)*.041,-p.s)
    shadow.position.set(p.x+.045,y+.035,-p.s)
    shadow.rotation.z=Math.atan((height(p.x+.2,p.s)-height(p.x-.2,p.s))/.4)
  }
}
