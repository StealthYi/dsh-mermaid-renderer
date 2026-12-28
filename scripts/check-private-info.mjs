import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const targets = [
  'src', 'scripts', 'test', 'docs', 'examples', 'release', 'beta',
  'README.md', 'ACCEPTANCE.md', 'AGENT.md', 'UPGRADE_0.4.md', 'VERSIONING.md',
  'package.json', 'package-lock.json', 'cordis.patch.yml', 'index.js', 'client.js', 'locale',
]
const windowsUser = ['C:', 'Users'].join('\\')
const appData = ['App', 'Data'].join('')
const loopbackHost = ['local', 'host'].join('')
const loopbackIp = ['127', '0', '0', '1'].join('.')
const patterns = [
  new RegExp(windowsUser.replaceAll('\\', '\\\\'), 'iu'),
  /\/Users\//u,
  /\/home\//u,
  new RegExp(appData + '[\\\\/]', 'iu'),
  new RegExp('(?:https?|wss?):\\/\\/(?:' + loopbackHost + '|' + loopbackIp + '|\\[::1\\])', 'iu'),
]

async function filesFor(target) {
  const absolute = path.join(root, target)
  const stat = await import('node:fs/promises').then(fs => fs.stat(absolute))
  if (!stat.isDirectory()) return [absolute]
  const entries = await readdir(absolute, { withFileTypes: true })
  const nested = await Promise.all(entries.map(entry => filesFor(path.join(target, entry.name))))
  return nested.flat()
}

const findings = []
for (const target of targets) {
  for (const file of await filesFor(target)) {
    if (!/\.(?:js|mjs|json|md|yml|yaml|txt)$/iu.test(file)) continue
    const text = await readFile(file, 'utf8')
    for (const pattern of patterns) {
      const match = pattern.exec(text)
      if (match) findings.push(path.relative(root, file) + ': ' + match[0])
    }
    const emails = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu) ?? []
    for (const email of emails) {
      if (!/@example\.(?:com|org|net)$/iu.test(email)) findings.push(path.relative(root, file) + ': ' + email)
    }
  }
}
if (findings.length > 0) {
  console.error('Private machine information found:')
  for (const finding of findings) console.error('- ' + finding)
  process.exitCode = 1
} else {
  console.log('Private information check passed for ' + targets.length + ' targets')
}
