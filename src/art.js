import * as T from 'three'
import {random,clamp} from './world.js'

// Generated once at startup. Each cell is painted at its native pixel size.
export function makeAtlas(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const g=canvas.getContext('2d'),rand=random(315), cells={}
  const pick=a=>a[Math.floor(rand()*a.length)]
  function cell(id,w,h,draw){
    const x=id%8*128,y=Math.floor(id/8)*128
    cells[id]=[x/1024,y/1024,w/1024,h/1024]
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();draw();g.restore()
  }
  function box(x,y,w,h,c){
    g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  function oval(x,y,w,h,c) {
    for(let j=-Math.floor(h);j<=h;j++){
      const r=Math.round(w*Math.sqrt(1-j*j/(h*h)))
      box(x-r,y+j,r*2+1,1,c)
    }
  }
  function branch(x,y,u,v,r,q,c){
    const count=Math.ceil(Math.hypot(u-x,v-y))
    for(let j=0;j<=count;j++){
      const t=j/count, size=Math.round(r+(q-r)*t)
      box(x+(u-x)*t-size,y+(v-y)*t-size,size*2+1,size*2+1,c)
    }
  }
  const green=['#163934','#214938','#346135','#50752e','#77952c','#a0b536','#cdd54a','#f0e669']
  const cool=['#123633','#164437','#1c5742','#276846','#3b8346','#639c43','#96bc4d','#ccd862']
  const gold=['#473c25','#704524','#995323','#bc6c1f','#d68a24','#edaa2a','#ffcf44','#fff189']
  function leaves(x,y,r,pal,base){
    oval(x,y,r*.9,r*.68,pal[base])
    for(let i=0;i<65;i++){
      const a=rand()*6.28,d=Math.sqrt(rand())*r
      const dx=Math.cos(a)*d,dy=Math.sin(a)*d*.68
      const level=clamp(base+Math.round(.85+rand()*1.1-(dy+dx*.38)*2.7/r),0,7)
      const size=r*(.07+.13*rand())
      oval(x+dx,y+dy,size,size*.78,pal[level])
      box(x+dx-1,y+dy-size,2,1,pal[Math.min(7,level+1)])
    }
  }
  function oak(pal){
    const limbs=[[63,117,67,88,9,6],[67,89,58,65,7,5],[59,70,62,43,5,2],
      [65,90,88,73,5,3],[88,73,94,56,3,1],[83,76,106,67,2,1],[63,80,38,72,4,2],
      [38,72,24,58,2,1],[46,75,41,56,2,1],[66,80,76,56,4,2],
      [65,117,42,126,7,0],[66,115,88,126,6,0],[61,114,54,126,5,0],[66,112,72,127,5,0]]
    for(const [x,y,u,v,r,q] of limbs) {
      branch(x,y,u,v,r,q,'#382831')
      branch(x-1,y,u-1,v,Math.max(0,r-2),Math.max(q-1,0),'#68402a')
      branch(x-r*.68,y,u-q*.7,v,Math.floor(r*.23),0,'#a06b36')
    }
    branch(57,117,60,99,1,0,'#d39947')
    branch(67,115,69,91,1,0,'#48292a')
    for(const [x,y,r,k] of [[33,57,19,0],[82,57,22,0],[59,59,25,0],[103,53,18,1],[16,52,14,1],
      [35,38,22,2],[76,36,27,1],[106,43,17,2],[94,29,15,2],[68,17,19,3],
      [49,23,21,3],[21,44,14,3],[49,47,18,2],[78,47,15,2],[64,34,15,3],
      [33,34,12,4],[58,15,13,4],[90,34,10,3],[14,52,9,3],[74,62,9,1]]) leaves(x,y,r,pal,k)
    for(let i=0;i<70;i++){
      const x=rand()*110+9
      box(x,60+rand()*17-Math.abs(x-64)*.21,1+rand()*2,1+rand()*2,pick(pal.slice(1,5)))
    }
  }
  ;[green,cool,gold].forEach((p,i)=>cell(i,128,128,()=>oak(p)))
  for(let i=0;i<3;i++)cell(3+i,48,30,()=>{
    const pal=[green,cool,gold][i]
    for(const [x,y,r,k] of [[12,21,10,0],[35,20,11,0],[24,12,13,2],[19,23,9,1],[33,16,8,2],[8,19,6,3]])leaves(x,y,r,pal,k)
  })
  for(let i=0;i<4;i++)cell(6+i,32,21,()=>{
    const pal=i%2?['#303b3c','#485455','#72776a','#a5a28a','#d4c5a0']:['#373239','#555053','#82776b','#ad9980','#e2cca2']
    const tilt=rand()*6-3
    for(let j=0;j<20;j++){
      const r=Math.floor(7+Math.min(8,j*1.1)-Math.max(0,j-16)*1.3)
      const x=Math.floor(16+tilt*(1-j/20))
      box(x-r,j+1,r*2,1,pal[j>16?0:1])
      if(j<17)box(x-r,j+1,r+5-j*.45,1,pal[j>13?1:2])
      if(j<10)box(x-r,j+1,r+9-j*.6,1,pal[j>6?2:3])
      if(j<6)box(x-r+1,j+1,r+4-j,1,pal[4])
    }
    for(let j=0;j<18;j++)box(6+rand()*16,5+rand()*11,1+rand()*3,1,pick(pal.slice(1,4)))
    for(let j=0;j<10;j++)box(6+rand()*11,3+rand()*3,2,1,pick(green.slice(3,6)))
  })
  for(let i=0;i<8;i++)cell(10+i,16,16,()=>{
    const pal=[green,green,cool,green][i%4]
    for(let j=0;j<11;j++){
      const x=4+rand()*8,h=3+rand()*(i>=4?12:8),dx=rand()*9-4.5
      branch(x,15,x+dx,15-h,1,0,pal[2+i%2])
      branch(x+dx*.4,15-h*.4,x+dx,15-h,0,0,pal[4+Math.floor(rand()*3)])
    }
  })
  for(let i=0;i<6;i++)cell(18+i,20,20,()=>{
    for(let j=0;j<4;j++){
      const x=3+rand()*14,y=2+rand()*11
      branch(10,19,x,y,0,0,'#47602a')
      box(x-1,y+4,3,1,'#92b62b')
      const petal=['#fffee4','#fffcec','#ffffff','#ffd64b','#ffa071','#bdb0ff'][i]
      box(x-2,y,5,2,'#786932');box(x-2,y-1,5,2,petal);box(x-1,y-2,3,4,petal)
      box(x,y,1,1,'#e99521')
    }
  })
  cell(24,48,18,()=>{
    for(let i=8;i>0;i--)oval(24,9,i*2.7,i,'rgba(13,35,40,.113)')
  })
  cell(25,52,60,()=>{
    box(21,6,9,54,'#392b27');box(22,7,5,51,'#926036');box(22,7,2,49,'#d59a56')
    box(21,4,9,3,'#efc675')
    for(let j=0;j<2;j++){
      for(let i=0;i<12;i++){
        const delta=Math.abs(6-i),x=j?9:2+delta
        box(x,10+j*15+i,41-delta,1,i==0?'#ffe2a0':i>9?'#503026':i<4?'#d89851':'#af6c37')
      }
      for(let k=0;k<8;k++)box(10+rand()*22,13+j*15+rand()*6,2+rand()*5,1,'#93542f')
      box(24,15+j*15,2,2,'#482f23')
    }
  })
  for(let i=0;i<3;i++)cell(26+i,74,120,()=>{
    const pal=[cool,green,cool][i]
    branch(37,116,36,21,4,1,'#3c2c2a')
    branch(34,115,35,35,1,0,'#955a32')
    for(let j=0;j<8;j++){
      const width=31-j*3.35,y=90-j*10
      for(let k=0;k<46;k++){
        const dx=(rand()-.5)*2*width
        const dy=Math.abs(dx)*.43+rand()*5
        const index=clamp(Math.floor(1.8-dx/width+rand()*1.6+j*.14),1,5)
        branch(36,y-18,36+dx,y+dy,3,1,pal[index-1])
        branch(36,y-19,36+dx,y+dy-4,3,0,pal[index])
        box(35+dx,y+dy-6,2+rand()*3,2,pal[index+1])
      }
    }
    branch(36,5,35,23,0,3,pal[4])
  })
  return {canvas,cells}
}
