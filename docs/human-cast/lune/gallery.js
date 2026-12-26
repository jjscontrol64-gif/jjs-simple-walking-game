const people=[
 {name:'루네',role:'기존 4번',feature:'모자 아래로 살짝 보이는 얼굴과 촘촘한 명암'},
 {name:'발그레한 볼',role:'11번의 눈매와 홍조',feature:'눈동자에 비친 빛, 발그레한 볼과 작은 분홍빛 입'},
 {name:'맑은 눈',role:'12번의 간결한 도트',feature:'세로로 긴 눈과 넓은 색면, 차분한 표정'},
 {name:'잔잔한 미소',role:'11번의 홍조와 12번의 눈매',feature:'선명한 눈동자와 작은 미소, 또렷한 명암'}
]
const label=i=>['04','A','B','C'][i]
const $=s=>document.querySelector(s)
const dialog=$('dialog'),grid=$('#grid'),canvas=$('canvas')
const key='meadow-lune-v1'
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
  row.innerHTML='<button class="card"><img width="400" alt=""><span class="info"><span class="id">'+label(i)+'</span><strong>'+c.name+'</strong><span class="job">'+c.role+'</span></span></button><button class="icon like"><svg><use href="#heart"/></svg></button>'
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
  $('#num').textContent=label(current)
  $('#art').href=current?'art/'+id(current)+'.png':'../art/04.png'
  $('#who').textContent=c.name
  $('#role').textContent=c.role
  $('#note').textContent=c.feature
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
