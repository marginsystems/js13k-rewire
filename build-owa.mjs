import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
let esbuild
try {
  esbuild = require('esbuild')
} catch {
  esbuild = require('/Users/maratarguinbaev/Dev/open-web-arcade/node_modules/esbuild')
}

const root = process.cwd()
const outDir = path.join(root, 'owa')
fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })

// Classic namespace file order matching tsconfig outFile compilation
const files = [
  'types.ts',
  'utils.ts',
  'vector.ts',
  'math-util.ts',
  'canvas.ts',
  'sfx.ts',
  'html.ts',
  'gfx-generator.ts',
  'resources.ts',
  'level.ts',
  'space.ts',
  'input.ts',
  'mouse-drag-system.ts',
  'spool-system.ts',
  'render-systems.ts',
  'game.ts',
  'start.ts',
]

const combined = files
  .map((f) => {
    const raw = fs.readFileSync(path.join(root, 'src', f), 'utf8')
    return `// --- ${f} ---\n` + raw.replace(/^\/\/\/\s*<reference[^\n]*\n/gm, '')
  })
  .join('\n\n')

const result = await esbuild.transform(combined, {
  loader: 'ts',
  minify: true,
  target: 'es2020',
})

fs.writeFileSync(path.join(outDir, 'app.js'), `(function(){\n${result.code}\n})();\n`)
fs.copyFileSync(path.join(root, 'src/index.html'), path.join(outDir, 'index.html'))
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(outDir, 'LICENSE'))
console.log('Built Re-Wire OWA bundle into owa/')
