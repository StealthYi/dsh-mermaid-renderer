import React from 'react'
import { BUILTIN_MARKDOWN_KEY, MAX_DOCUMENT_LENGTH } from './constants.js'
import { MermaidDiagram } from './diagram.js'
import { isMermaidCodeBlock } from './utils.js'

const h = React.createElement

function findOriginalMarkdown(ctx) {
  return ctx.slots.entries('sidebar.right.tab.document').find(entry =>
    entry.options?.key === BUILTIN_MARKDOWN_KEY
    && (entry.options?.priority ?? 0) >= 0)?.component
}

function OfficialMermaidMarkdownBody({ props, Original, engine, t, primitives }) {
  const { MarkdownDelegateProvider, useMarkdownDelegate, FenceCodeBlock, FenceMathBlock } = primitives
  const existing = useMarkdownDelegate()
  const previousRenderCode = existing.renderCode
  const codeLabels = React.useMemo(() => ({
    copyLabel: props.t('code.copy'),
    copiedLabel: props.t('code.copied'),
    toolbarLabels: {
      codeLabel: props.t('codeBlock.title'),
      wrapLabel: props.t('codeBlock.wrap'),
      unwrapLabel: props.t('codeBlock.unwrap'),
    },
  }), [props.t])
  const renderCode = React.useCallback(fence => {
    if (isMermaidCodeBlock(fence.lang)) {
      return h('div', { className: 'dshmmd-document-fence' }, h(MermaidDiagram, {
        code: fence.code,
        streaming: fence.streaming,
        engine,
        useDocumentPortal: props.useDocumentPortal,
        t,
      }))
    }
    if (previousRenderCode) return previousRenderCode(fence)
    if (fence.lang === 'math' && !fence.streaming) return h(FenceMathBlock, { code: fence.code })
    return h(FenceCodeBlock, {
      lang: fence.lang,
      code: fence.code,
      streaming: fence.streaming,
      labels: codeLabels,
    })
  }, [codeLabels, engine, previousRenderCode, props.useDocumentPortal, t])
  const delegate = React.useMemo(() => ({ ...existing, renderCode }), [existing, renderCode])
  return h(MarkdownDelegateProvider, delegate, h(Original, props))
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
        (this.props.failureLabel || 'Mermaid inline rendering failed: ') + (this.error?.message || String(this.error))),
      h(this.props.Original, this.props.originalProps))
    return this.props.children
  }
}

export function createDocumentMarkdownWrapper({ ctx, engine, t, primitives }) {
  return function MermaidMarkdownBody(props) {
    let Original
    try { Original = findOriginalMarkdown(ctx) } catch { return null }
    const text = props.content?.kind === 'text' ? props.content.text : ''
    if (!text || text.length > MAX_DOCUMENT_LENGTH) return Original ? h(Original, props) : null
    return h(DocumentRendererBoundary, {
      key: props.resourceAddress,
      Original,
      originalProps: props,
      text,
      failureLabel: t('document.inlineRenderFailed'),
    }, h(OfficialMermaidMarkdownBody, { props, Original, engine, t, primitives }))
  }
}
