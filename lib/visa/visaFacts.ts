// The `destinations` table marks many visa-free trips "Visa Required" for strong
// passports (seen live 27 Dec 2026: British passport to France, American to
// Japan). For these passports we use the sourced list the home page already
// shows, corrected where that list is out of date. visaFreeStrong.json is the
// five-passport cut of lib/data/visaFreeWorld.json (Passport Index, June 2026):
// days of visa-free stay (0 = not stated), or "A" for visa on arrival. It is
// small on purpose so browser pages can use this file too.
import strong from '@/lib/data/visaFreeStrong.json'
import { applyRouteOverride, hasAnyOverride, hasCorrection } from './routeOverrides'

// Entries in the list we must not use: rules changed, or travel is restricted.
// Brazil: eVisa for US/CA/AU since 10 April 2025. Namibia: visa on arrival
// instead of visa-free since 1 April 2025. Malawi: visa fees back for some of
// these passports in 2026, so leave the row as it is.
const DO_NOT_USE: Record<string, string[]> = {
  'united states': ['Malawi', 'Brazil', 'Namibia', 'Burkina Faso', 'Mali', 'Niger', 'Chad', 'Somalia', 'Iran', 'Oman'],
  'united kingdom': ['Malawi', 'Namibia', 'Somalia', 'Iran', 'Oman'],
  canada: ['Malawi', 'Brazil', 'Namibia', 'Somalia', 'Iran', 'Oman'],
  australia: ['Malawi', 'Brazil', 'Namibia', 'Somalia', 'Iran', 'Oman'],
  germany: ['Malawi', 'Namibia', 'Somalia', 'Iran', 'Oman'],
}

// Newer than the list. China: visa-free 30 days, extended to 31 Dec 2028
// (gb.china-embassy.gov.cn). Uzbekistan: visa-free for US from 1 Jan 2026 (gov.uz).
const NEWER: Record<string, number> = {
  'united kingdom|china': 30,
  'canada|china': 30,
  'united states|uzbekistan': 30,
}

// Page names that differ from the list's names.
const ALIAS: Record<string, string> = { czechia: 'czech republic', 'cabo verde': 'cape verde' }

type Fact = { kind: 'visa-free' | 'visa-on-arrival'; days: number | null }

function factFor(passport: string, destination: string): Fact | null {
  const p = passport.trim().toLowerCase()
  const d = destination.trim().toLowerCase()
  const skip = DO_NOT_USE[p]
  // A hand-checked correction for this route always wins.
  if (!skip || hasAnyOverride(passport, destination)) return null
  const newer = NEWER[`${p}|${d}`]
  if (newer) return { kind: 'visa-free', days: newer }
  if (skip.some((n) => n.toLowerCase() === d)) return null
  const listName = ALIAS[d] ?? d
  const hit = (strong as Record<string, Record<string, number | string>>)[p]?.[listName]
  if (hit === undefined) return null
  return hit === 'A' ? { kind: 'visa-on-arrival', days: null } : { kind: 'visa-free', days: Number(hit) || null }
}

function withFact<T extends object>(row: T, fact: Fact): T {
  const r = row as Record<string, unknown>
  const type = String(r.visa_type ?? r.type ?? '')
  if (/work|student|study|residen|official|diplomat|business|\beta\b/i.test(type)) return row
  if (fact.kind === 'visa-free') {
    if (/free|exempt/i.test(type)) return row
    // Israel is visa-free for these passports but needs an ETA-IL first.
    if (String(r.country_name ?? '').toLowerCase() === 'israel') {
      const fee = 'See official portal'
      return {
        ...row, visa_type: `ETA-IL (electronic travel authorization) needed, up to ${fact.days} days`,
        price: fee, fee, cost: fee, pricing: fee, processing_time: '', validity: `${fact.days} days`,
      }
    }
    return {
      ...row,
      visa_type: fact.days ? `Visa-Free (up to ${fact.days} days)` : 'Visa-Free',
      price: 'Free', fee: 'Free', cost: 'Free', pricing: 'Free', processing_time: '',
      validity: fact.days ? `${fact.days} days` : 'See official portal',
    }
  }
  // Visa on arrival only replaces a flat "Visa Required"; an eVisa row stays.
  if (!/required/i.test(type) || /e-?visa/i.test(type)) return row
  const fee = 'See official portal'
  return {
    ...row, visa_type: 'Visa on Arrival',
    price: fee, fee, cost: fee, pricing: fee, processing_time: '', validity: fee,
  }
}

type Rows = Parameters<typeof applyRouteOverride>[2]

export function applyVisaFacts<T extends Rows[number]>(passport: string, destination: string, input: T[]): T[] {
  const rows = applyRouteOverride(passport, destination, input)
  const fact = factFor(passport, destination)
  return fact ? rows.map((r) => withFact(r, fact)) : rows
}

export function applyVisaFactsByCountry<T extends Rows[number]>(passport: string, rows: T[]): T[] {
  return rows.map((r) => applyVisaFacts(passport, String((r as { country_name?: unknown }).country_name ?? ''), [r])[0])
}

// True when stored page text for this route may contradict what the rows now say.
export function hasFactFix(passport: string, destination: string): boolean {
  return hasCorrection(passport, destination) || factFor(passport, destination) !== null
}
