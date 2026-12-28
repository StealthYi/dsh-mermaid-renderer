import YAML from 'yaml'
import { isMermaidLanguage } from './constants.js'

export function splitFrontmatter(text) {
  const value = String(text ?? '').replace(/^\uFEFF/, '')
  const lines = value.split(/\r?\n/)
  if (!/^---[ \t]*$/.test(lines[0] ?? '')) return undefined
  for (let index = 1; index < lines.length; index += 1) {
    if (/^(?:---|\.\.\.)[ \t]*$/.test(lines[index])) {
      return {
        source: lines.slice(1, index).join('\n'),
        body: lines.slice(index + 1).join('\n'),
      }
    }
  }
  return undefined
}

export function parseFrontmatterFields(source) {
  if (String(source ?? '').trim() === '') return {}
  try {
    const documents = YAML.parseAllDocuments(source, { maxAliasCount: 30, schema: 'core', logLevel: 'silent' })
    if (documents.length !== 1) return null
    const document = documents[0]
    if (document.errors.length > 0 || document.warnings.length > 0) return null
    const value = document.toJS({ maxAliasCount: 30 })
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
    return value
  } catch {
    return null
  }
}

export function frontmatterValue(value) {
  if (value === null) return '—'
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  try {
    return YAML.stringify(value).trim()
  } catch {
    return String(value)
  }
}

export function tokenText(token) {
  if (token === null || token === undefined) return ''
  if (Array.isArray(token)) return token.map(tokenText).join('')
  if (typeof token === 'string') return token
  if (Array.isArray(token.tokens) && token.tokens.length > 0) return token.tokens.map(tokenText).join('')
  if (typeof token.text === 'string') return token.text
  if (typeof token.raw === 'string') return token.raw
  return ''
}

export function headingSlug(text) {
  const slug = String(text ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'section'
}

export function createHeadingSlugger() {
  const used = new Map()
  return text => {
    const base = headingSlug(text)
    const count = used.get(base) ?? 0
    used.set(base, count + 1)
    return count === 0 ? base : `${base}-${count + 1}`
  }
}

export function classifyLink(destination) {
  const value = String(destination ?? '').trim()
  if (value === '' || /[\u0000-\u001f\u007f]/u.test(value)) return { kind: 'unsafe' }
  if (value.startsWith('#')) return { kind: 'anchor', href: value }
  // Drive letters are Windows paths, not URI schemes. Reject UNC and
  // protocol-relative URLs: they must never become native network links.
  if (/^(?:[A-Za-z]:[/\\]|\/(?![/\\]))/u.test(value)) return { kind: 'file', href: value }
  if (/^(?:[^:/\\]+[\\/])*[^:/\\]+:\d+(?::\d+|-\d+)?$/u.test(value)) return { kind: 'file', href: value }
  if (/^[/\\]{2}|^\\/u.test(value)) return { kind: 'unsafe' }
  if (/^(?:https?|mailto|tel):/iu.test(value)) {
    return { kind: 'external', href: value, browserLink: /^https?:/iu.test(value) }
  }
  if (/^[a-z][a-z\d+.-]*:/iu.test(value)) return { kind: 'unsafe' }
  return { kind: 'file', href: value }
}

export function isAbsolutePath(value) {
  return /^(?:[A-Za-z]:[/\\]|\/(?!\/))/u.test(value)
}

export function directoryOf(path) {
  const value = String(path ?? '')
  const match = /^(.*[/\\])[^/\\]*$/u.exec(value)
  return match?.[1] ?? ''
}

function decodedLocalDestination(destination) {
  const value = String(destination ?? '').trim()
  if (value === '') return undefined
  const suffix = value.search(/[?#]/u)
  try {
    return decodeURIComponent(suffix === -1 ? value : value.slice(0, suffix))
  } catch {
    return undefined
  }
}

/** Normalize only local path segments; never introduce a UNC share or a URI. */
export function normalizeLocalPath(value) {
  const path = String(value ?? '')
  const drive = /^([A-Za-z]:)[\\/]/u.exec(path)
  if (!drive && !/^\//u.test(path)) return undefined
  if (/^[/\\]{2}/u.test(path) || /[\u0000-\u001f\u007f]/u.test(path)) return undefined
  const separator = drive && path.includes('\\') ? '\\' : '/'
  const rest = drive ? path.slice(3) : path.slice(1)
  const parts = rest.split(/[/\\]/u)
  const output = []
  for (const part of parts) {
    if (part === '' || part === '.') continue
    // A colon in a path segment can introduce a Windows alternate stream.
    // The drive prefix above is the only colon accepted in a local filename.
    if (part.includes(':')) return undefined
    // Keep '..' intact. A symlinked directory can make lexical resolution name
    // a different file; DSH's Session filesystem owns canonical resolution.
    output.push(part)
  }
  const prefix = drive ? drive[1] + separator : '/'
  return prefix + output.join(separator) || (drive ? prefix : '/')
}

export function resolveLocalFileUrl(base, documentPath, destination) {
  const decoded = decodedLocalDestination(destination)
  if (decoded === undefined || decoded === '') return undefined
  if (/^[/\\]{2}|^\\/u.test(decoded)) return undefined
  if (/^[a-z][a-z\d+.-]*:/iu.test(decoded) && !/^[A-Za-z]:[/\\]/u.test(decoded)) return undefined
  let path = decoded
  if (!isAbsolutePath(path)) {
    if (documentPath === undefined || documentPath === '' || !isAbsolutePath(documentPath)) return undefined
    path = directoryOf(documentPath) + path
  }
  path = normalizeLocalPath(path)
  if (path === undefined) return undefined
  if (!/^https?:/u.test(base) && !String(base).startsWith('dsh-app://app/')) return undefined
  try {
    return new URL(`api/file?path=${encodeURIComponent(path)}`, base).href
  } catch {
    return undefined
  }
}

export function resolveMarkdownImageUrl(base, documentPath, destination) {
  const value = String(destination ?? '').trim()
  if (/^https?:/iu.test(value)) return value
  if (/^data:image\/(?:png|jpeg|gif|webp);base64,/iu.test(value)) return value
  return resolveLocalFileUrl(base, documentPath, value)
}

export function freshImageUrl(url, load) {
  try {
    const value = new URL(String(url ?? ''))
    if (!value.pathname.endsWith('/api/file')) return String(url ?? '')
    value.search = `${value.search === '' ? '?' : `${value.search}&`}load=${encodeURIComponent(String(load))}`
    return value.href
  } catch {
    return String(url ?? '')
  }
}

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

export function parseFileAddress(address) {
  try {
    const prefix = 'dsh-resource://file/'
    const value = String(address ?? '')
    if (!value.startsWith(prefix)) return undefined
    const suffix = value.slice(prefix.length).split(/[?#]/u)[0]
    const [scope, ...parts] = suffix.split('/')
    if (scope === 'session') {
      const [id, ...segments] = parts
      if (!id || segments.length === 0) return undefined
      return { scope, sessionId: decodeURIComponent(id), path: segments.map(decodeURIComponent).join('/') }
    }
    if (scope === 'absolute' && parts.length > 0) {
      const unc = parts[0] === '' && parts.length > 1
      const segments = (unc ? parts.slice(1) : parts).map(decodeURIComponent)
      if (segments.length === 0 || segments[0] === '') return undefined
      return { scope, path: (unc ? '//' : isDriveSegment(segments[0]) ? '' : '/') + segments.join('/') }
    }
  } catch {
    return undefined
  }
  return undefined
}

export function sessionFileAddress(sessionId, path) {
  const encode = segment => encodeURIComponent(segment).replace(/%3A/giu, ':')
  const normalized = String(path ?? '').replace(/\\/g, '/').replace(/^(?:\.\/)+/u, '')
  return `dsh-resource://file/session/${encode(sessionId)}/${normalized.split('/').map(encode).join('/')}`
}

function isDriveSegment(value) {
  return /^[A-Za-z]:$/u.test(String(value ?? ''))
}

export function parseMarkdownFileLink(destination) {
  const raw = String(destination ?? '').trim()
  const kind = classifyLink(raw)
  if (kind.kind !== 'file' || raw.includes('?')) return undefined
  const hash = raw.indexOf('#')
  const pathPart = hash < 0 ? raw : raw.slice(0, hash)
  let path
  try {
    path = decodeURIComponent(pathPart)
  } catch {
    return undefined
  }
  if (!path || /^[/\\]{2}|^\\/u.test(path) || /[\u0000-\u001f\u007f]/u.test(path)) return undefined
  const explicit = /^(?:[\\/]|\.{1,2}[\\/]|[a-z]:[\\/])/iu.test(path)
  const suffix = hash < 0 ? /:(\d+)(?::\d+|-\d+)?$/u.exec(pathPart) : null
  if (!explicit && !suffix && /^[a-z][a-z\d+.-]*:/iu.test(path)) return undefined
  if (suffix) path = path.slice(0, -suffix[0].length)
  if (!path) return undefined
  const fragment = hash < 0 ? '' : raw.slice(hash + 1)
  const match = suffix ?? (hash < 0 ? null : /^L(\d+)(?:-L(\d+))?$/u.exec(fragment))
  if (!match) return { path }
  const line = Number(match[1])
  const end = match[2] === undefined ? line : Number(match[2])
  return Number.isSafeInteger(line) && Number.isSafeInteger(end) && line >= 1 && end >= line
    ? { path, line } : { path }
}

export function resolveDocumentFilePath(source, absolutePath, target) {
  const value = String(target ?? '')
  if (!value || /^[/\\]{2}|^\\/u.test(value)) return undefined
  if (!isAbsolutePath(value) && /^[a-z][a-z\d+.-]*:/iu.test(value)) return undefined
  if (isAbsolutePath(value)) return normalizeLocalPath(value)
  const base = absolutePath || source?.path
  if (!base) return undefined
  const joined = directoryOf(base) + value
  return normalizeLocalPath(joined)
}

export function isMermaidCodeBlock(language) {
  return isMermaidLanguage(language)
}

export function readFileResource(useResource, resourceAddress) {
  // DSH's standard useResource takes the complete resource address directly.
  return typeof useResource === 'function' ? useResource(resourceAddress) : undefined
}

export function mermaidMarkdown(source) {
  const text = String(source ?? '').replace(/\s+$/u, '')
  const runs = text.match(/`+/gu) ?? []
  const length = Math.max(3, ...runs.map(run => run.length + 1))
  const fence = '`'.repeat(length)
  return `${fence}mermaid\n${text}\n${fence}`
}
