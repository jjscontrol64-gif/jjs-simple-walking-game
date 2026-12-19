import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

const bundle = await build({
  entryPoints: ['src/game.js'], bundle: true, minify: true, write: false,
  loader: { '.png': 'dataurl' }, legalComments: 'none', target: 'es2020'
})
const template = await readFile('src/page.html', 'utf8')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
await writeFile('index.html', template.replace('<!-- bundle -->', () =>
  '<!-- Three.js\n' + license + '-->\n<script>' + bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>'))
