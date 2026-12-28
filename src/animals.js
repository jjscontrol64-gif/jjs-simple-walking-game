import {bank,bounds,clamp,mix,random,riverDistance,west} from './world.js'
import {windAt} from './wind.js'
import {frames} from './animal-art.js'

// Metres, seconds and metres per second. Tune the animals' manners here.
// A phone in portrait shows only 3.3 m to each side of the traveler, so every
// reaction has to begin inside that.
export const manners={
  butterfly:{notice:1.5,near:2,circle:[4,7],outing:[9,26],range:3,speed:2.5},
  bird:{notice:2.5,room:6,away:[14,26],landing:3.4,ceiling:15},
  rabbit:{appear:6.5,shy:3.3,alert:3.9,flee:2.5,speed:5,rest:9,reach:9}
}

// Beside the first walk, around the flower meadow, and along the brook.
const butterflyHomes=[[-1.5,-4.9],[2.3,-3.6],[2.7,-3],[-2.4,-1.9],[-3.2,.8],[-4.6,3],[-5.6,4.4],
  [-6.4,2.6],[-7.4,5.4],[2.2,6.4],[2.7,7],[3.9,-2.3],[-8.6,9],[-13.4,-3.6]]
const groundFlock=[[-3.2,1.9],[-2.75,2.3],[-3.55,2.65]]
const rabbitHomes=[[-2.1,-2.9],[1.95,10.44],[-7.55,-.56],[-9.91,8.08]]

const apart=(a,b)=>Math.hypot(a.x-b.x,a.s-b.s)
function nearest(list,x,s){
  return list.reduce((best,o)=>Math.hypot(o.x-x,o.s-s)<Math.hypot(best.x-x,best.s-s)?o:best)
}
// Distance from a point to the segment a-b.
function clearance(o,a,b){
  const dx=b.x-a.x,ds=b.s-a.s
  const t=clamp(((o.x-a.x)*dx+(o.s-a.s)*ds)/(dx*dx+ds*ds||1))
  return Math.hypot(a.x+dx*t-o.x,a.s+ds*t-o.s)
}

// Where the bloom is drawn right now. Mirrors the sway in garden.js, so that
// a resting butterfly rides its flower when the wind passes.
export function bloom(flower,time){
  const {x,s,h,sway}=flower
  const g=windAt(x,s,time-(sway>1?.12:.04))
  const flutter=Math.sin(time*5.8+x*3+s*1.7)
  const lean=sway*(.07*Math.sin(time*2+x*2+s*3)-(.54+.09*flutter)*g)
  return {x:x+.62*h*lean,s:s-.03,lift:h*.78*(1-.18*Math.abs(lean))}
}

// Bushes a rabbit can use, a clear place to sit beside each, and the straight
// runs between them that avoid the water, trunks and boulders.
export function burrows({plants,obstacles}){
  const rabbit=manners.rabbit
  const open=(a,b,end)=>{
    for(let i=0;i<=20;i++){
      const x=mix(a.x,b.x,i/20),s=mix(a.s,b.s,i/20)
      if(riverDistance(x,s)<.5)return false
    }
    // Small stones may sit inside the bush that ends the run.
    return obstacles.every(o=>clearance(o,a,b)>=o.radius || (end && apart(o,end)<.75))
  }
  const nodes=[]
  for(const o of plants){
    if((o.id!==3 && o.id!==4) || o.h<.8 || o.s<bounds.south+.4 || o.s>bounds.north-.4 ||
      o.x<west(o.s)+2 || o.x>bank(o.s)-.6)continue
    const hide={x:o.x,s:o.s+.12}
    const grass=plants.filter(p=>Math.abs(p.x-o.x)<2 && Math.abs(p.s-o.s)<1.5)
    let seat,least=Infinity
    for(const side of [-1,1])for(const reach of [1.15,1.4])for(const ds of [.1,-.25,.35]){
      const spot={x:o.x+side*reach,s:o.s+ds}
      if(!open(hide,spot,hide))continue
      // Choose the side with the least grass between the rabbit and the camera.
      let cover=0
      for(const p of grass){
        if(Math.abs(p.x-spot.x)<.42 && p.s<spot.s && p.s>spot.s-.7)cover+=p.h*p.h
      }
      if(cover<least){least=cover;seat=spot}
    }
    if(seat)nodes.push({hide,seat,runs:[]})
  }
  for(const from of nodes)for(const to of nodes){
    const length=apart(from.seat,to.hide)
    // Side views read best on runs that are not straight up or down the screen.
    if(from!==to && length>2.5 && length<rabbit.reach &&
      Math.abs(to.hide.x-from.seat.x)>.45*Math.abs(to.hide.s-from.seat.s) &&
      open(from.seat,to.hide,to.hide))from.runs.push(to)
  }
  return nodes
}

function butterflies({flowers},rand){
  const rule=manners.butterfly,taken=new Set()
  const between=([a,b])=>a+(b-a)*rand()
  return butterflyHomes.map(([hx,hs],i)=>{
    const patch=flowers.filter(o=>o.h>.27 && Math.hypot(o.x-hx,o.s-hs)<rule.range)
    let flower=nearest(patch.filter(o=>!taken.has(o)),hx,hs)
    taken.add(flower)
    const kind='butterfly'+i%3+'.'
    const actor={kind:kind.slice(0,-1),...bloom(flower,0),flip:1,frame:0,shadow:.5,shown:true,state:'rest'}
    const phase=rand()*10,turn=rand()<.5?-1:1
    let vx=0,vs=0,vl=0,angle=0,until=between(rule.outing)*rand(),radius=1.2,delay=0
    function leave(){
      taken.delete(flower)
      flower=null
    }
    function choose(p){
      const free=patch.filter(o=>!taken.has(o) && apart(o,p)>rule.near && apart(o,actor)>.6)
      if(!free.length)return false
      flower=free[Math.floor(rand()*free.length)]
      taken.add(flower)
      return true
    }
    function circle(p,time){
      actor.state='circle'
      until=time+between(rule.circle)
      angle=Math.atan2(actor.s-p.s,actor.x-p.x)
      radius=.95+rand()*.55
      vl=1.3
    }
    actor.update=(p,dt,time)=>{
      const near=apart(actor,p)
      if(actor.state==='rest'){
        Object.assign(actor,bloom(flower,time))
        const beat=(time*.55+phase)%3
        actor.frame=frames[kind+(beat<1.5?'shut':beat<1.7||beat>2.6?'half':'open')]
        if(near<rule.notice){
          delay+=dt
          if(delay>phase*.03){leave();circle(p,time)}
        }else{
          delay=0
          if(time>until){
            const last=flower
            if(choose(p)){taken.delete(last);actor.state='settle'}
            else until=time+4
          }
        }
        if(actor.state==='rest')return
      }
      let goal
      if(actor.state==='circle'){
        angle+=turn*dt*1.75
        goal={x:p.x+Math.cos(angle)*radius,s:p.s+Math.sin(angle)*radius*.8,
          lift:1.15+.4*Math.sin(time*1.3+phase)}
        if(time>until && !choose(p))until=time+1.5
        else if(time>until)actor.state='settle'
      }else{
        // Never land under the traveler's boots.
        if(apart(flower,p)<rule.notice){leave();if(!choose(p))circle(p,time)}
        if(flower){
          goal=bloom(flower,time)
          const left=apart(actor,goal)
          if(left<.05 && Math.abs(actor.lift-goal.lift)<.05){
            actor.state='rest'
            until=time+between(rule.outing)
            vx=vs=vl=0
            return
          }
          goal.lift+=Math.min(.75,left*.6)
        }else goal={x:actor.x,s:actor.s,lift:1.2}
      }
      const dx=goal.x-actor.x,ds=goal.s-actor.s,far=Math.hypot(dx,ds)
      const flit=Math.min(1,far*1.4),speed=Math.min(rule.speed,.12+far*2.6)/(far||1)
      const ease=1-Math.exp(-dt*5)
      vx+=(dx*speed+flit*.7*Math.sin(time*7+phase)-vx)*ease
      vs+=(ds*speed+flit*.4*Math.cos(time*5+phase)-vs)*ease
      vl+=((goal.lift-actor.lift)*3+flit*1.5*Math.sin(time*11+phase)-vl)*ease
      actor.x+=vx*dt;actor.s+=vs*dt
      actor.lift=Math.max(.12,actor.lift+vl*dt)
      actor.frame=frames[kind+['open','half','shut','half'][Math.floor(time*17+phase)%4]]
    }
    return actor
  })
}

function birds({oak,rigid},rand){
  const rule=manners.bird
  const perches=[]
  const sign=rigid.find(o=>o.id===25),tree=oak.find(o=>o.id===0)
  const add=(kind,group,x,s,lift)=>perches.push({kind,group,x,s,lift,ground:!lift})
  add('bluebird.',0,sign.x+.02,sign.s-.03,sign.h*.93)
  // Offsets into the 128-pixel oak picture, just in front of its leaves.
  const pixel=tree.h/128
  add('bluebird.',1,tree.x-25*pixel*tree.flip,tree.s-.05,57*pixel)
  add('tit.',1,tree.x+34*pixel*tree.flip,tree.s-.05,59*pixel)
  for(const [x,s] of groundFlock)add('tit.',2,x,s,0)
  const boulder=nearest(rigid.filter(o=>o.id!==25 && o.h>.65),4.5,2.5)
  add('bluebird.',3,boulder.x,boulder.s-.03,boulder.h*.88)

  const flock=perches.map(perch=>{
    const {kind,group}=perch
    const actor={kind:kind.slice(0,-1),x:perch.x,s:perch.s,lift:perch.lift,flip:rand()<.5?-1:1,frame:0,
      shadow:perch.ground?1:0,shown:true,state:'perch',group}
    const phase=rand()*9,hurry=.04+rand()*.34
    let timer=0,back=0,vx=0,vs=0,from
    const flap=(time,rate)=>frames[kind+['up','mid','down','mid'][Math.floor(time*rate+phase)%4]]
    function takeOff(p){
      actor.state='fly'
      timer=0
      const dx=actor.x-p.x,ds=actor.s-p.s,d=Math.hypot(dx,ds)||1
      const side=Math.sign(dx)||1
      vx=side*Math.max(.55,Math.abs(dx/d))*2.5
      vs=ds/d*1.5
      actor.flip=side
    }
    actor.startle=()=>{if(actor.state==='perch'){actor.state='startled';timer=0}}
    actor.update=(p,dt,time)=>{
      const near=Math.hypot(perch.x-p.x,perch.s-p.s)
      timer+=dt
      if(actor.state==='perch'){
        if(near<rule.notice){for(const o of flock)if(o.group===group)o.startle()}
        const beat=(time*.7+phase)%6
        const peck=perch.ground?(beat<2.4 && time*3.2%1<.5):beat<.35
        actor.frame=frames[kind+(peck?'peck':beat>4?'look':'perch')]
        if(actor.state==='perch')return
      }
      if(actor.state==='startled'){
        actor.frame=frames[kind+'look']
        if(timer>hurry)takeOff(p)
      }else if(actor.state==='fly'){
        const ease=Math.min(1,timer/.5)
        actor.x+=vx*ease*dt;actor.s+=vs*ease*dt
        actor.lift+=(1.5+2.6*Math.min(1,timer/.9))*dt
        actor.frame=flap(time,timer<.7?26:18)
        if(actor.lift>rule.ceiling){
          actor.state='away';actor.shown=false
          back=rule.away[0]+rand()*(rule.away[1]-rule.away[0])
          timer=0
        }
      }else if(actor.state==='away'){
        // Come home only once there is room, and glide in from above the view.
        if(timer>back && near>rule.room){
          const side=rand()<.5?-1:1
          from={x:perch.x-side*8,s:perch.s+1.5,lift:rule.ceiling}
          actor.flip=side;actor.state='land';actor.shown=true
          timer=0
        }
      }
      if(actor.state==='land'){
        if(near<rule.notice+.5){takeOff(p);return}
        const t=clamp(timer/rule.landing),e=1-(1-t)*(1-t)
        actor.x=mix(from.x,perch.x,e);actor.s=mix(from.s,perch.s,e)
        actor.lift=mix(from.lift,perch.lift,e)
        actor.frame=t>.45 && t<.8?frames[kind+'mid']:flap(time,18)
        if(t===1){
          actor.state='perch'
          actor.x=perch.x;actor.s=perch.s;actor.lift=perch.lift
        }
      }
    }
    return actor
  })
  return flock
}

function rabbits(garden,rand){
  const rule=manners.rabbit,nodes=burrows(garden)
  const colony=rabbitHomes.map(([x,s])=>{
    let node=nodes.reduce((best,o)=>
      Math.hypot(o.hide.x-x,o.hide.s-s)<Math.hypot(best.hide.x-x,best.hide.s-s)?o:best)
    const actor={kind:'rabbit',...node.hide,lift:0,flip:1,frame:0,shadow:1.25,shown:false,state:'hidden'}
    const phase=rand()*8
    let ready=0,goal,pace=0,travel=0
    actor.bush=()=>node
    function run(to,time){
      actor.state='flee'
      goal=to.hide
      node=to
      pace=1.8
      travel=0
    }
    function escape(p,time){
      const ax=actor.x-p.x,as=actor.s-p.s,d=Math.hypot(ax,as)||1
      let best=node,score=-Infinity
      for(const to of node.runs){
        if(colony.some(o=>o!==actor && o.bush()===to))continue
        const dx=to.hide.x-actor.x,ds=to.hide.s-actor.s,length=Math.hypot(dx,ds)
        const away=(dx*ax+ds*as)/(length*d)
        // Run away from the traveler, never across her feet.
        if(away<.1 || apart(to.hide,p)<rule.flee)continue
        const value=away+rand()*.35
        if(value>score){score=value;best=to}
      }
      run(best,time)
    }
    // Hop along the straight run. Each arc covers most of a metre at speed.
    function hop(dt,speed){
      const dx=goal.x-actor.x,ds=goal.s-actor.s,left=Math.hypot(dx,ds)
      const step=Math.min(left,speed*dt)
      if(left){actor.x+=dx/left*step;actor.s+=ds/left*step}
      if(Math.abs(dx)>.02)actor.flip=Math.sign(dx)
      const stride=speed>2.5?.95:.42
      travel+=step
      const beat=travel/stride%1
      actor.lift=Math.sin(beat*Math.PI)*(speed>2.5?.24:.1)
      actor.frame=frames['rabbit.'+(beat>.12 && beat<.62?'stretch':'gather')]
      if(left-step>.001)return false
      actor.lift=0
      return true
    }
    actor.update=(p,dt,time)=>{
      if(actor.state==='hidden'){
        const d=apart(node.seat,p)
        if(time>ready && d>rule.shy && d<rule.appear && apart(node.hide,p)>rule.shy){
          actor.state='emerge';actor.shown=true
          goal=node.seat;travel=0
        }
        return
      }
      const near=apart(actor,p)
      if(actor.state==='emerge'){
        // Startled halfway out: turn back to the same bush.
        if(near<rule.flee)run(node,time)
        else if(hop(dt,1.35)){actor.state='sit';actor.flip=Math.sign(p.x-actor.x)||1}
        return
      }
      if(actor.state==='sit'){
        if(near<rule.flee){escape(p,time);return}
        if(near<rule.alert){
          actor.flip=Math.sign(p.x-actor.x)||1
          actor.frame=frames['rabbit.alert']
          return
        }
        const beat=(time*.8+phase)%8
        actor.frame=frames['rabbit.'+(beat<3.4 && time*2.4%1<.7?'nibble':
          beat>5 && beat<5.16 || beat>5.35 && beat<5.5?'twitch':'sit')]
        return
      }
      pace=Math.min(rule.speed,pace+dt*11)
      if(hop(dt,pace)){
        actor.state='hidden';actor.shown=false
        ready=time+rule.rest
      }
    }
    return actor
  })
  return colony
}

// Where everyone is and which picture they show. No rendering in here.
export function meadowLife(garden,seed=481){
  const rand=random(seed)
  const life={butterflies:butterflies(garden,rand),birds:birds(garden,rand),rabbits:rabbits(garden,rand)}
  const actors=[...life.butterflies,...life.birds,...life.rabbits]
  return {...life,actors,
    // Butterflies and birds sleep out of sight at night. Butterflies also avoid rain.
    settle(phase,rain){
      for(const actor of life.birds)actor.asleep=phase==='night'
      for(const actor of life.butterflies)actor.asleep=rain||phase==='night'
    },
    update(p,dt,time){
      for(const actor of actors)if(!actor.asleep)actor.update(p,dt,time)
    }}
}
