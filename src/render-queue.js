export function createRenderQueue({ maxCacheEntries = 48 } = {}) {
  const cache = new Map()
  const pendingEntries = new Set()
  let queue = Promise.resolve()
  let disposed = false

  const cancelled = () => new DOMException('Rendering cancelled', 'AbortError')
  const forCaller = (entry, signal) => {
    if (entry.settled) return entry.promise
    entry.waiters += 1
    let released = false
    const release = () => {
      if (released) return
      released = true
      entry.waiters -= 1
      if (entry.waiters === 0 && !entry.settled) entry.abort()
    }
    return new Promise((resolve, reject) => {
      let settled = false
      const finish = (callback, value) => {
        if (settled) return
        settled = true
        signal?.removeEventListener('abort', abort)
        release()
        callback(value)
      }
      const abort = () => {
        finish(reject, cancelled())
      }
      signal?.addEventListener('abort', abort, { once: true })
      entry.promise.then(value => finish(resolve, value), error => finish(reject, error))
    })
  }

  const createEntry = (key, work) => {
    const controller = new AbortController()
    let resolve
    let reject
    const promise = new Promise((yes, no) => {
      resolve = yes
      reject = no
    })
    const entry = {
      key, controller, promise, waiters: 0, settled: false,
      resolve(value) {
        if (entry.settled) return
        entry.settled = true
        pendingEntries.delete(entry)
        if (controller.signal.aborted) {
          if (cache.get(key) === entry) cache.delete(key)
          reject(cancelled())
        } else resolve(value)
      },
      reject(error) {
        if (entry.settled) return
        entry.settled = true
        pendingEntries.delete(entry)
        if (cache.get(key) === entry) cache.delete(key)
        reject(error)
      },
      abort() {
        if (entry.settled) return
        if (!controller.signal.aborted) controller.abort(cancelled())
        entry.reject(cancelled())
      },
    }
    pendingEntries.add(entry)
    cache.set(key, entry)
    while (cache.size > maxCacheEntries) cache.delete(cache.keys().next().value)
    const result = queue.then(async () => {
      if (disposed || controller.signal.aborted) throw cancelled()
      try {
        return await work(controller.signal)
      } catch (error) {
        if (controller.signal.aborted) throw cancelled()
        throw error
      }
    })
    queue = result.then(value => entry.resolve(value), error => {
      entry.reject(controller.signal.aborted ? cancelled() : error)
    })
    return entry
  }

  return {
    enqueue(key, work, signal) {
      if (disposed) return Promise.reject(new Error('The rendering queue was disposed'))
      if (signal?.aborted) return Promise.reject(cancelled())
      let entry = cache.get(key)
      if (entry) {
        cache.delete(key)
        cache.set(key, entry)
      } else {
        entry = createEntry(key, work)
      }
      // Aborting one view never cancels another view sharing the same result.
      return forCaller(entry, signal)
    },
    dispose() {
      disposed = true
      cache.clear()
      for (const entry of pendingEntries) entry.abort()
      pendingEntries.clear()
    },
  }
}
