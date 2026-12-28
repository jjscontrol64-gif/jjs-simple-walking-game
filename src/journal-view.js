import {entries,journalKeeper} from './journal.js'
import {picture} from './journal-art.js'

function paint(canvas,grid){
  canvas.width=grid[0].length
  canvas.height=grid.length
  const g=canvas.getContext('2d')
  grid.forEach((row,y)=>row.forEach((colour,x)=>{g.fillStyle=colour;g.fillRect(x,y,1,1)}))
}

// A book in the corner. It never interrupts the walk: a new page only adds a dot
// to the button and a short line beside it.
export function journal(onOpen){
  const find=id=>document.querySelector(id)
  const button=find('#journal'),book=find('#book'),pages=find('#pages'),news=find('#news')
  const keeper=journalKeeper(()=>localStorage),fresh=new Set(),queue=[]
  let chosen,timer

  const cards=entries.map(entry=>{
    const card=document.createElement('button'),name=document.createElement('span')
    const canvas=document.createElement('canvas')
    canvas.setAttribute('aria-hidden','true')
    card.append(canvas,name)
    card.onclick=()=>choose(entry)
    pages.append(card)
    return {entry,card,canvas,name,drawn:null}
  })

  function choose(entry){
    chosen=entry
    const at=keeper.found[entry.id]
    find('#page-name').textContent=at?entry.name:'아직 만나지 못했어요'
    find('#page-note').textContent=at?entry.note:entry.hint
    find('#page-date').textContent=at?new Date(at).toLocaleDateString('ko-KR',{dateStyle:'long'})+'에 처음 만났어요':''
    for(const o of cards)o.card.setAttribute('aria-pressed',String(o.entry===entry))
  }
  function refresh(){
    for(const o of cards){
      const known=o.entry.id in keeper.found
      o.card.classList.toggle('fresh',fresh.has(o.entry.id))
      if(o.drawn===known)continue
      o.drawn=known
      o.name.textContent=known?o.entry.name:'?'
      o.card.setAttribute('aria-label',known?o.entry.name:'아직 만나지 못한 기록')
      paint(o.canvas,picture(o.entry.id,known))
    }
    find('#page-count').textContent=Object.keys(keeper.found).length+' / '+entries.length
  }
  function mark(){
    button.classList.toggle('fresh',fresh.size>0)
    button.setAttribute('aria-label',fresh.size?'산책 도감 열기, 새 기록 있음':'산책 도감 열기')
  }
  button.onclick=()=>{
    onOpen()
    refresh()
    const latest=entries.findLast?.(o=>fresh.has(o.id)) || entries.find(o=>fresh.has(o.id))
    choose(latest || chosen || entries.find(o=>o.id in keeper.found) || entries[0])
    book.showModal()
    // Start on the chosen page, scrolled into view.
    cards.find(o=>o.entry===chosen).card.focus()
  }
  book.addEventListener('close',()=>{fresh.clear();mark()})
  // A tap outside the paper lands on the dialog itself.
  book.addEventListener('click',e=>{if(e.target===book)book.close()})
  find('#close-book').onclick=()=>book.close()

  function announce(){
    const entry=queue.shift()
    news.style.opacity=entry?1:0
    if(entry)news.textContent='새 기록 · '+entry.name
    timer=entry?setTimeout(announce,2600):null
  }
  return {
    get open(){return book.open},
    record(ids){
      const added=keeper.record(ids,Date.now())
      if(!added.length)return
      for(const entry of added){fresh.add(entry.id);queue.push(entry)}
      mark()
      if(book.open){refresh();choose(chosen)}
      if(!timer)announce()
    }
  }
}
