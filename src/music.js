// One piece per scene. Rain has its own at any hour.
// overlap = seconds of the last ring-out that the next lap plays over.
// The first piece fades back in. The others open on a clear first note, so
// that note enters at full strength, a bar or two after the final chord.
const piece=(scene,file,overlap,fadeIn=false)=>
  ({name:'Sunlit Dungeon Path · '+scene,file:'assets/'+file+'.mp3',overlap,fadeIn})
export const pieces={
  dawn:piece('아침 안개','sunlit-dungeon-path-dawn',2),
  day:piece('살구빛 오후','sunlit-dungeon-path',2.5,true),
  dusk:piece('노을','sunlit-dungeon-path-dusk',3.5),
  night:piece('밤 반딧불이','sunlit-dungeon-path-night',1.7),
  rain:piece('비 오는 날','sunlit-dungeon-path-rain',3.4)
}
export const pieceFor=({phase,rain})=>rain?'rain':phase

// Blend once in the decoded samples. The first play includes the full
// intro. Subsequent laps skip the portion already heard over the tail.
export function prepareLoop(track,{overlap,fadeIn}){
  const frames=Math.min(Math.round(overlap*track.sampleRate),Math.floor(track.length/2))
  const tail=track.length-frames
  for(let channel=0;channel<track.numberOfChannels;channel++){
    const data=track.getChannelData(channel)
    for(let i=0;i<frames;i++){
      const mix=i/(frames-1)
      data[tail+i]=data[tail+i]*(1-mix)+data[i]*(fadeIn?mix:1)
    }
  }
  return frames/track.sampleRate
}

export async function loadMusic(ctx,url,piece){
  const response=await fetch(url)
  if(!response.ok)throw Error('Music download failed')
  const track=await ctx.decodeAudioData(await response.arrayBuffer())
  const source=ctx.createBufferSource()
  source.loopStart=prepareLoop(track,piece)
  source.buffer=track
  source.loop=true
  source.loopEnd=track.duration
  return source
}
