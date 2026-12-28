import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  classifyLink, clampZoom, createHeadingSlugger, directoryOf,
  fitScale, flattenDictionary, friendlyRenderError, frontmatterValue, freshImageUrl, headingSlug,
  isAbsolutePath, isMermaidCodeBlock, mermaidMarkdown, parseFileAddress, parseFrontmatterFields, parseMarkdownFileLink, readFileResource,
  resolveDocumentFilePath, resolveLocalFileUrl, resolveMarkdownImageUrl,
  panScrollPosition, sessionFileAddress, splitFrontmatter, svgDimensions, wheelZoom, wheelZoomFactor,
} from '../src/utils.js'
import { isMermaidLanguage } from '../src/constants.js'

test('recognizes Mermaid fence languages and info strings', () => {
  assert.equal(isMermaidLanguage('MERMAID'), true)
  assert.equal(isMermaidLanguage('mmd title="chart"'), false)
  assert.equal(isMermaidLanguage('mermaid-extra'), false)
  assert.equal(isMermaidLanguage('javascript'), false)
})

test('splits YAML frontmatter with BOM, LF and CRLF', () => {
  assert.deepEqual(splitFrontmatter('\uFEFF---\ntitle: 文档\n---\n# 正文'), { source: 'title: 文档', body: '# 正文' })
  assert.deepEqual(splitFrontmatter('---\r\ntitle: Test\r\n...\r\nBody'), { source: 'title: Test', body: 'Body' })
  assert.equal(splitFrontmatter('---\nnot closed'), undefined)
  assert.equal(splitFrontmatter('# ordinary Markdown'), undefined)
})

test('frontmatter is bounded and safe to display', () => {
  assert.deepEqual(parseFrontmatterFields('title: 标题'), { title: '标题' })
  assert.equal(parseFrontmatterFields('[1, 2]'), null)
  assert.equal(parseFrontmatterFields('a: !!js/function "function(){}"'), null)
  assert.equal(parseFrontmatterFields('---\na: 1\n---\n---'), null)
  const cyclic = parseFrontmatterFields('a: &a [1, *a]')
  assert.match(frontmatterValue(cyclic.a), /&a1/u)
  assert.doesNotThrow(() => frontmatterValue(cyclic.a))
})

test('headings keep Unicode and assign unique anchors', () => {
  assert.equal(headingSlug(' 中文 标题! '), '中文-标题')
  const slug = createHeadingSlugger()
  assert.equal(slug('步骤'), '步骤')
  assert.equal(slug('步骤'), '步骤-2')
  assert.equal(slug(' 步骤 '), '步骤-3')
})

test('classifies Windows, external and unsafe links', () => {
  assert.equal(classifyLink('X:\\example\\guide.md').kind, 'file')
  assert.equal(classifyLink('X:/example/guide.md').kind, 'file')
  assert.equal(classifyLink('/example/guide.md').kind, 'file')
  assert.equal(classifyLink('https://example.com').kind, 'external')
  assert.equal(classifyLink('mailto:a@example.com').kind, 'external')
  for (const url of ['javascript:alert(1)', 'ftp://example.com/a', '//evil.example/a', '\\\\server\\share\\a', '\\root-relative']) {
    assert.equal(classifyLink(url).kind, 'unsafe', url)
  }
})

test('local path handling preserves .. and rejects UNC and alternate streams', () => {
  assert.equal(isAbsolutePath('/example/a.md'), true)
  assert.equal(isAbsolutePath('//server/share'), false)
  assert.equal(directoryOf('X:\\example\\guide.md'), 'X:\\example\\')
  assert.equal(directoryOf('example/guide.md'), 'example/')
  assert.equal(directoryOf('guide.md'), '')
  assert.equal(resolveLocalFileUrl('https://app.example.test/', 'X:\\example\\guide.md', '../assets/a b.png'), 'https://app.example.test/api/file?path=X%3A%5Cexample%5C..%5Cassets%5Ca%20b.png')
  assert.equal(resolveLocalFileUrl('dsh-app://app/', 'X:\\example\\guide.md', 'img.png'), 'dsh-app://app/api/file?path=X%3A%5Cexample%5Cimg.png')
  assert.match(resolveLocalFileUrl('https://app.example.test/app/', '/example/guide.md', 'img.png'), /\/app\/api\/file\?path=%2Fexample%2Fimg\.png/u)
  for (const target of ['//evil.example/a.png', '%5c%5cserver\\share\\a.png', '%ZZ', 'https://example.com/a.png', 'X:\\example\\a:stream']) {
    assert.equal(resolveLocalFileUrl('https://app.example.test/', 'X:\\example\\guide.md', target), undefined, target)
  }
  assert.equal(resolveMarkdownImageUrl('https://app.example.test/', undefined, 'data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA')
})

test('Session file addresses roundtrip reserved characters and preserve source segments', () => {
  const address = sessionFileAddress('session 一', 'X:\\example\\a #? b.md')
  assert.equal(address, 'dsh-resource://file/session/session%20%E4%B8%80/X:/example/a%20%23%3F%20b.md')
  assert.deepEqual(parseFileAddress(address), { scope: 'session', sessionId: 'session 一', path: 'X:/example/a #? b.md' })
  assert.deepEqual(parseFileAddress('dsh-resource://file/absolute/X:/example/y.txt'), { scope: 'absolute', path: 'X:/example/y.txt' })
  assert.deepEqual(parseFileAddress('dsh-resource://file/absolute/example/a.txt'), { scope: 'absolute', path: '/example/a.txt' })
  assert.deepEqual(parseFileAddress('dsh-resource://file/absolute//server/share/x'), { scope: 'absolute', path: '//server/share/x' })
  assert.deepEqual(parseFileAddress('dsh-resource://file/absolute//etc/hosts'), { scope: 'absolute', path: '//etc/hosts' })
  assert.deepEqual(parseFileAddress('dsh-resource://file/absolute/etc/hosts'), { scope: 'absolute', path: '/etc/hosts' })
  assert.equal(parseFileAddress('https://example.com/a'), undefined)
})

test('document file links decode once and recognize line references', () => {
  assert.deepEqual(parseMarkdownFileLink('guide.md#L24-L30'), { path: 'guide.md', line: 24 })
  assert.deepEqual(parseMarkdownFileLink('guide.md:24:5'), { path: 'guide.md', line: 24 })
  assert.deepEqual(parseMarkdownFileLink('X:\\example\\guide.md:12'), { path: 'X:\\example\\guide.md', line: 12 })
  assert.deepEqual(parseMarkdownFileLink('a%20b.md'), { path: 'a b.md' })
  assert.deepEqual(parseMarkdownFileLink('guide.md#L0'), { path: 'guide.md' })
  assert.equal(parseMarkdownFileLink('//evil.example/a.md'), undefined)
  assert.equal(parseMarkdownFileLink('https://example.com/a.md'), undefined)
  assert.equal(parseMarkdownFileLink('guide.md?x=1'), undefined)
  assert.equal(parseMarkdownFileLink('%ZZ'), undefined)
})

test('document-relative links resolve beside the document, not the Session cwd', () => {
  const source = { scope: 'session', sessionId: 's1', path: 'X:/example/guide.md' }
  assert.equal(resolveDocumentFilePath(source, 'X:\\example\\guide.md', '../images/a.png'), 'X:\\example\\..\\images\\a.png')
  assert.equal(resolveDocumentFilePath(source, undefined, 'other.md'), 'X:/example/other.md')
  assert.equal(resolveDocumentFilePath(source, undefined, 'Y:\\other\\x.md'), 'Y:\\other\\x.md')
  assert.equal(resolveDocumentFilePath(source, undefined, '\\\\server\\share\\x.md'), undefined)
  assert.equal(resolveDocumentFilePath({ scope: 'session', sessionId: 's1', path: '/link/docs/a.md' }, '/link/docs/a.md', '../x.md'), '/link/docs/../x.md')
})

test('only actual Mermaid code blocks are eligible for rendering', () => {
  assert.equal(isMermaidCodeBlock('mermaid'), true)
  assert.equal(isMermaidCodeBlock('text'), false)
  assert.equal(isMermaidCodeBlock('js'), false)
  assert.equal(isMermaidCodeBlock('mmd'), false)
})

test('file resource hook receives the resource address directly', () => {
  const address = 'dsh-resource://file/session/s1/X:/example/a.md'
  const calls = []
  const useResource = value => { calls.push(value); return { value: { absolutePath: 'X:/example/a.md' } } }
  assert.deepEqual(readFileResource(useResource, address), { value: { absolutePath: 'X:/example/a.md' } })
  assert.deepEqual(calls, [address])
  assert.equal(readFileResource(undefined, address), undefined)
})

test('fit and zoom handle very wide diagrams without jumping to 25 percent', () => {
  assert.equal(fitScale(100, 10000), 0.01)
  assert.equal(fitScale(800, 200), 1)
  assert.equal(fitScale(0, 200), 1)
  assert.equal(clampZoom(0.012, 0.012), 0.012)
  assert.equal(clampZoom(10), 4)
  assert.equal(clampZoom(-1), 0.25)
  assert.equal(clampZoom('bad'), 1)
  assert.deepEqual(svgDimensions('<svg viewBox="0 0 100.2 80.1"></svg>'), { width: 101, height: 81 })
  assert.equal(svgDimensions('<svg width="100%"></svg>'), undefined)
  assert.equal(friendlyRenderError(new Error('\u001b[31mError: bad syntax\u001b[0m')), 'bad syntax')
})

test('Ctrl wheel zoom converts wheel units and stays monotonic', () => {
  assert.ok(wheelZoomFactor(-10) > 1)
  assert.ok(wheelZoomFactor(10) < 1)
  assert.equal(wheelZoomFactor(0), 1)
  assert.equal(wheelZoomFactor(NaN), 1)
  assert.ok(Math.abs(wheelZoomFactor(1, 1) - wheelZoomFactor(16, 0)) < 1e-12)
  assert.ok(Math.abs(wheelZoomFactor(1, 2, 200) - wheelZoomFactor(40, 0)) < 1e-12)
  assert.ok(wheelZoomFactor(-10000) > 1)
  assert.ok(wheelZoomFactor(10000) < 1)
  assert.ok(wheelZoom(1, -10) > 1)
  assert.ok(wheelZoom(1, 10) < 1)
  assert.equal(wheelZoom(1, -100), 1.1)
  assert.equal(wheelZoom(1, 100), 0.9)
  assert.equal(wheelZoom(1, -200), 1.2)
  assert.equal(wheelZoom(4, -1000), 4)
  assert.equal(wheelZoom(0.11, 1000, 0, 100, 0.1), 0.1)
})

test('locale resources flatten to the dotted keys used by DSH locale', async () => {
  for (const language of ['zh', 'en']) {
    const source = JSON.parse(await readFile(new URL(`../locale/${language}.json`, import.meta.url), 'utf8'))
    const dictionary = flattenDictionary(source)
    assert.equal(typeof dictionary['diagram.label'], 'string')
    assert.equal(typeof dictionary['document.streamingNotice'], 'string')
    assert.equal(typeof dictionary['document.openFileFailed'], 'string')
    assert.equal(typeof dictionary['document.taskDone'], 'string')
    assert.ok(Object.values(dictionary).every(value => typeof value === 'string'))
  }
})

test('copies a Mermaid source as a safe Markdown fence', () => {
  assert.equal(mermaidMarkdown('flowchart LR\nA-->B'), '```mermaid\nflowchart LR\nA-->B\n```')
  const source = 'flowchart LR\nA["```"] --> B["正常"]'
  assert.equal(mermaidMarkdown(source), '````mermaid\n' + source + '\n````')
})

test('local file images get fresh URLs without changing remote images', () => {
  assert.equal(freshImageUrl('https://app.example.test/api/file?path=X%3A%5Ca.png', 3), 'https://app.example.test/api/file?path=X%3A%5Ca.png&load=3')
  assert.equal(freshImageUrl('https://example.com/a.png', 3), 'https://example.com/a.png')
  assert.equal(freshImageUrl('bad', 3), 'bad')
})

test('right-drag panning moves the viewport opposite to pointer movement', () => {
  assert.equal(panScrollPosition(100, 300, 250), 150)
  assert.equal(panScrollPosition(100, 300, 350), 50)
  assert.equal(panScrollPosition(0, 300, 280), 20)
})
