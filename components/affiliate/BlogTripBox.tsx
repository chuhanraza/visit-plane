/**
 * BlogTripBox — "Recommended for this trip" box for blog post footers
 *
 * On iVisa routes the picture apply card comes first, then the other offers.
 * Placed at the bottom of every blog post, just before related posts.
 *
 * Usage:
 *   <BlogTripBox
 *     destinationName="Germany"
 *     passportCountry="Pakistan"
 *     blogSlug="pakistan-to-germany-visa-guide"
 *   />
 */

import IvisaApplyBox from '@/components/affiliate/IvisaApplyBox'
import { affiliateTrackingUrl, isInsuranceRequired } from '@/src/lib/affiliates'
import { ivisaOffersRoute } from '@/src/lib/ivisa-routes'
import { COUNTRIES } from '@/lib/seo/countries'

function iso3Of(name?: string): string | undefined {
  if (!name) return undefined
  const n = name.trim().toLowerCase()
  return COUNTRIES.find(c => c.name.toLowerCase() === n)?.iso3
}

interface BlogTripBoxProps {
  destinationName: string
  passportCountry: string
  blogSlug: string
  /** ISO-3 destination code (optional, improves eSIM and flight targeting) */
  destinationIso?: string
}

interface BoxCard {
  icon: string
  label: string
  description: string
  cta: string
  href: string
  highlight?: boolean
}

export default function BlogTripBox({
  destinationName,
  passportCountry,
  blogSlug,
  destinationIso,
}: BlogTripBoxProps) {
  const insuranceRequired = isInsuranceRequired(destinationName)
  const dest = destinationIso ?? destinationName.slice(0, 3).toUpperCase()

  const insuranceUrl = affiliateTrackingUrl('safetywing', {
    placement: 'blog_post',
    destIso: dest,
    blogSlug,
  })
  // DECLINED 2026-07-09 — Airalo rejected the affiliate application; the eSIM
  // row is removed so no traffic flows to an unattributed link. Re-enable
  // (once reapproved): restore the esimUrl + the eSIM entry in `cards` below.
  // const esimUrl = affiliateTrackingUrl('airalo', {
  //   placement: 'blog_post',
  //   destIso: dest,
  //   blogSlug,
  // })
  const flightsUrl = affiliateTrackingUrl('wayaway', {
    placement: 'blog_post',
    destIso: dest,
    blogSlug,
  })

  // iVisa: ONLY on routes iVisa confirmed it sells (src/lib/ivisa-routes.ts).
  // Honest framing: the official portal is always an option.
  const passIso = iso3Of(passportCountry)
  const destIso3 = destinationIso ?? iso3Of(destinationName)
  // iVisa sells visitor visas and eVisas, so no iVisa card on study or work guides.
  const notVisitorTopic = /student|study-permit|work-visa|skilled-worker|job-seeker|digital-nomad|sop-for/.test(blogSlug)
  const showIvisa = !notVisitorTopic && ivisaOffersRoute(passIso, destIso3)
  const ivisaUrl = showIvisa
    ? affiliateTrackingUrl('ivisa', { placement: 'blog_post', destIso: destIso3, routePassport: passIso, blogSlug })
    : ''

  const cards: BoxCard[] = [
    {
      icon: '🛡️',
      label: insuranceRequired
        ? `Travel Insurance (Required for ${destinationName})`
        : `Travel Insurance — ${destinationName}`,
      description: insuranceRequired
        ? `Insurance is asked for on this trip. Check the exact cover your visa needs before you buy.`
        : `Not required but highly recommended. Medical bills abroad can reach $50,000+.`,
      cta: insuranceRequired ? 'Get Required Insurance →' : 'Get Quote →',
      href: insuranceUrl,
      highlight: insuranceRequired,
    },
    // {
    //   icon: '📶',
    //   label: `eSIM for ${destinationName}`,
    //   description: `Stay connected from arrival. Activate before you fly — no SIM swap needed.`,
    //   cta: 'Get eSIM →',
    //   href: esimUrl,
    // },
    {
      icon: '✈️',
      label: `Flights: ${passportCountry} → ${destinationName}`,
      description: `Compare flight prices from many airlines and travel agencies with WayAway.`,
      cta: 'Search Flights →',
      href: flightsUrl,
    },
  ]

  return (
    <>
    {showIvisa && (
      <div className="-mx-4 mt-12 sm:-mx-6">
        <IvisaApplyBox passportName={passportCountry} destinationName={destinationName} href={ivisaUrl} />
      </div>
    )}
    <div className="mt-12 rounded-2xl p-6" style={{ border: '1px solid var(--vp-hairline)', background: 'var(--vp-paper)' }}>
      <div className="mb-4 flex items-center gap-2">
        <span className="text-lg">✅</span>
        <h3 className="text-base font-bold" style={{ color: 'var(--vp-ink)' }}>
          Recommended for this trip
        </h3>
      </div>

      <div className="space-y-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className={`flex items-start justify-between gap-4 rounded-xl border bg-white p-4 ${
              card.highlight ? 'border-red-200 bg-red-50/40' : ''
            }`}
            style={card.highlight ? undefined : { borderColor: 'var(--vp-hairline)' }}
          >
            <div className="flex items-start gap-3 min-w-0">
              <span className="mt-0.5 shrink-0 text-xl">{card.icon}</span>
              <div className="min-w-0">
                <p
                  className="text-sm font-semibold leading-snug"
                  style={{ color: card.highlight ? '#B91C1C' : 'var(--vp-ink)' }}
                >
                  {card.label}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--vp-muted)' }}>
                  {card.description}
                </p>
              </div>
            </div>
            <a
              href={card.href}
              rel="nofollow sponsored"
              className={`inline-flex min-h-[44px] shrink-0 items-center rounded-lg px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 active:scale-95 sm:min-h-0 sm:px-3 ${
                card.highlight ? 'bg-red-500' : ''
              }`}
              style={card.highlight ? undefined : { background: 'var(--vp-stamp)' }}
            >
              {card.cta}
            </a>
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-[10px]" style={{ color: 'var(--vp-muted)' }}>
        Affiliate links — VisitPlane may earn a commission at no extra cost to you.
      </p>
    </div>
    </>
  )
}
