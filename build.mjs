import { build } from 'esbuild'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { pieces } from './src/music.js'

const original = process.argv.includes('--original')
const web = process.argv.includes('--web')
const release = '.checks/web-release'
const bundle = await build({
  define: { ORIGINAL_VIEW: String(original) },
  entryPoints: ['src/game.js'], bundle: true, minify: true, write: false,
  loader: { '.png': 'dataurl' }, legalComments: 'none', target: 'es2020'
})
// Same bytes from a Windows checkout and on Vercel.
const template = (await readFile('src/page.html', 'utf8')).replaceAll('\r\n', '\n')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
// Local HTML remains self-contained. The hosted game fetches one MP3 on demand.
const music = []
if (web) await mkdir(release + '/assets', { recursive: true })
for (const [scene, { file }] of Object.entries(pieces)) {
  if (web) await copyFile(file, release + '/' + file)
  const source = web ? file : 'data:audio/mpeg;base64,' + (await readFile(file)).toString('base64')
  music.push('<script id="track-' + scene + '" type="text/plain">' + source + '</script>')
}
if (original) await mkdir('.checks', { recursive: true })
const output = web ? release + '/index.html' : original ? '.checks/original.html' : 'index.html'
await writeFile(output, template.replace('<!-- music -->', () => music.join('\n')).replace('<!-- bundle -->', () =>
  '<!-- Three.js\n' + license + '-->\n<script>' + bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>'))
