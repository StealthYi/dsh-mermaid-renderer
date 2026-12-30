import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

const root = fileURLToPath(new URL('../', import.meta.url))
const targets = [
  'src', 'scripts', 'test', 'docs', 'examples', 'release', 'beta', 'research',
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

function scanText(text, label, allowLicense = false) {
  for (const pattern of patterns) {
    const match = pattern.exec(text)
    if (match) findings.push(label + ': ' + match[0])
  }
  if (allowLicense) return
  const emails = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu) ?? []
  for (const email of emails) {
    if (!/@example\.(?:com|org|net)$/iu.test(email)) findings.push(label + ': ' + email)
  }
}

function tarEntries(buffer) {
  const tar = gunzipSync(buffer)
  const entries = []
  let offset = 0
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512)
    if (header.every(byte => byte === 0)) break
    const name = header.subarray(0, 100).toString('utf8').replace(/\0.*$/su, '')
    const prefix = header.subarray(345, 500).toString('utf8').replace(/\0.*$/su, '')
    const size = Number.parseInt(header.subarray(124, 136).toString('utf8').replace(/\0.*$/su, '').trim(), 8) || 0
    const type = String.fromCharCode(header[156])
    const data = tar.subarray(offset + 512, offset + 512 + size)
    if (type === '0' || type === '\0') entries.push({ name: prefix ? prefix + '/' + name : name, data })
    offset += 512 + Math.ceil(size / 512) * 512
  }
  return entries
}

const findings = []
for (const target of targets) {
  for (const file of await filesFor(target)) {
    if (/\.tgz$/iu.test(file)) {
      for (const entry of tarEntries(await readFile(file))) {
        scanText(entry.data.toString('utf8'), path.relative(root, file) + ':' + entry.name, entry.name.endsWith('THIRD_PARTY_NOTICES.md'))
      }
    } else if (/\.(?:js|mjs|json|md|yml|yaml|txt)$/iu.test(file)) {
      scanText(await readFile(file, 'utf8'), path.relative(root, file), path.basename(file) === 'THIRD_PARTY_NOTICES.md')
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
