import DOMPurify from 'dompurify'
import { parse, generate, walk } from 'css-tree'

function browserScope(scope) {
  const candidate = scope ?? (typeof window === 'undefined' ? undefined : window)
  if (!candidate?.document || !candidate.DOMParser || !candidate.XMLSerializer) return undefined
  return candidate
}

function purifyFor(scope) {
  const purify = browserScope(scope)
  return purify ? DOMPurify(purify) : undefined
}

function isLocalFragment(value) {
  return /^#/u.test(String(value).trim()) && !/[\u0000-\u001f\u007f]/u.test(String(value))
}

/** Parse and regenerate CSS. Escapes are decoded by the parser, not guessed by regex. */
export function sanitizeCss(source, context = 'stylesheet') {
  let ast
  try {
    ast = parse(String(source ?? ''), {
      context,
      positions: false,
    })
    if (!ast) return ''
  } catch {
    return ''
  }
  walk(ast, (node, item, list) => {
    if (node.type === 'Atrule') {
      if (/^(?:import|namespace|font-face)$/iu.test(node.name)) list.remove(item)
      return
    }
    if (node.type === 'Declaration') {
      if (/^(?:behavior|-moz-binding)$/iu.test(node.property)) list.remove(item)
      else {
        let unsafe = false
        walk(node.value, child => {
          if (child.type === 'Raw') unsafe = true
          if (child.type === 'Url') {
            const value = child.value?.type === 'String' || typeof child.value === 'string'
              ? (child.value?.value ?? child.value) : ''
            if (!isLocalFragment(value ?? '')) unsafe = true
          }
          if (child.type === 'Function' && /(?:^|-)image-set$|^(?:expression|progid)$/iu.test(child.name)) unsafe = true
        })
        if (unsafe) list.remove(item)
      }
      return
    }
    if (node.type === 'Raw' && list && item) list.remove(item)
  })
  if (context === 'value') {
    let unsafe = false
    walk(ast, node => {
      if (node.type === 'Raw') unsafe = true
      if (node.type === 'Url') {
        const value = node.value?.type === 'String' || typeof node.value === 'string'
          ? (node.value?.value ?? node.value) : ''
        if (!isLocalFragment(value ?? '')) unsafe = true
      }
      if (node.type === 'Function' && /(?:^|-)image-set$|^(?:expression|progid)$/iu.test(node.name)) unsafe = true
    })
    if (unsafe) return ''
  }
  return generate(ast)
}

export function sanitizeMermaidSvg(svg, windowScope) {
  const scope = browserScope(windowScope)
  const purify = purifyFor(scope)
  if (!scope || !purify) return ''
  // Keep CSS outside DOMPurify's XML/markup heuristics. DOMPurify may empty
  // <style> content when generated CSS contains markup-like data URLs. Extract,
  // sanitize independently, then restore the valid style elements afterwards.
  const rawParsed = new scope.DOMParser().parseFromString(String(svg ?? ''), 'image/svg+xml')
  if (rawParsed.documentElement.localName !== 'svg' || rawParsed.querySelector('parsererror')) return ''
  const styles = []
  for (const style of [...rawParsed.querySelectorAll('style')]) {
    const css = sanitizeCss(style.textContent)
    if (css) styles.push(css)
    style.remove()
  }
  const rawWithoutStyles = new scope.XMLSerializer().serializeToString(rawParsed.documentElement)
  const clean = purify.sanitize(rawWithoutStyles, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ['style'],
    FORBID_TAGS: ['script', 'foreignObject', 'image', 'a', 'feImage', 'animate', 'animateMotion', 'animateTransform', 'set'],
    FORBID_ATTR: ['onload', 'onclick', 'onerror'],
    SAFE_FOR_XML: false,
  })
  const parsed = new scope.DOMParser().parseFromString(clean, 'image/svg+xml')
  if (parsed.documentElement.localName !== 'svg' || parsed.querySelector('parsererror')) return ''
  for (const style of parsed.querySelectorAll('style')) {
    style.textContent = sanitizeCss(style.textContent)
  }
  for (const css of [...styles].reverse()) {
    const style = parsed.createElementNS('http://www.w3.org/2000/svg', 'style')
    style.textContent = css
    parsed.documentElement.insertBefore(style, parsed.documentElement.firstChild)
  }
  for (const element of [parsed.documentElement, ...parsed.querySelectorAll('*')]) {
    for (const attribute of [...element.attributes]) {
      const name = attribute.localName.toLowerCase()
      if (name === 'style') {
        attribute.value = sanitizeCss(attribute.value, 'declarationList')
      } else if (name === 'href') {
        if (!isLocalFragment(attribute.value)) element.removeAttributeNode(attribute)
      } else if (/^(?:fill|stroke|filter|mask|clip-path|marker-start|marker-mid|marker-end|cursor)$/iu.test(name)) {
        // SVG presentation attributes are CSS values too. Parse escapes such as
        // u\\72l(...) using the same CSS grammar, rather than a literal regex.
        attribute.value = sanitizeCss(attribute.value, 'value')
        if (!attribute.value) element.removeAttributeNode(attribute)
      }
    }
  }
  return new scope.XMLSerializer().serializeToString(parsed.documentElement)
}

export function rewriteCssIds(source, context, ids) {
  const original = String(source ?? '')
  let ast
  try {
    ast = parse(original, { context, positions: false })
  } catch {
    // This function only rewrites already-sanitized CSS. Keep the safe source
    // rather than deleting the complete stylesheet on an unexpected parse error.
    return original
  }
  walk(ast, node => {
    if ((node.type === 'Id' || node.type === 'IdSelector') && ids.has(node.name)) node.name = ids.get(node.name)
    if (node.type === 'Url') {
      const value = node.value?.type === 'String' || typeof node.value === 'string'
        ? (node.value?.value ?? node.value) : ''
      if (String(value).startsWith('#') && ids.has(String(value).slice(1))) {
        const replacement = '#' + ids.get(String(value).slice(1))
        if (node.value?.type === 'String') node.value.value = replacement
        else node.value = replacement
      }
    }
  })
  return generate(ast)
}

export function sanitizeMarkdownHtml(html, windowScope) {
  const purify = purifyFor(windowScope)
  if (!purify) return ''
  return purify.sanitize(String(html ?? ''), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      'style', 'script', 'iframe', 'object', 'embed', 'form', 'input',
      'button', 'textarea', 'select', 'option', 'link', 'meta', 'base',
      'video', 'audio', 'source', 'track', 'area',
    ],
    FORBID_ATTR: ['style', 'ping', 'srcset'],
    SAFE_FOR_XML: true,
  })
}
