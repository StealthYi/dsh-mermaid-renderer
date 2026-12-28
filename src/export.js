const DEFAULT_MAX_SIDE = 8192
const DEFAULT_MAX_PIXELS = 16_000_000
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
const IMAGE_LOAD_TIMEOUT = 30_000
const DOWNLOAD_URL_LIFETIME = 2000

function positiveFinite(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number greater than zero`)
  }
}

function positiveInteger(value, name) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive safe integer`)
  }
}

/**
 * Choose bounded integer PNG dimensions without changing the aspect ratio.
 * The returned scale is usable for uniform drawing, and never exceeds the
 * requested scale. Rounding can reduce each output side by less than one pixel.
 * An unrepresentable, non-empty PNG throws rather than silently upscaling.
 */
export function pngOutputSize(width, height, options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('PNG size options must be an object')
  }
  const { scale = 2, maxSide = DEFAULT_MAX_SIDE, maxPixels = DEFAULT_MAX_PIXELS } = options
  positiveFinite(width, 'SVG width')
  positiveFinite(height, 'SVG height')
  positiveFinite(scale, 'PNG scale')
  positiveInteger(maxSide, 'maxSide')
  positiveInteger(maxPixels, 'maxPixels')

  const longest = Math.max(width, height)
  // Normalize before computing the area so large inputs cannot overflow before
  // the limits are applied. Logs also remain usable for very thin diagrams.
  const logArea = Math.log(width / longest) + Math.log(height / longest)
  const pixelLimit = Math.exp((Math.log(maxPixels) - logArea) / 2)
  const requestedLongest = longest * scale
  const targetLongest = Math.min(requestedLongest, maxSide, pixelLimit)
  if (targetLongest < 1) {
    throw new RangeError('The requested scale and aspect ratio cannot produce a non-empty PNG. Increase scale or adjust the limits')
  }

  let usableScale
  if (Number.isFinite(requestedLongest) && requestedLongest > 0) {
    usableScale = scale * (targetLongest / requestedLongest)
  } else if (requestedLongest === Infinity) {
    usableScale = targetLongest / longest
  } else {
    throw new RangeError('The requested scale is too small to produce a non-empty PNG')
  }
  if (!Number.isFinite(usableScale) || usableScale <= 0) {
    throw new RangeError('The SVG dimensions cannot be represented by a finite PNG scale')
  }
  usableScale = Math.min(scale, usableScale)
  let outputWidth = Math.min(maxSide, Math.floor(width * usableScale))
  let outputHeight = Math.min(maxSide, Math.floor(height * usableScale))
  if (outputWidth < 1 || outputHeight < 1) {
    throw new RangeError('The requested scale and aspect ratio cannot produce a non-empty PNG. Increase scale or adjust the limits')
  }

  // Float rounding at the pixel limit can be off by a pixel. Integer division
  // checks the exact bound, including callers with very large custom limits.
  while (outputWidth > Math.floor(maxPixels / outputHeight)) {
    // Reduce the longer side directly to its exact integer bound; never walk
    // down billions of pixels when a caller raises both custom limits.
    if (outputWidth >= outputHeight) {
      const limitedWidth = Math.floor(maxPixels / outputHeight)
      if (limitedWidth < 1) throw new RangeError('The aspect ratio and pixel limit cannot produce a non-empty PNG')
      outputWidth = limitedWidth
    } else {
      const limitedHeight = Math.floor(maxPixels / outputWidth)
      if (limitedHeight < 1) throw new RangeError('The aspect ratio and pixel limit cannot produce a non-empty PNG')
      outputHeight = limitedHeight
    }
  }
  return {
    width: outputWidth,
    height: outputHeight,
    scale: Math.min(scale, outputWidth / width, outputHeight / height),
  }
}

function browserWindow(windowScope, purpose) {
  const scope = windowScope ?? (typeof window === 'undefined' ? undefined : window)
  if (!scope?.document || typeof scope.document.createElement !== 'function'
    || typeof scope.Blob !== 'function' || typeof scope.setTimeout !== 'function'
    || !scope.URL || typeof scope.URL.createObjectURL !== 'function'
    || typeof scope.URL.revokeObjectURL !== 'function') {
    throw new Error(`${purpose} requires a browser window with document, Blob, object URLs, and timers`)
  }
  return scope
}

function errorMessage(error) {
  return (error instanceof Error ? error.message : String(error ?? 'Unknown error')) || 'Unknown error'
}

function operationError(message, cause) {
  return new Error(`${message}: ${errorMessage(cause)}`, { cause })
}

function throwFailures(primary, cleanupErrors, prefix) {
  if (cleanupErrors.length === 0) {
    if (primary) throw primary
    return
  }
  if (primary) {
    throw new AggregateError([primary, ...cleanupErrors], `${prefix}: ${errorMessage(primary)}; resource cleanup also failed`, { cause: primary })
  }
  if (cleanupErrors.length === 1) throw cleanupErrors[0]
  throw new AggregateError(cleanupErrors, `${prefix}: resource cleanup failed`)
}

function releaseUrl(scope, url, errors, message) {
  try {
    scope.URL.revokeObjectURL(url)
  } catch (error) {
    errors.push(operationError(message, error))
  }
}

/**
 * This module deliberately does NOT sanitize SVG. The caller MUST supply SVG
 * already cleaned by sanitizeMermaidSvg or returned by createMermaidEngine.render.
 * width/height must be its known natural dimensions (the renderer result).
 *
 * Real browser Image, Blob, DOMParser/XMLSerializer and Canvas 2D are required.
 * Returns a PNG Blob, transparent unless background is a Canvas CSS color.
 * Output is capped at 8192 per side / 16 million pixels, with default scale 2.
 */
export async function exportSvgPng(svg, width, height, {
  scale = 2,
  background,
  windowScope = typeof window === 'undefined' ? undefined : window,
} = {}) {
  if (typeof svg !== 'string' || !svg.trim()) {
    throw new TypeError('PNG export requires a non-empty, sanitized SVG string')
  }
  const output = pngOutputSize(width, height, { scale })
  if (background !== undefined && (typeof background !== 'string' || !background.trim())) {
    throw new TypeError('PNG background must be a non-empty Canvas CSS color string')
  }
  const scope = browserWindow(windowScope, 'PNG export')
  if (typeof scope.Image !== 'function' || typeof scope.DOMParser !== 'function'
    || typeof scope.XMLSerializer !== 'function' || typeof scope.clearTimeout !== 'function') {
    throw new Error('PNG export requires a browser window with Image, Blob, DOMParser, XMLSerializer, Canvas, and object URL support')
  }

  const drawWidth = Math.min(output.width, width * output.scale)
  const drawHeight = Math.min(output.height, height * output.scale)
  let markup
  try {
    const parsed = new scope.DOMParser().parseFromString(svg.replace(/^\uFEFF/u, ''), 'image/svg+xml')
    const root = parsed.documentElement
    if (!root || root.localName !== 'svg' || root.namespaceURI !== SVG_NAMESPACE || parsed.querySelector('parsererror')) {
      throw new Error('A valid SVG root in the SVG namespace is required')
    }
    if (root.hasAttribute('viewBox')) {
      const box = root.getAttribute('viewBox').trim().split(/[\s,]+/u).map(Number)
      if (box.length !== 4 || !box.every(Number.isFinite) || box[2] <= 0 || box[3] <= 0) {
        throw new Error('The sanitized SVG has an invalid viewBox')
      }
    } else {
      root.setAttribute('viewBox', `0 0 ${width} ${height}`)
    }
    // Serialize a copy, not the caller's SVG. Setting the copied root's intrinsic
    // dimensions before Image loading avoids requesting a giant raster size.
    root.setAttribute('width', String(drawWidth))
    root.setAttribute('height', String(drawHeight))
    root.setAttribute('preserveAspectRatio', 'xMidYMid meet')
    if (!root.style || typeof root.style.setProperty !== 'function') {
      throw new Error('The browser cannot set intrinsic dimensions on the SVG root')
    }
    root.style.setProperty('width', `${drawWidth}px`, 'important')
    root.style.setProperty('height', `${drawHeight}px`, 'important')
    markup = '<?xml version="1.0" encoding="UTF-8"?>\n' + new scope.XMLSerializer().serializeToString(root)
  } catch (error) {
    throw operationError('PNG export could not parse the sanitized SVG', error)
  }

  let image
  try {
    image = new scope.Image()
    image.decoding = 'async'
  } catch (error) {
    throw operationError('PNG export could not create a browser Image', error)
  }
  let svgUrl
  let canvas
  let png
  let failure
  try {
    svgUrl = scope.URL.createObjectURL(new scope.Blob([markup], { type: 'image/svg+xml;charset=utf-8' }))
    await loadImage(scope, image, svgUrl)
    if (image.naturalWidth > output.width + 1 || image.naturalHeight > output.height + 1) {
      throw new Error('The sanitized SVG raster size exceeds the bounded PNG output')
    }
    let context
    try {
      canvas = scope.document.createElement('canvas')
      if (!canvas || typeof canvas.getContext !== 'function') throw new Error('The browser could not create a Canvas')
      canvas.width = output.width
      canvas.height = output.height
      context = canvas.getContext('2d')
    } catch (error) {
      throw operationError('PNG export could not allocate a Canvas 2D context', error)
    }
    if (!context) throw new Error('PNG export could not create a Canvas 2D context')
    try {
      context.imageSmoothingEnabled = true
      context.imageSmoothingQuality = 'high'
      if (background !== undefined) {
        // An invalid fillStyle leaves its previous value unchanged. Two distinct
        // sentinels distinguish that from any valid requested color, even if a
        // requested color happens to equal one of the sentinels.
        context.fillStyle = '#010203'
        context.fillStyle = background
        const first = context.fillStyle
        context.fillStyle = '#040506'
        context.fillStyle = background
        const second = context.fillStyle
        if (first !== second) throw new RangeError('PNG background must be a valid Canvas CSS color')
        context.fillStyle = background
        context.fillRect(0, 0, output.width, output.height)
      }
      context.drawImage(image, 0, 0, drawWidth, drawHeight)
    } catch (error) {
      throw operationError('PNG export could not draw the SVG on the Canvas', error)
    }
    // Await the asynchronous callback BEFORE releasing the image, URL or bitmap.
    png = await encodePng(canvas)
  } catch (error) {
    failure = error
  } finally {
    const cleanupErrors = []
    try {
      image.onload = null
      image.onerror = null
      if (typeof image.removeAttribute === 'function') image.removeAttribute('src')
      else image.src = ''
    } catch (error) {
      cleanupErrors.push(operationError('Could not release the exported SVG image', error))
    }
    if (svgUrl) releaseUrl(scope, svgUrl, cleanupErrors, 'Could not revoke the SVG object URL')
    if (canvas) {
      try {
        canvas.width = 0
        canvas.height = 0
      } catch (error) {
        cleanupErrors.push(operationError('Could not release the PNG Canvas', error))
      }
    }
    throwFailures(failure, cleanupErrors, 'PNG export failed')
  }
  return png
}

function loadImage(scope, image, url) {
  return new Promise((resolve, reject) => {
    let done = false
    let timer
    function settle(error) {
      if (done) return
      done = true
      try {
        scope.clearTimeout(timer)
      } catch (cleanupError) {
        error = error
          ? new AggregateError([error, cleanupError], `${errorMessage(error)}; could not cancel the SVG load timer`, { cause: error })
          : operationError('Could not cancel the SVG load timer', cleanupError)
      }
      image.onload = null
      image.onerror = null
      if (error) reject(error)
      else resolve()
    }
    image.onload = () => {
      if (!(image.naturalWidth > 0 && image.naturalHeight > 0)) {
        settle(new Error('The sanitized SVG loaded without usable image dimensions'))
      } else settle()
    }
    image.onerror = () => settle(new Error('The browser could not load the sanitized SVG for PNG export'))
    try {
      timer = scope.setTimeout(() => settle(new Error('SVG loading for PNG export timed out after 30 seconds')), IMAGE_LOAD_TIMEOUT)
      image.src = url
    } catch (error) {
      settle(operationError('Could not start loading the sanitized SVG for PNG export', error))
    }
  })
}

function encodePng(canvas) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(blob => {
        if (!blob) reject(new Error('The browser could not encode the Canvas as a PNG (toBlob returned null)'))
        else if (blob.type !== 'image/png') reject(new Error('The browser returned a non-PNG image format'))
        else resolve(blob)
      }, 'image/png')
    } catch (error) {
      reject(operationError('The browser could not encode the Canvas as a PNG', error))
    }
  })
}

/**
 * Trigger a real browser download. Object URLs are revoked after two seconds
 * to give the browser time to start consuming the Blob; no timers run in Node.
 * A detached anchor is clicked and removed without writing to the page body.
 * Invalid filenames throw, and path/control characters are replaced, not used
 * to choose a filesystem destination.
 */
export function downloadBlob(blob, filename, windowScope = typeof window === 'undefined' ? undefined : window) {
  const scope = browserWindow(windowScope, 'File download')
  const isBlob = blob && typeof blob === 'object'
    && (blob instanceof scope.Blob || Object.prototype.toString.call(blob) === '[object Blob]')
  if (!isBlob) throw new TypeError('downloadBlob requires a Blob')
  if (typeof filename !== 'string' || !filename.trim()) {
    throw new TypeError('Download filename must be a non-empty string')
  }
  const name = filename.trim().replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/gu, '-').replace(/[. ]+$/gu, '')
  if (!name) throw new TypeError('Download filename must contain a valid file name')

  let anchor
  let url
  let started = false
  let failure
  try {
    anchor = scope.document.createElement('a')
    if (!anchor || typeof anchor.click !== 'function') throw new Error('The browser could not create a download link')
    url = scope.URL.createObjectURL(blob)
    anchor.href = url
    anchor.download = name
    anchor.rel = 'noopener'
    anchor.hidden = true
    anchor.click()
    started = true
  } catch (error) {
    failure = operationError('The browser could not start the file download', error)
  }

  const cleanupErrors = []
  if (anchor) {
    try {
      anchor.remove()
    } catch (error) {
      cleanupErrors.push(operationError('Could not remove the temporary download link', error))
    }
  }
  if (url) {
    if (started) {
      try {
        scope.setTimeout(() => {
          try {
            scope.URL.revokeObjectURL(url)
          } catch (error) {
            // A delayed cleanup failure cannot be returned from this void API;
            // report it explicitly instead of swallowing an uncaught exception.
            (scope.console ?? globalThis.console)?.error?.('Could not revoke the download object URL', error)
          }
        }, DOWNLOAD_URL_LIFETIME)
      } catch (error) {
        cleanupErrors.push(operationError('Could not schedule the download object URL cleanup', error))
        releaseUrl(scope, url, cleanupErrors, 'Could not revoke the download object URL')
      }
    } else {
      releaseUrl(scope, url, cleanupErrors, 'Could not revoke the failed download object URL')
    }
  }
  throwFailures(failure, cleanupErrors, 'File download failed')
  return undefined
}
