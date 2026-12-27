import * as T from 'three'
import {makeAtlas} from './art.js'
import {mist} from './terrain.js'
import {windGLSL} from './wind.js'
import {bank,streamWidth,riverDistance,pathDistance,height,random,clamp,shade,tree,west,bounds} from './world.js'

// Use the very same seeded placements for drawing, navigation and route tests.
export function placeGarden(){
  const rand=random(73),plants=[],shadows=[],oak=[],rigid=[],obstacles=[tree]
  function add(id,x,s,size,sway=0,tint=1,dy=0,group=plants){
    group.push({id,x,s,y:height(x,s)+dy,h:size,sway,
      tint:tint*(1-.33*shade(x,s)),flip:id!==25 && rand()<.5?-1:1})
  }
  function shadow(x,s,w){
    add(24,x,s,w*.375,0,1,.03,shadows)
  }
  function bush(x,s,size) {
    add(rand()<.45?3:4,x,s,size,.065)
    shadow(x,s,size*1.9)
  }
  function stone(x,s,size){
    add(6+Math.floor(rand()*4),x,s,size,0,.91+rand()*.14,.015,rigid)
    // The footprint includes clearance for the traveler's boots.
    if(size>=.42 && x<bank(s) && s>=bounds.south-1 && s<=bounds.north+1)
      obstacles.push({x,s,radius:size*.53+.17})
    if(size>.3)shadow(x,s,size*1.7)
  }
  // Uneven patches leave gaps in the grass, including in the flower meadow.
  for(let i=0;i<21800;i++){
    const x=rand()*47-25,s=rand()*37-14
    const path=pathDistance(x,s)
    if(path<.72 || riverDistance(x,s)<.49)continue
    const growth=.5+.27*Math.sin(x*2.5+s)*Math.cos(s*2.1)+.23*Math.cos(x*4.4-s*1.6)
    const size=(.11+.34*rand())*(.5+growth)*clamp(path,.6,1.1)
    if(rand()<.2+growth)add(10+Math.floor(rand()*8),x,s,size,1,.87+rand()*.21)
    if(rand()<.035 && path>1.0)add(18+Math.floor(rand()*6),x,s,.2+rand()*.31,1)
  }
  for(const [cx,cs,r,num] of [[-6,4,3.1,215],[-3,1,1.6,54],[-3.8,-2.5,1.6,58],
    [-9,9,2.5,130],[2.4,6.6,1.2,42],[4,-2.4,1.5,72],[-14,-4,3.5,220],[7,14,3,135]]){
    for(let i=0;i<num;i++){
      const a=6.28*rand(),d=Math.sqrt(rand())*r,x=cx+Math.sin(a)*d,s=cs+Math.cos(a)*d
      if(pathDistance(x,s)<.95||riverDistance(x,s)<.54)continue
      add(18+Math.floor(rand()*(rand()<.75?3:6)),x,s,.23+rand()*.4,1.1)
    }
  }
  for(let s=-18;s<31;s+=.23+rand()*.36){
    for(const side of [-1,1]){
      const x=bank(s)+(side===1?streamWidth(s):0)+side*(.18+rand()*.28)
      stone(x,s,.21+rand()**2*.69)
      if(rand()<.54)add(14,x+side*.22,s,.48+rand()*.51,1)
      if(side===1 && rand()<.21)bush(x+.58,s,.77+rand()*.85)
    }
  }
  for(let i=0;i<340;i++){
    const x=-21+rand()*36,s=-12+rand()*32
    if(riverDistance(x,s)<.8 || pathDistance(x,s)<1.2)continue
    stone(x,s,.08+rand()**3*.28)
  }
  for(const [x,s] of [[-8.3,6.4],[-7,-1],[2.5,10],[-1,8.6],[-9,14],[3.7,-1.3],[-5,-4.3],[-15,6]]){
    for(let j=0;j<4;j++)stone(x+rand()*1.6-.8,s+rand(),.28+rand()*.63)
    bush(x-.55,s+.44,1.06)
  }
  add(0,tree.x,tree.s,4.66,.032,1.46,-.05,oak)
  shadow(0,9,2.55)
  for(const [x,s,n] of [[-10,9,7],[-6.8,15,6],[6.3,15,7],[-12,-4,5],[-18,4,7],[-14,17,8]]){
    for(let i=0;i<n;i++){
      const xx=x+rand()*4-2,ss=s+rand()*3-1.5
      if(riverDistance(xx,ss)<1)continue
      add(26+Math.floor(rand()*3),xx,ss,2.6+rand()*3,.028,.86+rand()*.15,-.04,oak)
      obstacles.push({x:xx,s:ss,radius:.36})
      shadow(xx+.24,ss,3.3)
      bush(xx-.45,ss,.81)
    }
  }
  oak.sort((a,b)=>b.s-a.s)
  const sign={x:-1.64,s:.06,radius:.39}
  obstacles.push(sign)
  add(25,sign.x,sign.s,1.18,0,1,0,rigid);shadow(sign.x,sign.s,.84)
  // Scenery extends beyond all playable edges, so portrait and landscape share a map.
  for(let s=-24;s<42;s+=.82) {
    bush(west(s)-.83,s,1.2+rand())
    stone(west(s)-.25,s,.54+rand()*.68)
  }
  for(let x=-30;x<24;x+=.79){
    bush(x,bounds.north+.4+rand(),1.25+rand())
    bush(x,bounds.south-1.45-rand(),1.25+rand())
    stone(x,bounds.south-.48,.41+rand()*.68)
  }
  for(let i=0;i<780;i++){
    const x=rand()*70-36,s=rand()*60-21
    if(x>west(s)-1.4&&x<bank(s)+streamWidth(s)+1.9&&s>-15&&s<20)continue
    if(riverDistance(x,s)<1)continue
    const beyondRiver=x>bank(s)+streamWidth(s)
    const xx=beyondRiver?x+2.7:x
    const ss=s<-14?s-5:s
    add(rand()<.08?2:rand()<.55?0:1,xx,ss,2.8+rand()*3.2,.035,.79+rand()*.24)
  }
  for(let i=0;i<120;i++){
    const s=-10+rand()*29
    bush(bank(s)+streamWidth(s)+1.7+rand()*3,s,.8+rand()*.76)
  }
  // Low cover beside the first walk and in the central meadow, for the rabbits.
  // Added last so the seeded scenery above keeps its place.
  for(const [x,s] of [[-2.1,-2.9],[1.9,-1.9],[-1.2,4.4]])bush(x,s,1)
  const flowers=plants.filter(o=>o.id>=18 && o.id<=23)
  return {plants,flowers,shadows,oak,rigid,obstacles}
}

export function garden(scene,uniforms){
  const {canvas,cells}=makeAtlas(),atlas=new T.CanvasTexture(canvas)
  atlas.flipY=false
  atlas.magFilter=atlas.minFilter=T.NearestFilter
  atlas.generateMipmaps=false
  const placement=placeGarden(),{plants,shadows,oak,rigid}=placement
  uniforms.trail={value:new T.Vector2()}
  function batch(list,layer){
    const meshGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
    meshGeo.instanceCount=list.length
    function attr(name,size,fn){
      meshGeo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(list.flatMap(fn)),size))
    }
    attr('root',3,o=>[o.x,o.y,-o.s])
    attr('picture',4,o=>cells[o.id])
    attr('props',4,o=>[o.h*cells[o.id][2]/cells[o.id][3]*o.flip,o.h,o.sway,o.tint])
    const mat=new T.ShaderMaterial({
      uniforms:{...uniforms,atlas:{value:atlas}},
      transparent:layer!==0,depthWrite:layer!==1,
      side:T.DoubleSide,forceSinglePass:true,
      defines:{LAYER:layer},
      vertexShader:windGLSL+`
      uniform vec2 player,trail;
      attribute vec3 root;
      attribute vec4 picture,props;
      varying vec2 tex;
      varying float key;
      varying float tint,depth,opacity;
      void main(){
        vec2 p=root.xz*vec2(1.,-1.);
        vec4 pt=modelViewMatrix*vec4(root,1.);
        #if LAYER == 2
          float g=gust(p,.32);
        #else
          float g=gust(p,props.z<.1?.20:(props.z>1.?.12:.04));
        #endif
        float flutter=sin(time*5.8+p.x*3.+p.y*1.7);
        float sway=props.z*(.07*sin(time*2.+p.x*2.+p.y*3.)-(.54+.09*flutter)*g);
        pt.x+=position.x*props.x+uv.y*uv.y*props.y*sway;
        opacity=1.;
        #if LAYER == 1
          pt.y+=position.y*props.y*.69;
          pt.z+=position.y*props.y*.9+.02;
        #else
          float shrink=1.;
          #if LAYER == 0
            // The tips part around the boots, then spring back after they pass.
            vec2 delta=p-player;
            float press=1.-smoothstep(.18,.78,length(delta));
            if(props.z>.1){
              vec2 behind=p-trail;
              float wake=.85*(1.-smoothstep(.12,.72,length(behind)));
              float bend=max(press,wake)*(props.z>1.?.58:1.);
              vec2 away=mix(delta,behind,.4);
              vec2 tip=away*inversesqrt(.025+dot(away,away));
              pt.xy+=vec2(tip.x,.48*tip.y)*bend*uv.y*uv.y*props.y*.78;
              shrink-=bend*.62;
            }else shrink-=press*.14;
          #endif
          pt.y+=props.y*uv.y*(1.-.18*abs(sway))*shrink;
          // Tilt the flower head with its stem instead of shearing the petals.
          if(props.z>1.)pt.y-=position.x*props.x*sway*.7;
          #if LAYER == 2
            opacity=1.-.82*smoothstep(.0,.5,player.y-p.y)*(1.-smoothstep(1.5,2.8,abs(player.x-p.x)))
              *(1.-smoothstep(7.,10.,player.y-p.y));
          #endif
        #endif
        depth=-pt.z;
        key=uv.y*.82-position.x*sign(props.x)*.5;
        tint=props.w+g*.095*props.z;
        tex=picture.xy+vec2(uv.x,1.-uv.y)*picture.zw;
        gl_Position=projectionMatrix*pt;
      }`,
      fragmentShader:mist+`
      uniform sampler2D atlas;
      uniform vec4 sun;
      varying float key;
      varying vec2 tex;
      varying float tint,depth,opacity;
      void main(){
        vec4 c=texture2D(atlas,tex);
        if(c.a<.04)discard;
        vec3 rgb=c.rgb*vec3(tint,tint,.45+.55*tint);
        #if LAYER != 1
          float top=smoothstep(.18,.83,key);
          rgb*=1.+sun.x*mix(vec3(-.20,-.14,-.04),vec3(.22,.14,.04),top);
        #endif
        gl_FragColor=vec4(mist(rgb,depth),c.a*opacity);
      }`
    })
    const obj=new T.Mesh(meshGeo,mat)
    // Only the DOF pass needs canopy depth. Preserve original particle visibility.
    if(layer===2)obj.onBeforeRender=()=>{mat.depthWrite=uniforms.sun.value.x>0}
    // Draw hard props after the traveler, testing against the depth at her feet.
    obj.frustumCulled=false;obj.renderOrder=layer===3?6:layer
    scene.add(obj)
  }
  batch(plants,0);batch(shadows,1);batch(oak,2);batch(rigid,3)
  return placement
}
