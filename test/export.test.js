import test from 'node:test'
import assert from 'node:assert/strict'
import { pngOutputSize, exportSvgPng, downloadBlob } from '../src/export.js'

function withinRatioError(output, width, height) {
  assert.ok(Math.abs(output.width / output.height - width / height)
    <= (1 + width / height) / output.height + 1e-12)
}

test('pngOutputSize doubles normal dimensions by default', () => {
  assert.deepEqual(pngOutputSize(200, 100), { width: 400, height: 200, scale: 2 })
})

test('pngOutputSize honors fractional dimensions and requested scale', () => {
  const output = pngOutputSize(100.25, 50.5, { scale: 2 })
  assert.equal(output.width, 200)
  assert.equal(output.height, 101)
  assert.ok(output.scale > 1.99 && output.scale <= 2)
  withinRatioError(output, 100.25, 50.5)
})

test('pngOutputSize does not force enlargement below 1x', () => {
  assert.deepEqual(pngOutputSize(123, 77, { scale: 1 }), { width: 123, height: 77, scale: 1 })
  const output = pngOutputSize(101, 73, { scale: 0.5 })
  assert.equal(output.width, 50)
  assert.equal(output.height, 36)
  assert.ok(output.scale > 0 && output.scale <= 0.5)
  assert.ok(output.scale >= 0.5 - 1 / 73)
  assert.ok(output.width <= 101 && output.height <= 73)
})

test('pngOutputSize caps both width-limited and height-limited sides', () => {
  assert.deepEqual(pngOutputSize(5000, 1000, { scale: 2, maxSide: 3000, maxPixels: 16_000_000 }),
    { width: 3000, height: 600, scale: 0.6 })
  assert.deepEqual(pngOutputSize(1000, 5000, { scale: 2, maxSide: 2000, maxPixels: 16_000_000 }),
    { width: 400, height: 2000, scale: 0.4 })
})

test('pngOutputSize caps total pixels before allocation and retains the aspect ratio', () => {
  const output = pngOutputSize(4000, 3000, { scale: 2, maxSide: 8192, maxPixels: 4_000_000 })
  assert.equal(output.width, 2309)
  assert.equal(output.height, 1732)
  const idealScale = Math.sqrt(1 / 3)
  assert.ok(output.scale <= idealScale)
  assert.ok(output.scale >= idealScale - 1 / 3000)
  assert.ok(output.width * output.height <= 4_000_000)
  withinRatioError(output, 4000, 3000)
})

test('pngOutputSize bounds very large dimensions even with a large requested scale', () => {
  const output = pngOutputSize(1_000_000, 500_000, { scale: 100, maxSide: 4096, maxPixels: 8_000_000 })
  assert.deepEqual(output, { width: 4000, height: 2000, scale: 0.004 })
  assert.ok(output.width <= 4096 && output.height <= 4096)
  assert.ok(output.width * output.height <= 8_000_000)
})

test('pngOutputSize can represent a one-pixel limit for a square diagram', () => {
  assert.deepEqual(pngOutputSize(500, 500, { scale: 2, maxSide: 1, maxPixels: 1 }),
    { width: 1, height: 1, scale: 0.002 })
})

test('pngOutputSize handles maximum safe integer custom limits without a pixel-by-pixel loop', () => {
  const output = pngOutputSize(1, 1, {
    scale: Number.MAX_SAFE_INTEGER,
    maxSide: Number.MAX_SAFE_INTEGER,
    maxPixels: Number.MAX_SAFE_INTEGER,
  })
  assert.ok(output.width * output.height <= Number.MAX_SAFE_INTEGER)
  assert.ok(output.width <= Number.MAX_SAFE_INTEGER && output.height <= Number.MAX_SAFE_INTEGER)
  assert.ok(output.scale > 0 && output.scale <= Number.MAX_SAFE_INTEGER)
})

test('pngOutputSize preserves aspect ratio within integer rounding for varied diagrams', () => {
  for (const [width, height] of [[333, 111], [101, 53], [9, 13], [4000, 3000]]) {
    const output = pngOutputSize(width, height, { scale: 1.7, maxSide: 57, maxPixels: 1600 })
    assert.ok(Number.isSafeInteger(output.width) && output.width >= 1)
    assert.ok(Number.isSafeInteger(output.height) && output.height >= 1)
    withinRatioError(output, width, height)
  }
})

test('pngOutputSize returns a usable scale that fits both integer output dimensions', () => {
  for (const [width, height] of [[200, 100], [4000, 3000], [1_000_000, 500_000], [Number.MAX_VALUE, Number.MAX_VALUE]]) {
    const output = pngOutputSize(width, height, { scale: 3, maxSide: 8192, maxPixels: 16_000_000 })
    assert.ok(Number.isFinite(output.scale) && output.scale > 0 && output.scale <= 3)
    assert.ok(width * output.scale <= output.width + Number.EPSILON * output.width)
    assert.ok(height * output.scale <= output.height + Number.EPSILON * output.height)
    assert.ok(output.width <= 8192 && output.height <= 8192)
    assert.ok(output.width <= Math.floor(16_000_000 / output.height))
  }
})

test('pngOutputSize rejects invalid SVG dimensions', () => {
  for (const value of [0, -1, NaN, Infinity, -Infinity, null, undefined, '100', true, 1n]) {
    assert.throws(() => pngOutputSize(value, 100), /SVG width must/)
    assert.throws(() => pngOutputSize(100, value), /SVG height must/)
  }
})

test('pngOutputSize rejects invalid scales, options and limits', () => {
  for (const scale of [0, -1, NaN, Infinity, null, '2', true, 1n]) {
    assert.throws(() => pngOutputSize(100, 100, { scale }), /PNG scale must/)
  }
  for (const options of [null, 'bad', 1, []]) {
    assert.throws(() => pngOutputSize(100, 100, options), /PNG size options must/)
  }
  for (const value of [0, -1, NaN, Infinity, 1.5, '8192', null]) {
    assert.throws(() => pngOutputSize(100, 100, { maxSide: value }), /maxSide must/)
    assert.throws(() => pngOutputSize(100, 100, { maxPixels: value }), /maxPixels must/)
  }
})

test('pngOutputSize explicitly rejects unrepresentable empty outputs instead of silently enlarging', () => {
  assert.throws(() => pngOutputSize(1, 1, { scale: 0.5 }), /non-empty PNG/)
  assert.throws(() => pngOutputSize(1, 1000, { scale: 0.001 }), /non-empty PNG/)
  assert.throws(() => pngOutputSize(Number.MAX_VALUE, 1, { scale: 2, maxSide: 1, maxPixels: 1 }), /non-empty PNG/)
})

test('browser-only helpers report the missing real browser in Node without mocking a DOM', async () => {
  await assert.rejects(exportSvgPng('<svg xmlns="http://www.w3.org/2000/svg"/>', 100, 100), /browser window/)
  assert.throws(() => downloadBlob(new Blob(['test']), 'diagram.png'), /browser window/)
})
