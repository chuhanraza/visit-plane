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

export function searchTitle(slug: string, title: string): string {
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
