// The `destinations` table has several rows per country (one per visa type).
// Listing pages show one row per country: the first tourist row by id.
import { applyRouteOverride } from './routeOverrides'

const NON_TOURIST = /work|student|study|residen|official|diplomat|business/i

export function onePerCountry<T extends { country_name: string; visa_type: string }>(passport: string, rows: T[]): T[] {
  const picked = new Map<string, T>()
  for (const r of rows) {
    const key = (r.country_name ?? '').trim().toLowerCase()
    if (!key) continue
    const prev = picked.get(key)
    if (!prev || (NON_TOURIST.test(prev.visa_type ?? '') && !NON_TOURIST.test(r.visa_type ?? ''))) picked.set(key, r)
  }
  return [...picked.values()].map((r) => applyRouteOverride(passport, r.country_name, [r])[0])
}
