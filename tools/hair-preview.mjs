import {readFileSync,writeFileSync} from 'node:fs'
import {PNG} from 'pngjs'
import {braidSheet} from './lune-braids.mjs'
import {settings} from '../src/world.js'
import {walkColumns} from '../src/traveler-animation.js'

const root=new URL('../',import.meta.url)
export function writeHairPreview(original){
  const png=PNG.sync.write(braidSheet(original),{filterType:0,deflateStrategy:0})
  const template=readFileSync(new URL('tools/hair-preview.html',root),'utf8')
  writeFileSync(new URL('docs/lune-walk/hair.html',root),template
    .replace('BRAID_PNG',png.toString('base64'))
    .replace('FRAME_RATE',String(settings.speed/settings.step*walkColumns/2)))
}
