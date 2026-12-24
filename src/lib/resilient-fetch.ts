/**
 * Fetch wrapper for the public (anon) Supabase client used by the SEO pages.
 *
 * Why: VisitPlane is self-hosted. When the host's internet drops, requests to
 * Supabase Cloud time out and the visa pages threw "Visa data temporarily
 * unavailable" (about 109k errors in 24 h on 3-4 Dec 2026).
 *
 * What it does (GET/HEAD only — reads, never writes):
 *  1. 2 tries: 5 s, then 10 s (a busy database gets one longer chance; still never a minute).
 *  2. Remembers the last good response per URL in memory.
 *  3. If every try fails, serves that last good response (up to 7 days old)
 *     so the page still renders with the last known data.
 * If nothing is remembered yet, the original error is thrown, so pages behave
 * exactly as before. Best effort: the memory is cleared when the server restarts.
 */

type Saved = { body: string; status: number; statusText: string; headers: [string, string][]; at: number }

const store = new Map<string, Saved>()
const MAX_ENTRIES = 100
const MAX_BODY_BYTES = 300_000
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000
const TRIES = 2
const TIMEOUT_MS = 5000

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function keyOf(input: RequestInfo | URL, init?: RequestInit): string {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const range = new Headers(init?.headers).get('range') ?? ''
  const prefer = new Headers(init?.headers).get('prefer') ?? ''
  return `${url}|${range}|${prefer}`
}

function remember(key: string, s: Saved) {
  if (store.has(key)) store.delete(key)
  store.set(key, s)
  while (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next().value
    if (oldest === undefined) break
    store.delete(oldest)
  }
}

export async function resilientFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase()
  if (method !== 'GET') return fetch(input, init)

  const key = keyOf(input, init)
  let lastErr: unknown

  for (let i = 0; i < TRIES; i++) {
    try {
      const res = await fetch(input, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS * (i + 1)) })
      // Read the body ONCE (no res.clone(): cloning tees the stream and keeps
      // native buffers alive) and hand the caller a fresh Response.
      const body = await res.text()
      const headers = Array.from(res.headers.entries()).filter(
        ([k]) => !['content-length', 'content-encoding', 'transfer-encoding'].includes(k.toLowerCase()),
      )
      if (res.ok && body.length <= MAX_BODY_BYTES) {
        remember(key, { body, status: res.status, statusText: res.statusText, headers, at: Date.now() })
      }
      const noBody = [204, 205, 304].includes(res.status)
      return new Response(noBody ? null : body, { status: res.status, statusText: res.statusText, headers })
    } catch (err) {
      lastErr = err
      if (i < TRIES - 1) await sleep(200)
    }
  }

  const saved = store.get(key)
  if (saved && Date.now() - saved.at <= MAX_AGE_MS) {
    console.warn('[resilient-fetch] Supabase unreachable — serving last good data for', key.split('|')[0].slice(0, 120))
    const headers = saved.headers.filter(([k]) => !['content-length', 'content-encoding', 'transfer-encoding'].includes(k.toLowerCase()))
    return new Response(saved.body, { status: saved.status, statusText: saved.statusText, headers })
  }
  throw lastErr
}
