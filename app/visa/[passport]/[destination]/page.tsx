import { getPublicClient } from '@/lib/supabase/public'
import { relatedPosts } from '@/lib/data/relatedPosts'
import { isIndexableVisaRoute } from '@/lib/seo/indexTier'
import { clampDesc } from '@/lib/seo/clamp'
import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { hasConflictingStatus } from '@/lib/visa/detectConflict'
import VisaPageClient, { type VisaRecord } from './VisaPageClient'
import IvisaApplyBox from '@/components/affiliate/IvisaApplyBox'
import { ivisaHref } from '@/lib/affiliate/ivisaFirst'
import { ivisaOffersRoute, IVISA_OFFERED_ROUTES } from '@/src/lib/ivisa-routes'
import { BY_ISO3, BY_NAME, BY_SLUG, OFFICIAL_VISA_PORTALS } from '@/lib/seo/countries'
import { demonym } from '@/lib/seo/searchTitle'
import { applyVisaFacts } from '@/lib/visa/visaFacts'

// Sourced row for the iVisa choice box (allowlisted routes only).
async function fetchIvisaChoice(passportName: string, destinationName: string) {
  const p = BY_NAME[passportName.toLowerCase()]
  const d = BY_NAME[destinationName.toLowerCase()]
  if (!p || !d || !ivisaOffersRoute(p.iso3, d.iso3)) return null
  try {
    const { data } = await getPublicClient()
      .from('visa_requirements')
      .select('visa_category, fee_is_free, fee_amount, fee_currency, application_url, official_sources')
      .eq('passport_iso', p.iso3).eq('destination_iso', d.iso3).eq('purpose', 'tourist')
      .maybeSingle()
    if (!data || !(data.official_sources?.length > 0)) return null
    // evisa.zambiaimmigration.gov.zm no longer resolves (checked 25 Dec 2026).
    const portalUrl = (data.application_url ?? OFFICIAL_VISA_PORTALS[d.iso3]?.url)
      ?.replace('//evisa.zambiaimmigration.gov.zm', '//eservices.zambiaimmigration.gov.zm')
    if (!portalUrl) return null
    const fee = data.fee_is_free ? 'Free'
      : data.fee_amount && data.fee_currency ? `${data.fee_currency} ${data.fee_amount}`
      : 'the fee shown on the official portal'
    const online = data.visa_category === 'evisa' || data.visa_category === 'eta'
    return { passportIso: p.iso3, destIso: d.iso3, portalUrl, fee, online }
  } catch { return null }
}

// The `destinations` rows often carry an old fee or status. Where we hold an
// officially sourced record, the rest of the page must agree with it.
function withVerified(rows: VisaRecord[], v: Awaited<ReturnType<typeof fetchIvisaChoice>>): VisaRecord[] {
  if (!v) return rows
  const usd = /^USD (.+)$/.exec(v.fee)
  // No sourced fee: never show the unverified number next to an apply button.
  const price = v.fee.startsWith('the fee') ? 'See official portal' : usd ? `$${usd[1]}` : v.fee
  return rows.map((r) => {
    const type = String(r.visa_type ?? r.type ?? '')
    if (/work|student|study|residen|diplomat|business/i.test(type)) return r
    return {
      ...r,
      price, fee: price, cost: price,
      ...(v.online && !/evisa|e-visa|electronic/i.test(type) ? { visa_type: 'eVisa: apply online before travel' } : {}),
    }
  })
}

// ISR: cache each rendered pair for 30 days at the edge (was 24h — the large
// param space regenerating daily was a major driver of the ISR-write overage
// that paused the Vercel project; visa data changes rarely, so a month-long
// window is safe — the old force-dynamic made every visit + every Googlebot
// crawl a live Supabase render at 0.5–1.3s TTFB). Empty generateStaticParams =
// nothing is prerendered at build (avoids the Next 16 empty-param-shell build
// crash); pages generate on first request and are then served cached.
export const revalidate = 2592000

// dynamicParams=true (the default) is made explicit here: any pair NOT in the
// (currently empty) static params list still renders on-demand rather than
// 404ing — this is what keeps every existing URL working. No curated
// top-routes list exists for this template; build-time prerendering of any
// param list here would re-run live Supabase fetches during the Vercel build,
// carrying the same single-bad-fetch-fails-the-whole-build risk seen on the
// sibling templates, so none is added.
export const dynamicParams = true

export async function generateStaticParams() {
  return []
}

// ─── Country lookup (by 2-letter code) ────────────────────────────────────────
const COUNTRY_MAP: Record<string, { name: string; flag: string }> = {
  us: { name: 'United States',  flag: '🇺🇸' },
  gb: { name: 'United Kingdom', flag: '🇬🇧' },
  pk: { name: 'Pakistan',       flag: '🇵🇰' },
  in: { name: 'India',          flag: '🇮🇳' },
  de: { name: 'Germany',        flag: '🇩🇪' },
  au: { name: 'Australia',      flag: '🇦🇺' },
  ca: { name: 'Canada',         flag: '🇨🇦' },
  fr: { name: 'France',         flag: '🇫🇷' },
  ae: { name: 'UAE',            flag: '🇦🇪' },
  sa: { name: 'Saudi Arabia',   flag: '🇸🇦' },
  tr: { name: 'Turkey',         flag: '🇹🇷' },
  jp: { name: 'Japan',          flag: '🇯🇵' },
  sg: { name: 'Singapore',      flag: '🇸🇬' },
  my: { name: 'Malaysia',       flag: '🇲🇾' },
  cn: { name: 'China',          flag: '🇨🇳' },
  br: { name: 'Brazil',         flag: '🇧🇷' },
  mx: { name: 'Mexico',         flag: '🇲🇽' },
  it: { name: 'Italy',          flag: '🇮🇹' },
  es: { name: 'Spain',          flag: '🇪🇸' },
  nl: { name: 'Netherlands',    flag: '🇳🇱' },
  ch: { name: 'Switzerland',    flag: '🇨🇭' },
  se: { name: 'Sweden',         flag: '🇸🇪' },
  no: { name: 'Norway',         flag: '🇳🇴' },
  kr: { name: 'South Korea',    flag: '🇰🇷' },
  th: { name: 'Thailand',       flag: '🇹🇭' },
  id: { name: 'Indonesia',      flag: '🇮🇩' },
  eg: { name: 'Egypt',          flag: '🇪🇬' },
  za: { name: 'South Africa',   flag: '🇿🇦' },
  ng: { name: 'Nigeria',        flag: '🇳🇬' },
  nz: { name: 'New Zealand',    flag: '🇳🇿' },
  pt: { name: 'Portugal',       flag: '🇵🇹' },
  gr: { name: 'Greece',         flag: '🇬🇷' },
}

const NAME_FLAG_MAP: Record<string, string> = {
  'united states': '🇺🇸', 'united kingdom': '🇬🇧', 'pakistan': '🇵🇰',
  'india': '🇮🇳', 'germany': '🇩🇪', 'australia': '🇦🇺', 'canada': '🇨🇦',
  'france': '🇫🇷', 'uae': '🇦🇪', 'united arab emirates': '🇦🇪',
  'saudi arabia': '🇸🇦', 'turkey': '🇹🇷', 'japan': '🇯🇵', 'singapore': '🇸🇬',
  'malaysia': '🇲🇾', 'china': '🇨🇳', 'brazil': '🇧🇷', 'mexico': '🇲🇽',
  'italy': '🇮🇹', 'spain': '🇪🇸', 'netherlands': '🇳🇱', 'switzerland': '🇨🇭',
  'sweden': '🇸🇪', 'norway': '🇳🇴', 'south korea': '🇰🇷', 'thailand': '🇹🇭',
  'indonesia': '🇮🇩', 'egypt': '🇪🇬', 'south africa': '🇿🇦', 'nigeria': '🇳🇬',
  'new zealand': '🇳🇿', 'portugal': '🇵🇹', 'greece': '🇬🇷',
  'bangladesh': '🇧🇩', 'sri lanka': '🇱🇰', 'nepal': '🇳🇵', 'iran': '🇮🇷',
  'iraq': '🇮🇶', 'jordan': '🇯🇴', 'lebanon': '🇱🇧', 'qatar': '🇶🇦',
  'kuwait': '🇰🇼', 'oman': '🇴🇲', 'bahrain': '🇧🇭', 'philippines': '🇵🇭',
  'vietnam': '🇻🇳', 'cambodia': '🇰🇭', 'myanmar': '🇲🇲', 'russia': '🇷🇺',
  'ukraine': '🇺🇦', 'poland': '🇵🇱', 'romania': '🇷🇴', 'belgium': '🇧🇪',
  'austria': '🇦🇹', 'denmark': '🇩🇰', 'finland': '🇫🇮', 'czechia': '🇨🇿',
  'hungary': '🇭🇺', 'argentina': '🇦🇷', 'colombia': '🇨🇴', 'chile': '🇨🇱',
  'peru': '🇵🇪', 'kenya': '🇰🇪', 'ghana': '🇬🇭', 'ethiopia': '🇪🇹',
  'tanzania': '🇹🇿', 'morocco': '🇲🇦', 'algeria': '🇩🇿', 'tunisia': '🇹🇳',
}

function resolveFlag(slug: string, name: string): string {
  return COUNTRY_MAP[slug]?.flag ?? NAME_FLAG_MAP[name.toLowerCase()] ?? '🌍'
}

// Short display names used ONLY in <title> so long country pairs stay under the
// ~60-char SERP truncation point ("United Kingdom" alone burns 14 chars).
const TITLE_SHORT_NAMES: Record<string, string> = {
  'united states': 'US',
  'united states of america': 'US',
  'united kingdom': 'UK',
  'united arab emirates': 'UAE',
}
function titleName(name: string): string {
  return TITLE_SHORT_NAMES[name.toLowerCase()] ?? name
}

// ─── Supabase ──────────────────────────────────────────────────────────────────
function getSupabase() {
  // Shared singleton (autoRefreshToken off) — a new client per call leaked a
  // GoTrue refresh timer + the whole client graph on every query.
  return getPublicClient()
}

async function fetchOtherPassports(destinationName: string, excludePassport: string): Promise<string[]> {
  const supabase = getSupabase()
  const { data } = await supabase
    .from('destinations')
    .select('passport_country')
    .ilike('country_name', destinationName)
    .neq('passport_country', excludePassport)
    .limit(25) // fetch extra to account for duplicates across visa types
  // Deduplicate — the destinations table has multiple rows per country (one per visa type)
  const seen = new Set<string>()
  const unique: string[] = []
  for (const r of (data ?? [])) {
    const name = (r.passport_country ?? '').trim()
    const key = name.toLowerCase()
    if (name && !seen.has(key)) { seen.add(key); unique.push(name) }
    if (unique.length >= 5) break
  }
  return unique
}

// Up to three online-apply routes for the same passport, rotated by page so
// every one of them gets internal links, not only the first three.
function applyDestinations(passportName: string, excludeDestination: string): string[] {
  const iso = BY_NAME[passportName.toLowerCase()]?.iso3
  if (!iso) return []
  const names = [...IVISA_OFFERED_ROUTES]
    .filter((r) => r.startsWith(iso + '>'))
    .map((r) => BY_ISO3[r.split('>')[1]]?.name)
    .filter((n): n is string => !!n && n.toLowerCase() !== excludeDestination.toLowerCase())
  if (names.length <= 3) return names
  const start = [...excludeDestination].reduce((sum, c) => sum + c.charCodeAt(0), 0) % names.length
  return [0, 1, 2].map((i) => names[(start + i) % names.length])
}

async function fetchRelatedDestinations(passportName: string, excludeDestination: string): Promise<string[]> {
  const supabase = getSupabase()
  const { data } = await supabase
    .from('destinations')
    .select('country_name')
    .ilike('passport_country', passportName)
    .neq('country_name', excludeDestination)
    .limit(25) // fetch extra to account for duplicates across visa types
  // Deduplicate — the destinations table has multiple rows per country (one per visa type)
  const unique: string[] = applyDestinations(passportName, excludeDestination)
  const seen = new Set<string>(unique.map((n) => n.toLowerCase()))
  for (const r of (data ?? [])) {
    const name = (r.country_name ?? '').trim()
    const key = name.toLowerCase()
    if (name && !seen.has(key)) { seen.add(key); unique.push(name) }
    if (unique.length >= 5) break
  }
  return unique
}

// Best-effort lookup of the one admin-approved "hero_iconic" photo for this
// destination country, if any. Returns null for the vast majority of routes
// today (0 photos have cleared review yet) — VisaHeroCard renders identically
// to before this feature when heroPhoto is null.
async function fetchHeroPhoto(destinationName: string): Promise<import('@/components/visa/VisaHeroCard').HeroPhoto | null> {
  const supabase = getSupabase()
  const { data: country } = await supabase
    .from('destination_photo_countries')
    .select('id')
    .ilike('country_name', destinationName)
    .maybeSingle()
  if (!country) return null
  const { data: photo } = await supabase
    .from('destination_photos')
    .select('image_url, landmark_caption, photographer_name, photographer_url, focal_point_x, focal_point_y')
    .eq('destination_id', country.id)
    .eq('role', 'hero_iconic')
    .eq('is_active', true)
    .maybeSingle()
  if (!photo) return null
  return {
    imageUrl: photo.image_url,
    landmarkCaption: photo.landmark_caption,
    photographerName: photo.photographer_name,
    photographerUrl: photo.photographer_url,
    focalPointX: photo.focal_point_x ?? 0.5,
    focalPointY: photo.focal_point_y ?? 0.5,
  }
}

async function fetchAllVisaTypes(passportName: string, destinationName: string): Promise<VisaRecord[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('destinations')
    .select('*')
    .ilike('passport_country', passportName)
    .ilike('country_name', destinationName)
    .order('id', { ascending: true })
    .limit(20)
  if (error) { console.error('Supabase error:', error); return [] }
  return applyVisaFacts(passportName, destinationName, (data ?? []) as VisaRecord[])
}

// Soft-404 guard fetch. Same query as fetchAllVisaTypes, but it tells the caller
// whether the query SUCCEEDED so we can distinguish "this pair genuinely has no
// record" (→ real 404) from "Supabase errored" (transient — keep the page at 200
// so an outage never mass-404s the whole /visa index). The `destinations` table is
// the canonical source of truth for which visa pairs exist — the sitemap builds
// /visa/{passport}/{destination} URLs straight from these same rows. `ilike` is an
// exact, case-insensitive match on the already-decoded names, so encoded multi-word
// countries ("United Kingdom", "Sao Tome and Principe") validate correctly and no
// real pair is ever falsely rejected.
async function fetchVisaTypesResult(
  passportName: string,
  destinationName: string,
): Promise<{ ok: boolean; rows: VisaRecord[] }> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('destinations')
    .select('*')
    .ilike('passport_country', passportName)
    .ilike('country_name', destinationName)
    .order('id', { ascending: true })
    .limit(20)
  if (error) {
    console.error('[fetchVisaTypesResult] Supabase error:', error)
    return { ok: false, rows: [] } // transient — caller must NOT 404 on this
  }
  return { ok: true, rows: applyVisaFacts(passportName, destinationName, (data ?? []) as VisaRecord[]) }
}

// ─── Metadata ─────────────────────────────────────────────────────────────────
export async function generateMetadata({
  params,
}: {
  params: Promise<{ passport: string; destination: string }>
}): Promise<Metadata> {
  const { passport: passportSlug, destination: destinationSlug } = await params
  const passportName    = decodeURIComponent(passportSlug)
  const destinationName = decodeURIComponent(destinationSlug)

  // Fetch primary record to build dynamic description
  let data: Awaited<ReturnType<typeof fetchAllVisaTypes>> = []
  try {
    data = await fetchAllVisaTypes(passportName, destinationName)
  } catch (err) {
    console.error('[generateMetadata] fetchAllVisaTypes error:', err)
  }
  const primary = withVerified(data, await fetchIvisaChoice(passportName, destinationName))[0]
  const visaType   = primary?.visa_type ?? primary?.type ?? 'visa'
  const fee        = (primary?.price ?? primary?.fee ?? primary?.cost ?? '').toString().trim()
  const feeText    = fee && !/n\/a|contact|official/i.test(fee) ? ` · Fee: ${/^\d/.test(fee) ? `$${fee}` : fee}` : ''
  const processing = (primary?.processing_time ?? '').toString().trim()
  const procText   = processing ? ` · Processing: ${processing}` : ''

  // ≤60 chars: no "| VisitPlane" suffix (it truncated ~90% of these titles in
  // SERPs) and short names for long countries. Keyword phrase kept intact.
  const d = titleName(destinationName)
  // Routes with an online application say so: that is what the searcher wants.
  const canApply = Boolean(ivisaHref(passportName, destinationName))
  const word = /e-?visa|\beta\b/i.test(visaType) ? 'eVisa' : 'Visa'
  const applyTitles = canApply
    ? [
        `${d} ${word} for ${demonym(passportName)} Citizens: Apply Online (2026)`,
        `${d} ${word} for ${demonym(passportName)} Citizens: Apply Online`,
        `${d} ${word} Online for ${demonym(passportName)} Citizens`,
      ]
    : []
  // Long names get a shorter wording instead of a title cut off mid-phrase.
  const titles = [
    ...applyTitles,
    `${d} Visa for ${demonym(passportName)} Citizens (2026): Fee & Rules`,
    `${d} Visa for ${demonym(passportName)} Citizens (2026)`,
    `${d} Visa for ${demonym(passportName)} Citizens`,
  ]
  const title = titles.find((t) => t.length <= 60) ?? titles[titles.length - 1]
  const description = clampDesc(`${destinationName} visa for ${demonym(passportName)} citizens: ${visaType}${feeText}${procText}. ${canApply ? 'Check documents and apply online' : 'Requirements, documents, how to apply and official sources'}.`)
  const canonical   = `https://www.visitplane.com/visa/${encodeURIComponent(passportSlug)}/${encodeURIComponent(destinationSlug)}`

  return {
    title,
    description,
    alternates: { canonical },
    ...(isIndexableVisaRoute(passportName, destinationName) ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      images: [{ url: '/og-default.png', width: 1200, height: 630, alt: 'VisitPlane - free visa requirements' }],
      title,
      description,
      url: canonical,
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  }
}

// Inbound links (older templates, other sites, Google's own crawl history) often use
// lowercase hyphenated slugs ("south-africa", "north-macedonia") or double-encoded
// names ("San%2520Marino"). Those never match the `destinations` rows, so they
// 404ed. Resolve them to the canonical country name; the page then 308s to it.
// Other common spellings of names the visa data stores differently (old links, Google).
const NAME_ALIASES: Record<string, string> = {
  'united arab emirates': 'UAE',
  'dr congo': 'Democratic Republic of the Congo',
  eswatini: 'Swaziland',
}
function cleanName(raw: string): string {
  let n = raw
  try { if (n.includes('%')) n = decodeURIComponent(n) } catch { /* keep as is */ }
  return NAME_ALIASES[n.toLowerCase()] ?? n
}
function canonicalCountryName(name: string): string | null {
  const key = name.trim().toLowerCase()
  if (BY_NAME[key]) return null // already a real country name
  const hit = BY_SLUG[key]
  return hit ? hit.name : null
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default async function VisaResultPage({
  params,
}: {
  params: Promise<{ passport: string; destination: string }>
}) {
  const { passport: passportSlug, destination: destinationSlug } = await params

  const rawPassport    = decodeURIComponent(passportSlug)
  const rawDestination = decodeURIComponent(destinationSlug)
  const passportName    = cleanName(rawPassport)
  const destinationName = cleanName(rawDestination)

  // Slug-style or double-encoded URL → permanent redirect to the canonical spelling.
  const fixedPassport    = canonicalCountryName(passportName)
  const fixedDestination = canonicalCountryName(destinationName)
  if (fixedPassport || fixedDestination || passportName !== rawPassport || destinationName !== rawDestination) {
    permanentRedirect(`/visa/${encodeURIComponent(fixedPassport ?? passportName)}/${encodeURIComponent(fixedDestination ?? destinationName)}`)
  }
  const ivisaChoice = await fetchIvisaChoice(passportName, destinationName)
  const applyHref = ivisaHref(passportName, destinationName)

  // ── Soft-404 guard ───────────────────────────────────────────────────────────
  // Validate the pair against the canonical source of truth (the `destinations`
  // table — the same rows the sitemap builds these URLs from) BEFORE rendering.
  // If the query succeeded but found no record (typo'd / malformed / non-existent
  // country pair like /visa/Nowhere/Nowhereland), return a genuine HTTP 404 via
  // notFound() instead of a templated 200 "Coming Soon" page that Google reads as a
  // soft 404. A Supabase ERROR is treated as transient and is NOT 404'd, so an
  // outage can never mass-404 the tens of thousands of valid /visa pages.
  //
  // The fetch is wrapped in try/catch, but notFound() is called AFTER it (outside
  // the catch) — notFound() signals the 404 boundary by throwing, so it must never
  // be swallowed by this error handler.
  let visaResult: { ok: boolean; rows: VisaRecord[] } = { ok: false, rows: [] }
  try {
    visaResult = await fetchVisaTypesResult(passportName, destinationName)
  } catch (err) {
    console.error('[VisaResultPage] visa fetch error for', passportName, '→', destinationName, err)
    visaResult = { ok: false, rows: [] }
  }
  // Transient data failure: do NOT render a thin page. ISR would cache it as a
  // 200 for 30 days (Google then files it under "crawled, not indexed").
  // Throwing returns an uncached 5xx so the next visit or crawl retries cleanly.
  if (!visaResult.ok) {
    throw new Error('visa data temporarily unavailable: ' + passportName + ' -> ' + destinationName)
  }
  if (visaResult.ok && visaResult.rows.length === 0) {
    notFound() // real 404 — invalid pair / no visa record exists for this route
  }
  const allVisaData: VisaRecord[] = withVerified(visaResult.rows, ivisaChoice)

  // ── Case-canonicalisation guard ─────────────────────────────────────────────
  // The ilike lookup above is case-INsensitive, so /visa/pakistan/turkey and
  // /visa/PAKISTAN/TURKEY would otherwise render as indexable, self-canonical
  // 200 duplicates of /visa/Pakistan/Turkey. The DB row spelling is the single
  // canonical casing (the sitemap builds URLs from these same rows) — any other
  // casing gets a 301 to it.
  if (allVisaData.length > 0) {
    const canonicalPassport    = (allVisaData[0].passport_country ?? passportName).toString().trim()
    const canonicalDestination = (allVisaData[0].country_name ?? destinationName).toString().trim()
    if (
      (canonicalPassport !== passportName || canonicalDestination !== destinationName) &&
      canonicalPassport.toLowerCase() === passportName.toLowerCase().trim() &&
      canonicalDestination.toLowerCase() === destinationName.toLowerCase().trim()
    ) {
      permanentRedirect(`/visa/${encodeURIComponent(canonicalPassport)}/${encodeURIComponent(canonicalDestination)}`)
    }
  }

  // Secondary, best-effort fetches — never block the page or affect the status code.
  let relatedDestinations: string[] = []
  let otherPassports: string[] = []
  let heroPhoto: Awaited<ReturnType<typeof fetchHeroPhoto>> = null
  try {
    ;[relatedDestinations, otherPassports, heroPhoto] = await Promise.all([
      fetchRelatedDestinations(passportName, destinationName),
      fetchOtherPassports(destinationName, passportName),
      fetchHeroPhoto(destinationName),
    ])
  } catch (err) {
    console.error('[VisaResultPage] related-data fetch error for', passportName, '→', destinationName, err)
    // relatedDestinations / otherPassports / heroPhoto stay at their defaults.
  }

  // Link each route page to routes of the same passport where visitors can apply
  // online. The starting point varies by destination so all of them get links.
  const passportIso = BY_NAME[passportName.toLowerCase()]?.iso3
  if (passportIso) {
    const applyOnline = [...IVISA_OFFERED_ROUTES]
      .filter(r => r.startsWith(`${passportIso}>`))
      .map(r => BY_ISO3[r.slice(4)]?.name)
      .filter((n): n is string => Boolean(n) && n!.toLowerCase() !== destinationName.toLowerCase())
    if (applyOnline.length) {
      const start = [...destinationName].reduce((sum, c) => sum + c.charCodeAt(0), 0) % applyOnline.length
      const picks = [0, 1, 2].map(i => applyOnline[(start + i) % applyOnline.length])
      relatedDestinations = [...picks, ...relatedDestinations]
    }
  }

  const passportFlag    = resolveFlag(passportSlug,    passportName)
  const destinationFlag = resolveFlag(destinationSlug, destinationName)
  const primaryVisa     = allVisaData[0]

  // Render-time, read-only check: do this route's own rows disagree about the
  // visa status? (Sprint 16 flagged ~5,319 such routes.) Used only to surface an
  // honest "confirm with the official source" note — never changes any value.
  const conflictingStatus = hasConflictingStatus(allVisaData)

  // ── JSON-LD schemas ──────────────────────────────────────────────────────────

  // BreadcrumbList
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home',         item: 'https://www.visitplane.com' },
      { '@type': 'ListItem', position: 2, name: 'Destinations', item: 'https://www.visitplane.com/destinations' },
      { '@type': 'ListItem', position: 3, name: destinationName, item: `https://www.visitplane.com/destinations/${encodeURIComponent(destinationSlug)}` },
      { '@type': 'ListItem', position: 4, name: `${passportName} Visa Requirements`, item: `https://www.visitplane.com/visa/${encodeURIComponent(passportSlug)}/${encodeURIComponent(destinationSlug)}` },
    ],
  }

  // HowTo schema
  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to Apply for a ${destinationName} Visa as a ${passportName} Passport Holder`,
    description: `Step-by-step guide for ${passportName} citizens to obtain a ${destinationName} visa`,
    totalTime: primaryVisa?.processing_time ? `P${primaryVisa.processing_time.match(/\d+/)?.[0] ?? 7}D` : 'P7D',
    estimatedCost: /\d/.test(String(primaryVisa?.price ?? primaryVisa?.fee ?? primaryVisa?.cost ?? ''))
      ? {
          '@type': 'MonetaryAmount',
          currency: /^[A-Z]{3}\b/.exec(String(primaryVisa.price ?? primaryVisa.fee ?? primaryVisa.cost))?.[0] ?? 'USD',
          value: (primaryVisa.price ?? primaryVisa.fee ?? primaryVisa.cost ?? '').toString().replace(/[^0-9.]/g, ''),
        }
      : undefined,
    step: [
      { '@type': 'HowToStep', name: 'Check eligibility', text: `Confirm you hold a ${passportName} passport and meet the entry requirements for ${destinationName}.` },
      { '@type': 'HowToStep', name: 'Gather documents',  text: 'Collect all required documents including valid passport, photos, application form and any supporting documents the official portal asks for.' },
      { '@type': 'HowToStep', name: 'Submit application', text: `Submit your application through the official ${destinationName} immigration authority — this may be an online eVisa portal, a VFS/visa centre appointment, or an in-person embassy visit depending on the destination.` },
      { '@type': 'HowToStep', name: 'Pay visa fee',       text: `Pay the visa application fee using a credit or debit card through the official portal.` },
      { '@type': 'HowToStep', name: 'Receive approval',   text: 'Wait for your visa approval email. Processing typically takes 3–5 business days.' },
      { '@type': 'HowToStep', name: 'Travel',             text: `Present your approved visa (printed or digital) at immigration on arrival in ${destinationName}.` },
    ],
  }

  // FAQPage schema. A visa-free route must not talk about fees or applications.
  const faqType = String(primaryVisa?.visa_type ?? primaryVisa?.type ?? '')
  const visaFree = /free|no visa/i.test(faqType)
  const stay = /^\d+ days$/i.test(String(primaryVisa?.validity ?? '')) ? ` for up to ${primaryVisa?.validity}` : ''
  const permitType = /eta-il|\besta\b|\bnzeta\b|evisitor|(uk|canada|australia) eta/i.test(faqType)
  const permitFee = String(primaryVisa?.price ?? primaryVisa?.fee ?? '')
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Do ${passportName} passport holders need a visa for ${destinationName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: permitType
            ? `${passportName} passport holders do not need a full visa for a short visit to ${destinationName}, but need this before travelling: ${faqType}. Government fee: ${permitFee || 'see official source'}.`
            : visaFree
            ? `No. ${passportName} passport holders can visit ${destinationName} without a visa${stay}. Entry rules can change, so confirm with the official source before you travel.`
            : primaryVisa
            ? `${passportName} passport holders require: ${primaryVisa.visa_type ?? primaryVisa.type ?? 'a visa'}. Processing time: ${primaryVisa.processing_time || 'varies'}. Fee: ${primaryVisa.price ?? primaryVisa.fee ?? primaryVisa.cost ?? 'see official source'}.`
            : `Please check the official immigration authority of ${destinationName} for the latest visa requirements.`,
        },
      },
      {
        '@type': 'Question',
        name: `What documents do ${passportName} citizens need for ${destinationName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: visaFree
            ? `No visa application is needed. ${passportName} passport holders should carry a passport valid for the whole stay (many countries ask for 6 months), plus a return ticket and proof of where they will stay.`
            : `${passportName} passport holders typically need: valid passport (6+ months), completed visa application form, passport-sized photo, and often a return ticket and hotel booking. The exact list depends on the visa type — confirm it on the official portal.`,
        },
      },
      {
        '@type': 'Question',
        name: `How long does a ${destinationName} visa take for ${passportName} citizens?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: visaFree
            ? `No visa is needed, so there is no visa processing time.`
            : primaryVisa?.processing_time
            ? `The typical processing time for ${passportName} citizens applying for a ${destinationName} visa is ${primaryVisa.processing_time}. Apply at least 2–3 weeks before your travel date to be safe.`
            : `Processing times vary. Check the official immigration authority of ${destinationName} for current timelines.`,
        },
      },
      {
        '@type': 'Question',
        name: `What is the ${destinationName} visa fee for ${passportName} passport holders?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: permitFee === 'Free'
            ? `There is no government fee for ${passportName} passport holders. Private services charge their own service fee.`
            : visaFree
            ? `There is no visa fee: ${passportName} passport holders visit ${destinationName} visa-free.`
            : /\d|free/i.test(String(primaryVisa?.price ?? primaryVisa?.fee ?? primaryVisa?.cost ?? ''))
            ? `The visa fee for ${passportName} citizens visiting ${destinationName} is approximately ${primaryVisa.price ?? primaryVisa.fee ?? primaryVisa.cost}. Additional service fees may apply.`
            : `Visa fees vary. Check the official embassy or immigration authority of ${destinationName} for the current fee schedule.`,
        },
      },
      {
        '@type': 'Question',
        name: `Can I extend my ${destinationName} visa?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Visa extension policies vary by type and destination. Contact the ${destinationName} immigration authority before your visa expires to understand extension options. Apply for extensions well in advance to avoid overstay penalties.`,
        },
      },
    ],
  }

  const canonical = `https://www.visitplane.com/visa/${encodeURIComponent(passportSlug)}/${encodeURIComponent(destinationSlug)}`

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1F2937] antialiased">

      {/* JSON-LD schemas */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* Visual breadcrumb */}
      <nav aria-label="Breadcrumb" className="bg-white border-b border-gray-100 print:hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ol className="flex items-center gap-1.5 py-2.5 text-xs text-gray-400 flex-wrap">
            <li><a href="/" className="hover:text-[#14B8A6] transition-colors">Home</a></li>
            <li aria-hidden="true">›</li>
            <li><a href="/destinations" className="hover:text-[#14B8A6] transition-colors">Destinations</a></li>
            <li aria-hidden="true">›</li>
            <li>
              <a href={`/destinations/${encodeURIComponent(destinationSlug)}`} className="hover:text-[#14B8A6] transition-colors">
                {destinationName}
              </a>
            </li>
            <li aria-hidden="true">›</li>
            <li className="font-medium text-[#1F2937]" aria-current="page">{passportName} Visa</li>
          </ol>
        </div>
      </nav>

      {applyHref && (
        <IvisaApplyBox
          passportName={passportName}
          destinationName={destinationName}
          href={applyHref}
          govFee={ivisaChoice?.fee}
          shareUrl={`https://www.visitplane.com/visa/${encodeURIComponent(passportSlug)}/${encodeURIComponent(destinationSlug)}?utm_source=share`}
        />
      )}

      {/* Client component — all 6 sections */}
      <VisaPageClient
        allVisaData={allVisaData}
        passportName={passportName}
        destinationName={destinationName}
        passportSlug={passportSlug}
        destinationSlug={destinationSlug}
        passportFlag={passportFlag}
        destinationFlag={destinationFlag}
        relatedDestinations={relatedDestinations}
        otherPassports={otherPassports}
        relatedBlogs={relatedPosts(passportName, destinationName)}
        conflictingStatus={conflictingStatus}
        heroPhoto={heroPhoto}
        ivisaHref={applyHref}
      />

    </div>
  )
}
