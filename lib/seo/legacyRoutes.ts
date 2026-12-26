// Old URL spellings that have no page (they returned 404 in Search Console),
// e.g. /guinea-visa-guide-for-omans or /algerian-to-ivory-coast-visa-requirements.
// Returns the matching /visa/<Passport>/<Destination> path, or null when the URL
// already resolves or cannot be matched. Static data only, safe for middleware.
import { FLAGS } from '@/app/visa-checker/data'
import { BY_NATIONALITY, BY_SLUG, COUNTRIES } from '@/lib/seo/countries'

const slugify = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// The /visa route uses database names; only Czechia differs from COUNTRIES.
const dbName = (n: string) => (n === 'Czechia' ? 'Czech Republic' : n)

const NAMES = new Map<string, string>()
for (const name of Object.keys(FLAGS)) NAMES.set(slugify(name), name)
for (const c of COUNTRIES) {
  NAMES.set(c.slug, dbName(c.name))
  NAMES.set(c.nationality, dbName(c.name))
}

const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k)
const find = (t: string) => NAMES.get(t) ?? NAMES.get(t.replace(/s$/, ''))

function visaPath(passport: string, destination: string): string | null {
  const p = find(passport)
  const d = find(destination)
  if (!p || !d || p === d) return null
  return `/visa/${encodeURIComponent(p)}/${encodeURIComponent(d)}`
}

export function legacyRouteTarget(pathname: string): string | null {
  let m = pathname.match(/^\/visa-requirements-for-([a-z-]+?)-citizens-to-([a-z-]+)$/)
  if (m) {
    const [, p, d] = m
    const resolves = (has(BY_NATIONALITY, p) || has(BY_SLUG, p)) && has(BY_SLUG, d)
    return resolves ? null : visaPath(p, d)
  }
  m = pathname.match(/^\/([a-z-]+?)-visa-guide-for-([a-z-]+)$/)
  if (m) {
    const [, d, p] = m
    const resolves =
      has(BY_SLUG, d) && (has(BY_NATIONALITY, p) || has(BY_NATIONALITY, p.replace(/s$/, '')) || has(BY_SLUG, p))
    return resolves ? null : visaPath(p, d)
  }
  // The /x-to-y-visa-requirements template reads country names, so only
  // nationality adjectives ("algerian-to-…") fail there.
  m = pathname.match(/^\/([a-z-]+?)-to-([a-z-]+)-visa-requirements$/)
  if (m) {
    const [, p, d] = m
    const adjective = (t: string) => has(BY_NATIONALITY, t) && !has(BY_SLUG, t)
    return adjective(p) || adjective(d) ? visaPath(p, d) : null
  }
  return null
}
