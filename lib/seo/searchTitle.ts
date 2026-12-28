// Titles worded the way people actually search, taken from our own Search
// Console queries ("how much is canada visa fee in nigeria", "e visa countries
// for pakistani passport", "sri lankan passport visa free countries 2026").
import { BY_NAME } from '@/lib/seo/countries'

export function demonym(country: string): string {
  const noun = BY_NAME[country.toLowerCase()]?.nounPlural ?? ''
  return / citizens$/.test(noun) ? noun.replace(/ citizens$/, '') : country
}

const VOWEL_COUNTRIES =
  /\b([Aa]) (?=(?:Albania|Algeria|Angola|Argentina|Armenia|Australia|Austria|Azerbaijan|Ecuador|Egypt|Estonia|Ethiopia|Iceland|India|Indonesia|Iran|Iraq|Ireland|Italy|Oman)\b)/g

/** "a Australia visa" -> "an Australia visa" */
export const fixArticles = (s: string): string => s.replace(VOWEL_COUNTRIES, '$1n ')

/** "for India Students" -> "for Indian Students" */
const demonymStudents = (t: string): string =>
  t.replace(/ for (.+?) Students\b/, (_m, c: string) => ` for ${demonym(c)} Students`)

const TRIMS: [RegExp, string][] = [
  [/: Requirements & How to Apply/, ': How to Apply'],
  [/: (?:e-Visa )?Requirements & How to Apply/, ': How to Apply'],
  [/ Tourists? eVisa & How to Apply| Tourist eVisa & How to Apply/, ' How to Apply'],
  [/: Complete Step-by-Step Guide/, ' Guide'],
  [/: Top Reasons & How to Avoid Them| \(Top Reasons \+ How to Avoid Them\)/, ''],
  [/: Which Is Easier to Get\?/, ': Which Is Easier?'],
  [/: Which Should You Choose\?/, ''],
  [/: Weather, Seasons & Cheapest Months/, ': Weather & Cheap Months'],
  [/: Visa, Budget, Best Time & Itinerary/, ': Visa, Budget & Itinerary'],
  [/: What Travelers Need to Know/, ''],
  [/ Successfully \(Step-by-Step\)/, ''],
  [/^How to Write a Winning SOP for /, 'SOP for '],
  [/: Proof of Funds Explained/, ': Proof of Funds'],
  [/ \(Schengen\)/, ''],
]

/** Browser/search title: drop filler until it fits (~60 chars). H1 keeps the full title. */
export function shortTitle(title: string): string {
  let t = title
  for (const [re, to] of TRIMS) {
    if (t.length <= 60) break
    t = t.replace(re, to)
  }
  return t
}

export function searchTitle(slug: string, title: string): string {
  return demonymStudents(rewordTitle(slug, title))
}

// Headlines for guides Google shows often but few open (Search Console, Dec 2026).
// Fees checked on travel.state.gov and gov.uk, 28 Dec 2026.
const TITLE_BY_SLUG: Record<string, string> = {
  'how-much-us-visa-cost-from-pakistan-2026': 'US Visa Fee in Pakistan: $185, Not $435 (2026)',
  'how-much-us-visa-cost-from-india-2026': 'US Visa Fee in India: $185, Not $435 (2026)',
  'how-much-uk-visa-cost-from-pakistan-2026': 'UK Visa Fee in Pakistan: £135 Plus Extra Costs (2026)',
}

function rewordTitle(slug: string, title: string): string {
  if (TITLE_BY_SLUG[slug]) return TITLE_BY_SLUG[slug]
  if (/^how-much-.*visa-cost-from-/.test(slug)) {
    const m = /^(?:How Much Does an? )?(.+?) Visa Cost from (.+?)(?:\?| \(|:)/.exec(title)
    if (m) {
      const origin = /^(Philippines|UK|US|UAE|United )/.test(m[2]) ? `the ${m[2].replace(/^the /, '')}` : m[2]
      return `How Much Is ${m[1]} Visa Fee in ${origin}? (2026 Cost)`
    }
  }
  if (/visa-processing-time-from-/.test(slug)) {
    return title.replace(/: How Long It Really Takes \(2026\)$/, ' (2026)')
  }
  const evisa = /^(\d+) Countries With e-Visa for (?:the )?(.+?) Passport Holders \(2026\)$/.exec(title)
  if (evisa) return `${evisa[1]} E-Visa Countries for ${demonym(evisa[2])} Passport Holders (2026)`
  const free = /^(\d+) Visa-Free Countries for (?:the )?(.+?) Passport Holders \(2026 List\)$/.exec(title)
  if (free) return `${demonym(free[2])} Passport Visa-Free Countries (2026): ${free[1]} Places`
  return fixArticles(title)
}
