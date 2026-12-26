const people=[
 {
  "name": "여울",
  "role": "밀짚모자 산책자",
  "feature": "모자 뒤의 파란 리본",
  "wind": "리본 끝"
 },
 {
  "name": "루키",
  "role": "숲길 우편배달부",
  "feature": "봉투가 보이는 우편 가방",
  "wind": "옷깃과 가방"
 },
 {
  "name": "뭉치",
  "role": "구름빵 제빵사",
  "feature": "구름 머리와 앞치마 매듭",
  "wind": "곱슬머리와 매듭"
 },
 {
  "name": "루네",
  "role": "별을 세는 마법사",
  "feature": "휘어진 모자와 금빛 별",
  "wind": "별 장식과 땋은 머리"
 },
 {
  "name": "단비",
  "role": "댕기 무용수",
  "feature": "옥색 저고리와 긴 댕기",
  "wind": "댕기와 치맛자락"
 },
 {
  "name": "또록",
  "role": "비를 기다리는 아이",
  "feature": "노란 후드와 빗방울 자수",
  "wind": "우비 밑단"
 },
 {
  "name": "이안",
  "role": "종이비행기 조종사",
  "feature": "종이비행기와 긴 목도리",
  "wind": "목도리 끝"
 },
 {
  "name": "로지",
  "role": "들꽃 수집가",
  "feature": "양 갈래 만두머리와 꽃바구니",
  "wind": "꽃송이와 잎"
 },
 {
  "name": "다온",
  "role": "찻잎 상인",
  "feature": "흰 옆머리와 대나무 차통",
  "wind": "허리띠와 소매"
 },
 {
  "name": "비올",
  "role": "떠돌이 악사",
  "feature": "높은 말총머리와 첼로",
  "wind": "말총머리와 소매"
 },
 {
  "name": "설아",
  "role": "꽃잎 재봉사",
  "feature": "나비처럼 큰 자주색 리본",
  "wind": "리본과 꽃잎 치마"
 },
 {
  "name": "마루",
  "role": "개울의 꼬마 선장",
  "feature": "빨간 줄무늬 구명환",
  "wind": "세일러 칼라"
 }
]
const $=s=>document.querySelector(s)
const dialog=$('dialog'),grid=$('#grid'),canvas=$('canvas')
const key='meadow-human-cast-v1'
const id=i=>String(i+1).padStart(2,'0')
const image=i=>'views/'+place+'-'+id(i)+'.webp'
let place=0,current=0,mode=0,only=false,liked=new Set(),render,started=false,failed=false,raf
try{liked=new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(i=>people[i]))}catch{}
function press(button,active){button.setAttribute('aria-pressed',String(active))}
function heart(button,i){
  press(button,liked.has(i))
  button.setAttribute('aria-label',people[i].name+(liked.has(i)?' 찜 해제':' 찜하기'))
}
function refresh(){
  press($('#favorites'),only)
  $('#count').textContent=liked.size
  $('#empty').hidden=!only||liked.size!==0
  for(const [i,card] of [...grid.children].entries()){
    card.hidden=only&&!liked.has(i)
    heart(card.querySelector('.like'),i)
    const img=card.querySelector('img')
    if(img.getAttribute('src')!==image(i))img.src=image(i)
  }
  document.querySelectorAll('.places').forEach(group=>[...group.children].forEach((btn,j)=>press(btn,place===j)))
}
function favorite(i){
  if(liked.has(i))liked.delete(i)
  else liked.add(i)
  try{localStorage.setItem(key,JSON.stringify([...liked]))}catch{}
  heart($('#star'),current)
  refresh()
  if(only&&dialog.open&&!liked.has(current)){
    if(liked.size)step(1)
    else dialog.close()
  }
}
for(const [i,c] of people.entries()){
  const row=document.createElement('article')
  row.innerHTML='<button class="card"><img width="400" alt=""><span class="info"><span class="id">'+id(i)+'</span><strong>'+c.name+'</strong><span class="job">'+c.role+'</span></span></button><button class="icon like"><svg><use href="#heart"/></svg></button>'
  row.querySelector('img').alt=c.name+' 정면과 뒷모습'
  row.querySelector('.like').onclick=()=>favorite(i)
  row.querySelector('.card').onclick=()=>{
    current=i
    dialog.showModal()
    update()
    if(!started){
      started=true
      Promise.resolve().then(()=>window.prepareCast(canvas)).then(fn=>{render=fn;update()}).catch(()=>{
        failed=true
        modes[1].disabled=true
        update()
      })
    }
  }
  grid.append(row)
}
for(const nav of document.querySelectorAll('.places')){
  for(const [j,scene] of ['갈림길','나무 그늘','개울가'].entries()){
    const b=document.createElement('button')
    b.textContent=scene
    b.onclick=()=>{place=j;refresh();if(dialog.open){if(mode===2)mode=0;update()}}
    nav.append(b)
  }
}
const modes=[...document.querySelector('.modes').children]
modes.forEach((btn,j)=>btn.onclick=()=>{mode=j;update()})
function animate(now){
  cancelAnimationFrame(raf)
  if(!dialog.open||!render||mode===2)return
  const scale=Math.min(1.75,window.devicePixelRatio||1)
  const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale)
  if(!w||!h)return
  const vh=mode===1?14.4:Math.max(4.4,6.35*h/w)
  render(current,place,now/1000,w,h,vh)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)raf=requestAnimationFrame(animate)
}
function update(){
  if(!dialog.open)return
  const c=people[current]
  $('#num').textContent=id(current)
  $('#who').textContent=c.name
  $('#role').textContent=c.role
  $('#note').textContent='뒷모습  ·  '+c.feature
  $('#png').href=$('#unlit').src='sprites/'+id(current)+'.png'
  $('#still').src=image(current)
  $('#still').hidden=!!render||mode===2
  $('.paper').hidden=mode!==2
  canvas.hidden=!render||mode===2
  $('#status').hidden=mode===2||!failed
  canvas.setAttribute('aria-label',c.name+' 정면과 뒷모습')
  heart($('#star'),current)
  modes.forEach((b,j)=>press(b,j===mode))
  animate(performance.now())
}
function step(d){
  if(only&&!liked.size)return
  do current=(current+d+people.length)%people.length
  while(only&&!liked.has(current))
  update()
}
$('#favorites').onclick=()=>{only=!only;refresh()}
$('#all').onclick=()=>{only=false;refresh()}
$('#star').onclick=()=>favorite(current)
$('#close').onclick=()=>dialog.close()
$('#next').onclick=()=>step(1)
$('#prev').onclick=()=>step(-1)
dialog.addEventListener('close',()=>cancelAnimationFrame(raf))
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect()
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
})
window.addEventListener('resize',()=>{if(dialog.open)animate(performance.now())})
window.addEventListener('keydown',e=>{
  if(!dialog.open||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='ArrowRight')step(1)
  if(e.key==='ArrowLeft')step(-1)
})
refresh()
