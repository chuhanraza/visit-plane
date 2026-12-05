/**
 * Memory telemetry (added 5 Dec 2026 while hunting a slow memory leak in next-server).
 * Appends one JSON line per minute to /tmp/visitplane-mem.jsonl so we can see whether
 * heapUsed (JS objects) or external/arrayBuffers (native buffers) is what grows.
 * Read-only, tiny, and the timer is unref'd so it never keeps the process alive.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const fs = await import('node:fs')
  const v8 = await import('node:v8')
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
}
