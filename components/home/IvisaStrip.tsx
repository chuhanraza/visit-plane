'use client'

/** Sits under the home page search box: countries you can apply for now, one photo card each. */
import { useEffect, useState } from 'react'
import { Newsreader } from 'next/font/google'
import { IVISA_OFFERED_ROUTES } from '@/src/lib/ivisa-routes'
import { affiliateTrackingUrl } from '@/src/lib/affiliates'
import { BY_ISO3 } from '@/lib/seo/countries'
import { applyPhoto } from '@/lib/data/applyPhotos'
import { getPublicClient } from '@/lib/supabase/public'

const cardSerif = Newsreader({ subsets: ['latin'], weight: ['500'], display: 'swap' })

const PASSPORTS = [
  { iso: 'PAK', name: 'Pakistan' },
  { iso: 'IND', name: 'India' },
  { iso: 'BGD', name: 'Bangladesh' },
  { iso: 'PHL', name: 'Philippines' },
  { iso: 'EGY', name: 'Egypt' },
  { iso: 'GBR', name: 'United Kingdom' },
  { iso: 'USA', name: 'United States' },
  { iso: 'CAN', name: 'Canada' },
  { iso: 'AUS', name: 'Australia' },
  { iso: 'DEU', name: 'Germany' },
]

// Shown first, in this order. Everything else follows A to Z.
const POPULAR = ['THA', 'MYS', 'LKA', 'ARE', 'VNM', 'EGY', 'KEN', 'IDN', 'KHM', 'AZE', 'SAU', 'USA', 'GBR', 'CAN', 'AUS', 'IND']
const FIRST_SHOWN = 10
const REGIONS: Array<[string, string]> = [
  ['AS', 'Asia & Middle East'], ['AF', 'Africa'], ['EU', 'Europe'], ['NA', 'North America'], ['SA', 'South America'], ['OC', 'Oceania'],
]
const RISE = 'duration-[400ms] ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none'

type Facts = {
  destination_iso: string
  visa_category: string | null
  max_stay_days: number | null
  fee_amount: number | null
  fee_currency: string | null
  fee_is_free: boolean | null
  official_sources: unknown[] | null
}

// Only what we hold for the route. A missing number is left out, never guessed.
function columns(f?: Facts): Array<[string, string]> {
  if (!f) return []
  const out: Array<[string, string]> = []
  const type = f.visa_category === 'evisa' ? 'E-Visa' : f.visa_category === 'eta' ? 'ETA'
    : f.visa_category === 'visa_on_arrival' ? 'On arrival' : null
  if (type) out.push(['Type', type])
  if (f.max_stay_days) out.push(['Stay', `${f.max_stay_days} days`])
  if (f.fee_is_free) out.push(['Govt fee', 'Free'])
  else if (f.fee_amount && f.fee_currency) out.push(['Govt fee', `${f.fee_currency} ${Number(f.fee_amount)}`])
  return out
}

// Flag emoji show as two letters on Windows, so use a picture of the flag.
function flagUrl(emoji: string): string {
  const code = [...emoji].map(c => String.fromCharCode((c.codePointAt(0) ?? 0) - 0x1f1e6 + 97)).join('')
  return `https://flagcdn.com/w80/${code}.png`
}

const rank = (iso: string) => { const i = POPULAR.indexOf(iso); return i < 0 ? POPULAR.length : i }

export default function IvisaStrip({ defaultPassport }: { defaultPassport?: string }) {
  const [picked, setPicked] = useState('')
  const [all, setAll] = useState(false)
  const [region, setRegion] = useState('')
  const [query, setQuery] = useState('')
  // A new passport in the search box above wins over an earlier pick here.
  const [seen, setSeen] = useState(defaultPassport)
  if (seen !== defaultPassport) {
    setSeen(defaultPassport)
    setPicked('')
  }
  const iso = picked || PASSPORTS.find(p => p.name === defaultPassport)?.iso || 'PAK'
  const dests = [...IVISA_OFFERED_ROUTES]
    .filter(r => r.startsWith(iso + '>'))
    .map(r => BY_ISO3[r.slice(4)])
    .filter(Boolean)
    .map(d => d!)
    .sort((a, b) => rank(a.iso3) - rank(b.iso3) || a.name.localeCompare(b.name))

  const [facts, setFacts] = useState<{ iso: string; rows: Record<string, Facts> }>({ iso: '', rows: {} })
  useEffect(() => {
    let live = true
    getPublicClient()
      .from('visa_requirements')
      .select('destination_iso,visa_category,max_stay_days,fee_amount,fee_currency,fee_is_free,official_sources')
      .eq('passport_iso', iso)
      .eq('purpose', 'tourist')
      .then(({ data }: { data: unknown }) => {
        if (live && data) setFacts({ iso, rows: Object.fromEntries(
          // Same rule as the route pages: show numbers only from rows that name an official source.
          (data as Facts[]).filter(r => r.official_sources?.length).map(r => [r.destination_iso, r])) })
      })
    return () => { live = false }
  }, [iso])

  const regions = REGIONS.filter(([code]) => dests.some(d => d.continent === code))
  // A region picked for one passport may not exist for the next one.
  const activeRegion = regions.some(([code]) => code === region) ? region : ''
  const q = query.trim().toLowerCase()
  const matches = dests.filter(d => (!activeRegion || d.continent === activeRegion) && (!q || d.name.toLowerCase().includes(q)))
  const filtering = Boolean(activeRegion || q)
  const shown = all || filtering ? matches : matches.slice(0, FIRST_SHOWN)

  return (
    <section className="bg-white py-8 sm:py-10" aria-labelledby="apply-now">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="apply-now" className="scroll-mt-40 text-center text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">Apply for your visa online</h2>

        <div className="z-30 mx-auto mt-4 grid max-w-3xl grid-cols-2 rounded-3xl border border-gray-200 bg-white/95 shadow-lg shadow-gray-900/5 backdrop-blur sm:sticky sm:top-20 sm:grid-cols-3 sm:rounded-full">
          <label className="block border-r border-gray-200 px-5 py-2.5 sm:pl-8">
            <span className="block text-xs text-gray-500">My passport</span>
            <select value={iso} onChange={e => { setPicked(e.target.value); setAll(false) }} className="w-full bg-transparent text-sm font-bold text-gray-900">
              {PASSPORTS.map(p => <option key={p.iso} value={p.iso}>{p.name}</option>)}
            </select>
          </label>
          <label className="block px-5 py-2.5 sm:border-r sm:border-gray-200">
            <span className="block text-xs text-gray-500">Region</span>
            <select value={activeRegion} onChange={e => setRegion(e.target.value)} className="w-full bg-transparent text-sm font-bold text-gray-900">
              <option value="">All regions</option>
              {regions.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
          <label className="col-span-2 block border-t border-gray-200 px-5 py-2.5 sm:col-span-1 sm:border-t-0 sm:pr-8">
            <span className="block text-xs text-gray-500">Going to</span>
            <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Type a country" className="w-full bg-transparent text-base font-bold text-gray-900 placeholder:font-medium placeholder:text-gray-400 sm:text-sm" />
          </label>
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5 lg:gap-x-7 lg:gap-y-10">
          {shown.map(d => {
            const photo = applyPhoto(d.iso3)
            const cols = columns(facts.iso === iso ? facts.rows[d.iso3] : undefined)
            return (
              <li key={d.iso3}>
                <a
                  href={affiliateTrackingUrl('ivisa', { placement: 'homepage', destIso: d.iso3, routePassport: iso, source: `home/${iso}-${d.iso3}` })}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  aria-label={`Apply for a ${d.name} visa with iVisa`}
                  className="group block focus-visible:outline-none"
                >
                  <span className="relative block aspect-[5/8] overflow-hidden rounded-3xl bg-slate-800 ring-emerald-600 ring-offset-2 group-focus-visible:ring-2 sm:rounded-[30px]">
                    {photo && (
                      <img
                        src={photo}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={500}
                        height={800}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                    {/* The blurred shade rises from the bottom when the card is pointed at.
                        Plain :hover, because some Windows PCs report no hover support. */}
                    <span className={`absolute inset-x-0 bottom-0 h-[50%] backdrop-blur-[10px] backdrop-brightness-[60%] [mask-image:linear-gradient(to_bottom,transparent,black_30%)] [.group:hover_&]:h-[78%] group-focus-visible:h-[78%] ${RISE} transition-[height]`} />
                    <span className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pb-4 text-center text-white sm:px-5 sm:pb-6">
                      <img src={flagUrl(d.flag)} alt="" loading="lazy" width={28} height={28} className="h-6 w-6 rounded-full object-cover sm:h-7 sm:w-7" />
                      <span className={`${cardSerif.className} mt-3 text-base uppercase leading-tight tracking-wide sm:text-xl`}>{d.name}</span>
                      {cols.length > 0 && (
                        <span className="mt-3 flex w-full justify-between gap-x-1 border-t border-white/15 pt-3">
                          {cols.map(([label, value]) => (
                            <span key={label} className="block text-left first:text-left last:text-right only:mx-auto only:text-center">
                              <span className="block text-[9px] font-bold uppercase tracking-widest text-white/50 sm:text-[10px]">{label}</span>
                              <span className="mt-0.5 block whitespace-nowrap text-[10px] font-bold uppercase tracking-wide sm:text-xs">{value}</span>
                            </span>
                          ))}
                        </span>
                      )}
                      {/* Always shown on phones; slides open on hover where there is a mouse. */}
                      <span className={`grid w-full grid-rows-[1fr] [@media(hover:hover)]:grid-rows-[0fr] [.group:hover_&]:!grid-rows-[1fr] group-focus-visible:!grid-rows-[1fr] ${RISE} transition-[grid-template-rows]`}>
                        <span className="block overflow-hidden">
                          <span className="mt-3 block rounded-full bg-white py-2 text-xs font-bold text-gray-900 sm:mt-4 sm:py-3 sm:text-sm">Apply now</span>
                        </span>
                      </span>
                    </span>
                  </span>
                </a>
              </li>
            )
          })}
        </ul>

        {filtering && matches.length === 0 && (
          <p className="mt-8 text-center text-sm text-gray-600">
            No country here matches that. Check any country in the search box at the top of the page.
          </p>
        )}

        {!all && !filtering && dests.length > FIRST_SHOWN && (
          <div className="mt-8 text-center">
            <button type="button" onClick={() => setAll(true)} className="rounded-full border border-gray-300 px-6 py-3 text-sm font-bold text-gray-900 transition hover:border-gray-900">
              Show all {dests.length} countries
            </button>
          </div>
        )}

        <p className="mt-6 text-xs text-gray-600">
          Applications open on iVisa, a private company (not the government) that charges a service fee on top of any government fee. VisitPlane may earn a commission.
        </p>
      </div>
    </section>
  )
}
