import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../src', import.meta.url))
for (const file of await readdir(root)) {
  if (!file.endsWith('.js')) continue
  const source = await readFile(path.join(root, file), 'utf8')
  const importPattern = /import\s*\{([^}]+)\}\s*from/g
  for (const match of source.matchAll(importPattern)) {
    for (const item of match[1].split(',')) {
      const name = item.trim().split(/\s+as\s+/).pop()
      if (!name) continue
      const rest = source.slice(0, match.index) + source.slice(match.index + match[0].length)
      const count = (rest.match(new RegExp(`\\b${name}\\b`, 'g')) || []).length
      if (count === 0) console.log(`${file}: unused import ${name}`)
    }
  }
}
