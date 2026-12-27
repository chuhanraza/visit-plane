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
  // Nigeria, Nepal, Indonesia (product seen on ivisa.com 28 Dec 2026). Left out:
  // Morocco (needs a third-country permit), IDN>LKA (official ETA free) and arrival cards.
  'NGA>CAN', 'NGA>GBR',
  'NPL>THA', 'NPL>LKA',
  'IDN>IND', 'IDN>CAN', 'IDN>GBR',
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
  // ── Expansion 10 Dec 2026: scanned every ivisa.com/visas/<dest>/<passport>
  // page for PK/IN/BD/NG/EG/PH and kept only paid products whose own
  // "eligible" list includes that passport. Still excluded: visas that need a
  // third-country visa/residence (Japan, Morocco, NZ, Turkey for IN/PH,
  // Argentina, Israel), embassy/appointment visas (UK, Canada, Australia),
  // Seychelles (govt warning), IND>LKA (free ETA), and Benin/Togo (no page yet).
  'PAK>BTN', 'PAK>MYS', 'PAK>MDA', 'PAK>MDG', 'PAK>THA',
  'IND>BHR', 'IND>ETH', 'IND>IDN', 'IND>KGZ', 'IND>LAO', 'IND>MDG', 'IND>MWI',
  'IND>MDA', 'IND>NGA', 'IND>OMN', 'IND>PNG', 'IND>TZA', 'IND>TJK', 'IND>UGA',
  'IND>ARE', 'IND>UZB', 'IND>ZMB',
  'BGD>ETH', 'BGD>KEN', 'BGD>MDA', 'BGD>MYS', 'BGD>LKA', 'BGD>THA', 'BGD>TZA',
  'EGY>ETH', 'EGY>THA',
  'PHL>ARM', 'PHL>BHR', 'PHL>BTN', 'PHL>KGZ', 'PHL>LKA',
  'PHL>ARE', 'PHL>UZB', 'PHL>ZWE',
  // PHL>IND removed 10 Dec 2026: India's official chart lists the 30-day e-Tourist visa as free for Filipinos.
  // PHL>OMN removed 10 Dec 2026: Oman made Filipinos visa-free for short tourist stays in 2026.
  // ── UK, US and Canada passports, checked 27 Dec 2026 on the ivisa.com product
  // pages, then against entry rules. Left out on purpose: visa-free entry (UK to
  // China, Vietnam, Thailand, Oman; US to Uzbekistan, South Korea, Thailand),
  // free Sri Lanka ETA, embassy visas (China) and visa on arrival (Nepal).
  'GBR>AUS', 'GBR>BHR', 'GBR>KHM', 'GBR>CAN', 'GBR>EGY', 'GBR>IND', 'GBR>IDN',
  'GBR>KEN', 'GBR>LAO', 'GBR>NZL', 'GBR>PAK', 'GBR>SAU', 'GBR>TZA', 'GBR>UGA',
  'GBR>USA',
  'USA>BHR', 'USA>BRA', 'USA>KHM', 'USA>ETH', 'USA>IDN', 'USA>KEN', 'USA>LAO',
  'USA>MDG', 'USA>NGA', 'USA>PAK', 'USA>SAU', 'USA>UGA', 'USA>VNM',
  'CAN>EGY', 'CAN>IND', 'CAN>VNM', 'CAN>GBR',
  // ── Second scan 27 Dec 2026: ivisa.com pages with a paid visa or travel
  // authorisation product for that passport. Australia and Germany added.
  // Left out on purpose: visa-free entry, free Sri Lanka ETA, Oman, visa on
  // arrival only (Nepal), Jordan Pass, and pages with no product on sale
  // (Australian ETA for US and Canada passports).
  'GBR>ISR', 'GBR>NGA', 'GBR>TJK',
  'USA>EGY', 'USA>IND', 'USA>ISR', 'USA>NZL', 'USA>TZA', 'USA>GBR',
  'CAN>AZE', 'CAN>BRA', 'CAN>IDN', 'CAN>ISR', 'CAN>KEN', 'CAN>NZL', 'CAN>NGA',
  'CAN>SAU', 'CAN>TZA',
  'AUS>BRA', 'AUS>KHM', 'AUS>CAN', 'AUS>IND', 'AUS>IDN', 'AUS>ISR', 'AUS>LAO',
  'AUS>PNG', 'AUS>SAU', 'AUS>TZA', 'AUS>UGA', 'AUS>GBR', 'AUS>USA', 'AUS>VNM',
  'DEU>AUS', 'DEU>CAN', 'DEU>EGY', 'DEU>IND', 'DEU>IDN', 'DEU>ISR', 'DEU>KEN',
  'DEU>NZL', 'DEU>TZA', 'DEU>GBR', 'DEU>USA',
])

/** iVisa URL slugs that differ from our country slugs. */
export const IVISA_SLUG_OVERRIDES: Readonly<Record<string, string>> = { ARE: 'united-arab-emirates', USA: 'usa' }

export function ivisaOffersRoute(passportIso3?: string | null, destIso3?: string | null): boolean {
  if (!passportIso3 || !destIso3) return false
  return IVISA_OFFERED_ROUTES.has(`${passportIso3.toUpperCase()}>${destIso3.toUpperCase()}`)
}
