/**
 * Memory telemetry (added 5 Dec 2026 while hunting a slow memory leak in next-server).
 * Appends one JSON line per minute to /tmp/visitplane-mem.jsonl so we can see whether
 * heapUsed (JS objects) or external/arrayBuffers (native buffers) is what grows.
 * Read-only, tiny, and the timer is unref'd so it never keeps the process alive.
 */
import fs from 'node:fs'
import v8 from 'node:v8'
import dns from 'node:dns'
import net from 'node:net'
import { installEdgeStale } from './lib/server/edgeStale'

installEdgeStale()

const logPath = process.env.MEM_LOG_PATH || '/tmp/visitplane-mem.jsonl'
const mb = (n: number) => +(n / 1048576).toFixed(1)

const timer = setInterval(() => {
  try {
    const m = process.memoryUsage()
    const h = v8.getHeapStatistics()
    fs.appendFile(
      logPath,
      JSON.stringify({
        ts: new Date().toISOString(), pid: process.pid,
        rss_mb: mb(m.rss), heapUsed_mb: mb(m.heapUsed), heapTotal_mb: mb(m.heapTotal),
        external_mb: mb(m.external), arrayBuffers_mb: mb(m.arrayBuffers), heapLimit_mb: mb(h.heap_size_limit),
      }) + '\n',
      () => {},
    )
  } catch { /* never let telemetry break the server */ }
}, 60_000)
timer.unref()

/**
 * DNS stall fix (11 Dec 2026). On the mini PC about 1 in 25 DNS lookups took 5.2s
 * (the glibc default: one lost UDP query waits 5s before retrying), which made
 * server-side Supabase fetches time out and pages show "Visa data temporarily unavailable".
 * 1) RES_OPTIONS makes a lost query retry after 1s instead of 5s.
 * 2) Successful lookups are cached for 5 min, and a stale answer is served if a fresh
 *    lookup fails, so one bad DNS reply cannot take a page down.
 * Everything is wrapped so a problem here can never stop the server from starting.
 */
try {
  if (!process.env.RES_OPTIONS) process.env.RES_OPTIONS = 'timeout:1 attempts:3 rotate'

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Cb = (...args: any[]) => void
  const realLookup = dns.lookup
  const TTL_MS = 5 * 60 * 1000
  const cache = new Map<string, { args: unknown[]; exp: number }>()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cachedLookup: any = (hostname: string, options?: any, callback?: Cb) => {
    let opts = options
    let cb = callback
    if (typeof opts === 'function') { cb = opts; opts = {} }
    if (typeof opts === 'number') opts = { family: opts }
    if (typeof cb !== 'function' || typeof hostname !== 'string' || !hostname ||
        net.isIP(hostname) || hostname === 'localhost') {
      return realLookup(hostname, options, callback as Cb)
    }
    const key = `${hostname}|${opts?.family ?? 0}|${opts?.all ? 1 : 0}|${opts?.hints ?? 0}`
    const hit = cache.get(key)
    const now = Date.now()
    if (hit && hit.exp > now) {
      process.nextTick(() => cb!(null, ...hit.args))
      return undefined
    }
    return realLookup(hostname, opts, (err: Error | null, ...args: unknown[]) => {
      if (!err) {
        cache.set(key, { args, exp: now + TTL_MS })
        return cb!(err, ...args)
      }
      if (hit) return cb!(null, ...hit.args) // stale beats failing
      return cb!(err, ...args)
    })
  }
  // Keep promisify/other helpers working on the patched function.
  Object.defineProperty(cachedLookup, 'name', { value: 'lookup' })
  ;(dns as unknown as { lookup: unknown }).lookup = cachedLookup
} catch (e) {
  console.error('[dns-cache] not installed:', e)
}

/**
 * Fast restarts (29 Dec 2026). When the internet dropped, requests stuck waiting on
 * Supabase kept the old server from closing, so systemd waited 15s and killed it.
 * Nothing listened on the port in that time and visitors and Google got 502.
 * Next still closes cleanly when it can; after 3s we stop waiting.
 */
process.once('SIGTERM', () => {
  setTimeout(() => process.exit(143), 3000).unref()
})
