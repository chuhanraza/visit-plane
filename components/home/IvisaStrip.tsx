'use client'

/** Sits under the home page search box: countries you can apply for now, one tap each. */
import { useState } from 'react'
import { IVISA_OFFERED_ROUTES } from '@/src/lib/ivisa-routes'
import { affiliateTrackingUrl } from '@/src/lib/affiliates'
import { BY_ISO3 } from '@/lib/seo/countries'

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

// Government visa is free here (checked): say so on the card.
const FREE_FROM_GOVERNMENT = new Set(['PAK>LKA'])

export default function IvisaStrip({ defaultPassport }: { defaultPassport?: string }) {
  const [picked, setPicked] = useState('')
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
    .sort((a, b) => a!.name.localeCompare(b!.name))

  return (
    <section className="border-y border-emerald-100 bg-emerald-50 py-4" aria-labelledby="apply-now">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="apply-now" className="text-lg sm:text-xl font-extrabold text-gray-900">Apply for your visa online</h2>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            My passport
            <select
              value={iso}
              onChange={e => setPicked(e.target.value)}
              className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-900"
            >
              {PASSPORTS.map(p => <option key={p.iso} value={p.iso}>{p.name}</option>)}
            </select>
          </label>
        </div>

        <ul className="mt-3 flex snap-x gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible">
          {dests.map(d => (
            <li key={d!.iso3} className="shrink-0 snap-start">
              <a
                href={affiliateTrackingUrl('ivisa', { placement: 'homepage', destIso: d!.iso3, routePassport: iso, source: `home/${iso}-${d!.iso3}` })}
                target="_blank"
                rel="nofollow sponsored noopener"
                className="flex h-full w-28 flex-col sm:w-[92px] items-center rounded-xl border border-emerald-200 bg-white px-2 py-3 text-center transition hover:border-emerald-600"
              >
                <span className="text-3xl leading-none" aria-hidden="true">{d!.flag}</span>
                <span className="mt-1.5 text-sm font-semibold leading-tight text-gray-900">{d!.name}</span>
                {FREE_FROM_GOVERNMENT.has(`${iso}>${d!.iso3}`) && (
                  <span className="mt-0.5 text-[11px] text-gray-500">Free from government</span>
                )}
                <span className="mt-auto pt-2">
                  <span className="rounded-full bg-emerald-700 px-4 py-1 text-xs font-bold text-white">Apply</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <p className="text-xs text-gray-600">
          Applications open on iVisa, a private company (not the government) that charges a service fee. VisitPlane may earn a commission.
        </p>
      </div>
    </section>
  )
}
