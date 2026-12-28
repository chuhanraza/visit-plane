/**
 * GET /go/[partner]?dest=IND&route=PAK&placement=visa_page&slug=...
 * ─────────────────────────────────────────────────────────────────────────────
 * Affiliate tracking redirect endpoint.
 *
 * 1. Validates partner
 * 2. Logs click to affiliate_clicks (Supabase)
 * 3. Builds final affiliate URL with subID
 * 4. iVisa: redirects once a person has interacted with a page (see
 *    lib/affiliate/humanSignal.ts). Every other partner, and every doubtful hit,
 *    gets a one-button page whose button POSTs here.
 *
 * SubID format: {partner}_{placement}_{timestamp} (URL-safe)
 * This lets Travelpayouts / partners pass back the subID on conversion.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createHash } from 'crypto'
import {
  buildAffiliateUrl,
  AFFILIATE_PARTNERS,
  type AffiliatePartner,
  type AffiliatePlacement,
} from '@/src/lib/affiliates'
import { ivisaOffersRoute } from '@/src/lib/ivisa-routes'
import { HUMAN_COOKIE } from '@/lib/affiliate/humanSignal'

// ─── Supabase service client (bypasses RLS, server-only) ─────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _svc: SupabaseClient<any, 'public', any> | null = null
function getSupabase() {
  // Singleton: a new client per click leaked a GoTrue refresh timer each time.
  if (!_svc) {
    _svc = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } },
    )
  }
  return _svc
}

// ─── Bot/crawler detection ─────────────────────────────────────────────────
// Same signature coverage as the backfill in
// supabase/migrations/20260705_affiliate_clicks_is_bot.sql — keep both in sync.
const BOT_UA_RE = /bot|crawl|spider|slurp|bingpreview|curl|wget|python-requests|headless/i
function isBotUserAgent(ua: string): boolean {
  return ua === '' || BOT_UA_RE.test(ua)
}

// ─── Referer validation ─────────────────────────────────────────────────────
// Distributed bot campaigns rotate User-Agent strings through pools of
// legitimate-looking browser UAs, which defeats BOT_UA_RE entirely (see
// supabase/migrations/20260802_affiliate_clicks_fraud_detection.sql for the
// campaign this was built to catch: ~1,000 IPs, ~49 rotating UAs, all
// evading the UA regex). A same-origin Referer is much harder for a
// script to fake consistently while still looking organic, so it's used as
// a second, independent signal.
const ALLOWED_REFERER_ORIGINS = new Set([
  'https://visitplane.com',
  'https://www.visitplane.com',
])
type RefererStatus = 'same_origin' | 'missing' | 'foreign'
function classifyReferer(refererHeader: string | null): RefererStatus {
  if (!refererHeader) return 'missing'
  try {
    return ALLOWED_REFERER_ORIGINS.has(new URL(refererHeader).origin) ? 'same_origin' : 'foreign'
  } catch {
    return 'foreign'
  }
}

// ─── App-level rate limiting ────────────────────────────────────────────────
// Real users don't click affiliate links repeatedly — this catches
// distributed bots (rotating IPs individually stay under most per-IP
// limits, but a single IP firing >5 /go/* clicks in 60s is never a human).
// Reuses affiliate_clicks + the (user_ip_hash, clicked_at) index added in
// the same migration above instead of standing up a separate store.
const RATE_LIMIT_WINDOW_SECONDS = 60
const RATE_LIMIT_MAX_CLICKS = 5
const UNKNOWN_IP_HASH = createHash('sha256').update('unknown').digest('hex').slice(0, 16)
async function isRateLimited(
  supabase: ReturnType<typeof getSupabase>,
  ipHash: string
): Promise<boolean> {
  if (ipHash === UNKNOWN_IP_HASH) return false
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_SECONDS * 1000).toISOString()
  const { count, error } = await supabase
    .from('affiliate_clicks')
    .select('id', { count: 'exact', head: true })
    .eq('user_ip_hash', ipHash)
    .gte('clicked_at', since)
  if (error) {
    console.error('[affiliate-click] rate-limit check failed:', error.message)
    return false // fail open — a DB hiccup must never misclassify or delay
  }
  return (count ?? 0) >= RATE_LIMIT_MAX_CLICKS
}

// A third partner click from one IP within 15s is an automated browser working
// through every tile (seen 27 Dec 2026). It gets the Continue button instead.
async function isBurst(supabase: ReturnType<typeof getSupabase>, ipHash: string): Promise<boolean> {
  if (ipHash === UNKNOWN_IP_HASH) return false
  const { count, error } = await supabase
    .from('affiliate_clicks')
    .select('id', { count: 'exact', head: true })
    .eq('user_ip_hash', ipHash)
    .gte('clicked_at', new Date(Date.now() - 15_000).toISOString())
  return !error && (count ?? 0) >= 2
}

// Distributed bots open many partner links from different IPs within the same
// second (seen 27 Dec 2026), so per-IP limits and the database check both miss
// them. Real visitors click rarely: a crowd gets the Continue button instead.
// Kept in memory (one server process) so parallel requests cannot slip past.
const CROWD_WINDOW_MS = 10_000
const CROWD_MAX = 2
const recentClicks: number[] = []
function isCrowd(now = Date.now()): boolean {
  while (recentClicks.length && now - recentClicks[0] > CROWD_WINDOW_MS) recentClicks.shift()
  recentClicks.push(now)
  if (recentClicks.length > 100) recentClicks.shift()
  return recentClicks.length > CROWD_MAX
}

// ─── Valid partner slugs ──────────────────────────────────────────────────────
const VALID_PARTNERS = new Set(Object.keys(AFFILIATE_PARTNERS))

const VALID_PLACEMENTS = new Set<AffiliatePlacement>([
  'visa_page', 'blog_post', 'homepage', 'checkout_flow', 'email',
  'email_sequence', 'cheapest_page', 'route_page', 'itinerary',
  'req_page', 'guide_page', 'flight_delay_page',
  'visa_free_page', 'nat_hub_page', 'destination_page',
])

/** Reduce a full URL to a clean path (drop origin + query) for attribution. */
function cleanSourcePage(raw: string | null): string | null {
  if (!raw) return null
  try {
    // Accept absolute URLs (Referer) or already-relative paths.
    const path = raw.startsWith('http') ? new URL(raw).pathname : raw.split('?')[0]
    return path.slice(0, 256) || null
  } catch {
    return raw.split('?')[0].slice(0, 256) || null
  }
}

type Ctx = { params: Promise<{ partner: string }> }

export async function GET(req: NextRequest, ctx: Ctx) {
  return handle(req, ctx, false)
}

/** The "Continue" button. Link-following bots do not submit forms. */
export async function POST(req: NextRequest, ctx: Ctx) {
  return handle(req, ctx, true)
}

async function handle(req: NextRequest, { params }: Ctx, confirmed: boolean) {
  const { partner: partnerSlug } = await params
  const { searchParams } = req.nextUrl

  // ── Validate partner ───────────────────────────────────────────────────────
  if (!VALID_PARTNERS.has(partnerSlug)) {
    return NextResponse.json({ error: 'Unknown partner' }, { status: 404 })
  }
  const partner = partnerSlug as AffiliatePartner

  // ── Extract query params ───────────────────────────────────────────────────
  const rawPlacement = searchParams.get('placement') ?? 'visa_page'
  const placement: AffiliatePlacement = VALID_PLACEMENTS.has(rawPlacement as AffiliatePlacement)
    ? (rawPlacement as AffiliatePlacement)
    : 'visa_page'

  const destIso = (searchParams.get('dest') ?? '').slice(0, 3).toUpperCase()
  const routePassport = (searchParams.get('route') ?? '').slice(0, 3).toUpperCase() || null
  const blogSlug = searchParams.get('slug') ?? null

  // iVisa asked for links only on routes it sells. Our pages never link any
  // other pair, so such a request is a bot or an old cached page: keep it here.
  if (partner === 'ivisa' && routePassport && destIso && !ivisaOffersRoute(routePassport, destIso)) {
    return NextResponse.redirect('https://www.visitplane.com/', {
      status: confirmed ? 303 : 302,
      headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    })
  }

  // ── Build subID (used in affiliate URL + for conversion matching) ──────────
  const ts = Date.now()
  const subId = `${partner}_${placement}_${ts}`

  // ── Session ID from cookie (or generate new one) ───────────────────────────
  const cookieHeader = req.headers.get('cookie') ?? ''
  const sessionMatch = cookieHeader.match(/vp_sid=([^;]+)/)
  const userSessionId = sessionMatch ? sessionMatch[1] : `anon_${ts}`

  // ── Hash IP for privacy (GDPR-friendly) ───────────────────────────────────
  const rawIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    'unknown'
  const userIpHash = createHash('sha256').update(rawIp).digest('hex').slice(0, 16)

  const userAgent = req.headers.get('user-agent') ?? ''

  // ── Source page (explicit ?source= wins, else Referer) + country (Vercel geo) ─
  const sourcePage = cleanSourcePage(searchParams.get('source') ?? req.headers.get('referer'))
  const country = (req.headers.get('cf-ipcountry') || req.headers.get('x-vercel-ip-country') || '').slice(0, 2).toUpperCase() || null

  // ── Respect Do-Not-Track / Global Privacy Control — same rule as /api/track.
  //    Skips the click log only; the redirect below always happens regardless. ─
  const dntRequested = req.headers.get('dnt') === '1' || req.headers.get('sec-gpc') === '1'

  // ── Skip logging obvious crawlers (they fetch every /go/ link on a page
  //    just by crawling it — that's not a human click). ─────────────────────
  const isBot = isBotUserAgent(userAgent)
  // Sec-Fetch-User is sent only when a person activated the link. It covers
  // pages still cached at the edge from before the marker script existed.
  const userClick =
    req.headers.get('sec-fetch-user') === '?1' && req.headers.get('sec-fetch-site') === 'same-origin'
  const isHuman = !isBot && (confirmed || userClick || Boolean(req.cookies.get(HUMAN_COOKIE)))

  // ── Log to Supabase. AWAIT it so the row is actually persisted. Guarded by
  //    a short timeout so a DB hiccup can never delay the response by more
  //    than ~1s, and wrapped in try/catch so any logging failure can never
  //    break the response itself.
  //
  //    Classification (is_suspected_fraud + fraud_reason):
  //      - referer_mismatch:      Referer present but not our own origin
  //      - unverified_no_referer: no Referer at all
  //      - rate_limit_exceeded:   >5 clicks from this IP hash in 60s
  //      - no_interaction:        link opened without anyone touching a page
  // Bot networks now fake a tap too, so the person cookie is not enough for the
  // partners they target (31 such hits in 5 hours, 28 Dec 2026). Those always
  // need the Continue button. iVisa stays one tap from our own page.
  const needsTap = !confirmed && partner !== 'ivisa'
  // Count only iVisa hits: the others are gated anyway, and bots on them were
  // making real iVisa visitors tap twice.
  const crowd = partner === 'ivisa' && !confirmed && !isBot && isCrowd()
  let burst = false
  if (!dntRequested && !isBot) {
    try {
      const supabase = getSupabase()
      const logClick = async () => {
        const refererStatus = classifyReferer(req.headers.get('referer'))
        const [rateLimited, fast] = await Promise.all([
          isRateLimited(supabase, userIpHash),
          isBurst(supabase, userIpHash),
        ])
        burst = fast && !confirmed

        let fraudReason: string | null = null
        if (rateLimited) fraudReason = 'rate_limit_exceeded'
        else if (burst || crowd) fraudReason = 'burst_clicks'
        else if (!isHuman) fraudReason = 'no_interaction'
        else if (needsTap) fraudReason = 'awaiting_continue'
        else if (refererStatus === 'foreign') fraudReason = 'referer_mismatch'
        else if (refererStatus === 'missing') fraudReason = 'unverified_no_referer'

        const { error } = await supabase.from('affiliate_clicks').insert({
          partner,
          placement,
          route_passport: routePassport || null,
          route_dest: destIso || null,
          blog_slug: blogSlug,
          source_page: sourcePage,
          country,
          user_session_id: userSessionId,
          user_ip_hash: userIpHash,
          user_agent: userAgent,
          is_suspected_fraud: fraudReason !== null,
          fraud_reason: fraudReason,
        })
        if (error) console.error('[affiliate-click] DB error:', error.message)
      }
      // Rate-limit check + insert together, capped at ~1s total so a DB
      // hiccup on either step can never delay the redirect noticeably.
      await Promise.race([logClick(), new Promise(r => setTimeout(r, 1000))])
    } catch (err) {
      console.error('[affiliate-click] logging failed:', err)
    }
  }

  // ── Ask for one tap. No partner URL in this HTML. ───
  if (!isHuman || needsTap || burst || crowd) {
    // Carry the page the visitor came from into the button's POST.
    const next = new URLSearchParams(searchParams)
    if (sourcePage) next.set('source', sourcePage)
    return htmlPage(
      `<p>Continue to ${AFFILIATE_PARTNERS[partner].name}, our partner. It is a private company.</p>` +
      `<form method="post" action="?${next.toString().replace(/&/g, '&amp;')}"><button type="submit" style="font:inherit;font-weight:700;color:#fff;background:#047857;border:0;border-radius:999px;padding:.75rem 2rem">Continue</button></form>`
    )
  }

  // ── Build final affiliate URL ──────────────────────────────────────────────
  const affiliateUrl = buildAffiliateUrl(partner, subId, {
    destIso: destIso.toLowerCase(),
    originIso: routePassport?.toLowerCase() ?? 'pk',
  })

  // ── A referrer-less hit continues by JavaScript, not a server redirect. ────
  if (!confirmed && !req.headers.get('referer')) {
    const safeHref = affiliateUrl
      .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const jsUrl = JSON.stringify(affiliateUrl).replace(/</g, '\\u003c')
    return htmlPage(
      `<p>Taking you to our partner site…</p>` +
      `<p><a href="${safeHref}" rel="nofollow sponsored noopener">Continue</a></p>` +
      `<script>location.replace(${jsUrl})</script>`
    )
  }

  // ── Set session cookie if new visitor ─────────────────────────────────────
  // 303 after the button's POST, so the partner receives a normal GET.
  const res = NextResponse.redirect(affiliateUrl, { status: confirmed ? 303 : 302 })
  if (!sessionMatch) {
    res.cookies.set('vp_sid', userSessionId, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: '/',
    })
  }

  // ── Cache headers: no-store (click tracking must not be cached) ────────────
  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')

  return res
}

/** Small noindex page used when we do not redirect straight away. */
function htmlPage(body: string): NextResponse {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>Continue to partner | VisitPlane</title></head><body style="font-family:system-ui,sans-serif;padding:2rem;text-align:center">` +
    body + `</body></html>`
  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}
