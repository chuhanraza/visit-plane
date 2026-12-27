'use client'

/**
 * "Every eVisa you can apply for online" — passport tabs listing every route
 * where iVisa sells an eligible product (src/lib/ivisa-routes.ts). Each chip
 * opens the route page: official portal first, optional iVisa help second.
 */
import { useState } from 'react'
import Link from 'next/link'
import { IVISA_OFFERED_ROUTES } from '@/src/lib/ivisa-routes'
import { BY_ISO3 } from '@/lib/seo/countries'

const PASSPORTS = [
  { iso: 'PAK', label: 'Pakistan', flag: '🇵🇰' },
  { iso: 'IND', label: 'India', flag: '🇮🇳' },
  { iso: 'BGD', label: 'Bangladesh', flag: '🇧🇩' },
  { iso: 'PHL', label: 'Philippines', flag: '🇵🇭' },
  { iso: 'EGY', label: 'Egypt', flag: '🇪🇬' },
  { iso: 'GBR', label: 'United Kingdom', flag: '🇬🇧' },
  { iso: 'USA', label: 'United States', flag: '🇺🇸' },
  { iso: 'CAN', label: 'Canada', flag: '🇨🇦' },
  { iso: 'AUS', label: 'Australia', flag: '🇦🇺' },
  { iso: 'DEU', label: 'Germany', flag: '🇩🇪' },
]

function routesFor(iso: string) {
  return [...IVISA_OFFERED_ROUTES]
    .filter(r => r.startsWith(iso + '>'))
    .map(r => BY_ISO3[r.split('>')[1]])
    .filter(Boolean)
    .sort((a, b) => a!.name.localeCompare(b!.name))
}

function ArrowRight({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  )
}

export default function EvisaByPassport({ defaultPassport }: { defaultPassport?: string }) {
  const start = PASSPORTS.find(p => p.label === defaultPassport)?.iso ?? 'PAK'
  const [active, setActive] = useState(start)
  const pass = PASSPORTS.find(p => p.iso === active)!
  const dests = routesFor(active)

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-900 py-20 sm:py-24">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-teal-300/10 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">🌍 No embassy. No queue.</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Visas you can apply for online
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base text-emerald-50/80">
            Pick your passport and see every country you can apply for from your phone.
            Check the requirements, then let iVisa check your documents and file it for you.
          </p>
        </div>

        <div className="mb-8 flex flex-wrap justify-center gap-2">
          {PASSPORTS.map(p => (
            <button
              key={p.iso}
              type="button"
              onClick={() => setActive(p.iso)}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                active === p.iso
                  ? 'bg-white text-emerald-800 shadow-lg shadow-emerald-500/30'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {p.flag} {p.label}
            </button>
          ))}
        </div>

        {/* Every passport's links stay in the HTML so search engines can follow
            them; only the chosen passport is shown. */}
        {PASSPORTS.map(p => (
          <div
            key={p.iso}
            className={p.iso === active ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5' : 'hidden'}
          >
            {routesFor(p.iso).map(d => (
              <Link
                key={d!.iso3}
                href={`/visa/${encodeURIComponent(p.label)}/${encodeURIComponent(d!.name)}`}
                prefetch={false}
                className="group flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3.5 text-white backdrop-blur transition hover:-translate-y-0.5 hover:border-emerald-300/60 hover:bg-white/15"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className="text-2xl">{d!.flag}</span>
                  <span className="truncate text-sm font-semibold">{d!.name}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-emerald-300 transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        ))}

        <p className="mt-8 text-center text-xs text-emerald-50/60">
          {dests.length} countries for {pass.label} passport holders. iVisa is a private company that adds its own service fee;
          on top of any government fee. VisitPlane may earn a commission.
        </p>
      </div>
    </section>
  )
}
