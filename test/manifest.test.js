import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const json = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'))

test('bundle manifest declares a compatible Web Client and complete resources', async () => {
  const manifest = await json('package.json')
  assert.equal(manifest.name, '@stealthyi/dsh-mermaid-renderer')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.equal(manifest.dsh.client.immediately, true)
  assert.ok(manifest.engines.dsh.includes('0.3.0-rc.2'))
  assert.ok(manifest.engines.dsh.includes('0.4.0-alpha.2'))
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  for (const path of ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'ACCEPTANCE.md']) {
    assert.ok((await stat(new URL(path, root))).isFile())
  }
  assert.ok((await stat(new URL('THIRD_PARTY_NOTICES.md', root))).size > 1000)
  const zh = await json('locale/zh.json')
  const en = await json('locale/en.json')
  assert.ok(zh.meta.title)
  assert.ok(en.meta.description)
  assert.ok(zh.meta.description)
  assert.ok(en.meta.title)
  assert.ok((await readFile(new URL('icon.svg', root), 'utf8')).includes('<svg'))
})

test('generated client registers only through the DSH module loader', async () => {
  const source = await readFile(new URL('client.js', root), 'utf8')
  assert.match(source, /__ModuleLoader__\.load/u)
  assert.match(source, /@stealthyi\/dsh-mermaid-renderer/u)
  assert.match(source, /factory\(require\)/u)
  assert.match(source, /require\(["']@deepseek-ai\/dsh-client-ui-primitives\/client/u)
  const manifest = await json('package.json')
  assert.ok(manifest.dsh.client.external.includes('@deepseek-ai/dsh-client-ui-primitives/client'))
  assert.ok((await stat(fileURLToPath(new URL('client.js', root)))).size < 8 * 1024 * 1024)
})
