import test from 'node:test'
import assert from 'node:assert/strict'
import mermaid from 'mermaid'
import { assertSafeMermaidSource, createMermaidEngine, mermaidConfig } from '../src/renderer.js'

const examples = [
  'flowchart LR\n A[提问] --> B[DSH] --> C[Mermaid SVG]',
  'sequenceDiagram\n participant U as 用户\n U->>DSH: 请求图表\n DSH-->>U: SVG',
  'classDiagram\n 动物 <|-- 狗',
  'stateDiagram-v2\n [*] --> 就绪',
  'erDiagram\n USER ||--o{ MESSAGE : sends',
  'pie title 类型\n "对话" : 2\n "文档" : 1',
  'gantt\n title 计划\n dateFormat YYYY-MM-DD\n section 实现\n 渲染 :a1, 2026-01-01, 2d',
  'mindmap\n root((DSH))\n  对话\n  文档',
]

const browserExamples = new Set([0, 2, 3, 5, 6, 7])
for (const source of examples) {
  const index = examples.indexOf(source)
  test(`real Mermaid parser accepts ${source.split('\n')[0]}`, {
    skip: browserExamples.has(index) ? 'Mermaid label parsing needs a browser DOMPurify DOM; not emulated here' : false,
  }, async () => {
    const parsed = await mermaid.parse(source)
    assert.ok(parsed.diagramType)
  })
}

test('real Mermaid parser rejects invalid syntax', async () => {
  await assert.rejects(() => mermaid.parse('sequenceDiagram\n A->>'))
})

test('Mermaid rendering configuration keeps strict security and bounds', () => {
  const config = mermaidConfig({
    dark: false, background: '#fff', surface: '#eee', text: '#111', secondary: '#555',
    border: '#ddd', accent: '#4176e6', success: '#22a65a', warning: '#d68a16',
    error: '#e34444', violet: '#7c3aed', font: 'system-ui',
  })
  assert.equal(config.securityLevel, 'strict')
  assert.equal(config.fontSize, 14)
  assert.equal(config.sequence.messageFontSize, 14)
  assert.equal(config.sequence.actorFontFamily, 'system-ui')
  assert.equal(config.flowchart.htmlLabels, false)
  assert.equal(config.suppressErrorRendering, true)
  assert.ok(config.secure.includes('securityLevel'))
  assert.equal(config.maxTextSize, 100000)
})

test('empty and oversized diagram sources fail before browser work', async () => {
  const engine = createMermaidEngine({ windowScope: undefined })
  await assert.rejects(engine.render('', {}), /empty/u)
  await assert.rejects(engine.render('x'.repeat(100001), {}), /too large/u)
  engine.dispose()
})

test('real Mermaid config cannot be weakened by diagram init directives', async () => {
  const config = mermaidConfig({
    dark: false, background: '#fff', surface: '#eee', text: '#111', secondary: '#555',
    border: '#ddd', accent: '#4176e6', success: '#22a65a', warning: '#d68a16',
    error: '#e34444', violet: '#7c3aed', font: 'system-ui',
  })
  mermaid.initialize(config)
  await mermaid.parse('%%{init: {"htmlLabels": true, "flowchart": {"htmlLabels": true}, "sequence": {"htmlLabels": true}, "securityLevel": "loose", "theme": "dark", "themeCSS": "@import url(https://evil.invalid/a.css)", "dompurifyConfig": {"ADD_TAGS": ["script"]}}}%%\nsequenceDiagram\n A->>B: hello')
  const current = mermaid.mermaidAPI.getConfig()
  assert.equal(current.securityLevel, 'strict')
  assert.equal(current.htmlLabels, false)
  assert.equal(current.flowchart.htmlLabels, false)
  assert.equal(current.sequence.htmlLabels, false)
  assert.equal(current.theme, 'base')
  assert.equal(current.themeCSS, config.themeCSS)
  assert.deepEqual(current.dompurifyConfig, config.dompurifyConfig)
  assert.ok(current.secure.includes('htmlLabels'))
  assert.ok(current.secure.includes('themeCSS'))
  mermaid.initialize(config)
})

test('external Mermaid resources are rejected before any browser rendering work', async () => {
  let loads = 0
  const engine = createMermaidEngine({
    windowScope: undefined,
    loadMermaid: async () => { loads++; return { default: mermaid } },
  })
  const sources = [
    'flowchart LR\nA --> B\nstyle A fill:url(https://evil.invalid/a.png)',
    'sequenceDiagram\nA->>B: hello\n%%{init:{"themeCSS":"@import url(//evil.invalid/a.css)"}}%%',
    'flowchart LR\nA["<img src=https://evil.invalid/a.png>"] --> B',
    'flowchart LR\nA@{ img: https://evil.invalid/a.png } --> B',
    'flowchart LR\nA@{ label: "hello %%", img: "https://evil.invalid/x.png" } --> B',
    'flowchart LR\nA@{\nimg: "https://evil.invalid/x.png"\n} --> B',
    'flowchart LR\nA["<img\nsrc=https://evil.invalid/x.png>"] --> B',
  ]
  for (const source of sources) await assert.rejects(engine.render(source, {}), error => error.code === 'MERMAID_EXTERNAL_RESOURCE')
  assert.equal(loads, 0)
  assert.doesNotThrow(() => assertSafeMermaidSource('flowchart LR\nA["https://example.com"] --> B'))
  assert.doesNotThrow(() => assertSafeMermaidSource('flowchart LR\nA --> B\nstyle A fill:url(#local-gradient)'))
  assert.throws(() => assertSafeMermaidSource(String.raw`style A fill:u\72l(https://evil.invalid/a)`), /External resource/u)
  engine.dispose()
})
