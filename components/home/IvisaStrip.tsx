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

  const shown = all ? dests : dests.slice(0, FIRST_SHOWN)

  return (
    <section className="bg-white py-8 sm:py-10" aria-labelledby="apply-now">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="apply-now" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">Apply for your visa online</h2>
          <label className="flex items-center gap-2 rounded-full border border-gray-200 bg-white py-2 pl-5 pr-3 text-sm text-gray-500 shadow-sm">
            My passport
            <select
              value={iso}
              onChange={e => { setPicked(e.target.value); setAll(false) }}
              className="bg-transparent text-sm font-bold text-gray-900"
            >
              {PASSPORTS.map(p => <option key={p.iso} value={p.iso}>{p.name}</option>)}
            </select>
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
                  <span className="relative block aspect-[5/8] overflow-hidden rounded-3xl bg-slate-800 ring-emerald-600 ring-offset-2 group-focus-visible:ring-2 sm:rounded-[28px]">
                    {photo && (
                      <img
                        src={photo}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={500}
                        height={800}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    )}
                    <span className="absolute inset-x-0 bottom-0 h-1/2 backdrop-blur-md [mask-image:linear-gradient(to_bottom,transparent,black_55%)]" />
                    <span className="absolute inset-0 bg-gradient-to-b from-transparent from-35% via-black/55 via-65% to-black/90" />
                    <span className="absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pb-4 text-center text-white sm:px-5 sm:pb-6">
                      <img src={flagUrl(d.flag)} alt="" loading="lazy" width={36} height={36} className="h-9 w-9 rounded-full object-cover ring-2 ring-white/30" />
                      <span className={`${cardSerif.className} mt-3 text-lg uppercase leading-tight tracking-wide sm:text-2xl`}>{d.name}</span>
                      <span className="mt-3 flex w-full flex-wrap justify-around gap-x-2 gap-y-2 border-t border-white/20 pt-3">
                        {cols.length === 0 && <span className="text-[11px] font-bold uppercase tracking-wider">Apply online</span>}
                        {cols.map(([label, value]) => (
                          <span key={label} className="block">
                            <span className="block text-[9px] font-semibold uppercase tracking-widest text-white/60 sm:text-[10px]">{label}</span>
                            <span className="mt-0.5 block whitespace-nowrap text-[11px] font-bold uppercase tracking-wide sm:text-xs">{value}</span>
                          </span>
                        ))}
                      </span>
                    </span>
                  </span>
                  <span className="mt-3 block px-2 text-base font-bold text-gray-900 group-hover:text-emerald-700">Apply with iVisa →</span>
                </a>
              </li>
            )
          })}
        </ul>

        {!all && dests.length > FIRST_SHOWN && (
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
