import {rows,columns,frameSize} from './traveler-animation.js'

// Four wind strengths per facing. The three moving parts never cross
// these two seams, so each can lag independently, including in shadows.
export const travelerGLSL=`
uniform vec3 pose,windPose;
uniform sampler2D sheet;
vec4 travelerPixel(vec2 pixel){
  float band=pixel.y<28.?windPose.x:(pixel.y<50.?windPose.y:windPose.z);
  vec2 cell=pose.xy+vec2(0.,band*${rows}.);
  vec2 uv=(cell*${frameSize}.+pixel)/vec2(${columns*frameSize}.,${4*rows*frameSize}.);
  return texture2D(sheet,vec2(uv.x,1.-uv.y));
}
`
