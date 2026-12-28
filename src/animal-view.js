import * as T from 'three'
import {height,shade} from './world.js'
import {mist} from './terrain.js'
import {cell,atlasRows,paintAnimals} from './animal-art.js'

// One small instanced batch for every animal, and one for their shadows.
export function animalView(scene,uniforms,actors){
  const canvas=document.createElement('canvas')
  canvas.width=cell.width*cell.columns
  canvas.height=cell.height*atlasRows
  const g=canvas.getContext('2d')
  paintAnimals((x,y,colour)=>{g.fillStyle=colour;g.fillRect(x,y,1,1)})
  const atlas=new T.CanvasTexture(canvas)
  atlas.flipY=false
  atlas.magFilter=atlas.minFilter=T.NearestFilter
  atlas.generateMipmaps=false

  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  geo.instanceCount=actors.length
  function attribute(name){
    const data=new T.InstancedBufferAttribute(new Float32Array(actors.length*4),4)
    data.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,data)
    return data
  }
  const root=attribute('root'),picture=attribute('picture')
  function mesh(order,layer,vertexShader,fragmentShader){
    const obj=new T.Mesh(geo,new T.ShaderMaterial({
      uniforms:{...uniforms,animals:{value:atlas}},defines:{LAYER:layer},
      transparent:true,depthWrite:layer>0,side:T.DoubleSide,forceSinglePass:true,
      vertexShader,fragmentShader
    }))
    obj.frustumCulled=false
    obj.renderOrder=order
    scene.add(obj)
  }

  // root = ground position and height above it. picture = frame, facing, light, shadow.
  const inputs='attribute vec4 root,picture;\n'
  const body=[inputs+`
    uniform vec2 player;
    varying vec2 v;
    varying float frame,light,depth;
    void main(){
      v=uv;frame=picture.x;light=picture.z;
      vec4 pt=modelViewMatrix*vec4(root.xyz,1.);
      pt.x+=position.x*${(cell.width*cell.metres).toFixed(4)}*picture.y;
      pt.y+=root.w+uv.y*${(cell.height*cell.metres).toFixed(4)};
      depth=-pt.z;
      gl_Position=projectionMatrix*pt;
      // The traveler paints over everything drawn before her, and the oak fades
      // over what stands behind it. Draw each animal on the correct side of both.
      bool behind=-root.z>player.y;
      if(picture.y==0. || behind!=(LAYER==1))gl_Position=vec4(2.,2.,2.,1.);
    }`,mist+`
    uniform sampler2D animals;
    uniform vec4 sun;
    varying vec2 v;
    varying float frame,light,depth;
    void main(){
      vec2 size=vec2(${cell.width}.,${cell.height}.);
      vec2 pixel=clamp(floor(vec2(v.x,1.-v.y)*size),vec2(0.),size-1.)+.5;
      float id=floor(frame+.5);
      vec2 place=vec2(mod(id,${cell.columns}.),floor(id/${cell.columns}.));
      vec4 c=texture2D(animals,(place*size+pixel)/(size*vec2(${cell.columns}.,${atlasRows}.)));
      if(c.a<.5)discard;
      vec3 rgb=c.rgb*vec3(light,light,.6+.4*light);
      rgb*=1.+sun.x*mix(-.10,.10,v.y*1.6);
      gl_FragColor=vec4(mist(rgb,depth),1.);
    }`]
  mesh(1.5,1,...body)
  mesh(5.5,2,...body)
  mesh(1,0,inputs+`
    varying vec2 v;
    varying float strength;
    void main(){
      v=uv;
      strength=clamp(picture.w,0.,1.)*clamp(1.-root.w/1.8,0.,1.);
      vec3 p=root.xyz+vec3(position.x*.68*picture.w+.03,.02,-position.y*.40*picture.w);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      if(picture.y==0. || strength==0.)gl_Position=vec4(2.,2.,2.,1.);
    }`,`
    uniform vec4 sun;
    varying vec2 v;
    varying float strength;
    void main(){
      gl_FragColor=vec4(.075,.055,.09,.5*sun.w*strength*(1.-smoothstep(.16,.5,length(v-.5))));
    }`)

  return ()=>{
    actors.forEach((a,i)=>{
      root.setXYZW(i,a.x,height(a.x,a.s)+.015,-a.s,a.lift)
      picture.setXYZW(i,a.frame,a.shown&&!a.asleep?a.flip:0,1-.24*shade(a.x,a.s),a.shadow)
    })
    root.needsUpdate=picture.needsUpdate=true
  }
}
