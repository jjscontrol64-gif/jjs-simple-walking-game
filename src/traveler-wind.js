import {rows,frameSize} from './traveler-animation.js'

// Wind atlas: 4 strengths × 4 directions. The first six cells are the calm
// equivalents of the idle poses, retaining the original shoulders and eyelids.
// Cells 6–13 are the eight walking poses. The old timed gust is never replayed.
const idleColumns=[0,1,2,2,3,4,0,0,1,2,2,2,2,5]
export function windColumn(frame){
  return frame<idleColumns.length?idleColumns[frame]:6+frame-idleColumns.length
}

const width=14*frameSize,height=4*rows*frameSize
// Tuft, hair tips and hem are independently drawn. The same sampler drives
// the silhouette on the ground and the one seen by the camera.
export const travelerGLSL=`
uniform vec3 pose,windPose;
uniform sampler2D sheet;
vec4 travelerPixel(vec2 pixel){
  float band=pixel.y<13.?windPose.x:(pixel.y<35.?windPose.y:windPose.z);
  vec2 cell=pose.xy+vec2(0.,band*${rows}.);
  vec2 uv=(cell*${frameSize}.+pixel)/vec2(${width}.,${height}.);
  return texture2D(sheet,vec2(uv.x,1.-uv.y));
}
`
