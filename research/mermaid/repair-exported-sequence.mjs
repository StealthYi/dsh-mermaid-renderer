import { readFile, writeFile } from 'node:fs/promises'

const input = process.argv[2]
const output = process.argv[3]
if (!input || !output) throw new Error('Usage: node repair-exported-sequence.mjs <input.svg> <output.svg>')
let source = await readFile(input, 'utf8')
const css = `<style>
.messageLine0,.messageLine1{stroke:#555!important;stroke-width:1.5!important;fill:none!important}
.messageLine0{stroke-dasharray:none!important}
.messageLine1{stroke-dasharray:3,3!important}
marker[id$="-arrowhead"] path,marker[id$="-filled-head"] path,marker[id$="-solidTopArrowHead"] path,marker[id$="-solidBottomArrowHead"] path{fill:#555;stroke:#555}
marker[id$="-stickTopArrowHead"] path,marker[id$="-stickBottomArrowHead"] path{stroke:#555}
</style>`
source = source.replace(/(<svg\b[^>]*>)/u, `$1${css}`)
source = source.replace(/<(?:line|path)\b[^>]*class="[^"]*messageLine[^"]*"[^>]*>/giu, tag =>
  tag.replace('stroke="none"', 'stroke="#555" stroke-width="1.5"'))
await writeFile(output, source)
console.log(output)
