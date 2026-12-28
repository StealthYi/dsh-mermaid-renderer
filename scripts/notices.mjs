import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

export async function collectNotices(root, inputs) {
  const packages = new Map()
  for (const input of inputs) {
    const normalized = input.replace(/\\/g, '/')
    const segments = normalized.split('/')
    const index = segments.lastIndexOf('node_modules')
    if (index < 0) continue
    const count = segments[index + 1]?.startsWith('@') ? 2 : 1
    const packageRoot = path.resolve(root, ...segments.slice(0, index + 1 + count))
    try {
      const manifest = JSON.parse(await readFile(path.join(packageRoot, 'package.json'), 'utf8'))
      const id = `${manifest.name}@${manifest.version}`
      if (packages.has(id)) continue
      const files = (await readdir(packageRoot)).filter(name => /^(?:licen[cs]e|copying|notice)(?:$|[._-])/iu.test(name)).sort()
      const texts = []
      for (const file of files) texts.push(`### ${file}\n\n${await readFile(path.join(packageRoot, file), 'utf8')}`)
      packages.set(id, { name: manifest.name, version: manifest.version, license: manifest.license, texts })
    } catch {
      // A non-package virtual input has no standalone notice to collect.
    }
  }
  const sections = [...packages.values()].sort((a, b) => a.name.localeCompare(b.name)).map(item =>
    `## ${item.name} ${item.version}\n\nDeclared license: ${typeof item.license === 'string' ? item.license : JSON.stringify(item.license ?? 'see license text')}\n\n${item.texts.join('\n\n') || 'The package declares its license in its package.json.'}`)
  return `# Third-party notices\n\nThese notices cover third-party software bundled in client.js. The original license and notice texts are retained below. The plugin icon and original integration code were authored for this project; these third-party notices do not impose a license on that original work.\n\n${sections.join('\n\n---\n\n')}\n`
}
