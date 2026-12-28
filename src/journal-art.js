import {drawing} from './animal-art.js'

// Small pictures for the journal, one colour per pixel. Every picture is 4:3.
// Animals reuse the drawings from the meadow. Scenery is painted here.
const paper='#fbf2da',pencil='#d9c39b',ground='#e6d3a6'

const poses={
  butterfly0:['butterfly0.open',20],butterfly1:['butterfly1.open',20],butterfly2:['butterfly2.open',20],
  bluebird:['bluebird.perch',24],tit:['tit.perch',24],rabbit:['rabbit.sit',32]
}

function animal(id,known){
  const [name,width]=poses[id],height=width*3/4,{palette,rows}=drawing(name)
  const w=Math.max(...rows.map(row=>row.length))
  const left=Math.floor((width-w)/2),flying=id.startsWith('butterfly')
  const top=flying?Math.floor((height-rows.length)/2):height-rows.length-2
  const grid=Array.from({length:height},(_,y)=>Array(width).fill(!flying && y>=height-4?ground:paper))
  rows.forEach((row,y)=>[...row].forEach((key,x)=>{
    if(key!=='.')grid[top+y][left+x]=known?palette[key]:pencil
  }))
  return grid
}

// sky from top to horizon, then hill, grass, tree, trunk, path and water in two or three tones.
const palettes={
  dawn:{sky:['#c9dde0','#dde8e2','#f3ecd6'],hill:'#a5c2ba',grass:['#7da580','#93b88c'],
    tree:['#567f70','#71997f','#97b892'],trunk:'#6f5f58',path:'#d8caa8',water:['#93c0c6','#d3e8e6']},
  day:{sky:['#8fcbd6','#c0dfcf','#fbdcae'],hill:'#8bb079',grass:['#5b8f42','#7dab49'],
    tree:['#3b6a38','#6b9434','#b5bd49'],trunk:'#6f452d',path:'#e9b582',water:['#3f9fb0','#a9e2e0']},
  dusk:{sky:['#7a4a78','#d9705f','#ffb066'],hill:'#8d5060',grass:['#6d5a3a','#8f6f3e'],
    tree:['#4a3340','#7d5338','#c98a45'],trunk:'#4b2c2f',path:'#dd8a62',water:['#7a5a86','#f0a37e']},
  night:{sky:['#141f42','#1d3057','#2c476c'],hill:'#213d55',grass:['#1f4049','#2b5353'],
    tree:['#152c3b','#214550','#3a6a68'],trunk:'#20222f',path:'#52636f',water:['#27527c','#8fc0dc']},
  rain:{sky:['#8c9ca3','#a3b0b2','#bac3bd'],hill:'#7f9790',grass:['#587a5c','#6d8d66'],
    tree:['#3f5f50','#577a5a','#7f9a6c'],trunk:'#55473f',path:'#ad9f86',water:['#5f93a0','#b9d6d8']},
  // Fireflies up close, in the dark grass.
  firefly:{sky:['#101b38','#13233f','#182d45'],hill:'#182d45',grass:['#16313a','#214347']}
}
const blank={sky:[paper,paper,paper],hill:'#f1e4c3',grass:['#ecdcb6','#e9d8b0'],
  tree:[pencil,pencil,pencil],trunk:pencil,path:'#f5ead0',water:['#e2d0a6','#e2d0a6']}

const W=40,H=30,horizon=14
// A fixed scatter of 0..1, so every picture comes out the same each time.
const speck=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
function mixed(a,b,t){
  const part=(c,i)=>parseInt(c.slice(1+i*2,3+i*2),16)
  return '#'+[0,1,2].map(i=>Math.round(part(a,i)+(part(b,i)-part(a,i))*t).toString(16).padStart(2,'0')).join('')
}

function land(look){
  const grid=Array.from({length:H},()=>Array(W))
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    // Two dithered rows soften each step between the sky's bands.
    const level=(y+(x+y)%2*1.5)/horizon*3
    let c=look.sky[Math.min(2,Math.floor(level))]
    if(y>=horizon-2-Math.round(1.6*Math.sin(x*.24+.6)))c=look.hill
    if(y>=horizon)c=look.grass[speck(x>>1,y)<.3?1:0]
    grid[y][x]=c
  }
  return grid
}

function countryside(look){
  const grid=land(look)
  const put=(x,y,c)=>{if(grid[y]?.[x]!==undefined)grid[y][x]=c}
  for(let y=horizon;y<H;y++){
    const near=y-horizon
    const path=19+3.5*Math.sin(near*.32),half=.6+near*.2
    for(let x=Math.ceil(path-half);x<=path+half;x++)put(x,y,look.path)
    const bank=Math.round(35-near*.42+1.2*Math.sin(near*.7))
    for(let x=bank;x<W;x++)put(x,y,look.water[speck(x>>1,y+40)<.13?1:0])
  }
  for(let y=9;y<19;y++)for(let x=9;x<12+(y>16);x++)put(x-(y>16&&x===9?1:0),y,look.trunk)
  // Light falls on the crown from the upper left, or from the setting sun.
  for(const [cx,cy,r] of [[10,8,7],[5,9,4],[15,9,4.5],[10,4,5]]){
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const dx=x-cx,dy=(y-cy)*1.35
      if(dx*dx+dy*dy>r*r)continue
      const lit=-(look===palettes.dusk?dy*1.3-dx:dx+dy*1.3)/r+((x*5+y*3)%4-1.5)*.16
      put(x,y,look.tree[lit>.72?2:lit>-.35?1:0])
    }
  }
  return {grid,put}
}

const extras={
  dawn({grid,put},look){
    for(const [row,from,to] of [[12,14,38],[13,0,30],[16,10,40],[17,16,40],[21,0,22],[22,4,28]]){
      for(let x=from;x<to;x++)put(x,row,mixed(grid[row][x],'#f4f6ee',.55))
    }
    for(const [x,y] of [[4,25],[9,27],[14,24],[27,27],[25,22]])put(x,y,'#ffffff')
  },
  day({grid,put}){
    for(let y=0;y<24;y++)for(const [start,width] of [[17,2],[24,3],[33,1]]){
      for(let i=0;i<width;i++){
        const x=start+i+Math.floor(y*.45)
        if(grid[y][x])put(x,y,mixed(grid[y][x],'#ffe9b8',.34))
      }
    }
    for(const [x,y,c] of [[3,23,'#ffffff'],[6,26,'#ffd64b'],[10,24,'#ffffff'],[12,28,'#ffa071'],[2,28,'#ffffff'],[26,24,'#ffffff']])put(x,y,c)
  },
  dusk({grid,put},look){
    for(let y=5;y<horizon;y++)for(let x=22;x<34;x++){
      const d=Math.hypot(x-28,y-11)
      if(grid[y][x]===look.hill)continue
      if(d<3.6)put(x,y,'#fff0b0');else if(d<5.2)put(x,y,mixed(grid[y][x],'#ffd98a',.55))
    }
    // The oak's long shadow, away from the low sun.
    for(let i=0;i<9;i++)for(let x=0;x<3;x++)put(8-i+x,19+Math.floor(i/2),mixed(grid[19+Math.floor(i/2)][8-i+x]??look.trunk,'#2c1c34',.5))
  },
  night({put}){
    for(let y=1;y<8;y++)for(let x=27;x<35;x++){
      if(Math.hypot(x-31,y-4)<3.2 && Math.hypot(x-29.4,y-3.2)>2.5)put(x,y,'#fff3c4')
    }
    for(const [x,y] of [[20,2],[24,6],[18,8],[37,3],[36,9],[22,10]])put(x,y,'#cfe0ee')
    for(const [x,y] of [[16,22],[6,24],[25,18],[12,27],[27,25]])put(x,y,'#e6f07a')
  },
  rain({grid,put}){
    for(let i=0;i<34;i++){
      const x=Math.floor((i%7+speck(i,1))*W/7),y=Math.floor((Math.floor(i/7)+speck(i,2))*5)
      for(let j=0;j<3;j++)if(grid[y+j]?.[x-(j>1)])put(x-(j>1),y+j,mixed(grid[y+j][x-(j>1)],'#eef6f8',.55))
    }
    for(const [x,y] of [[35,22],[32,27],[37,17]]){
      for(const [dx,dy] of [[-2,0],[2,0],[-1,-1],[0,-1],[1,-1],[-1,1],[0,1],[1,1]])put(x+dx,y+dy,'#e4f1f2')
    }
  }
}

function firefly(known){
  const look=known?palettes.firefly:blank,grid=land(look)
  const put=(x,y,c)=>{if(grid[y]?.[x]!==undefined)grid[y][x]=c}
  for(let x=0;x<W;x+=2){
    const tall=6+x*7%9
    for(let j=0;j<tall;j++)put(x+(j>tall*.6?1:0),H-1-j,look.grass[x%4?1:0])
  }
  for(const [cx,cy,r] of [[20,11,6],[8,18,3],[32,17,3.5],[30,5,2.5],[11,5,2]]){
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const d=Math.hypot(x-cx,y-cy)
      if(d<r)put(x,y,known?mixed(grid[y][x],'#b6e23a',.75*(1-d/r)):pencil)
    }
    if(known)for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])put(cx+dx,cy+dy,'#fdf6a0')
  }
  return grid
}

// Rows of colours. Pages that are still empty show only a pencil outline.
export function picture(id,known){
  if(poses[id])return animal(id,known)
  if(id==='firefly')return firefly(known)
  const scene=countryside(known?palettes[id]:blank)
  if(known)extras[id](scene,palettes[id])
  return scene.grid
}
