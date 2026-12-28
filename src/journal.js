// What the walk journal can hold and when each page is earned. No rendering in here.
// A hint only says where to look. How to get close is left to the player.
export const entries=[
  {id:'butterfly0',name:'노랑나비',hint:'꽃 위에서 날개를 쉬고 있어요. 밤이나 비 오는 날에는 보이지 않아요.',
    note:'꽃에서 날아올라 한참 동안 곁을 맴돌았어요.'},
  {id:'butterfly1',name:'파랑나비',hint:'꽃 위에서 날개를 쉬고 있어요. 밤이나 비 오는 날에는 보이지 않아요.',
    note:'개울을 닮은 파란 날개로 루네 곁을 빙글빙글 돌았어요.'},
  {id:'butterfly2',name:'흰나비',hint:'꽃 위에서 날개를 쉬고 있어요. 밤이나 비 오는 날에는 보이지 않아요.',
    note:'하얀 꽃잎인 줄 알았는데 팔랑 날아올랐어요.'},
  {id:'bluebird',name:'파랑새',hint:'갈림길의 푯말처럼 조금 높은 곳을 좋아해요. 밤에는 잠들어요.',
    note:'높은 곳에 앉아 둘레를 살펴요. 가까이 가면 푸드덕 날아가요.'},
  {id:'tit',name:'오목눈이',hint:'갈림길 왼쪽 흙길에서 모이를 쪼아요. 밤에는 잠들어요.',
    note:'작고 동그란 새예요. 한 마리가 날면 모두 따라 날아가요.'},
  {id:'rabbit',name:'토끼',hint:'덤불 곁에 가만히 나와 앉아요. 밤에도 만날 수 있어요.',
    note:'귀를 쫑긋 세우고 바라봐요. 더 다가가면 덤불로 숨어요.'},
  {id:'firefly',name:'반딧불이',hint:'어두운 밤에만 빛나요.',
    note:'다가가면 살짝 비켜나며 깜빡여요.'},
  {id:'dawn',name:'아침 안개',hint:'이른 아침의 풀밭을 걸어 보세요.',
    note:'옅은 안개가 흐르고 풀잎마다 이슬이 반짝였어요.'},
  {id:'day',name:'살구빛 오후',hint:'해가 높이 뜬 낮의 풀밭을 걸어 보세요.',
    note:'따뜻한 빛이 나무 사이로 비스듬히 내려왔어요.'},
  {id:'dusk',name:'노을',hint:'해 질 무렵의 풀밭을 걸어 보세요.',
    note:'하늘이 붉어지고 그림자가 길어졌어요.'},
  {id:'night',name:'달밤',hint:'밤의 풀밭을 걸어 보세요.',
    note:'달빛 아래 풀밭이 파랗게 잠들었어요.'},
  {id:'rain',name:'비 오는 날',hint:'가끔 비가 내려요. 다시 찾아오면 만날지도 몰라요.',
    note:'개울에 동그란 물결이 번졌어요.'}
]

// Metres. A phone in portrait shows 3.3 m to each side, so a rabbit counts only
// inside that. Scenery counts after a short walk, not on arrival.
export const reach={rabbit:3,firefly:1.2,stroll:6}

const apart=(a,b)=>Math.hypot(a.x-b.x,a.s-b.s)

// Everything the traveler is meeting right now.
// strolled = metres walked in this visit, flies = fireflies that are out.
export function meeting({life,sky,flies},p,strolled){
  const met=[]
  for(const o of life.butterflies)if(!o.asleep && o.state==='circle')met.push(o.kind)
  for(const o of life.birds)if(!o.asleep && (o.state==='startled' || o.state==='fly'))met.push(o.kind)
  for(const o of life.rabbits){
    if(o.state==='flee' || (o.state==='sit' && apart(o,p)<reach.rabbit))met.push(o.kind)
  }
  if(strolled>0 && flies.some(o=>apart(o,p)<reach.firefly))met.push('firefly')
  if(strolled>=reach.stroll){
    met.push(sky.phase)
    if(sky.rain)met.push('rain')
  }
  return met
}

// Remember the first meeting with each in this browser: {rabbit: time in ms}.
export function journalKeeper(storage,key='meadow.journal'){
  const found={}
  try{
    const saved=JSON.parse(storage().getItem(key))
    for(const {id} of entries)if(Number.isFinite(saved?.[id]))found[id]=saved[id]
  }catch{}
  return {
    found,
    // Returns the entries that were new.
    record(ids,now){
      const fresh=entries.filter(({id})=>ids.includes(id) && !(id in found))
      if(!fresh.length)return fresh
      for(const {id} of fresh)found[id]=now
      try{storage().setItem(key,JSON.stringify(found))}catch{}
      return fresh
    }
  }
}
