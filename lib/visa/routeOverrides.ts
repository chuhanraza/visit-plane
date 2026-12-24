// Route facts that the `destinations` rows still have wrong, confirmed against
// the official portal. The wording names both dates so a cached page stays true.
type Row = { visa_type?: string; type?: string; price?: unknown; fee?: unknown; cost?: unknown; processing_time?: unknown }

const OVERRIDES: Record<string, string> = {
  // malaysiavisa.imi.gov.my notice, checked 24 Dec 2026
  'india|malaysia': 'Visa needed from 1 Jan 2027 (visa-free until 31 Dec 2026)',
}

const NON_TOURIST = /work|student|study|residen|official|diplomat|business/i

export function applyRouteOverride<T extends Row>(passport: string, destination: string, rows: T[]): T[] {
  const visaType = OVERRIDES[`${passport}|${destination}`.toLowerCase()]
  if (!visaType) return rows
  return rows.map((r) =>
    NON_TOURIST.test(`${r.visa_type ?? r.type ?? ''}`)
      ? r
      : { ...r, visa_type: visaType, price: undefined, fee: undefined, cost: undefined, processing_time: undefined },
  )
}
