import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../src', import.meta.url))
for (const file of await readdir(root)) {
  if (!file.endsWith('.js')) continue
  const source = await readFile(path.join(root, file), 'utf8')
  const names = new Set()
  for (const match of source.matchAll(/(?:function|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(match[1])
  for (const match of source.matchAll(/(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/g)) names.add(match[1])
  for (const name of names) {
    const count = (source.match(new RegExp(`\\b${name}\\b`, 'g')) || []).length
    if (count <= 1 && !source.includes(`export ${source.includes(`function ${name}`) ? 'function' : 'const'} ${name}`)) console.log(`${file}: possibly unused ${name}`)
  }
}
