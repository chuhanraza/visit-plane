/**
 * /api/health — liveness + readiness probe for the self-hosted server.
 *
 * - 200 { ok: true }  → Node answers AND Supabase answered within 2.5 s.
 * - 503 { ok: false } → Supabase slow/unreachable (Node itself is alive).
 *
 * Uses the shared singleton client (no per-request createClient — that leaked
 * memory before) and a 1-row select. Never cached by Next or Cloudflare.
 * The watchdog should restart only when this request itself times out
 * (frozen event loop), not on 503 (an internet drop is not a Node problem).
 */
import { NextResponse } from 'next/server'
import { getPublicClient } from '@/lib/supabase/public'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' }
const DB_TIMEOUT_MS = 2500

export async function GET() {
  const started = Date.now()
  const mem = process.memoryUsage()
  const base = {
    uptime_sec: Math.floor(process.uptime()),
    rss_mb: Math.round(mem.rss / 1048576),
    heap_mb: Math.round(mem.heapUsed / 1048576),
  }

  try {
    const query = getPublicClient().from('destinations').select('id').limit(1)
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('db timeout')), DB_TIMEOUT_MS),
    )
    const { error } = (await Promise.race([query, timeout])) as { error: { message: string } | null }
    const latency_ms = Date.now() - started
    if (error) {
      return NextResponse.json({ ok: false, db: 'error', latency_ms, ...base }, { status: 503, headers: NO_STORE })
    }
    return NextResponse.json({ ok: true, db: 'ok', latency_ms, ...base }, { status: 200, headers: NO_STORE })
  } catch (e) {
    return NextResponse.json(
      { ok: false, db: 'unreachable', error: String(e).slice(0, 120), latency_ms: Date.now() - started, ...base },
      { status: 503, headers: NO_STORE },
    )
  }
}
