import React from 'react'
import { MAX_SOURCE_LENGTH } from './constants.js'
import { ActionButton, MermaidDiagram, PluginStyles } from './diagram.js'
import { Icon } from './icons.js'
import { DEFAULT_MERMAID_SOURCE, DIAGRAM_SAMPLES } from './examples.js'
import { downloadBlob, exportSvgPng } from './export.js'
import { paletteFromElement } from './renderer.js'
import { friendlyRenderError, mermaidMarkdown } from './utils.js'

const h = React.createElement
const DRAFT_PREFIX = '@stealthyi/dsh-mermaid-renderer/workbench/'
const LEGACY_DRAFT_PREFIX = '@local/dsh-mermaid-renderer/workbench/'

function readDraft(sessionId, draftScope) {
  try {
    return window.localStorage.getItem(makeDraftKey(sessionId, draftScope))
      ?? window.localStorage.getItem(makeDraftKey(sessionId, draftScope, LEGACY_DRAFT_PREFIX))
      ?? DEFAULT_MERMAID_SOURCE
  } catch {
    return DEFAULT_MERMAID_SOURCE
  }
}

function makeDraftKey(sessionId, draftScope, prefix = DRAFT_PREFIX) {
  return prefix + String(sessionId ?? 'default') + '/' + String(draftScope ?? 'default')
}

export function MermaidWorkbenchTitle({ t }) {
  return t('workbench.title')
}

export function MermaidGuideIcon({ size = 18, ...props }) {
  return h('svg', {
    ...props, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  }, h('rect', { x: 3, y: 3, width: 6, height: 5, rx: 1.3 }),
  h('rect', { x: 15, y: 10, width: 6, height: 5, rx: 1.3 }),
  h('rect', { x: 3, y: 16, width: 6, height: 5, rx: 1.3 }),
  h('path', { d: 'M9 5.5h3V16M6 8v8M15 12.5h3' }))
}

export function MermaidWorkbench({ engine, useDocumentPortal, sessionId, draftScope, visible = true, t }) {
  const id = React.useId()
  const containerRef = React.useRef(null)
  const [code, setCode] = React.useState(() => readDraft(sessionId, draftScope))
  const [previewCode, setPreviewCode] = React.useState(code)
  const [previewRevision, setPreviewRevision] = React.useState(0)
  const [sample, setSample] = React.useState('flowchart')
  const [rendered, setRendered] = React.useState(undefined)
  const [exporting, setExporting] = React.useState(false)
  const [selfTesting, setSelfTesting] = React.useState(false)
  const [selfTestResults, setSelfTestResults] = React.useState([])
  const selfTestAbortRef = React.useRef(undefined)
  const [notice, setNotice] = React.useState(undefined)
  const codeRef = React.useRef(code)
  const noticeTimerRef = React.useRef(undefined)
  const mountedRef = React.useRef(true)
  const draftKey = makeDraftKey(sessionId, draftScope)
  codeRef.current = code
  const pending = code !== previewCode

  React.useEffect(() => {
    const timer = window.setTimeout(() => setPreviewCode(code), 350)
    return () => window.clearTimeout(timer)
  }, [code])

  React.useEffect(() => {
    setRendered(undefined)
    const timer = window.setTimeout(() => {
      try { window.localStorage.setItem(draftKey, code) } catch { notify('workbench.draftFailed') }
    }, 500)
    return () => window.clearTimeout(timer)
  }, [code, draftKey])

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      selfTestAbortRef.current?.abort()
      window.clearTimeout(noticeTimerRef.current)
      try { window.localStorage.setItem(draftKey, codeRef.current) } catch { /* Draft storage is optional. */ }
    }
  }, [draftKey])

  const notify = (key, detail) => {
    if (!mountedRef.current) return
    setNotice({ key, detail })
    window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = window.setTimeout(() => setNotice(undefined), 3000)
  }
  const handleRendered = React.useCallback(value => setRendered(value), [])
  const runSelfTest = async () => {
    if (selfTesting) {
      selfTestAbortRef.current?.abort()
      return
    }
    const controller = new AbortController()
    selfTestAbortRef.current = controller
    const names = Object.keys(DIAGRAM_SAMPLES)
    const initial = names.map(name => ({ name, status: 'pending' }))
    setSelfTesting(true)
    setSelfTestResults(initial)
    const results = [...initial]
    try {
      for (let index = 0; index < names.length; index += 1) {
        if (controller.signal.aborted) break
        const name = names[index]
        results[index] = { name, status: 'running' }
        setSelfTestResults([...results])
        const started = Date.now()
        try {
          const palette = paletteFromElement(containerRef.current)
          const result = await engine.render(DIAGRAM_SAMPLES[name].source, palette, {
            signal: controller.signal, label: t('diagram.label'),
          })
          results[index] = { name, status: 'passed', width: result.width, height: result.height, duration: Date.now() - started }
        } catch (error) {
          results[index] = { name, status: controller.signal.aborted ? 'cancelled' : 'failed', error: friendlyRenderError(error) }
        }
        setSelfTestResults([...results])
        await new Promise(resolve => window.setTimeout(resolve, 30))
      }
    } finally {
      if (selfTestAbortRef.current === controller) selfTestAbortRef.current = undefined
      if (mountedRef.current) {
        if (controller.signal.aborted) {
          setSelfTestResults(results.map(result => result.status === 'pending' || result.status === 'running'
            ? { ...result, status: 'cancelled' } : result))
        }
        setSelfTesting(false)
      }
    }
  }
  const selectSample = event => {
    const value = event.target.value
    setSample(value)
    const source = DIAGRAM_SAMPLES[value].source
    setCode(source)
    setPreviewCode(source)
    setRendered(undefined)
    setPreviewRevision(value => value + 1)
  }
  const renderNow = () => {
    setRendered(undefined)
    setPreviewCode(code)
    setPreviewRevision(value => value + 1)
  }
  const copy = async (markdown = false) => {
    try {
      await window.navigator.clipboard.writeText(markdown ? mermaidMarkdown(code) : code)
      notify(markdown ? 'workbench.markdownCopied' : 'diagram.copied')
    } catch {
      notify('workbench.copyFailed')
    }
  }
  const downloadSource = () => {
    try {
      downloadBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), 'diagram.mmd', window)
      notify('workbench.downloadStarted')
    } catch (error) {
      notify('workbench.exportFailed', friendlyRenderError(error))
    }
  }
  const downloadSvg = () => {
    if (!rendered) return
    try {
      downloadBlob(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + rendered.svg], { type: 'image/svg+xml;charset=utf-8' }), 'mermaid-diagram.svg', window)
      notify('workbench.downloadStarted')
    } catch (error) {
      notify('workbench.exportFailed', friendlyRenderError(error))
    }
  }
  const downloadPng = async () => {
    if (!rendered || exporting) return
    setExporting(true)
    notify('workbench.exporting')
    try {
      const blob = await exportSvgPng(rendered.svg, rendered.width, rendered.height, {
        background: rendered.background, windowScope: window,
      })
      downloadBlob(blob, 'mermaid-diagram.png', window)
      notify('workbench.downloadStarted')
    } catch (error) {
      notify('workbench.exportFailed', friendlyRenderError(error))
    } finally {
      setExporting(false)
    }
  }

  return h('div', { className: 'dshmmd-workbench', ref: containerRef },
    h(PluginStyles),
    h('header', { className: 'dshmmd-workbench-header' },
      h('h2', null, t('workbench.title')),
      h('p', null, t('workbench.description'))),
    h('div', { className: 'dshmmd-workbench-toolbar' },
      h('label', { htmlFor: `${id}-sample` }, t('workbench.sample')),
      h('select', { id: `${id}-sample`, className: 'dshmmd-select', value: sample, onChange: selectSample },
        Object.keys(DIAGRAM_SAMPLES).map(value => h('option', { value, key: value }, t(`samples.${value}`)))),
      h(ActionButton, { icon: 'copy', label: t('diagram.copy'), text: t('workbench.copySource'), onClick: () => copy(false) }),
      h(ActionButton, { icon: 'source', label: t('workbench.copyMarkdown'), text: t('workbench.copyMarkdown'), onClick: () => copy(true) }),
      h(ActionButton, { icon: 'download', label: t('workbench.downloadSource'), text: t('workbench.sourceFile'), onClick: downloadSource }),
      h(ActionButton, { icon: 'download', label: t('workbench.downloadSvg'), text: 'SVG', disabled: !rendered, onClick: downloadSvg }),
      h(ActionButton, { icon: 'download', label: t('workbench.downloadPng'), text: exporting ? t('workbench.exporting') : 'PNG', disabled: !rendered || exporting, onClick: downloadPng }),
      h(ActionButton, { icon: selfTesting ? 'close' : 'retry', label: t(selfTesting ? 'workbench.selfTestCancel' : 'workbench.selfTest'), text: t(selfTesting ? 'workbench.selfTestCancel' : 'workbench.selfTest'), onClick: runSelfTest })),
    notice ? h('div', { className: 'dshmmd-workbench-status', role: 'status', 'aria-live': 'polite' }, t(notice.key) + (notice.detail ? ` ${notice.detail}` : '')) : null,
    selfTestResults.length > 0 ? h('section', { className: 'dshmmd-self-test', 'aria-label': t('workbench.selfTest') },
      h('div', { className: 'dshmmd-section-heading' },
        h('h3', null, t('workbench.selfTest')),
        h('span', { role: 'status' }, t('workbench.selfTestSummary', {
          passed: selfTestResults.filter(result => result.status === 'passed').length,
          total: selfTestResults.length,
        }))),
      h('ul', null, selfTestResults.map(result => h('li', { key: result.name, 'data-test-status': result.status },
        h(Icon, { name: result.status === 'passed' ? 'check' : result.status === 'failed' ? 'error' : 'diagram' }),
        h('span', null, t(`samples.${result.name}`)),
        h('span', { className: 'dshmmd-self-test-detail' },
          result.status === 'passed' ? `${result.width}×${result.height} · ${result.duration}ms`
            : result.error || t(`workbench.selfTest${result.status[0].toUpperCase()}${result.status.slice(1)}`)))))) : null,
    h('div', { className: 'dshmmd-workbench-body' },
      h('section', { className: 'dshmmd-editor-panel' },
        h('div', { className: 'dshmmd-section-heading' },
          h('label', { htmlFor: `${id}-source` }, t('workbench.source')),
          h('span', null, `${code.length.toLocaleString()} ${t('workbench.characters')}`)),
        h('textarea', {
          id: `${id}-source`, className: 'dshmmd-source-editor', value: code,
          spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off', wrap: 'off',
          'aria-label': t('workbench.source'), 'aria-describedby': `${id}-hint`,
          onChange: event => setCode(event.target.value),
          onKeyDown: event => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); renderNow() }
          },
        }),
        h('div', { className: 'dshmmd-editor-footer' },
          h('span', { id: `${id}-hint` }, t('workbench.keyboardHint')),
          h('div', { className: 'dshmmd-actions' },
            h(ActionButton, { icon: 'close', label: t('workbench.clear'), text: t('workbench.clear'), onClick: () => { setCode(''); setPreviewCode(''); setRendered(undefined) } }),
            h(ActionButton, { icon: 'retry', label: t('workbench.renderNow'), text: t('workbench.renderNow'), onClick: renderNow })))),
      h('section', { className: 'dshmmd-preview-panel' },
        h('div', { className: 'dshmmd-section-heading' },
          h('h3', null, t('workbench.preview')),
          h('span', { role: 'status' }, t(pending ? 'workbench.typing' : 'workbench.autoPreview'))),
        h(MermaidDiagram, {
          key: previewRevision, code: previewCode, engine, useDocumentPortal,
          onRendered: handleRendered, visible, t,
        }))),
    h('p', { className: 'dshmmd-workbench-privacy' }, h(Icon, { name: 'diagram' }), t('workbench.privacy')),
    code.length > MAX_SOURCE_LENGTH ? h('p', { className: 'dshmmd-workbench-status', role: 'alert' }, t('diagram.tooLarge')) : null)
}
