const $=s=>document.querySelector(s)
const labels=['정면','오른쪽 앞','오른쪽','오른쪽 뒤','후면','왼쪽 뒤','왼쪽','왼쪽 앞']
const arrows=['↓','↘','→','↗','↑','↖','←','↙']
const names=['Game Character Sprites','Pixel Art Studio','PixelForge']
const notes=['원본을 참조한 방향별 이미지 생성','64픽셀 격자에 직접 그린 윤곽과 명암','부위별 레이어와 고정된 눈높이']
const letters='ABC'
const dialog=$('dialog')
let place=0,d=6,zoom=0,focus=0,timer
const tag=i=>'<span class="tag">'+letters[i]+'</span>'
const sprite=(i,j)=>'<span class="sprite" style="background-position:'+j*100/7+'% '+i*50+'%"></span>'
function options(q,items,set){
 const nav=$(q)
 items.forEach((name,index)=>{
   const el=document.createElement('button')
   el.textContent=name
   el.onclick=()=>{set(index);refresh()}
   nav.append(el)
 })
}
options('#places',['갈림길','나무 그늘','개울가'],n=>place=n)
options('#zoom',['가까이','게임 크기','도트 원본'],n=>zoom=n)
function press(q,n){
 ;[...$(q).children].forEach((el,i)=>el.setAttribute('aria-pressed',n===i))
}
function view(i){
 const path='views/'+place+'-'+(d%4?i:0)+'-'+d+'.webp'
 return '<span class="view '+['near','normal','raw'][zoom]+'">'+(zoom===2?sprite(i,d):'<img alt="'+labels[d]+'" src="'+path+'">')+'</span>'
}
const grid=$('#grid')
grid.innerHTML='<span></span>'
function cell(i,j,body){
 const btn=document.createElement('button')
 btn.dataset.col=j
 btn.dataset.id=i
 if(i<0)btn.className='name'
 btn.innerHTML=body
 btn.setAttribute('aria-label',(i<0?'':names[i]+' ')+labels[j])
 btn.onclick=()=>select(j)
 grid.append(btn)
}
labels.forEach((l,j)=>cell(-1,j,arrows[j]+'<span class="word">'+l+'</span>'))
for(const [i,name] of names.entries()){
 const btn=document.createElement('button')
 btn.className='card';btn.dataset.id=i
 btn.innerHTML='<span class="screen"></span><span class="label">'+tag(i)+'<span><strong>'+name.replace('Game Character ','<b>Game Character </b>')+'</strong><small>'+notes[i]+'</small></span><span class="plus">⤢</span></span>'
 btn.onclick=()=>{pause();focus=i;dialog.showModal();detail()}
 $('#stage').append(btn)
 const row=document.createElement('div')
 row.className='row';row.dataset.id=i;row.innerHTML=tag(i)
 grid.append(row)
 labels.forEach((_,j)=>cell(i,j,sprite(i,j)))
}
function detail(){
 $('#focus').innerHTML=view(focus)
 $('#detailName').textContent=letters[focus]+' · '+names[focus]+'　'+labels[d]
}
function refresh(){
 press('#places',place)
 press('#zoom',zoom)
 $('#direction').textContent=arrows[d]+' '+labels[d]
 document.querySelectorAll('.screen').forEach((el,i)=>el.innerHTML=view(i))
 grid.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.dataset.col)===d))
 if(dialog.open)detail()
}
function pause(){
 clearInterval(timer);timer=0
 $('#rotate').textContent='▶　자동 회전'
 $('#rotate').setAttribute('aria-pressed',false)
}
function select(n){pause();d=(n+8)%8;refresh()}
$('#rotate').onclick=()=>{
 if(timer)return pause()
 $('#rotate').setAttribute('aria-pressed',true)
 $('#rotate').textContent='Ⅱ　회전 정지'
 timer=setInterval(()=>{d=(d+1)%8;refresh()},950)
}
$('#back').onclick=$('#prev').onclick=()=>select(d-1)
$('#forward').onclick=$('#next').onclick=()=>select(d+1)
$('#close').onclick=()=>dialog.close()
$('#swap').onclick=()=>{focus=(focus+1)%3;detail()}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(d+(e.key==='ArrowRight'?1:-1))}
}
refresh()
