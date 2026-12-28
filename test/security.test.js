import test from 'node:test'
import assert from 'node:assert/strict'
import { sanitizeCss, sanitizeMarkdownHtml, sanitizeMermaidSvg, rewriteCssIds } from '../src/security.js'

test('SVG and raw Markdown sanitizers fail closed without a browser DOM', () => {
  assert.equal(sanitizeMarkdownHtml('<img src=x onerror=alert(1)>'), '')
  assert.equal(sanitizeMermaidSvg('<svg onload="alert(1)"></svg>'), '')
  assert.equal(sanitizeMermaidSvg('<svg></svg>', {}), '')
  assert.equal(sanitizeMarkdownHtml('<script>alert(1)</script>', {}), '')
})

test('CSS parses local fragment URLs including Unicode ids', () => {
  assert.match(sanitizeCss('url(#自定义渐变)', 'value'), /自定义渐变/u)
  assert.match(sanitizeCss('url(#marker-id)', 'value'), /#marker-id/u)
  assert.match(sanitizeCss('url("#ok")', 'value'), /#ok/u)
  assert.match(sanitizeCss('#fff', 'value'), /#fff/u)
  assert.match(sanitizeCss('rgb(1, 2, 3)', 'value'), /rgb/u)
})

test('CSS rejects remote URLs, escaped URL names, imports and image-set', () => {
  assert.equal(sanitizeCss('url(https://evil.invalid/a)', 'value'), '')
  assert.equal(sanitizeCss(String.raw`u\72l(https://evil.invalid/a)`, 'value'), '')
  assert.equal(sanitizeCss('url(data:image/png;base64,AAAA)', 'value'), '')
  assert.doesNotMatch(sanitizeCss('x{background-image:image-set("https://evil.invalid/a")}'), /image-set|https/u)
  assert.doesNotMatch(sanitizeCss('x{background-image:-webkit-image-set("https://evil.invalid/a")}'), /image-set|https/u)
  const imported = sanitizeCss('@import "https://evil.invalid/style.css";x{fill:red}')
  assert.doesNotMatch(imported, /import|https/u)
  assert.match(imported, /fill:red/u)
})

test('CSS rejects malformed values instead of returning unsafe source', () => {
  assert.equal(sanitizeCss('u\\72l(https://evil.invalid/a)', 'value'), '')
  assert.doesNotMatch(sanitizeCss('x{fill:url(https://evil.invalid/a)}'), /url|https/u)
  assert.equal(sanitizeCss('expression(alert(1))', 'value'), '')
  assert.doesNotMatch(sanitizeCss('style{behavior:url(#x)}'), /behavior|url/u)
})

test('SVG CSS id rewriting covers selectors and marker references', () => {
  const ids = new Map([['dependencyEnd', 'unique-dependencyEnd'], ['自定义渐变', 'unique-gradient']])
  const rewritten = rewriteCssIds('#dependencyEnd{marker-end:url(#dependencyEnd);fill:url(#自定义渐变)}', 'stylesheet', ids)
  assert.match(rewritten, /#unique-dependencyEnd/u)
  assert.match(rewritten, /#unique-dependencyEnd\)/u)
  assert.match(rewritten, /#unique-gradient/u)
  assert.equal(rewriteCssIds('url(#dependencyEnd)', 'value', ids), 'url(#unique-dependencyEnd)')
})

test('sequence message line CSS keeps matching the namespaced SVG root', () => {
  const ids = new Map([['dshmmd-svg-1', 'dshmmd-view-dshmmd-svg-1']])
  const rewritten = rewriteCssIds('#dshmmd-svg-1 .messageLine0{stroke:#555;stroke-width:1.5}', 'stylesheet', ids)
  assert.match(rewritten, /#dshmmd-view-dshmmd-svg-1 \.messageLine0/u)
  assert.match(rewritten, /stroke:#555/u)
  assert.match(rewritten, /stroke-width:1.5/u)
})

test('unsafe or malformed CSS declarations do not erase unrelated valid rules', () => {
  const css = sanitizeCss('.bad{background:url(https://evil.invalid/a)} .messageLine0{stroke:#555;stroke-width:1.5}')
  assert.doesNotMatch(css, /evil\.invalid/u)
  assert.match(css, /\.messageLine0/u)
  assert.match(css, /stroke:#555/u)
  const recovered = sanitizeCss('.messageLine0{stroke:#555;stroke-width:1.5} .broken{broken:::}')
  assert.match(recovered, /\.messageLine0/u)
  assert.match(recovered, /stroke:#555/u)
})
