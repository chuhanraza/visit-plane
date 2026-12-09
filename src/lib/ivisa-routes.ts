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
 * required"), AND after adding a sourced visa_requirements row (the card only
 * renders when that row exists with an official source).
 * Keys are ISO3 codes: `${passportIso3}>${destIso3}`.
 *
 * Deliberately excluded:
 * - free government arrival forms iVisa resells (Malaysia/Thailand/Singapore/
 *   Indonesia arrival cards, Philippines eTravel, Maldives IMUGA, Mauritius
 *   form, Uganda health declaration, Barbados ED card);
 * - visas needing a third-country visa/residence permit (Japan, Morocco, NZ;
 *   Turkey e-visa for Indians);
 * - PAK>NPL / BGD>NPL: SAARC — first visit up to 30 days is free;
 * - PAK>SYC: Seychelles warns third-party travel-authorisation applications
 *   may not be accepted (official fee EUR 10 on seychelles.govtas.com);
 * - IND>LKA: Sri Lanka tourist ETA is free for Indians (since 25 May 2026).
 */
export const IVISA_OFFERED_ROUTES: ReadonlySet<string> = new Set([
  // Pakistan passport
  'PAK>LKA', // Sri Lanka Tourist ETA (verified 1 Dec 2026; official ETA is free — card says so)
  'PAK>KHM', // Cambodia eVisa (verified 6 Dec 2026)
  'PAK>BHR', // Bahrain Tourist eVisa (verified 6 Dec 2026)
  'PAK>KGZ', // Kyrgyzstan Tourist eVisa (verified 6 Dec 2026)
  'PAK>TJK', // Tajikistan eVisa (verified 6 Dec 2026)
  'PAK>ZWE', // Zimbabwe eVisa (verified 6 Dec 2026)
  // India passport (all verified on ivisa.com 6 Dec 2026)
  'IND>VNM', // Vietnam eVisa
  'IND>EGY', // Egypt eVisa
  'IND>KEN', // Kenya ETA
  'IND>AZE', // Azerbaijan eVisa
  'IND>KHM', // Cambodia eVisa
  // Bangladesh passport (verified on ivisa.com 9 Dec 2026)
  'BGD>BHR', // Bahrain Tourist eVisa
  'BGD>KGZ', // Kyrgyzstan Tourist eVisa
  'BGD>TJK', // Tajikistan eVisa (+ GBAO permit option)
])

export function ivisaOffersRoute(passportIso3?: string | null, destIso3?: string | null): boolean {
  if (!passportIso3 || !destIso3) return false
  return IVISA_OFFERED_ROUTES.has(`${passportIso3.toUpperCase()}>${destIso3.toUpperCase()}`)
}
