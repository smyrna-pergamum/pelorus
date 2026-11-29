// Renders the PELORUS emblem (public/pelorus.svg) to the PNG sizes browsers,
// iOS and PWA installs need. Run: npm run icons  (output is committed).
import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
const svg = readFileSync(join(pub, 'pelorus.svg'), 'utf8')

const targets = [
  ['favicon-32.png', 32],
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
]

for (const [name, size] of targets) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()
  writeFileSync(join(pub, name), png)
  process.stdout.write(`${name} ${size}x${size}\n`)
}
