// Route facts that the `destinations` rows still have wrong, confirmed against
// the official portal. The wording names both dates so a cached page stays true.
type Row = { visa_type?: string; type?: string; price?: unknown; fee?: unknown; cost?: unknown; processing_time?: unknown }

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

// bahrain.bh service page (two-week single-entry eVisa: 9 BD visa + 4 BD
// application), checked 25 Dec 2026.
const BAHRAIN_FEE: Record<string, string> = Object.fromEntries(
  ['Pakistan', 'India', 'Bangladesh', 'Philippines'].map((p) => [`${p}|Bahrain`.toLowerCase(), 'BHD 13']),
)

const NON_TOURIST = /work|student|study|residen|official|diplomat|business/i

export function applyRouteOverride<T extends Row>(passport: string, destination: string, rows: T[]): T[] {
  const key = `${passport}|${destination}`.toLowerCase()
  const visaType = OVERRIDES[key]
  const freeType = FEE_FREE[key]
  const fixedFee = BAHRAIN_FEE[key]
  if (!visaType && !freeType && !fixedFee) return rows
  return rows.map((r) => {
    if (NON_TOURIST.test(`${r.visa_type ?? r.type ?? ''}`)) return r
    if (fixedFee) return { ...r, price: fixedFee, fee: fixedFee, cost: fixedFee, pricing: fixedFee }
    if (freeType) return { ...r, visa_type: freeType, price: 'Free', fee: 'Free', cost: 'Free', pricing: 'Free' }
    return { ...r, visa_type: visaType, price: undefined, fee: undefined, cost: undefined, processing_time: undefined }
  })
}
