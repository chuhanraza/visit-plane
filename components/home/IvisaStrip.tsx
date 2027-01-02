'use client'

/** Sits under the home page search box: countries you can apply for now, one photo card each. */
import { useEffect, useState } from 'react'
import { Playfair_Display } from 'next/font/google'
import { IVISA_OFFERED_ROUTES } from '@/src/lib/ivisa-routes'
import { affiliateTrackingUrl } from '@/src/lib/affiliates'
import { BY_ISO3, resolveCountry } from '@/lib/seo/countries'
import { applyPhoto, applyPhotoSrcSet } from '@/lib/data/applyPhotos'
import { getPublicClient } from '@/lib/supabase/public'

const cardSerif = Playfair_Display({ subsets: ['latin'], weight: ['700'], display: 'swap' })

// Shown first, in this order. Everything else follows A to Z.
const POPULAR = ['THA', 'MYS', 'LKA', 'ARE', 'VNM', 'EGY', 'KEN', 'IDN', 'KHM', 'AZE', 'SAU', 'USA', 'GBR', 'CAN', 'AUS', 'IND']
const FIRST_SHOWN = 12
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
  const [all, setAll] = useState(false)
  // The passport comes from the search box above; Pakistan until one is known.
  const iso = defaultPassport ? resolveCountry(defaultPassport)?.iso3 ?? '' : 'PAK'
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

  // Nothing to sell for this passport: show no cards rather than another country's.
  if (dests.length === 0) return null

  return (
    <section className="bg-white py-8 sm:py-10" aria-labelledby="apply-now">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <h2 id="apply-now" className="sr-only">Apply for your visa online</h2>

        <ul className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
          {shown.map(d => {
            const photo = applyPhoto(d.iso3)
            const cols = columns(facts.iso === iso ? facts.rows[d.iso3] : undefined)
            const fee = cols.find(([label]) => label === 'Govt fee')?.[1]
            return (
              <li key={d.iso3}>
                <a
                  href={affiliateTrackingUrl('ivisa', { placement: 'homepage', destIso: d.iso3, routePassport: iso, source: `home/${iso}-${d.iso3}` })}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  aria-label={`Apply for a ${d.name} visa with iVisa`}
                  className="group block focus-visible:outline-none"
                >
                  <span className="relative block aspect-[2/3] overflow-hidden rounded-3xl bg-slate-800 ring-emerald-600 ring-offset-2 group-focus-visible:ring-2 sm:rounded-[30px]">
                    {photo && (
                      <img
                        src={photo}
                        srcSet={applyPhotoSrcSet(d.iso3)}
                        sizes="(min-width: 1360px) 325px, (min-width: 1024px) 24vw, (min-width: 640px) 32vw, 48vw"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={832}
                        height={1248}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                    {/* The blurred shade rises from the bottom when the card is pointed at.
                        Plain :hover, because some Windows PCs report no hover support. */}
                    <span className={`absolute inset-x-0 bottom-0 h-[50%] backdrop-blur-[10px] backdrop-brightness-[60%] [mask-image:linear-gradient(to_bottom,transparent,black_30%)] [.group:hover_&]:h-[78%] group-focus-visible:h-[78%] ${RISE} transition-[height]`} />
                    <span className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pb-4 text-center text-white sm:px-5 sm:pb-6">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-lg sm:h-12 sm:w-12 lg:h-14 lg:w-14">
                        <img src={flagUrl(d.flag)} alt="" loading="lazy" width={32} height={32} className="h-5 w-5 rounded-full object-cover sm:h-7 sm:w-7 lg:h-8 lg:w-8" />
                      </span>
                      <span className={`${cardSerif.className} mt-3 text-sm uppercase leading-tight tracking-wide sm:text-2xl lg:text-[28px]`}>{d.name}</span>
                      {cols.length > 0 && (
                        <span className="mt-3 flex w-full justify-between gap-x-1 border-t border-white/15 pt-3">
                          {cols.map(([label, value]) => (
                            <span
                              key={label}
                              // On a phone the fee sits under the card, so "Stay" takes the right side.
                              className={`block text-left last:text-right only:mx-auto only:text-center ${label === 'Govt fee' ? 'max-sm:hidden' : ''} ${label === 'Stay' && fee ? 'max-sm:text-right' : ''}`}
                            >
                              <span className="block text-[9px] font-bold uppercase tracking-widest text-white/50 sm:text-[11px]">{label}</span>
                              <span className="mt-0.5 block whitespace-nowrap text-[9px] font-bold uppercase tracking-wide sm:text-sm">{value}</span>
                            </span>
                          ))}
                        </span>
                      )}
                      {/* Slides open on hover where there is a mouse; phones tap the card itself. */}
                      <span className={`grid w-full grid-rows-[1fr] max-sm:hidden [@media(hover:hover)]:grid-rows-[0fr] [.group:hover_&]:!grid-rows-[1fr] group-focus-visible:!grid-rows-[1fr] ${RISE} transition-[grid-template-rows]`}>
                        <span className="block overflow-hidden">
                          <span className="mt-3 block rounded-full bg-white py-2 text-xs font-bold text-gray-900 sm:mt-4 sm:py-3 sm:text-sm">Apply now</span>
                        </span>
                      </span>
                    </span>
                  </span>
                  <span className="mt-3 block px-1 sm:hidden">
                    {fee && <span className="block text-xs font-semibold text-gray-900">Govt fee: {fee}</span>}
                    <span className="mt-1 block text-xs font-bold text-emerald-700">Apply now</span>
                  </span>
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
      </div>
    </section>
  )
}
