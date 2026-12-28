import test from 'node:test'
import assert from 'node:assert/strict'
import { createRenderQueue } from '../src/render-queue.js'

const deferred = () => {
  let resolve, reject
  const promise = new Promise((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}
const tick = () => new Promise(resolve => setImmediate(resolve))

test('serializes work because Mermaid configuration and DOM rendering are global', async () => {
  const queue = createRenderQueue()
  const gate = deferred()
  let active = 0, maximum = 0
  const work = async value => {
    active++
    maximum = Math.max(maximum, active)
    await gate.promise
    active--
    return value
  }
  const first = queue.enqueue('a', () => work('a'))
  const second = queue.enqueue('b', () => work('b'))
  await tick()
  assert.equal(active, 1)
  gate.resolve()
  assert.deepEqual(await Promise.all([first, second]), ['a', 'b'])
  assert.equal(maximum, 1)
})

test('deduplicates identical in-flight and cached work', async () => {
  const queue = createRenderQueue()
  let count = 0
  const work = async () => ({ count: ++count })
  assert.deepEqual(await Promise.all([queue.enqueue('same', work), queue.enqueue('same', work)]), [{ count: 1 }, { count: 1 }])
  assert.deepEqual(await queue.enqueue('same', work), { count: 1 })
  assert.equal(count, 1)
})

test('cancelling one caller never fails another caller sharing a diagram', async () => {
  const queue = createRenderQueue()
  const gate = deferred()
  const controller = new AbortController()
  let workSignal
  let count = 0
  const first = queue.enqueue('same', async signal => { count++; workSignal = signal; await gate.promise; return 'svg' }, controller.signal)
  const second = queue.enqueue('same', async () => 'unused')
  const rejected = assert.rejects(first, error => error.name === 'AbortError')
  await tick()
  controller.abort()
  await rejected
  assert.equal(workSignal.aborted, false)
  gate.resolve()
  assert.equal(await second, 'svg')
  assert.equal(count, 1)
})

test('repeated caller aborts do not over-release shared work', async () => {
  const queue = createRenderQueue()
  const gate = deferred()
  const firstController = new AbortController()
  const secondController = new AbortController()
  const thirdController = new AbortController()
  let workSignal
  const work = async signal => { workSignal = signal; return gate.promise }
  const first = queue.enqueue('same', work, firstController.signal)
  const second = queue.enqueue('same', work, secondController.signal)
  const third = queue.enqueue('same', work, thirdController.signal)
  const rejected = Promise.all([
    assert.rejects(first, error => error.name === 'AbortError'),
    assert.rejects(second, error => error.name === 'AbortError'),
  ])
  await tick()
  firstController.abort()
  firstController.abort()
  secondController.abort()
  secondController.abort()
  await rejected
  assert.equal(workSignal.aborted, false)
  gate.resolve('shared result')
  assert.equal(await third, 'shared result')
  thirdController.abort()
  assert.equal(workSignal.aborted, false)
  queue.dispose()
})

test('already-cancelled callers do no work', async () => {
  const queue = createRenderQueue()
  const controller = new AbortController()
  controller.abort()
  let count = 0
  await assert.rejects(queue.enqueue('a', () => { count++ }, controller.signal), error => error.name === 'AbortError')
  assert.equal(count, 0)
})

test('failed work is not cached and does not poison the queue', async () => {
  const queue = createRenderQueue()
  let count = 0
  await assert.rejects(queue.enqueue('bad', () => { count++; throw new Error('syntax') }), /syntax/u)
  assert.equal(await queue.enqueue('bad', () => { count++; return 'fixed' }), 'fixed')
  assert.equal(await queue.enqueue('next', () => 'ok'), 'ok')
  assert.equal(count, 2)
})

test('cancelling every waiter skips queued work', async () => {
  const queue = createRenderQueue()
  const gate = deferred()
  const active = queue.enqueue('active', () => gate.promise)
  const firstController = new AbortController()
  const secondController = new AbortController()
  let count = 0
  const first = queue.enqueue('queued', () => { count++; return 'unused' }, firstController.signal)
  const second = queue.enqueue('queued', () => { count++; return 'unused' }, secondController.signal)
  const rejected = Promise.all([
    assert.rejects(first, error => error.name === 'AbortError'),
    assert.rejects(second, error => error.name === 'AbortError'),
  ])
  await tick()
  firstController.abort()
  secondController.abort()
  await rejected
  gate.resolve()
  await active
  await tick()
  assert.equal(count, 0)
  queue.dispose()
})

test('cancelling every executing caller aborts work and does not cache its result', async () => {
  const queue = createRenderQueue()
  const gate = deferred()
  const firstController = new AbortController()
  const secondController = new AbortController()
  let workSignal
  let count = 0
  const work = async signal => {
    count += 1
    workSignal = signal
    await gate.promise
    return 'cancelled result'
  }
  const first = queue.enqueue('same', work, firstController.signal)
  const second = queue.enqueue('same', work, secondController.signal)
  const rejected = Promise.all([
    assert.rejects(first, error => error.name === 'AbortError'),
    assert.rejects(second, error => error.name === 'AbortError'),
  ])
  await tick()
  assert.equal(count, 1)
  firstController.abort()
  assert.equal(workSignal.aborted, false)
  secondController.abort()
  assert.equal(workSignal.aborted, true)
  await rejected
  gate.resolve()
  assert.equal(await queue.enqueue('same', () => { count += 1; return 'fresh result' }), 'fresh result')
  assert.equal(count, 2)
  queue.dispose()
})

test('dispose aborts active and queued work and rejects their callers', async () => {
  const queue = createRenderQueue()
  const gate = deferred()
  const firstController = new AbortController()
  const secondController = new AbortController()
  let activeSignal
  let queuedCount = 0
  const active = queue.enqueue('active', signal => { activeSignal = signal; return gate.promise }, firstController.signal)
  const queued = queue.enqueue('queued', () => { queuedCount += 1; return 'unused' }, secondController.signal)
  const rejected = Promise.all([
    assert.rejects(active, error => error.name === 'AbortError'),
    assert.rejects(queued, error => error.name === 'AbortError'),
  ])
  await tick()
  queue.dispose()
  await rejected
  assert.equal(activeSignal.aborted, true)
  gate.resolve()
  await tick()
  assert.equal(queuedCount, 0)
  await assert.rejects(queue.enqueue('new', () => 'unused'), /disposed/u)
})

test('cache is bounded and disposed queues start no new work', async () => {
  const queue = createRenderQueue({ maxCacheEntries: 2 })
  let count = 0
  await queue.enqueue('a', () => { count++; return 'a' })
  await queue.enqueue('b', () => 'b')
  await queue.enqueue('c', () => 'c')
  await queue.enqueue('a', () => { count++; return 'a' })
  assert.equal(count, 2)
  queue.dispose()
  await assert.rejects(queue.enqueue('d', () => 'd'), /disposed/u)
})
