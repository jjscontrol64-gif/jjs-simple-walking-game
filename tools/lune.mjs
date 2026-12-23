// Bake Lune's pixel poses once, outside the game's render loop.
// Positions use the 64 px drawing grid with the boot soles at y=59.
import {readFileSync,writeFileSync} from 'node:fs'
import {PNG} from 'pngjs'
import {columns,rows,frameSize,idleColumns} from '../src/traveler-animation.js'

const source=PNG.sync.read(readFileSync(new URL('../assets/lune.png',import.meta.url)))
const size=frameSize
const atlas=new PNG({width:size*columns,height:size*rows*4})
const ink='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuv'
const palette=`2c122c 3f1e40 522a51 613461 844a71 c3949f 995f7d eab19f de9681 b16e85
f9bf62 f6b64f fcf1b8 9855ae 9e77b0 5b3637 db8d39 7d4291 e8a14b 743c86 8c5a59
c0734a d88b4d f5b765 d69c62 fcd674 7b5990 694977 b37b3a 995c42 8d6aa2 c0885b
ba9ac7 ab8abb f3ded5 d7bfd9 ccb1d2 df857b 9a7694 f8bc90 fcd7b9 f6987f 794a4b
f8f7f8 f3c8af ae8887 ac6b66 a06b3d`.split(/\s+/).map(c=>parseInt(c+'ff',16))
const grid=()=>Array.from({length:size},()=>Array(size).fill(' '))
function original(facing){
  const pixels=grid()
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const rgba=source.data.readUInt32BE((y*size*2+facing*size+x)*4)
    if(rgba)pixels[y][x]=ink[palette.indexOf(rgba)]
  }
  return pixels
}
function stamp(pixels,left,top,lines){
  lines.forEach((line,j)=>[...line].forEach((c,i)=>{
    if(c!==' ')pixels[top+j][left+i]=c
  }))
}

const front=original(0),back=original(1)
function profile(){
  // Facing west. Keep the bent crown and its pendant from the front.
  const p=grid()
  for(let y=0;y<=21;y++)for(let x=0;x<size;x++)
    if(y<=10 || x>=47)p[y][x]=front[y][x]
  stamp(p,10,11,[
    '             ADECCCCCCCCCCBBAAAAAAAAAAAABA',
    '            AAKKACCCCCCCCCBAAAAA AAAA  AA',
    '            AMKABBBBAAAABBAAAAAA',
    '           AMKANNNOONNNNNNRAAAAA',
    '           AKLARNNNNNNNNNNNNRAAA',
    '        AAACKLQAANNNNNNNNNNNNRAAA',
    '     AAASKLACKLLSAAANNNNNNNRRRACBA',
    '   AAVWKKKXXAAAAAXKKKKXDDCCCCCBBBAA',
    '  AVVAAABaaiijgggaeAAXKKKKYCCCCBBBA',
    ' AVAAAAAejjiijhjjjiieaaAAAXXKCCCBBAA',
    'AVABBAAejijjhajjjghjjjgheaAAAXXCCCBAA',
    'AABBBBAjjjkhaejjgaaajjiijjeeAAAXXCCBBA',
    ' ABBBBAjjeeajjjjaaahjjkjjjeehhAAKKCBBAA',
    '  AABBAjaaajjkhnnaejjkajjjgjjggbAKKCCBBA',
    '    AAAaAAejjonnnaejjkaejjjjkaaabAAKXCCBA',
    '      AAAajaoooomaejjkaaejjjkaeeeBAAXXBA',
    '         AaAAAAonaejjkjeehkkjkaaaBABBLWA',
    '         AoArAAonegjjkjaahjjjheeeBABBAAA',
    '         AooAAoooejjjkeaahjjkeaaABBAA',
    '        AoooDDoooejjkeaahhkeaAAAABBA',
    '         AnpnooooajkeaabheaaAAA',
    '         AoooooooaaaaebOjjjgA',
    '          AsoooooonAAgjjjkeaA',
    '           AAAAAAAAAAjjkkhAA'
  ])
  // The cloak is behind the sleeve, which is behind the near braid.
  stamp(p,22,35,[
    '    AqAldCCCCBA',
    '   ABZLCCCCCCCBBA',
    '   APQQBCCCCCCCCBA',
    '  ACCCKKKKXXXXCCBA',
    '  ALCBAABBBAAAKKKA',
    '  AQCCCCCCCCCCABBA',
    '  AWCCCCCCCCCCCBBA',
    '  ACCCCCCCCCCCCBBA',
    '  ACCCCCCCCCCCCWBA',
    '  ACCCCCCCCCCCCKBA',
    '  AXCCCCCCCCCCCKLBA',
    '  ACCCCCCCCCCCKZMLA',
    ' AXCCCCCCCCCCCCKLBA',
    ' AKCCCCCCCCCCCCWCBBA',
    ' ALCCCCCCCCCCCCCCBBA',
    ' AXSCCCCCCCCCCCCCCBA',
    ' AKCCCCCCCCCCCCCCCBBA',
    'AVXCCCDCCCCCCCCCCXCVA',
    ' AAWKKXXXCCCCCKKKLSA',
    '   AAAAAAKKKKKAAAAA'
  ])
  return p
}
const side=profile()

// In west-facing coordinates the near foot contacts first. Its boot
// travels under the hip before the toe lifts for the return swing.
const stride=[5,3,0,-3,-5,-4,0,4]
const lift=[0,0,0,0,0,2,3,2]
const bob=[0,1,0,-1,0,1,0,-1]
const swing=[-1,0,1,2,1,0,-1,-2]
const pendant=[-2,-1,1,2,2,1,-1,-2]
const round=Math.round

function draw(facing,col,wind){
  const profile=facing>=2,rear=facing===1
  const base=profile?side:rear?back:front
  const out=grid()
  const walk=col>=idleColumns, phase=walk?col-idleColumns:0
  const look=walk?0:Math.max(0,Math.min(3,col-3))
  const dy=walk?bob[phase]:(col>=1 && col<=3 || col===7)?-1:0
  // Mirror only after simulating the wind so that it always blows west.
  const breeze=facing===3?wind:-wind
  const sway=walk?swing[phase]:0
  const drift=walk && !profile?round(stride[phase]/5):0
  const swingX=(walk?pendant[phase]:[0,1,1,1,0,1,2,1][col])+breeze

  // Boots extend under the hem. The supporting sole stays on the ground.
  for(const leg of [1,0]){
    const step=(phase+4*leg)%8
    const up=walk?lift[step]:0
    if(profile){
      const x=29+(walk?-stride[step]:leg?-2:2)
      stamp(out,x,52-up,leg?
        [' AAAA',' ABBA',' ABBA',' ABBA',' AvPA','ABCCA','ACCCA','AAAAA']:
        [' AAAAA',' ABBBA',' ABBBA',' ABBBA',' AdvvA','ACDCBA','ABCCCA','AAAAAA'])
    }else{
      const shift=walk?(leg?1:-1)*round(Math.abs(stride[step])/5):0
      for(let y=52;y<=59;y++)for(let x=leg?32:24;x<(leg?40:32);x++){
        if(rear && x>=30 && x<=33 && y<=55)continue
        const c=base[Math.max(55,y)][x]
        if(c!==' ')out[y-up][x+shift]=c
      }
    }
  }
  if(profile){
    // Far braid and hand pass behind the body.
    stamp(out,22+round(breeze*.55)+round(sway*.5),35+dy,[
      '  AeeA','  AkeA',' AkeA',' AhhA',' AeeA',' ALvA',
      ' AkA','AjjeA','AgkaA',' AeA','  A'
    ])
    stamp(out,23-(walk?round(stride[phase]*.7):0),41+dy,
      ['  AA',' AeeA','AjjkA','AjjkA','AggeA','AXXA','AopA',' AA'])
  }

  // Separate the two plaits from the sleeves, preserving the native
  // contours where the gold hair ties touch the robe.
  const braids=[]
  const leftEdge=rear?[26,25,24,24,23,23,22,21,21,21,21,20,20,19]:
    [25,24,24,24,22,22,22,21,20,21,21,20,20,19]
  const rightEdge=rear?[38,39,39,40,41,41,41,42,42,42,42,43,43,44]:
    [37,38,39,39,40,41,41,42,42,42,42,43,43,44]
  for(let y=35;y<=(rear?55:54);y++)for(let x=0;x<size;x++){
    if(y===55 && (x<30 || x>33))continue
    const c=base[y][x]
    if(c===' ')continue
    if(!profile && y<=48){
      if(x<=leftEdge[y-35] || x>=rightEdge[y-35]){braids.push([x,y,c]);continue}
    }
    const hem=Math.max(0,(y+dy-49)/5)
    const dx=round(hem*(breeze*1.35+(profile && walk?2:sway*.6)))
    const lean=round(drift*(54-y)/19)
    const sleeve=walk && !profile && y>=42 && y<=49 && (x<=25 || x>=38)
    const reach=sleeve?Math.max(0,round((y-42)*(x<32?1:-1)*stride[phase]/26)):0
    out[y+dy-reach][x+lean+dx]=c
  }
  if(profile){
    const arm=walk?round(stride[phase]*.85):0
    const sleeve=['  AAAA',' AghjjA','AjjjjkA','AjjjjkA','AjjjkeA','AgkkeA','AhgeA','AXXXA','AopA','AsoA',' AA']
    sleeve.forEach((row,i)=>stamp(out,28+round(arm*i/10),39+i+dy-(Math.abs(arm)===4 && i>7?1:0),[row]))
    const plait=['AekkeA',' AjeeaA',' AkjjkA',' AgkkCA','AjeeA','AjjjA','AhjhA','ALvA','AghA','AjjjeA','AhjhaA',' AgeA','  AbA','   A']
    plait.forEach((row,i)=>[...row].forEach((c,x)=>{
      if(c!==' ')braids.push([33+x,35+i,c])
    }))
  }
  for(const [x,y,c] of braids){
    const t=(y-35)/13
    const arc=(breeze*1.45+sway+(profile && walk?1:0))*t*t
    out[y+dy][x+drift+round(arc)]=c
  }

  const head=base.slice(0,35).map(line=>line.slice())
  if(!rear){
    if(col===2 || col===3){
      // Lids replace only the ink inside the eye, keeping cheek colors.
      const lids=col===2
      if(profile)stamp(head,21,27,lids?['oooo','AAAA','oAAo','oDDt']:['oooo','oooo','AAAo','oooo'])
      else stamp(head,25,27,lids?
        ['oooo     oooo','AAAAo   AAAAA',' oAAo   AAAo ','  DD     DD  ']:
        ['oooo     oooo','ooooo   ooooo','AAAoo   ooAAA',' ooo     ooo '])
      if(!profile)head[30][29]='o'
    }else if(look && profile){
      // Lead with the eyes, then reveal a little more chin below them.
      for(let i=21;i<25;i++){
        for(let y=26;y<30;y++)head[y][i]=base[y+1][i]
        head[30][i]='o'
      }
    }
  }
  // Tip the brim around the ear in profile. From behind the brim
  // descends over the collar as the head tilts away from the viewer.
  if(profile && look)stamp(out,26,32+dy,[' AoooA',' AnooA',' AqqA',' AAAA'])
  for(let x=0;x<size;x++){
    const charm=rear?x<=16:x>=47
    const pitch=profile?round(look*(x-32)/13):rear?look:-look
    for(let y=0;y<=37;y++){
      const neck=profile||rear?1:Math.min(1,Math.max(0,(34-y)/7))
      const amount=Math.min(1,Math.max(0,(y-4)/14))*neck
      const shift=round(pitch*amount)
      const src=y-shift
      if(src<0 || src>=head.length)continue
      const c=head[src][x]
      if(c===' ')continue
      const string=charm && src>=13 && src<=21
      const angle=string?round(swingX*Math.min(1,(src-12)/6)):0
      out[y+dy-(string && Math.abs(swingX)>=4 && src>15?1:0)][x+drift+angle]=c
    }
  }
  if(!profile && !rear && look){
    stamp(out,25,27+dy-look,[
      'aAAAnnonaAAAA',
      'ArAqooooorAAA',
      'hAAUoooooBABg',
      'psDDoooooDDnm',
      'mnppooooooppm'
    ])
    if(look>1)stamp(out,26,32+dy-look,[
      'pnooooooosp','AtsoooonuAA','ADAAAAAAAbb','AAqnnnnUAdA','AABqnnUABAA'
    ].slice(0,look+2))
  }
  return facing===3?out.map(line=>line.reverse()):out
}

for(let row=0;row<rows*4;row++)for(let col=0;col<columns;col++){
  const image=draw(row%rows,col,Math.floor(row/rows))
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if(image[y][x]===' ')continue
    const rgba=palette[ink.indexOf(image[y][x])]
    if(!rgba)throw Error(`Unknown color at ${x},${y} in ${col},${row}`)
    atlas.data.writeUInt32BE(rgba,((size*row+y)*atlas.width+col*size+x)*4)
  }
}
// Repeated pixel rows across adjacent frames compress best without PNG filters.
writeFileSync(new URL('../assets/lune-motion.png',import.meta.url),
  PNG.sync.write(atlas,{filterType:0,deflateStrategy:0}))
