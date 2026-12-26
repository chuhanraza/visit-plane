/**
 * On routes iVisa sells (src/lib/ivisa-routes.ts) the page leads with iVisa and
 * does not link out to official portals (Hamad's decision, 26 Dec 2026).
 * Keep the disclosure next to every button: private company, service fee,
 * government route also exists.
 */
import { affiliateTrackingUrl, type AffiliatePlacement } from '@/src/lib/affiliates'
import { ivisaOffersRoute } from '@/src/lib/ivisa-routes'
import { BY_NAME } from '@/lib/seo/countries'

/** '' when iVisa does not sell this route. */
export function ivisaHref(passportName: string, destinationName: string, placement: AffiliatePlacement = 'visa_page'): string {
  const p = BY_NAME[passportName.toLowerCase()]
  const d = BY_NAME[destinationName.toLowerCase()]
  if (!p || !d || !ivisaOffersRoute(p.iso3, d.iso3)) return ''
  return affiliateTrackingUrl('ivisa', { placement, destIso: d.iso3, routePassport: p.iso3, source: `${placement}/${p.iso3}-${d.iso3}` })
}
