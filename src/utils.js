import { isMermaidLanguage } from './constants.js'

export function friendlyRenderError(error) {
  const message = error instanceof Error ? error.message : String(error ?? 'Unknown error')
  return message
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/^Error:\s*/i, '')
    .trim()
    .slice(0, 1200) || 'Unknown Mermaid error'
}

export function svgDimensions(svg) {
  const box = /viewBox\s*=\s*["']([^"']+)["']/iu.exec(svg)?.[1]
    ?.trim().split(/[\s,]+/u).map(Number)
  const width = /(?:^|\s)width\s*=\s*["']([\d.]+)(?:px)?["']/iu.exec(svg)?.[1]
  const height = /(?:^|\s)height\s*=\s*["']([\d.]+)(?:px)?["']/iu.exec(svg)?.[1]
  const naturalWidth = box?.length === 4 && Number.isFinite(box[2]) && box[2] > 0
    ? box[2] : Number(width)
  const naturalHeight = box?.length === 4 && Number.isFinite(box[3]) && box[3] > 0
    ? box[3] : Number(height)
  if (!Number.isFinite(naturalWidth) || !Number.isFinite(naturalHeight) || naturalWidth <= 0 || naturalHeight <= 0) {
    return undefined
  }
  return { width: Math.ceil(naturalWidth), height: Math.ceil(naturalHeight) }
}

export function fitScale(availableWidth, naturalWidth) {
  if (!Number.isFinite(availableWidth) || !Number.isFinite(naturalWidth) || naturalWidth <= 0) return 1
  return availableWidth <= 0 ? 1 : Math.max(Number.EPSILON, Math.min(1, availableWidth / naturalWidth))
}

export function clampZoom(value) {
  const number = Number(value)
  const minimum = arguments[1] === undefined ? 0.25 : Number(arguments[1])
  return Number.isFinite(number) ? Math.min(4, Math.max(minimum, number)) : 1
}

export function wheelZoomFactor(deltaY, deltaMode = 0, pageSize = 100) {
  const numericDelta = Number(deltaY)
  if (!Number.isFinite(numericDelta)) return 1
  const unit = deltaMode === 1 ? 16 : deltaMode === 2
    ? (Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 100)
    : 1
  const delta = Math.max(-40, Math.min(40, numericDelta * unit))
  return Math.exp(-delta * 0.01)
}

export function wheelZoom(current, deltaY, deltaMode = 0, pageSize = 100, minimum = 0.25) {
  const numericDelta = Number(deltaY)
  if (!Number.isFinite(numericDelta) || numericDelta === 0) return clampZoom(current, minimum)
  const unit = deltaMode === 1 ? 16 : deltaMode === 2
    ? (Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 100)
    : 1
  const magnitude = Math.abs(numericDelta * unit)
  // A normal mouse-wheel notch is about 100px. Small pixel deltas are trackpad
  // pinch events and retain smooth scaling instead of jumping a full 10%.
  if (deltaMode !== 0 || magnitude >= 40) {
    const notches = Math.min(3, Math.max(1, Math.round(magnitude / 100)))
    const direction = numericDelta < 0 ? 1 : -1
    return clampZoom(clampZoom(current, minimum) + direction * 0.1 * notches, minimum)
  }
  return clampZoom(clampZoom(current, minimum) * wheelZoomFactor(deltaY, deltaMode, pageSize), minimum)
}

export function panScrollPosition(startScroll, startPointer, pointer) {
  return startScroll - (pointer - startPointer)
}

export function flattenDictionary(value, prefix = '', output = {}) {
  for (const [key, entry] of Object.entries(value)) {
    const name = prefix ? `${prefix}.${key}` : key
    if (typeof entry === 'string') output[name] = entry
    else if (entry && typeof entry === 'object' && !Array.isArray(entry)) flattenDictionary(entry, name, output)
  }
  return output
}

export function isMermaidCodeBlock(language) {
  return isMermaidLanguage(language)
}

export function mermaidMarkdown(source) {
  const text = String(source ?? '').replace(/\s+$/u, '')
  const runs = text.match(/`+/gu) ?? []
  const length = Math.max(3, ...runs.map(run => run.length + 1))
  const fence = '`'.repeat(length)
  return `${fence}mermaid\n${text}\n${fence}`
}
