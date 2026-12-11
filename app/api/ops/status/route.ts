/**
 * /api/ops/status — read-only status for the owner's automated monitor.
 *
 * Returns 404 (same as a missing page) unless the `x-vp-monitor` header matches
 * the secret kept on the server. Only a SHA-256 hash of the secret is readable
 * by this app (/etc/visitplane/monitor-token.sha256); the secret itself is
 * root-only. The JSON is written every 10 min by a root timer
 * (vp-ops-status.timer), so this route never needs sudo and never touches the
 * database or visa data.
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const HASH_FILE = '/etc/visitplane/monitor-token.sha256'
const STATUS_FILE = '/var/lib/visitplane/ops-status.json'
const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' }

function notFound() {
  return new Response('Not found', { status: 404, headers: NO_STORE })
}

export async function GET(request: Request) {
  const given = request.headers.get('x-vp-monitor')
  if (!given) return notFound()

  let wanted: string
  try {
    wanted = readFileSync(HASH_FILE, 'utf8').trim()
  } catch {
    return notFound()
  }
  const a = Buffer.from(createHash('sha256').update(given).digest('hex'))
  const b = Buffer.from(wanted)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return notFound()

  try {
    const body = readFileSync(STATUS_FILE, 'utf8')
    return new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...NO_STORE },
    })
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'status file not written yet' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json', ...NO_STORE },
    })
  }
}
