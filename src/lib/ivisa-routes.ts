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
 * visa product in its "Documents for <destination>" box (not "No visa
 * required"). Keys are ISO3 codes: `${passportIso3}>${destIso3}`.
 *
 * Deliberately excluded: free government arrival forms iVisa resells
 * (Malaysia/Thailand/Singapore/Indonesia arrival cards, Philippines eTravel,
 * Maldives IMUGA, Mauritius form, Uganda health declaration) and visas that
 * need a third-country residence permit (Japan eVisa, Morocco eVisa,
 * New Zealand visitor visa) — showing those to most Pakistani readers would
 * mislead them.
 */
export const IVISA_OFFERED_ROUTES: ReadonlySet<string> = new Set([
  'PAK>LKA', // Sri Lanka Tourist ETA (verified 1 Dec 2026)
  'PAK>KHM', // Cambodia eVisa (verified 6 Dec 2026)
  'PAK>BHR', // Bahrain Tourist eVisa (verified 6 Dec 2026)
  'PAK>KGZ', // Kyrgyzstan Tourist eVisa (verified 6 Dec 2026)
  'PAK>TJK', // Tajikistan eVisa (verified 6 Dec 2026)
  'PAK>ZWE', // Zimbabwe eVisa (verified 6 Dec 2026)
  'PAK>SYC', // Seychelles Travel Authorization (verified 6 Dec 2026)
  'PAK>NPL', // Nepal Visa on Arrival (verified 6 Dec 2026)
])

export function ivisaOffersRoute(passportIso3?: string | null, destIso3?: string | null): boolean {
  if (!passportIso3 || !destIso3) return false
  return IVISA_OFFERED_ROUTES.has(`${passportIso3.toUpperCase()}>${destIso3.toUpperCase()}`)
}
