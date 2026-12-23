import { build } from 'esbuild'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'

const original = process.argv.includes('--original')
const web = process.argv.includes('--web')
const music = 'assets/sunlit-dungeon-path.mp3'
const release = '.checks/web-release'
const bundle = await build({
  define: { ORIGINAL_VIEW: String(original) },
  entryPoints: ['src/game.js'], bundle: true, minify: true, write: false,
  loader: { '.png': 'dataurl' }, legalComments: 'none', target: 'es2020'
})
const template = await readFile('src/page.html', 'utf8')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
// Local HTML remains self-contained. The hosted game fetches the MP3 on demand.
let source = music
if (web) {
  await mkdir(release + '/assets', { recursive: true })
  await copyFile(music, release + '/' + music)
} else {
  source = 'data:audio/mpeg;base64,' + (await readFile(music)).toString('base64')
}
if (original) await mkdir('.checks', { recursive: true })
const output = web ? release + '/index.html' : original ? '.checks/original.html' : 'index.html'
await writeFile(output, template.replace('<!-- music -->', () =>
  '<script id="track" type="text/plain">' + source + '</script>').replace('<!-- bundle -->', () =>
  '<!-- Three.js\n' + license + '-->\n<script>' + bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>'))
