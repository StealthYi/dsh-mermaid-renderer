import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  clampZoom, fitScale, flattenDictionary, friendlyRenderError, isMermaidCodeBlock,
  mermaidMarkdown, panScrollPosition, svgDimensions, wheelZoom, wheelZoomFactor,
} from '../src/utils.js'
import { isMermaidLanguage } from '../src/constants.js'

test('recognizes only Mermaid fence languages and info strings', () => {
  assert.equal(isMermaidLanguage('MERMAID'), true)
  assert.equal(isMermaidCodeBlock('mermaid title="chart"'), true)
  assert.equal(isMermaidLanguage('mmd title="chart"'), false)
  assert.equal(isMermaidLanguage('mermaid-extra'), false)
  assert.equal(isMermaidLanguage('javascript'), false)
})

test('friendly render errors remove color codes and bound details', () => {
  assert.equal(friendlyRenderError(new Error('\u001b[31mError: bad syntax\u001b[0m')), 'bad syntax')
  assert.equal(friendlyRenderError(null), 'Unknown error')
  assert.equal(friendlyRenderError('x'.repeat(2000)).length, 1200)
})

test('SVG dimensions use viewBox and explicit dimensions', () => {
  assert.deepEqual(svgDimensions('<svg viewBox="0 0 100.2 50.2"></svg>'), { width: 101, height: 51 })
  assert.deepEqual(svgDimensions('<svg width="80px" height="30px"></svg>'), { width: 80, height: 30 })
  assert.equal(svgDimensions('<svg></svg>'), undefined)
})

test('fit and zoom handle wide diagrams without jumping to 25 percent', () => {
  assert.equal(fitScale(400, 800), 0.5)
  assert.equal(fitScale(0, 800), 1)
  assert.equal(clampZoom(0.1, 0.1), 0.1)
  assert.equal(clampZoom(8), 4)
})

test('Ctrl wheel zoom converts wheel units and stays monotonic', () => {
  assert.equal(wheelZoom(1, 100), 0.9)
  assert.equal(wheelZoom(1, -200), 1.2)
  assert.equal(wheelZoom(4, -1000), 4)
  assert.equal(wheelZoom(0.11, 1000, 0, 100, 0.1), 0.1)
  assert.ok(wheelZoomFactor(-20) > 1)
})

test('locale resources flatten to the dotted keys used by DSH locale', async () => {
  for (const language of ['zh', 'en']) {
    const source = JSON.parse(await readFile(new URL(`../locale/${language}.json`, import.meta.url), 'utf8'))
    const dictionary = flattenDictionary(source)
    assert.equal(typeof dictionary['diagram.label'], 'string')
    assert.equal(typeof dictionary['document.inlineRenderFailed'], 'string')
    assert.equal(typeof dictionary['workbench.title'], 'string')
    assert.equal(typeof dictionary['diagram.panHint'], 'string')
    assert.ok(Object.values(dictionary).every(value => typeof value === 'string'))
  }
})

test('copies a Mermaid source as a safe Markdown fence', () => {
  assert.equal(mermaidMarkdown('flowchart LR\nA-->B'), '```mermaid\nflowchart LR\nA-->B\n```')
  const source = 'flowchart LR\nA["```"] --> B["正常"]'
  assert.equal(mermaidMarkdown(source), '````mermaid\n' + source + '\n````')
})

test('right-drag panning moves the viewport opposite to pointer movement', () => {
  assert.equal(panScrollPosition(100, 300, 250), 150)
  assert.equal(panScrollPosition(100, 300, 350), 50)
  assert.equal(panScrollPosition(0, 300, 280), 20)
})
