// Which light and weather greet each visit. No rendering in here.
// sun = key strength, cast length in metres, cast opacity, contact strength.
// focus = sharp band, blur limit (metres), blur mix. grade = contrast, saturation, bloom, sun wash.
// air = shafts, distant haze, vignette. mist = colour of far scenery and its strength.
// tint and lift scale and offset every colour, shade and light only the darks and brights.
// motes = pollen, airborne petals, glints on the water, dew.
const day={ // 살구빛 오후
  sun:[1,2.25,.50,1.08],focus:[1.65,10,.62],grade:[1.085,.97,.46,.22],air:[.46,.25,.22],
  mist:[.83,.89,.76,.66],tint:[1.04,.96,.92],lift:[.028,.012,.02],
  shade:[.005,.015,.102],light:[.067,.009,.048],
  warm:[1,.705,.50],haze:[1,.785,.775],halo:[.26,.085,.14],
  motes:[1,1,1,0],drift:[0],fireflies:[0],rain:[0]
}
export const looks={
  dawn:{...day, // 아침 안개
    sun:[.7,3.1,.30,.8],focus:[1.65,9,.70],grade:[.95,.82,.34,.20],air:[.30,.50,.12],
    mist:[.84,.90,.90,.85],tint:[.90,.96,.98],lift:[.045,.055,.07],
    shade:[.01,.035,.10],light:[.05,.03,.02],
    warm:[1,.86,.66],haze:[.86,.91,.93],halo:[.12,.10,.10],
    motes:[.35,1,.8,1],drift:[.62]
  },
  day,
  dusk:{...day, // 노을
    sun:[1.1,4.2,.56,1],focus:[1.65,10,.62],grade:[1.10,1.02,.55,.42],air:[.62,.42,.32],
    mist:[.95,.68,.56,.72],tint:[1.0,.75,.75],lift:[.03,.0,.045],
    shade:[.05,.0,.16],light:[.11,.02,.0],
    warm:[1,.50,.26],haze:[1,.55,.46],halo:[.32,.06,.08],
    motes:[1,1,1.1,0]
  },
  night:{...day, // 밤
    sun:[.35,2,.34,.8],focus:[1.65,10,.55],grade:[1,.70,.18,.08],air:[.16,.32,.32],
    mist:[.55,.68,.80,.70],tint:[.27,.44,.70],lift:[.012,.026,.085],
    shade:[.0,.008,.05],light:[.03,.06,.10],
    warm:[.55,.72,1],haze:[.12,.19,.34],halo:[.03,.05,.09],
    motes:[0,.5,1.2,0],fireflies:[1]
  }
}
const phases=Object.keys(looks)

export function phaseAt(hour){
  return hour<5?'night':hour<9?'dawn':hour<17?'day':hour<20?'dusk':'night'
}

// Follow the clock, unless that is what the last visit already showed. Then
// take the phase that has waited longest. Never rain on two visits in a row.
// seen = phases of earlier visits, latest first.
export function nextVisit({seen=[],rain=true}={},hour,chance){
  const now=phaseAt(hour)
  const wait=phase=>seen.includes(phase)?seen.indexOf(phase):Infinity
  const phase=seen[0]!==now?now:
    phases.filter(o=>o!==now).reduce((best,o)=>wait(o)>wait(best)?o:best)
  return {seen:[phase,...seen.filter(o=>o!==phase)],rain:!rain && chance<.34}
}

// Clouds flatten the light of any phase and keep pollen and fireflies down.
export function lookFor(phase,rain){
  const look=looks[phase]
  if(!rain)return look
  const scale=(list,...by)=>list.map((v,i)=>v*by[i])
  const grey=(list,k)=>{
    const mean=(list[0]+list[1]+list[2])/3
    return list.map((v,i)=>i<3?v+(mean*[.93,1,1.07][i]-v)*k:v)
  }
  return {...look,
    sun:scale(look.sun,.4,1,.25,.75),grade:scale(look.grade,.94,.74,.55,.12),
    air:[0,Math.min(.6,look.air[1]*1.5),look.air[2]],
    mist:grey(look.mist,.7),tint:grey(scale(look.tint,.84,.84,.84),.42),
    lift:grey(look.lift,.35),light:scale(look.light,.3,.3,.3),
    warm:grey(look.warm,.6),haze:grey(scale(look.haze,.86,.86,.86),.6),
    halo:scale(look.halo,.3,.3,.3),motes:scale(look.motes,0,.4,.5,0),
    drift:[Math.max(.22,look.drift[0])],fireflies:[look.fireflies[0]*.3],rain:[1]}
}

// Remember visits in this browser. Words after '#' choose a scene for review:
// index.html#night-rain
export function skyKeeper(){
  const words=location.hash.slice(1).split('-')
  const chosen=words.find(o=>phases.includes(o))
  const key='meadow.visits'
  return ()=>{
    if(chosen||words.includes('rain'))return {phase:chosen||'day',rain:words.includes('rain')}
    let past
    try{past=JSON.parse(localStorage.getItem(key))}catch{}
    if(!Array.isArray(past?.seen))past={}
    const visit=nextVisit(past,new Date().getHours(),Math.random())
    try{localStorage.setItem(key,JSON.stringify(visit))}catch{}
    return {phase:visit.seen[0],rain:visit.rain}
  }
}
