import { MAX_SOURCE_LENGTH } from './constants.js'
import { friendlyRenderError, svgDimensions } from './utils.js'
import { sanitizeMermaidSvg, rewriteCssIds } from './security.js'
import { createRenderQueue } from './render-queue.js'

const MAX_CACHE_ENTRIES = 48

export function paletteFromElement(element) {
  const styles = element && typeof getComputedStyle === 'function' ? getComputedStyle(element) : undefined
  return {
    dark: false,
    background: '#ffffff',
    surface: '#eef5ff',
    text: '#0b1f3a',
    secondary: '#12304f',
    border: '#12304f',
    accent: '#2563eb',
    success: '#1d4ed8',
    warning: '#60a5fa',
    error: '#dc2626',
    violet: '#1746a2',
    font: styles?.getPropertyValue('--dsw-font-family').trim()
      || styles?.fontFamily
      || 'system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif',
  }
}

export function mermaidConfig(palette) {
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    htmlLabels: false,
    arrowMarkerAbsolute: false,
    theme: 'base',
    fontFamily: palette.font,
    fontSize: 14,
    fontWeight: 'normal',
    suppressErrorRendering: true,
    maxTextSize: MAX_SOURCE_LENGTH,
    maxEdges: 1000,
    deterministicIds: false,
    deterministicIDSeed: undefined,
    secure: [
      'secure', 'securityLevel', 'startOnLoad', 'maxTextSize', 'maxEdges', 'suppressErrorRendering',
      'htmlLabels', 'theme', 'themeVariables', 'themeCSS', 'fontFamily', 'altFontFamily',
      'dompurifyConfig', 'arrowMarkerAbsolute', 'deterministicIds', 'deterministicIDSeed',
      'lazyLoadedDiagrams', 'loadExternalDiagramsAtStartup',
    ],
    flowchart: {
      htmlLabels: false,
      useMaxWidth: false,
      curve: 'basis',
      padding: 16,
      nodeSpacing: 30,
      rankSpacing: 38,
    },
    sequence: {
      useMaxWidth: false, wrap: true, htmlLabels: false, actorMargin: 45, diagramMarginX: 20, diagramMarginY: 18,
      actorFontFamily: palette.font, messageFontFamily: palette.font, noteFontFamily: palette.font,
      actorFontSize: 14, messageFontSize: 14, noteFontSize: 14,
    },
    class: { useMaxWidth: false },
    state: { useMaxWidth: false },
    er: { useMaxWidth: false },
    gantt: { useMaxWidth: false },
    pie: { useMaxWidth: false },
    themeVariables: {
      darkMode: palette.dark,
      background: palette.background,
      fontFamily: palette.font,
      fontSize: '14px',
      primaryColor: palette.surface,
      primaryTextColor: palette.text,
      primaryBorderColor: palette.border,
      secondaryColor: palette.background,
      secondaryTextColor: palette.text,
      secondaryBorderColor: palette.border,
      tertiaryColor: palette.surface,
      tertiaryTextColor: palette.text,
      tertiaryBorderColor: palette.border,
      textColor: palette.text,
      lineColor: palette.secondary,
      mainBkg: palette.surface,
      nodeTextColor: palette.text,
      nodeBorder: palette.border,
      clusterBkg: palette.background,
      clusterBorder: palette.border,
      edgeLabelBackground: palette.background,
      titleColor: palette.text,
      actorBkg: palette.surface,
      actorBorder: palette.border,
      actorTextColor: palette.text,
      actorLineColor: palette.border,
      signalColor: palette.secondary,
      signalTextColor: palette.text,
      labelBoxBkgColor: palette.surface,
      labelBoxBorderColor: palette.border,
      labelTextColor: palette.text,
      loopTextColor: palette.text,
      noteBkgColor: palette.surface,
      noteBorderColor: palette.warning,
      noteTextColor: palette.text,
      activationBkgColor: palette.background,
      activationBorderColor: palette.accent,
      sequenceNumberColor: palette.background,
      classText: palette.text,
      stateLabelColor: palette.text,
      stateBkg: palette.surface,
      labelBackgroundColor: palette.background,
      attributeBackgroundColorOdd: palette.surface,
      attributeBackgroundColorEven: palette.background,
      pie1: palette.accent,
      pie2: palette.success,
      pie3: palette.warning,
      pie4: palette.violet,
      pie5: palette.secondary,
      pie6: palette.error,
      pieTitleTextColor: palette.text,
      pieSectionTextColor: palette.text,
      pieLegendTextColor: palette.text,
      pieStrokeColor: palette.background,
      pieOuterStrokeColor: palette.border,
    },
  }
}

export function assertSafeMermaidSource(source) {
  const decoded = String(source ?? '')
    .replace(/&#(x[\da-f]+|\d+);/giu, (_, value) => {
      const code = value[0].toLowerCase() === 'x' ? parseInt(value.slice(1), 16) : Number(value)
      return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
    })
    .replace(/\\([\da-f]{1,6})\s?/giu, (_, value) => {
      const code = parseInt(value, 16)
      return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
    })
    .replace(/\\([^\n\r])/gu, '$1')
  const resourcePattern = /@import\b|url\s*\(\s*['"]?(?!\s*#)|\b(?:image-set|image|src)\s*\(|<\s*(?:img|image|a)\b[^>]*(?:src|href)\s*=|\bimg\s*:/iu
  // Scan the original text first: Mermaid comments inside quoted labels do
  // not terminate a comment, so stripping them before scanning is unsafe.
  const normalized = decoded
    .replace(/%%(?!\s*\{)[^\n\r]*/gu, '')
    .replace(/\/\*[\s\S]*?\*\//gu, '')
  if (resourcePattern.test(decoded) || resourcePattern.test(normalized)) {
    const error = new Error('External resource references are disabled in Mermaid diagrams')
    error.code = 'MERMAID_EXTERNAL_RESOURCE'
    throw error
  }
  return source
}

export function namespaceSvgRoot(root, prefix) {
  if (root.getAttribute('data-dshmmd-namespace') === prefix) return root
  const ids = new Map()
  for (const element of [root, ...root.querySelectorAll('[id]')]) {
    const id = element.getAttribute('id')
    if (id) ids.set(id, `${prefix}-${id}`)
  }
  for (const element of [root, ...root.querySelectorAll('*')]) {
    for (const attribute of [...element.attributes]) {
      const name = attribute.localName.toLowerCase()
      if (name === 'id' && ids.has(attribute.value)) attribute.value = ids.get(attribute.value)
      else if (name === 'href' && attribute.value.startsWith('#') && ids.has(attribute.value.slice(1))) {
        attribute.value = '#' + ids.get(attribute.value.slice(1))
      } else if (['aria-labelledby', 'aria-describedby', 'aria-owns', 'for'].includes(name)) {
        attribute.value = attribute.value.split(/\s+/u).map(id => ids.get(id) ?? id).join(' ')
      } else if (name === 'style') {
        attribute.value = rewriteCssIds(attribute.value, 'declarationList', ids)
      } else if (/^(?:fill|stroke|filter|mask|clip-path|marker-start|marker-mid|marker-end|cursor)$/iu.test(name)) {
        attribute.value = rewriteCssIds(attribute.value, 'value', ids)
      }
    }
    if (element.localName === 'style') element.textContent = rewriteCssIds(element.textContent, 'stylesheet', ids)
  }
  root.setAttribute('data-dshmmd-namespace', prefix)
  return root
}

function prepareSvg(svg, label, windowScope, palette) {
  const scope = windowScope ?? window
  const parsed = new scope.DOMParser().parseFromString(svg, 'image/svg+xml')
  const root = parsed.documentElement
  const dimensions = svgDimensions(svg)
  if (!dimensions || root.localName !== 'svg') throw new Error('Mermaid returned an invalid SVG')
  const instance = root.getAttribute('id') || 'diagram'
  namespaceSvgRoot(root, instance)
  // Sequence message lines have stroke="none" and rely on CSS. Keep them
  // visible even if a host, sanitizer, or future Mermaid build loses that CSS.
  for (const line of root.querySelectorAll('.messageLine0,.messageLine1')) {
    const dashed = /messageLine1/u.test(line.getAttribute('class') ?? '')
    line.setAttribute('stroke', palette.secondary)
    line.setAttribute('stroke-width', '1.5')
    line.setAttribute('fill', 'none')
    line.setAttribute('stroke-dasharray', dashed ? '3,3' : 'none')
  }
  for (const marker of root.querySelectorAll('marker')) {
    if (!/(?:arrowhead|crosshead|filled-head|solidTopArrowHead|solidBottomArrowHead|stickTopArrowHead|stickBottomArrowHead)$/u.test(marker.getAttribute('id') ?? '')) continue
    for (const path of marker.querySelectorAll('path')) {
      if (path.getAttribute('fill') !== 'none') path.setAttribute('fill', palette.secondary)
      path.setAttribute('stroke', palette.secondary)
    }
  }
  root.setAttribute('width', String(dimensions.width))
  root.setAttribute('height', String(dimensions.height))
  root.removeAttribute('style')
  root.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  root.setAttribute('focusable', 'false')
  root.setAttribute('role', 'img')
  root.setAttribute('aria-label', label)
  root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  return { svg: new scope.XMLSerializer().serializeToString(root), ...dimensions }
}

/**
 * Mermaid owns global configuration and creates temporary DOM nodes during
 * rendering. Serialize those operations and keep cache/queue lifetime local to
 * the Client plugin, rather than touching any Harness-owned DOM.
 */
export function createMermaidEngine({ windowScope, loadMermaid = () => import('mermaid') } = {}) {
  const renderQueue = createRenderQueue({ maxCacheEntries: MAX_CACHE_ENTRIES })
  let sequence = 0
  let disposed = false
  const instanceId = typeof windowScope?.crypto?.randomUUID === 'function'
    ? windowScope.crypto.randomUUID().slice(0, 8)
    : Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

  function render(source, palette, { signal, label = 'Mermaid diagram' } = {}) {
    const text = String(source ?? '').replace(/\r\n?/g, '\n').trim()
    if (signal?.aborted) return Promise.reject(new DOMException('Rendering cancelled', 'AbortError'))
    if (!text) return Promise.reject(new Error('Mermaid source is empty'))
    if (text.length > MAX_SOURCE_LENGTH) return Promise.reject(new Error('Mermaid source is too large'))
    if (disposed) return Promise.reject(new Error('The Mermaid renderer was disabled'))
    try { assertSafeMermaidSource(text) } catch (error) { return Promise.reject(error) }
    const key = JSON.stringify([text, palette, label])
    const scope = windowScope ?? window
    return renderQueue.enqueue(key, async workSignal => {
      const checkCancelled = () => {
        if (workSignal?.aborted) throw new DOMException('Rendering cancelled', 'AbortError')
      }
      if (disposed) throw new Error('The Mermaid renderer was disabled')
      checkCancelled()
      const { default: mermaid } = await loadMermaid()
      checkCancelled()
      mermaid.initialize(mermaidConfig(palette))
      const id = `dshmmd-svg-${instanceId}-${++sequence}`
      try {
        const rendered = await mermaid.render(id, text)
        checkCancelled()
        if (disposed) throw new Error('The Mermaid renderer was disabled')
        const svg = sanitizeMermaidSvg(rendered.svg, scope)
        if (!svg) throw new Error('The diagram could not be safely rendered')
        return prepareSvg(svg, label, scope, palette)
      } catch (error) {
        // Mermaid can leave its measurement element behind after a syntax error.
        scope.document.getElementById(id)?.remove()
        if (error?.name === 'AbortError') throw error
        throw new Error(friendlyRenderError(error))
      }
    }, signal)
  }

  return {
    render,
    dispose() {
      disposed = true
      renderQueue.dispose()
    },
  }
}
