import React from 'react'
import { Icon } from './icons.js'
import { PLUGIN_CSS } from './styles.js'
import { paletteFromElement, namespaceSvgRoot } from './renderer.js'
import { downloadBlob, exportSvgPng } from './export.js'
import { clampZoom, fitScale, panScrollPosition, wheelZoom } from './utils.js'

const h = React.createElement

export const PluginStyles = React.memo(function PluginStyles() {
  // Keep the style text owned by React so HMR updates do not retain stale CSS.
  return h('style', { 'data-dshmmd-styles': '' }, PLUGIN_CSS)
})

export function ActionButton({ icon, label, text, disabled, pressed, onClick }) {
  return h('button', {
    type: 'button', className: 'dshmmd-button', title: label, 'aria-label': label,
    disabled, 'aria-pressed': pressed, onClick,
  }, h(Icon, { name: icon }), text ? h('span', { className: 'dshmmd-button-text' }, text) : null)
}

export function DiagramFallback({ code, t }) {
  return h('div', { className: 'dshmmd-card' },
    h('div', { className: 'dshmmd-error' },
      h('div', { className: 'dshmmd-error-title' }, h(Icon, { name: 'error' }), t('diagram.failed'))),
    h('pre', { className: 'dshmmd-source', tabIndex: 0 }, code))
}

class DiagramBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidUpdate(previousProps) {
    if (this.state.failed && previousProps.code !== this.props.code) this.setState({ failed: false })
  }

  componentDidCatch() {
    this.props.onRendered?.(undefined)
  }

  render() {
    if (this.state.failed) {
      return h(DiagramFallback, { code: this.props.code, t: this.props.t })
    }
    return this.props.children
  }
}

function DiagramBody({ code, streaming = false, visible = true, engine, useDocumentPortal, onRendered, t }) {
  const containerRef = React.useRef(null)
  const stageRef = React.useRef(null)
  const svgHostRef = React.useRef(null)
  const displayPrefixRef = React.useRef(`dshmmd-view-${Math.random().toString(36).slice(2, 10)}`)
  const lightboxRef = React.useRef(null)
  const previousFocusRef = React.useRef(null)
  const scaleRef = React.useRef(1)
  const wheelFrameRef = React.useRef(undefined)
  const panStateRef = React.useRef(null)
  const suppressContextMenuRef = React.useRef(false)
  const cancelPendingWheel = () => {
    if (wheelFrameRef.current !== undefined) {
      window.cancelAnimationFrame(wheelFrameRef.current)
      wheelFrameRef.current = undefined
    }
  }
  const onRenderedRef = React.useRef(onRendered)
  onRenderedRef.current = onRendered
  const [state, setState] = React.useState({ status: 'loading' })
  const [rendering, setRendering] = React.useState(false)
  const [exportingPng, setExportingPng] = React.useState(false)
  const [showSource, setShowSource] = React.useState(false)
  const [zoom, setZoom] = React.useState(null)
  const [availableWidth, setAvailableWidth] = React.useState(0)
  const [feedback, setFeedback] = React.useState('')
  const [retry, setRetry] = React.useState(0)
  const [expanded, setExpanded] = React.useState(false)
  const [pannable, setPannable] = React.useState(false)
  const Portal = useDocumentPortal ? useDocumentPortal() : undefined
  const timersRef = React.useRef(new Set())
  const objectUrlsRef = React.useRef(new Set())
  const hasDiagram = state.status === 'ready'
  const hasError = state.status === 'error'
  const isWaiting = streaming && !hasDiagram

  React.useEffect(() => {
    const source = String(code ?? '')
    cancelPendingWheel()
    onRenderedRef.current?.(undefined)
    if (!source.trim() || source.length > 100_000) {
      setState({ status: 'error', kind: source.trim() ? 'tooLarge' : 'empty' })
      setRendering(false)
      return undefined
    }
    if (streaming) {
      setState({ status: 'waiting' })
      setRendering(false)
      return undefined
    }
    const controller = new AbortController()
    let live = true
    setRendering(true)
    setState(previous => previous.source === source ? previous : { status: 'loading', source })
    const timer = window.setTimeout(() => {
      const palette = paletteFromElement(containerRef.current)
      engine.render(source, palette, { signal: controller.signal, label: t('diagram.label') })
        .then(result => {
          if (!live) return
          setState({ status: 'ready', source, background: palette.background, ...result })
          setRendering(false)
          onRenderedRef.current?.({ source, background: palette.background, ...result })
        })
        .catch(error => {
          if (!live || error?.name === 'AbortError') return
          setState({ status: 'error', source, kind: error?.code === 'MERMAID_EXTERNAL_RESOURCE' ? 'externalResources' : undefined, detail: error?.message || String(error) })
          setRendering(false)
          onRenderedRef.current?.(undefined)
        })
    }, 120)
    return () => {
      live = false
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [code, streaming, retry, engine])

  React.useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined
    const measure = () => {
      const container = containerRef.current
      const width = Math.max(0, (container?.clientWidth ?? stage.clientWidth) - 32)
      setAvailableWidth(previous => Math.abs(previous - width) > 0.5 ? width : previous)
    }
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    observer?.observe(stage)
    window.addEventListener('resize', measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [hasDiagram, showSource, expanded])

  React.useEffect(() => {
    if (expanded && !hasDiagram) setExpanded(false)
  }, [expanded, hasDiagram])

  React.useEffect(() => {
    if (!visible && expanded) setExpanded(false)
  }, [visible, expanded])

  React.useEffect(() => {
    if (!expanded) return undefined
    previousFocusRef.current = document.activeElement
    const timer = window.setTimeout(() => lightboxRef.current?.querySelector('[data-mermaid-close]')?.focus(), 0)
    return () => {
      window.clearTimeout(timer)
      if (previousFocusRef.current?.isConnected && previousFocusRef.current.getClientRects().length) previousFocusRef.current.focus()
    }
  }, [expanded])

  React.useEffect(() => () => {
    for (const timer of timersRef.current) window.clearTimeout(timer)
    for (const url of objectUrlsRef.current) URL.revokeObjectURL(url)
    timersRef.current.clear()
    objectUrlsRef.current.clear()
  }, [])

  const scheduleCleanup = callback => {
    const timer = window.setTimeout(() => {
      callback()
      timersRef.current.delete(timer)
    }, 2000)
    timersRef.current.add(timer)
  }
  const notify = key => {
    setFeedback(key)
    scheduleCleanup(() => setFeedback(''))
  }
  const copySource = async () => {
    try {
      await window.navigator.clipboard.writeText(String(code ?? ''))
      notify('diagram.copied')
    } catch {
      setShowSource(true)
      notify('diagram.copyFailed')
    }
  }
  const downloadSvg = () => {
    try {
      const content = '<?xml version="1.0" encoding="UTF-8"?>\n' + state.svg
      const url = URL.createObjectURL(new Blob([content], { type: 'image/svg+xml;charset=utf-8' }))
      objectUrlsRef.current.add(url)
      const link = document.createElement('a')
      link.href = url
      link.download = 'mermaid-diagram.svg'
      link.click()
      notify('diagram.downloadStarted')
      scheduleCleanup(() => {
        URL.revokeObjectURL(url)
        objectUrlsRef.current.delete(url)
      })
    } catch {
      notify('diagram.downloadFailed')
    }
  }
  const downloadPng = async () => {
    if (!hasDiagram || exportingPng) return
    setExportingPng(true)
    notify('diagram.exportingPng')
    try {
      const blob = await exportSvgPng(state.svg, state.width, state.height, {
        background: state.background, windowScope: window,
      })
      downloadBlob(blob, 'mermaid-diagram.png', window)
      notify('diagram.pngStarted')
    } catch {
      notify('diagram.pngFailed')
    } finally {
      setExportingPng(false)
    }
  }

  const naturalWidth = hasDiagram ? state.width : 1
  const naturalHeight = hasDiagram ? state.height : 1
  const fittedScale = fitScale(availableWidth, naturalWidth)
  const scale = zoom === null ? fittedScale : zoom
  scaleRef.current = scale
  const minimumZoom = Math.min(0.25, fittedScale)
  const changeZoom = direction => {
    cancelPendingWheel()
    const next = clampZoom(scaleRef.current * (direction > 0 ? 1.25 : 0.8), minimumZoom)
    scaleRef.current = next
    setZoom(next)
  }
  const fitView = () => {
    cancelPendingWheel()
    scaleRef.current = fittedScale
    setZoom(null)
  }
  const sourceVisible = showSource || hasError
  React.useLayoutEffect(() => {
    const svg = svgHostRef.current?.querySelector('svg')
    if (svg) namespaceSvgRoot(svg, displayPrefixRef.current)
  }, [state.svg, expanded, hasDiagram, sourceVisible])

  React.useEffect(() => {
    const stage = stageRef.current
    if (!stage || !hasDiagram || sourceVisible) {
      setPannable(false)
      return undefined
    }
    const frame = window.requestAnimationFrame(() => {
      setPannable(stage.scrollWidth > stage.clientWidth + 1 || stage.scrollHeight > stage.clientHeight + 1)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [scale, hasDiagram, sourceVisible, expanded])

  React.useEffect(() => {
    const stage = stageRef.current
    if (!stage || !hasDiagram || sourceVisible) return undefined
    const onWheel = event => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      event.stopPropagation()
      if (!hasDiagram || sourceVisible) return
      const host = svgHostRef.current
      if (!host) return
      const logicalScale = scaleRef.current
      const nextScale = wheelZoom(logicalScale, event.deltaY, event.deltaMode, stage.clientHeight, minimumZoom)
      if (Math.abs(nextScale - logicalScale) < 1e-6) return
      const hostBounds = host.getBoundingClientRect()
      const renderedScale = naturalWidth > 0 && hostBounds.width > 0 ? hostBounds.width / naturalWidth : logicalScale
      const anchorX = event.clientX - hostBounds.left
      const anchorY = event.clientY - hostBounds.top
      const ratio = nextScale / renderedScale
      const clientX = event.clientX
      const clientY = event.clientY
      scaleRef.current = nextScale
      setZoom(nextScale)
      cancelPendingWheel()
      wheelFrameRef.current = window.requestAnimationFrame(() => {
        wheelFrameRef.current = undefined
        const nextHost = svgHostRef.current
        if (!nextHost) return
        const nextBounds = nextHost.getBoundingClientRect()
        stage.scrollLeft += nextBounds.left + anchorX * ratio - clientX
        stage.scrollTop += nextBounds.top + anchorY * ratio - clientY
      })
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      stage.removeEventListener('wheel', onWheel)
      cancelPendingWheel()
    }
  }, [hasDiagram, sourceVisible, expanded, minimumZoom])
  const notice = feedback || (isWaiting ? 'diagram.waiting' : rendering && hasDiagram ? 'diagram.loading' : '')

  const zoomActions = includeExpand => h(React.Fragment, null,
    h(ActionButton, { icon: 'zoomOut', label: t('diagram.zoomOut'), disabled: !hasDiagram || sourceVisible || scale <= minimumZoom, onClick: () => changeZoom(-1) }),
    h('span', { className: 'dshmmd-zoom-label', title: t('diagram.scale') }, hasDiagram ? `${Math.round(scale * 100)}%` : '—'),
    h(ActionButton, { icon: 'zoomIn', label: t('diagram.zoomIn'), disabled: !hasDiagram || sourceVisible || scale >= 4, onClick: () => changeZoom(1) }),
    h(ActionButton, { icon: 'fit', label: t('diagram.fit'), disabled: !hasDiagram || sourceVisible, onClick: fitView }),
    includeExpand ? h('button', {
      type: 'button', className: 'dshmmd-button', title: t('diagram.expand'), 'aria-label': t('diagram.expand'),
      disabled: !hasDiagram || sourceVisible || !Portal || !visible,
      onClick: () => setExpanded(true),
    }, h(Icon, { name: 'expand' })) : null)

  const stage = () => h('div', {
    className: `dshmmd-stage${pannable ? ' dshmmd-pannable' : ''}`, ref: stageRef, tabIndex: 0, 'aria-label': t('diagram.label'),
    title: t(pannable ? 'diagram.panHint' : 'diagram.wheelHint'),
    onPointerDown: event => {
      if (!pannable || event.button !== 2) return
      event.preventDefault()
      event.stopPropagation()
      const stage = event.currentTarget
      panStateRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        scrollLeft: stage.scrollLeft,
        scrollTop: stage.scrollTop,
        moved: false,
      }
      stage.setPointerCapture(event.pointerId)
    },
    onPointerMove: event => {
      const pan = panStateRef.current
      if (!pan || pan.pointerId !== event.pointerId) return
      event.preventDefault()
      event.stopPropagation()
      const stage = event.currentTarget
      const dx = event.clientX - pan.x
      const dy = event.clientY - pan.y
      if (Math.abs(dx) + Math.abs(dy) > 2) pan.moved = true
      stage.scrollLeft = panScrollPosition(pan.scrollLeft, pan.x, event.clientX)
      stage.scrollTop = panScrollPosition(pan.scrollTop, pan.y, event.clientY)
    },
    onPointerUp: event => {
      const pan = panStateRef.current
      if (!pan || pan.pointerId !== event.pointerId) return
      suppressContextMenuRef.current = pan.moved
      panStateRef.current = undefined
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    },
    onPointerCancel: event => {
      if (panStateRef.current?.pointerId === event.pointerId) panStateRef.current = undefined
    },
    onContextMenu: event => {
      if (panStateRef.current || suppressContextMenuRef.current) {
        event.preventDefault()
        suppressContextMenuRef.current = false
      }
    },
    onDoubleClick: () => { if (hasDiagram && Portal) setExpanded(true) },
  }, h('div', { className: 'dshmmd-canvas' },
    h('div', {
      className: 'dshmmd-svg-host', ref: svgHostRef,
      style: { width: naturalWidth * scale, height: naturalHeight * scale },
      dangerouslySetInnerHTML: { __html: state.svg },
    })))

  const handleDialogKey = event => {
    if (event.key === 'Escape') {
      event.preventDefault()
      setExpanded(false)
      return
    }
    if (event.key !== 'Tab') return
    const focusable = [...(lightboxRef.current?.querySelectorAll('button:not([disabled]),[tabindex="0"]') ?? [])]
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
  }

  return h('div', { className: 'dshmmd-card', ref: containerRef, 'data-mermaid-renderer': '' },
    h(PluginStyles),
    h('div', { className: 'dshmmd-toolbar' },
      h('div', { className: 'dshmmd-title' }, h(Icon, { name: 'diagram' }), h('span', null, t('diagram.label'))),
      h('div', { className: 'dshmmd-actions' },
        h(ActionButton, {
          icon: 'source', label: hasDiagram && sourceVisible ? t('diagram.diagram') : t('diagram.source'),
          text: hasDiagram && sourceVisible ? t('diagram.diagram') : t('diagram.source'),
          pressed: sourceVisible, disabled: hasError,
          onClick: () => setShowSource(value => !value),
        }),
        h(ActionButton, { icon: 'copy', label: t('diagram.copy'), onClick: copySource }),
        h(ActionButton, { icon: 'download', label: t('diagram.download'), text: 'SVG', disabled: !hasDiagram, onClick: downloadSvg }),
        h(ActionButton, { icon: 'download', label: t('diagram.downloadPng'), text: exportingPng ? '…' : 'PNG', disabled: !hasDiagram || exportingPng, onClick: downloadPng }))),
    notice ? h('div', { className: 'dshmmd-notice', role: 'status', 'aria-live': 'polite' }, t(notice)) : null,
    hasError ? h('div', { className: 'dshmmd-error', role: 'alert' },
      h('div', { className: 'dshmmd-error-title' }, h(Icon, { name: 'error' }), t(state.kind === 'empty' ? 'diagram.empty' : state.kind === 'tooLarge' ? 'diagram.tooLarge' : state.kind === 'externalResources' ? 'diagram.externalResourcesBlocked' : 'diagram.failed')),
      state.detail ? h('pre', { className: 'dshmmd-error-detail' }, state.detail) : null,
      h('p', { className: 'dshmmd-error-hint' }, t('diagram.hint')),
      h(ActionButton, { icon: 'retry', label: t('diagram.retry'), text: t('diagram.retry'), onClick: () => setRetry(value => value + 1) })) : null,
    sourceVisible ? h('pre', { className: 'dshmmd-source', tabIndex: 0, 'aria-label': t('diagram.sourceTitle') }, code)
      : hasDiagram ? (expanded && Portal ? h('div', { className: 'dshmmd-state' }, t('diagram.expandedNotice')) : stage())
        : h('div', { className: 'dshmmd-state', role: 'status', 'aria-busy': rendering },
          rendering ? h('span', { className: 'dshmmd-spinner', 'aria-hidden': true }) : h(Icon, { name: 'diagram' }),
          h('span', null, t(isWaiting ? 'diagram.waiting' : 'diagram.loading'))),
    hasDiagram ? h('div', { className: 'dshmmd-footer' },
      h('div', { className: 'dshmmd-actions' }, zoomActions(true))) : null,
    visible && expanded && Portal && hasDiagram ? h(Portal, { onKeyDownCapture: handleDialogKey },
      h('div', { className: 'dshmmd-lightbox', role: 'dialog', 'aria-modal': true, 'aria-label': t('diagram.fullScreen'), ref: lightboxRef },
        h(PluginStyles),
        h('div', { className: 'dshmmd-lightbox-header' },
          h('div', { className: 'dshmmd-title' }, h(Icon, { name: 'diagram' }), h('span', null, t('diagram.fullScreen'))),
          h('div', { className: 'dshmmd-actions' }, zoomActions(false),
            h('button', { type: 'button', className: 'dshmmd-button', 'data-mermaid-close': '', onClick: () => setExpanded(false), 'aria-label': t('diagram.close'), title: t('diagram.close') }, h(Icon, { name: 'close' })))),
        stage())) : null)
}

export const MermaidDiagram = React.memo(function MermaidDiagram(props) {
  return h(DiagramBoundary, { code: props.code, t: props.t, onRendered: props.onRendered }, h(DiagramBody, props))
})

export function MermaidFence({ code, streaming, children, useDocumentPortal, t, engine }) {
  // The native Chat fence keeps its normal code block while tokens are arriving.
  if (streaming) return children
  return h('div', { className: 'dshmmd-chat' },
    h(MermaidDiagram, { code, streaming: false, engine, useDocumentPortal, t }))
}
