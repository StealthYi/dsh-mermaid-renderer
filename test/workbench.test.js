import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { DEFAULT_MERMAID_SOURCE, DIAGRAM_SAMPLES } from '../src/examples.js'
import { flattenDictionary, mermaidMarkdown } from '../src/utils.js'

test('workbench supplies eight complete Mermaid sample types', async () => {
  assert.equal(Object.keys(DIAGRAM_SAMPLES).length, 8)
  assert.equal(DEFAULT_MERMAID_SOURCE, DIAGRAM_SAMPLES.flowchart.source)
  const headers = {
    flowchart: /^flowchart\b/u, sequence: /^sequenceDiagram\b/u, class: /^classDiagram\b/u,
    state: /^stateDiagram-v2\b/u, er: /^erDiagram\b/u, pie: /^pie\b/u,
    gantt: /^gantt\b/u, mindmap: /^mindmap\b/u,
  }
  for (const [name, sample] of Object.entries(DIAGRAM_SAMPLES)) {
    assert.ok(sample.source.trim().length > 0, name)
    assert.match(sample.source, headers[name], name)
    assert.ok(mermaidMarkdown(sample.source).startsWith('```mermaid'), name)
  }
})

test('Chinese and English workbench dictionaries have identical complete keys', async () => {
  const dictionaries = await Promise.all(['zh', 'en'].map(async language =>
    flattenDictionary(JSON.parse(await readFile(new URL(`../locale/${language}.json`, import.meta.url), 'utf8')))))
  assert.deepEqual(Object.keys(dictionaries[0]).sort(), Object.keys(dictionaries[1]).sort())
  for (const dictionary of dictionaries) {
    assert.equal(typeof dictionary['workbench.title'], 'string')
    assert.equal(typeof dictionary['workbench.copyMarkdown'], 'string')
    assert.equal(typeof dictionary['workbench.downloadPng'], 'string')
    assert.equal(typeof dictionary['diagram.fullScreen'], 'string')
    assert.equal(typeof dictionary['document.inlineRenderFailed'], 'string')
    assert.ok(Object.values(dictionary).every(value => typeof value === 'string' && value.length > 0))
  }
})
