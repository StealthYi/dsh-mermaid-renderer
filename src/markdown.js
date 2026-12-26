import React from 'react'
import { lexer } from 'marked'
import { BUILTIN_MARKDOWN_KEY, MAX_DOCUMENT_LENGTH } from './constants.js'
import { ActionButton, MermaidDiagram, PluginStyles } from './diagram.js'
import { Icon } from './icons.js'
import { sanitizeMarkdownHtml } from './security.js'
import {
  classifyLink, createHeadingSlugger, frontmatterValue, parseFileAddress, parseFrontmatterFields,
  parseMarkdownFileLink, resolveDocumentFilePath, resolveMarkdownImageUrl,
  sessionFileAddress, splitFrontmatter, tokenText, freshImageUrl, isAbsolutePath, friendlyRenderError, readFileResource, isMermaidCodeBlock,
} from './utils.js'

const h = React.createElement
const MarkdownContext = React.createContext(null)
let imageLoadSequence = 0

function annotateHeadings(tokens, slugger) {
  for (const token of tokens ?? []) {
    if (token.type === 'heading') token.headingId = slugger(tokenText(token))
    annotateHeadings(token.tokens, slugger)
    annotateHeadings(token.items, slugger)
    if (token.type === 'table') {
      for (const cell of token.header ?? []) annotateHeadings(cell.tokens, slugger)
      for (const row of token.rows ?? []) for (const cell of row) annotateHeadings(cell.tokens, slugger)
    }
  }
}

function prepareHtml(html, absolutePath, base, load, fileLinksEnabled) {
  const safe = sanitizeMarkdownHtml(html)
  if (!safe) return ''
  const parsed = new DOMParser().parseFromString(safe, 'text/html')
  for (const link of parsed.querySelectorAll('a')) {
    const href = link.getAttribute('href')
    const kind = classifyLink(href)
    link.removeAttribute('data-dshmmd-file')
    if (kind.kind === 'file') {
      link.removeAttribute('href')
      const target = parseMarkdownFileLink(href)
      if (target && fileLinksEnabled && (absolutePath || isAbsolutePath(target.path))) {
        link.setAttribute('data-dshmmd-file', href)
        link.setAttribute('role', 'link')
        link.setAttribute('tabindex', '0')
      }
    } else if (kind.kind === 'unsafe') link.removeAttribute('href')
    if (kind.kind === 'external') {
      link.setAttribute('href', kind.href)
      if (kind.browserLink) {
        link.setAttribute('target', '_blank')
        link.setAttribute('rel', 'noopener noreferrer')
      }
    }
  }
  for (const image of parsed.querySelectorAll('img')) {
    const source = resolveMarkdownImageUrl(base, absolutePath, image.getAttribute('src'))
    image.referrerPolicy = 'no-referrer'
    if (source) image.setAttribute('src', freshImageUrl(source, load))
    else image.removeAttribute('src')
  }
  return parsed.body.innerHTML
}

function SafeHtml({ html, inline = false }) {
  const context = React.useContext(MarkdownContext)
  const [load, setLoad] = React.useState(() => ++imageLoadSequence)
  const previousRevision = React.useRef(context.fileRevision)
  React.useEffect(() => {
    if (previousRevision.current !== context.fileRevision) {
      previousRevision.current = context.fileRevision
      setLoad(++imageLoadSequence)
    }
  }, [context.fileRevision])
  const markup = prepareHtml(html, context.absolutePath, context.base, load, !context.streaming)
  return h(inline ? 'span' : 'div', { dangerouslySetInnerHTML: { __html: markup } })
}

function MarkdownImage({ token }) {
  const context = React.useContext(MarkdownContext)
  const source = resolveMarkdownImageUrl(context.base, context.absolutePath, token.href)
  const [failed, setFailed] = React.useState(false)
  const [load, setLoad] = React.useState(() => ++imageLoadSequence)
  const previousRevision = React.useRef(context.fileRevision)
  React.useEffect(() => setFailed(false), [source])
  React.useEffect(() => {
    if (previousRevision.current !== context.fileRevision) {
      previousRevision.current = context.fileRevision
      setLoad(++imageLoadSequence)
      setFailed(false)
    }
  }, [context.fileRevision])
  const alt = tokenText(token)
  if (!source || failed) {
    return h('span', { className: 'dshmmd-image-unavailable', role: 'img', 'aria-label': alt || context.t('document.imageUnavailable') },
      context.t('document.imageUnavailable') + (alt ? `: ${alt}` : ''),
      source ? h(ActionButton, { icon: 'retry', label: context.t('document.retryImage'), onClick: () => { setLoad(++imageLoadSequence); setFailed(false) } }) : null)
  }
  return h('img', {
    src: freshImageUrl(source, load), alt, title: token.title || undefined, loading: 'lazy', decoding: 'async',
    referrerPolicy: 'no-referrer',
    onError: () => setFailed(true),
  })
}

function MarkdownLink({ token }) {
  const context = React.useContext(MarkdownContext)
  const kind = classifyLink(token.href)
  const children = renderInline(token.tokens ?? [{ type: 'text', text: token.text }])
  if (kind.kind === 'unsafe') return h(React.Fragment, null, children)
  if (kind.kind === 'file') {
    const target = parseMarkdownFileLink(token.href)
    if (context.streaming || (!context.absolutePath && !isAbsolutePath(target?.path))) {
      return h(React.Fragment, null, children)
    }
    return h('button', {
      type: 'button', className: 'dshmmd-file-link', title: token.title || target?.path,
      onClick: () => context.openFile(target),
    }, children)
  }
  return h('a', {
    href: kind.href, title: token.title || undefined,
    target: kind.browserLink ? '_blank' : undefined,
    rel: kind.browserLink ? 'noopener noreferrer' : undefined,
    onClick: event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      if (kind.kind === 'anchor') {
        event.preventDefault()
        context.openAnchor(kind.href)
      } else if (kind.browserLink) {
        event.preventDefault()
        context.openExternal(kind.href)
      }
    },
  }, children)
}

function renderInline(tokens = []) {
  return tokens.map((token, index) => {
    const key = `i-${index}`
    const children = token.tokens ? renderInline(token.tokens) : token.text ?? token.raw ?? ''
    switch (token.type) {
      case 'text':
      case 'escape': return h(React.Fragment, { key }, children)
      case 'strong': return h('strong', { key }, children)
      case 'em': return h('em', { key }, children)
      case 'del': return h('del', { key }, children)
      case 'codespan': return h('code', { key }, token.text)
      case 'br': return h('br', { key })
      case 'image': return h(MarkdownImage, { key, token })
      case 'link': return h(MarkdownLink, { key, token })
      case 'html': return h(SafeHtml, { key, html: token.text ?? token.raw, inline: true })
      default: return h(React.Fragment, { key }, children)
    }
  })
}

function MarkdownCode({ token }) {
  const context = React.useContext(MarkdownContext)
  const [feedback, setFeedback] = React.useState('')
  const timerRef = React.useRef(undefined)
  React.useEffect(() => () => window.clearTimeout(timerRef.current), [])
  const copy = async () => {
    try {
      await window.navigator.clipboard.writeText(token.text)
      setFeedback('code.copied')
    } catch {
      setFeedback('code.copyFailed')
    }
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setFeedback(''), 2000)
  }
  return h('div', { className: 'dshmmd-code' },
    h('div', { className: 'dshmmd-toolbar' },
      h('span', { className: 'dshmmd-code-language' }, token.lang || context.t('code.label')),
      h('div', { className: 'dshmmd-actions' }, h(ActionButton, {
        icon: feedback === 'code.copied' ? 'check' : 'copy',
        label: context.t('code.copy'), disabled: Boolean(feedback), onClick: copy,
      }))),
    feedback ? h('div', { className: 'dshmmd-notice', role: 'status' }, context.t(feedback)) : null,
    h('pre', { className: `dshmmd-source${context.wrap ? ' dshmmd-source-wrap' : ''}`, tabIndex: 0 }, h('code', null, token.text)))
}

function MarkdownTable({ token }) {
  const context = React.useContext(MarkdownContext)
  const alignment = index => ({ textAlign: token.align?.[index] || undefined })
  return h('div', { className: 'dshmmd-table-scroll', tabIndex: 0, role: 'region', 'aria-label': context.t('document.table') },
    h('table', null,
      h('thead', null, h('tr', null, token.header.map((cell, index) => h('th', { key: index, style: alignment(index), scope: 'col' }, renderInline(cell.tokens))))),
      h('tbody', null, token.rows.map((row, rowIndex) => h('tr', { key: rowIndex }, row.map((cell, index) => h('td', { key: index, style: alignment(index) }, renderInline(cell.tokens))))))))
}

function MarkdownBlock({ token, tokenKey }) {
  const context = React.useContext(MarkdownContext)
  const children = token.tokens ? renderBlocks(token.tokens, tokenKey) : token.text ?? token.raw ?? ''
  switch (token.type) {
    case 'space':
    case 'def': return null
    case 'heading': return h(`h${Math.min(6, Math.max(1, token.depth))}`, { id: token.headingId }, renderInline(token.tokens))
    case 'paragraph': return h('p', null, renderInline(token.tokens))
    case 'text': return h(React.Fragment, null, token.tokens ? renderInline(token.tokens) : token.text)
    case 'blockquote': return h('blockquote', null, children)
    case 'hr': return h('hr')
    case 'code':
      if (isMermaidCodeBlock(token.lang)) return h(MermaidDiagram, {
        code: token.text, streaming: context.streaming, engine: context.engine,
        useDocumentPortal: context.useDocumentPortal, visible: context.visible, t: context.t,
      })
      return h(MarkdownCode, { token })
    case 'html': return h(SafeHtml, { html: token.text ?? token.raw })
    case 'table': return h(MarkdownTable, { token })
    case 'list': {
      const items = token.items.map((item, index) => h('li', {
        key: index, className: item.task ? 'dshmmd-task-item' : undefined,
      },
        item.task ? h('input', { type: 'checkbox', checked: Boolean(item.checked), disabled: true, 'aria-label': context.t(item.checked ? 'document.taskDone' : 'document.taskTodo') }) : null,
        renderBlocks(item.tokens ?? [{ type: 'text', text: item.text }], `${tokenKey}-item-${index}`)))
      return h(token.ordered ? 'ol' : 'ul', { start: token.ordered ? token.start : undefined }, items)
    }
    default: return h(React.Fragment, null, children)
  }
}

function renderBlocks(tokens = [], prefix = 'md') {
  return tokens.map((token, index) => h(MarkdownBlock, { token, tokenKey: `${prefix}-${index}`, key: `${prefix}-${index}` }))
}

function Frontmatter({ split, t }) {
  if (!split || !split.source.trim()) return null
  const fields = parseFrontmatterFields(split.source)
  return h('section', { className: 'dshmmd-frontmatter', 'aria-label': t('document.frontmatter') },
    h('div', { className: 'dshmmd-frontmatter-title' }, t(fields === null ? 'document.invalidFrontmatter' : 'document.frontmatter')),
    fields && Object.keys(fields).length > 0
      ? h('dl', { className: 'dshmmd-frontmatter-fields' }, Object.entries(fields).map(([key, value]) => h(React.Fragment, { key },
        h('dt', null, key), h('dd', null, frontmatterValue(value)))))
      : h('pre', { className: 'dshmmd-frontmatter-source' }, split.source))
}

function CompatibleMarkdownDocument(props) {
  const rootRef = React.useRef(null)
  const [notice, setNotice] = React.useState('')
  const noticeTimerRef = React.useRef(undefined)
  const model = React.useMemo(() => {
    try {
      const split = splitFrontmatter(props.text)
      const tokens = lexer(split?.body ?? props.text, { gfm: true, breaks: false })
      annotateHeadings(tokens, createHeadingSlugger())
      return { split, tokens }
    } catch {
      return { split: undefined, tokens: null }
    }
  }, [props.text])
  React.useEffect(() => () => window.clearTimeout(noticeTimerRef.current), [])
  const report = key => {
    setNotice(key)
    window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 4000)
  }
  const openFile = target => {
    try {
      if (!target || props.source?.scope !== 'session') throw new Error('No source Session')
      const path = resolveDocumentFilePath(props.source, props.absolutePath, target.path)
      if (!path) throw new Error('No local path')
      const address = sessionFileAddress(props.source.sessionId, path)
      const opener = props.tab?.actions?.openResource
      if (typeof opener !== 'function') throw new Error('File opening is unavailable')
      opener(address, target.line === undefined ? undefined : { params: { line: target.line } })
      setNotice('')
    } catch {
      report('document.openFileFailed')
    }
  }
  const openExternal = href => {
    try {
      if (props.tab?.actions?.openTab) props.tab.actions.openTab('browser', { params: { url: href } })
      else props.openBrowser(href)
    } catch {
      try { props.openBrowser(href) } catch { report('document.openLinkFailed') }
    }
  }
  const openAnchor = href => {
    let id
    try { id = decodeURIComponent(href.slice(1)) } catch { report('document.anchorNotFound'); return }
    const target = [...(rootRef.current?.querySelectorAll('[id]') ?? [])].find(element => element.id === id)
    if (!target) { report('document.anchorNotFound'); return }
    try { target.scrollIntoView({ block: 'start' }) } catch { report('document.anchorNotFound') }
  }
  const setRoot = React.useCallback(element => {
    rootRef.current = element
    if (typeof props.scrollportRef === 'function') props.scrollportRef(element)
    else if (props.scrollportRef) props.scrollportRef.current = element
  }, [props.scrollportRef])
  const handleHtmlLink = event => {
    const element = event.target?.closest?.('a[href],a[data-dshmmd-file]')
    if (!element || !rootRef.current?.contains(element)) return
    const kind = classifyLink(element.getAttribute('href'))
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const file = element.getAttribute('data-dshmmd-file')
    if (file) {
      event.preventDefault()
      openFile(parseMarkdownFileLink(file))
      return
    }
    if (kind.kind === 'external' && kind.browserLink) {
      event.preventDefault()
      openExternal(kind.href)
    } else if (kind.kind === 'anchor') {
      event.preventDefault()
      openAnchor(kind.href)
    }
  }
  const context = {
    ...props,
    base: props.base ?? document.baseURI,
    openFile, openExternal, openAnchor,
  }
  return h(MarkdownContext.Provider, { value: context },
    h('div', { className: 'dshmmd-document', ref: setRoot, 'data-mermaid-document': '', onClick: handleHtmlLink,
      onKeyDown: event => {
        const element = event.target?.closest?.('a[data-dshmmd-file]')
        if (element && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          openFile(parseMarkdownFileLink(element.getAttribute('data-dshmmd-file')))
        }
      } },
      h(PluginStyles),
      notice ? h('div', { className: 'dshmmd-document-notice', role: 'status' }, props.t(notice)) : null,
      props.streaming ? h('div', { className: 'dshmmd-document-notice', role: 'status' }, props.t('document.streamingNotice')) : null,
      model.tokens ? h(Frontmatter, { split: model.split, t: props.t }) : null,
      model.tokens ? h('div', { className: 'dshmmd-markdown' }, renderBlocks(model.tokens))
        : h(React.Fragment, null,
          h('div', { className: 'dshmmd-error-title', role: 'alert' }, h(Icon, { name: 'error' }), props.t('document.invalidMarkdown')),
          h('pre', { className: 'dshmmd-source' }, props.text))))
}

class MarkdownBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidUpdate(previousProps) {
    if (this.state.failed && previousProps.text !== this.props.text) this.setState({ failed: false })
  }
  render() {
    if (this.state.failed) return h('div', { className: 'dshmmd-document' },
      h(PluginStyles),
      h('div', { className: 'dshmmd-error-title', role: 'alert' }, h(Icon, { name: 'error' }), this.props.t('document.invalidMarkdown')),
      h('pre', { className: 'dshmmd-source' }, this.props.text))
    return this.props.children
  }
}

export function createDocumentMarkdownWrapper({ ctx, engine, t, openBrowser }) {
  return function MermaidMarkdownBody(props) {
    let Original
    try {
      Original = ctx.slots.entries('sidebar.right.tab.document').find(entry =>
        entry.options?.key === BUILTIN_MARKDOWN_KEY
        && (entry.options?.priority ?? 0) >= 0)?.component
    } catch { return null }
    const text = props.content?.kind === 'text' ? props.content.text : ''
    // This viewer is explicitly selected as Markdown + Mermaid. Enter the
    // inline renderer directly instead of running a document-wide detection.
    if (!text || text.length > MAX_DOCUMENT_LENGTH) return Original ? h(Original, props) : null
    return h(DocumentRendererBoundary, {
      key: props.resourceAddress, Original, originalProps: props, text,
      failureLabel: t('document.inlineRenderFailed'),
    }, h(MermaidCompatibleBody, { props, engine, t, openBrowser }))
  }
}

function MermaidCompatibleBody({ props, engine, t, openBrowser }) {
  const text = props.content?.kind === 'text' ? props.content.text : ''
  const file = readFileResource(props.useResource, props.resourceAddress)
  const source = parseFileAddress(props.resourceAddress)
  const absolutePath = file?.value?.absolutePath || (isAbsolutePath(source?.path) ? source.path : undefined)
  const fileRevision = JSON.stringify(file?.value ?? null)
  let tabInfo
  try { tabInfo = typeof props.useTabInfo === 'function' ? props.useTabInfo() : undefined } catch { tabInfo = undefined }
  return h(MarkdownBoundary, { key: props.resourceAddress, text, t }, h(CompatibleMarkdownDocument, {
    text, absolutePath, fileRevision, source,
    resourceAddress: props.resourceAddress,
    scrollportRef: props.scrollportRef,
    wrap: props.wrap,
    streaming: !props.content.eof,
    engine, useDocumentPortal: props.useDocumentPortal, t,
    visible: tabInfo?.tab?.visible ?? true,
    tab: tabInfo?.tab,
    openBrowser,
  }))
}

class DocumentRendererBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidUpdate(previousProps) {
    if (this.state.failed && previousProps.text !== this.props.text) this.setState({ failed: false })
  }
  componentDidCatch(error) {
    this.error = error
  }
  render() {
    if (this.state.failed) return h(React.Fragment, null,
      h('div', { className: 'dshmmd-document-notice', role: 'alert' },
        (this.props.failureLabel || 'Mermaid inline rendering failed: ') + friendlyRenderError(this.error)),
      h(this.props.Original, this.props.originalProps))
    return this.props.children
  }
}
