/**
 * Crawl-budget tiering for /visa/<Passport>/<Destination> (9 Dec 2026).
 * After the 6-week 5xx outage Google re-crawls slowly. Index only routes
 * people actually search; the rest stay usable but noindex,follow and out
 * of the sitemap. Widen these sets once clicks recover (~600/day).
 * Names match the destinations table (passport_country / country_name).
 */
import { PROVEN_VISA_ROUTES } from './provenRoutes'
import { IVISA_OFFERED_ROUTES } from '@/src/lib/ivisa-routes'
import { BY_ISO3, BY_SLUG, resolvePassportFromNounSlug } from './countries'
import { visaHref } from './visaHref'

// Routes where visitors can apply through our partner. Always indexed.
const APPLY_ROUTES = new Set(
  [...IVISA_OFFERED_ROUTES].map((r) => {
    const [p, d] = r.split('>')
    return `${BY_ISO3[p]?.name}>${BY_ISO3[d]?.name}`
  }),
)

// Core audience passports — every destination indexed.
const CORE_PASSPORTS = new Set([
  'Pakistan', 'India', 'Bangladesh', 'Nigeria', 'Egypt', 'Philippines',
])
// Other high-search passports — indexed only for popular destinations.
const MAJOR_PASSPORTS = new Set([
  'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany',
  'France', 'Italy', 'Spain', 'Netherlands', 'China', 'Japan', 'South Korea',
  'Indonesia', 'Malaysia', 'Brazil', 'Mexico', 'Russia', 'Turkey',
  'South Africa', 'Kenya', 'Ghana', 'Sri Lanka', 'Nepal', 'Vietnam',
])
const POPULAR_DESTINATIONS = new Set([
  'UAE', 'Saudi Arabia', 'Qatar', 'Oman', 'Bahrain', 'Kuwait', 'Turkey',
  'United Kingdom', 'United States', 'Canada', 'Australia', 'New Zealand',
  'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Switzerland',
  'Portugal', 'Greece', 'Austria', 'Ireland', 'Japan', 'South Korea',
  'China', 'Thailand', 'Malaysia', 'Singapore', 'Indonesia', 'Vietnam',
  'Cambodia', 'Sri Lanka', 'Maldives', 'Nepal', 'India', 'Pakistan',
  'Azerbaijan', 'Georgia', 'Armenia', 'Uzbekistan', 'Kyrgyzstan',
  'Egypt', 'Morocco', 'Kenya', 'South Africa', 'Tanzania', 'Mexico',
  'Brazil', 'Russia', 'Philippines',
])

export const isApplyRoute = (passport: string, destination: string): boolean =>
  APPLY_ROUTES.has(`${passport}>${destination}`)

export function isIndexableVisaRoute(passport: string, destination: string): boolean {
  if (CORE_PASSPORTS.has(passport)) return true
  if (PROVEN_VISA_ROUTES.has(`${passport}>${destination}`)) return true
  if (isApplyRoute(passport, destination)) return true
  return MAJOR_PASSPORTS.has(passport) && POPULAR_DESTINATIONS.has(destination)
}

/**
 * /<destination>-visa-guide-for-<nationality> covers the same route as
 * /visa/<Passport>/<Destination>. Where that page is indexable, it is the one
 * Google should keep (27 Dec 2026). Returns its path, or null to keep the guide.
 */
export function guideCanonicalPath(destinationSlug: string, passportSlug: string): string | null {
  const dest = BY_SLUG[destinationSlug.toLowerCase()]
  const passport = resolvePassportFromNounSlug(passportSlug)
  if (!dest || !passport) return null
  return indexedVisaPath(passport.name, dest.name)
}

/** /<passport>-to-<destination>-visa-requirements: the same rule, by country slugs. */
export function routeCanonicalPath(passportSlug: string, destinationSlug: string): string | null {
  const passport = BY_SLUG[passportSlug.toLowerCase()]
  const dest = BY_SLUG[destinationSlug.toLowerCase()]
  return passport && dest ? indexedVisaPath(passport.name, dest.name) : null
}

function indexedVisaPath(passport: string, destination: string): string | null {
  const db = (n: string) => (n === 'Czechia' ? 'Czech Republic' : n)
  return isIndexableVisaRoute(db(passport), db(destination)) ? visaHref(passport, destination) : null
}
