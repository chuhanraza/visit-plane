// Route facts that the `destinations` rows still have wrong, confirmed against
// the official portal. The wording names both dates so a cached page stays true.
type Row = {
  visa_type?: string | null; type?: string | null; price?: unknown; fee?: unknown; cost?: unknown; processing_time?: unknown
  pricing?: unknown; validity?: unknown; apply_url?: unknown; application_url?: unknown
}

const OVERRIDES: Record<string, string> = {
  // malaysiavisa.imi.gov.my notice, checked 24 Dec 2026
  'india|malaysia': 'Visa needed from 1 Jan 2027 (visa-free until 31 Dec 2026)',
}

// immigration.gov.lk and eta.gov.lk notice, checked 25 Dec 2026: free 30-day
// tourist ETA for these passports from 25 May 2026. The ETA is still required.
const LKA_FREE_ETA = [
  'Australia', 'Austria', 'Bahrain', 'Belarus', 'Belgium', 'Canada', 'China', 'Czechia', 'Czech Republic', 'Denmark',
  'Finland', 'France', 'Germany', 'India', 'Indonesia', 'Iran', 'Israel', 'Italy', 'Japan', 'Kazakhstan', 'Kuwait',
  'Malaysia', 'Nepal', 'Netherlands', 'New Zealand', 'Norway', 'Oman', 'Pakistan', 'Poland', 'Qatar', 'Russia',
  'Saudi Arabia', 'South Korea', 'Spain', 'Sweden', 'Switzerland', 'Thailand', 'Turkey', 'UAE', 'United Kingdom',
  'United States',
]
const FEE_FREE: Record<string, string> = Object.fromEntries(
  LKA_FREE_ETA.map((p) => [`${p}|Sri Lanka`.toLowerCase(), 'eVisa (ETA) required: apply online before travel']),
)

// Official government fees for the four passports we check:
// bahrain.bh (two-week eVisa: 9 BD + 4 BD application), checked 25 Dec 2026.
// mfa.tj (single-entry e-Visa: 30 USD), checked 25 Dec 2026.
const FIXED_FEE: Record<string, string> = Object.fromEntries(
  Object.entries({ Bahrain: 'BHD 13', Tajikistan: '$30' }).flatMap(([dest, fee]) =>
    ['Pakistan', 'India', 'Bangladesh', 'Philippines'].map((p) => [`${p}|${dest}`.toLowerCase(), fee]),
  ),
)

// Tourist-row corrections checked on government pages, 26 Dec 2026. A fee we
// could not confirm points to the official portal instead of showing a number.
// infoOnly: apply_url is the source page, not somewhere the traveller applies.
type Fix = { visa_type: string; fee: string; validity: string; apply_url: string; onlyIf?: RegExp; infoOnly?: boolean }
const SEE_PORTAL = 'See official portal'

// Removed from Thailand's visa exemption on 15 Sep 2026 (absent from the
// embassy list: doha.thaiembassy.org).
const THAI_VISA_NEEDED = [
  'Albania', 'Andorra', 'Colombia', 'Cuba', 'Dominica', 'Dominican Republic', 'Ecuador', 'Guatemala', 'Jamaica',
  'Kosovo', 'Mexico', 'Monaco', 'Morocco', 'Panama', 'Papua New Guinea', 'San Marino', 'Sri Lanka', 'Tonga',
  'Trinidad and Tobago', 'Uruguay', 'Uzbekistan',
]

// Thailand's lists from 15 Sep 2026, same embassy page.
const THAI_LISTS = 'https://doha.thaiembassy.org/en/publicservice/tourist-visa-exemption-visa-on-arrival'
const THAI_EXEMPT: Array<[number, string[]]> = [
  [90, ['Argentina', 'Brazil', 'Chile', 'South Korea', 'Peru']],
  [30, [
    'Australia', 'Austria', 'Bahrain', 'Belgium', 'Bhutan', 'Brunei', 'Bulgaria', 'Canada', 'Croatia', 'Cyprus',
    'Czechia', 'Czech Republic', 'Denmark', 'Estonia', 'Fiji', 'Finland', 'France', 'Georgia', 'Germany', 'Greece',
    'Hungary', 'Iceland', 'India', 'Indonesia', 'Ireland', 'Israel', 'Italy', 'Japan', 'Jordan', 'Kuwait',
    'Kyrgyzstan', 'Latvia', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Malaysia', 'Maldives', 'Malta',
    'Netherlands', 'New Zealand', 'Norway', 'Oman', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania',
    'Saudi Arabia', 'Singapore', 'Slovakia', 'Slovenia', 'South Africa', 'Spain', 'Sweden', 'Switzerland', 'Taiwan',
    'Turkey', 'Ukraine', 'UAE', 'United Arab Emirates', 'United Kingdom', 'United States',
  ]],
  [15, ['Seychelles', 'Mauritius']],
  [14, ['Cambodia', 'Myanmar']],
]
const thaiFix = (passports: string[], fix: Fix) =>
  Object.fromEntries(passports.map((p) => [`${p}|Thailand`.toLowerCase(), fix]))

// Online travel permits for short visits, checked on the government pages
// 27 Dec 2026: esta.cbp.dhs.gov, gov.uk/eta, canada.ca (eTA),
// immi.homeaffairs.gov.au (601 and 651), nzeta.immigration.govt.nz.
const permit = (destination: string, passports: string[], fix: Fix) =>
  Object.fromEntries(passports.map((p) => [`${p}|${destination}`.toLowerCase(), fix]))
const PERMITS: Record<string, Fix> = {
  ...permit('United States', ['United Kingdom', 'Australia', 'Germany'], {
    visa_type: 'ESTA required before travel (up to 90 days)', fee: 'USD 40.62', validity: '90 days',
    apply_url: 'https://esta.cbp.dhs.gov/',
  }),
  ...permit('United Kingdom', ['United States', 'Canada', 'Australia', 'Germany'], {
    visa_type: 'UK ETA required before travel (up to 6 months)', fee: '£20', validity: '6 months',
    apply_url: 'https://www.gov.uk/eta',
  }),
  ...permit('Canada', ['United Kingdom', 'Australia', 'Germany'], {
    visa_type: 'Canada eTA required to fly in (up to 6 months)', fee: 'CAD 7', validity: '6 months',
    apply_url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/eta/apply.html',
  }),
  ...permit('Australia', ['United States', 'Canada'], {
    visa_type: 'Australia ETA required before travel (up to 3 months)', fee: 'AUD 20', validity: '3 months',
    apply_url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/electronic-travel-authority-601',
  }),
  ...permit('Australia', ['United Kingdom', 'Germany'], {
    visa_type: 'eVisitor required: apply online (up to 3 months)', fee: 'Free', validity: '3 months',
    apply_url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/evisitor-651',
  }),
  ...permit('New Zealand', ['United Kingdom'], {
    visa_type: 'NZeTA required before travel (up to 6 months)', fee: 'NZD 17-23 + NZD 100 levy', validity: '6 months',
    apply_url: 'https://nzeta.immigration.govt.nz/',
  }),
  ...permit('New Zealand', ['United States', 'Canada', 'Germany'], {
    visa_type: 'NZeTA required before travel (up to 3 months)', fee: 'NZD 17-23 + NZD 100 levy', validity: '3 months',
    apply_url: 'https://nzeta.immigration.govt.nz/',
  }),
  // indianvisaonline.gov.in and Indian mission pages, checked 27 Dec 2026. The
  // fee differs by nationality and season, so the portal states it.
  ...permit('India', ['United Kingdom', 'United States', 'Canada', 'Australia', 'Germany'], {
    visa_type: 'e-Visa required: apply online before travel', fee: SEE_PORTAL, validity: SEE_PORTAL,
    apply_url: 'https://indianvisaonline.gov.in/evisa/',
  }),
  // etakenya.go.ke: an eTA replaced the Kenya visa on 1 January 2024.
  ...permit('Kenya', ['United Kingdom', 'Germany'], {
    visa_type: 'Kenya eTA required: apply online before travel', fee: SEE_PORTAL, validity: SEE_PORTAL,
    apply_url: 'https://www.etakenya.go.ke/',
  }),
  // gov.br consular pages, checked 27 Dec 2026: e-Visa again since 10 April 2025.
  ...permit('Brazil', ['United States', 'Canada', 'Australia'], {
    visa_type: 'e-Visa required: apply online (stays up to 90 days)', fee: SEE_PORTAL, validity: SEE_PORTAL,
    apply_url: 'https://brazil.vfsevisa.com/',
  }),
  // embassies.mofa.gov.sa and visa.visitsaudi.com, checked 27 Dec 2026.
  ...permit('Saudi Arabia', ['United States', 'United Kingdom', 'Canada', 'Australia', 'Germany'], {
    visa_type: 'eVisa: apply online before travel (also issued at the airport)', fee: SEE_PORTAL,
    validity: 'Up to 90 days per visit', apply_url: 'https://visa.visitsaudi.com/',
  }),
  // evisa.gov.vn (open to all nationalities), checked 27 Dec 2026. UK and
  // German passports have visa-free entry, so they are not listed here.
  ...permit('Vietnam', ['United States', 'Canada', 'Australia'], {
    visa_type: 'e-Visa required: apply online (up to 90 days)', fee: 'USD 25 (single entry)', validity: '90 days',
    apply_url: 'https://evisa.gov.vn/',
  }),
}

const CORRECTIONS: Record<string, Fix> = {
  ...PERMITS,
  ...Object.assign({}, ...THAI_EXEMPT.map(([days, passports]) => thaiFix(passports, {
    visa_type: `Visa exemption (visa-free, up to ${days} days)`, fee: 'Free', validity: `${days} days`,
    apply_url: THAI_LISTS, infoOnly: true,
  }))) as Record<string, Fix>,
  ...thaiFix(['Azerbaijan', 'Belarus', 'Serbia'], {
    visa_type: 'Visa on Arrival (up to 15 days)', fee: SEE_PORTAL, validity: '15 days', apply_url: THAI_LISTS, infoOnly: true,
  }),
  ...Object.fromEntries(
    THAI_VISA_NEEDED.map((p) => [`${p}|Thailand`.toLowerCase(), {
      visa_type: 'eVisa Required: apply online before travel', fee: 'See thaievisa.go.th',
      validity: SEE_PORTAL, apply_url: 'https://www.thaievisa.go.th',
    }]),
  ),
  // karachi-cg.mfa.gov.tr, checked 27 Dec 2026: e-Visa only with a valid Schengen,
  // US, UK or Irish visa or residence permit; others apply at a visa centre.
  'pakistan|turkey': {
    visa_type: 'Visa Required: apply at a visa application centre', fee: SEE_PORTAL, validity: SEE_PORTAL,
    apply_url: 'https://karachi-cg.mfa.gov.tr/Mission/ShowInfoNote/390232',
  },
  // newdelhi-emb.mfa.gov.tr, checked 27 Dec 2026: same e-Visa condition for India.
  'india|turkey': {
    visa_type: 'Visa Required: check your e-Visa eligibility', fee: SEE_PORTAL, validity: SEE_PORTAL,
    apply_url: 'https://newdelhi-emb.mfa.gov.tr/Mission/ShowAnnouncement/361514',
  },
  // geoconsul.gov.ge, checked 27 Dec 2026: the e-Visa is conditional for this passport.
  'pakistan|georgia': {
    visa_type: 'Visa Required: check your case before applying', fee: SEE_PORTAL, validity: SEE_PORTAL,
    apply_url: 'https://www.geoconsul.gov.ge/',
  },
  // zw.mofa.go.kr: single entry, under 90 days, USD 40
  'zimbabwe|south korea': {
    visa_type: 'Visa Required: apply at the Korean embassy', fee: '$40', validity: 'Under 90 days',
    apply_url: 'https://zw.mofa.go.kr/zw-en/wpge/m_10314/contents.do',
  },
  // mfa.gov.lv: EUR 90
  'nigeria|latvia': {
    visa_type: 'Visa Required', fee: 'EUR 90', validity: SEE_PORTAL,
    apply_url: 'https://www2.mfa.gov.lv/en/usa/consular-information/documents-required-to-apply-for-a-visa',
  },
  // gov.uk Standard Visitor: GBP 135, up to 6 months
  'myanmar|united kingdom': {
    visa_type: 'Visa Required: apply online, then visit a visa centre', fee: 'GBP 135', validity: 'Up to 6 months',
    apply_url: 'https://www.gov.uk/standard-visitor/apply-standard-visitor-visa',
  },
}

// Nigeria ended visa on arrival on 1 May 2025 (immigration.gov.ng).
const NIGERIA_NO_VOA: Fix = {
  visa_type: 'eVisa Required: apply online before travel', fee: 'See immigration.gov.ng',
  validity: SEE_PORTAL, apply_url: 'https://immigration.gov.ng/nigerian-visa/', onlyIf: /arrival/i,
}

const NON_TOURIST = /work|student|study|residen|official|diplomat|business/i

function correctionFor(passport: string, destination: string): Fix | undefined {
  return CORRECTIONS[`${passport}|${destination}`.toLowerCase()]
    ?? (destination.toLowerCase() === 'nigeria' ? NIGERIA_NO_VOA : undefined)
}

// For query results that span several destinations.
export function applyOverridesByCountry<T extends Row>(passport: string, rows: T[]): T[] {
  return rows.map((r) => applyRouteOverride(passport, String((r as { country_name?: unknown }).country_name ?? ''), [r])[0])
}

// True when any hand-checked entry covers this route.
export function hasAnyOverride(passport: string, destination: string): boolean {
  const key = `${passport}|${destination}`.toLowerCase()
  return Boolean(OVERRIDES[key] || FEE_FREE[key] || FIXED_FEE[key] || correctionFor(passport, destination))
}

// The government page a correction was checked against, so source links match it.
export function correctedPortal(passport: string | undefined, destination: string): { url: string; label: string } | null {
  const fix = passport ? CORRECTIONS[`${passport}|${destination}`.toLowerCase()] : undefined
  return fix ? { url: fix.apply_url, label: `${destination}: official government page` } : null
}

// True when stored page text (intros) for this route may contradict the fix.
export function hasCorrection(passport: string, destination: string): boolean {
  return CORRECTIONS[`${passport}|${destination}`.toLowerCase()] !== undefined
}

// scripts/import-all-countries.mjs filled `destinations` with Math.random() fees
// and processing times. Never show a value that matches what it generated.
const GENERATED_FEE = /^\$(0|25|30|35|40|45|50|55|60|65|70|75|80|85|90|95|100|110|120|125|135|150)$/
const GENERATED_TIME = /^(24 hours|1-2 days|3-5 days|5-7 days|1-2 weeks|2-3 weeks|3-4 weeks|4-6 weeks)$/
export const UNKNOWN_FEE = 'See official source'

function hideGenerated<T extends Row>(r: T): T {
  const row = r as T & { official_source_url?: string | null; last_verified?: string | null }
  if (row.official_source_url || row.last_verified) return r
  const out: Row = { ...r }
  if (GENERATED_FEE.test(String(out.pricing ?? ''))) out.pricing = UNKNOWN_FEE
  if (GENERATED_TIME.test(String(out.processing_time ?? ''))) out.processing_time = ''
  return out as T
}

// Stored intros were written from the same data, so drop any that quote a fee or time.
export function quotesGeneratedValues(content: unknown): boolean {
  return /\$\s?\d|\d+\s*(-|–|to)\s*\d+\s*(business |working )?(days|weeks)|24 hours/i.test(JSON.stringify(content ?? ''))
}

export function applyRouteOverride<T extends Row>(passport: string, destination: string, input: T[]): T[] {
  const rows = input.map(hideGenerated)
  const key = `${passport}|${destination}`.toLowerCase()
  const visaType = OVERRIDES[key]
  const freeType = FEE_FREE[key]
  const fixedFee = FIXED_FEE[key]
  const fix = correctionFor(passport, destination)
  if (!visaType && !freeType && !fixedFee && !fix) return rows
  return rows.map((r) => {
    if (NON_TOURIST.test(`${r.visa_type ?? r.type ?? ''}`)) return r
    if (fix) {
      if (fix.onlyIf && !fix.onlyIf.test(`${r.visa_type ?? r.type ?? ''}`)) return r
      return {
        ...r, visa_type: fix.visa_type, price: fix.fee, fee: fix.fee, cost: fix.fee, pricing: fix.fee,
        processing_time: '', validity: fix.validity,
        ...(fix.infoOnly ? {} : { apply_url: fix.apply_url, application_url: fix.apply_url }),
      }
    }
    if (fixedFee) return { ...r, price: fixedFee, fee: fixedFee, cost: fixedFee, pricing: fixedFee }
    if (freeType) return { ...r, visa_type: freeType, price: 'Free', fee: 'Free', cost: 'Free', pricing: 'Free' }
    return { ...r, visa_type: visaType, price: undefined, fee: undefined, cost: undefined, processing_time: undefined }
  })
}
