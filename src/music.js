// Crossfade once in the decoded samples. The first play includes the full
// intro. Subsequent laps skip the portion already heard over the tail.
export function prepareLoop(track,seconds=2.5){
  const frames=Math.min(Math.round(seconds*track.sampleRate),Math.floor(track.length/2))
  const tail=track.length-frames
  for(let channel=0;channel<track.numberOfChannels;channel++){
    const data=track.getChannelData(channel)
    for(let i=0;i<frames;i++){
      const mix=i/(frames-1)
      data[tail+i]+=(data[i]-data[tail+i])*mix
    }
  }
  return frames/track.sampleRate
}

export async function playMusic(ctx,output,url){
  const response=await fetch(url)
  if(!response.ok)throw Error('Music download failed')
  const track=await ctx.decodeAudioData(await response.arrayBuffer())
  const source=ctx.createBufferSource()
  source.loopStart=prepareLoop(track)
  source.buffer=track
  source.loop=true
  source.loopEnd=track.duration
  source.connect(output)
  source.start()
}
