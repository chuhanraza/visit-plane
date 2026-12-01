/**
 * iVisa routes (passport -> destination) where iVisa really offers a product.
 *
 * iVisa asked us (1 Dec 2026) to place iVisa links ONLY on routes where it
 * offers a product — e.g. it does NOT currently offer Turkey or Azerbaijan for
 * Pakistani passport holders. So the iVisa card is an allowlist, not a rule
 * based on "an eVisa exists".
 *
 * Add a pair ONLY after checking the product page on ivisa.com
 * (https://www.ivisa.com/visas/<destination>/<passport>) and seeing a real
 * product for that passport. Keys are ISO3 codes: `${passportIso3}>${destIso3}`.
 */
export const IVISA_OFFERED_ROUTES: ReadonlySet<string> = new Set([
  'PAK>LKA', // Sri Lanka Tourist/Business ETA for Pakistani citizens (verified 1 Dec 2026)
])

export function ivisaOffersRoute(passportIso3?: string | null, destIso3?: string | null): boolean {
  if (!passportIso3 || !destIso3) return false
  return IVISA_OFFERED_ROUTES.has(`${passportIso3.toUpperCase()}>${destIso3.toUpperCase()}`)
}
