'use client'

import IvisaStrip from '@/components/home/IvisaStrip'
import IvisaPartner from '@/components/home/IvisaPartner'
import ShareBlock from '@/components/home/ShareBlock'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getPublicClient } from '@/lib/supabase/public'
import { motion } from 'framer-motion'
import { useUserCountry } from '@/hooks/useUserCountry'
import { useTranslations } from 'next-intl'
import CountrySelect from '@/components/CountrySelect'
import RotatingWord from '@/components/home/RotatingWord'
import { getAuthor } from '@/lib/data/authors'

// ─── Supabase ─────────────────────────────────────────────────────────────────
function getSupabase() {
  // Shared singleton (autoRefreshToken off) — a new client per call leaked a
  // GoTrue refresh timer + the whole client graph on every query.
  return getPublicClient()
}

function nameToSlug(name: string) { return encodeURIComponent(name) }

const EDITOR = getAuthor()

// ─── Static data ──────────────────────────────────────────────────────────────
// Plain links to requirement pages. No visa-type labels: the answer depends on the passport.
const COUNTRY_LINKS = ['Thailand', 'Malaysia', 'Vietnam', 'Indonesia', 'Japan', 'South Korea', 'Singapore', 'India']

// Proven, in-depth guides — all indexed, canonical blog routes.
const PROVEN_ROUTES = [
  { flag: 'id', title: 'India → Indonesia (Bali) e-VOA', desc: 'Apply online before you fly: fee, 30-day stay and the arrival form most people forget.', href: '/blog/india-to-indonesia-visa-requirements-how-to-apply-2026', tag: 'Most read' },
  { flag: 'kh', title: 'Pakistan → Cambodia eVisa', desc: 'USD 30 government fee, online in a few days — step by step.', href: '/blog/pakistan-to-cambodia-visa-requirements-how-to-apply-2026', tag: 'Popular' },
  { flag: 'vn', title: 'India → Vietnam eVisa', desc: 'Official portal, fees for single and multiple entry, and how to avoid fake sites.', href: '/blog/india-to-vietnam-visa-requirements-how-to-apply-2026', tag: 'Popular' },
  { flag: 'ke', title: 'Bangladesh → Kenya eTA', desc: 'From USD 30, decision in about 72 hours, expedited option explained.', href: '/blog/bangladesh-to-kenya-visa-requirements-how-to-apply-2026', tag: 'Guide' },
  { flag: 'om', title: 'India → Oman eVisa', desc: '10-day, 30-day or 1-year visa — which one to pick and what it costs.', href: '/blog/india-to-oman-visa-requirements-how-to-apply-2026', tag: 'Guide' },
  { flag: 'bh', title: 'Pakistan → Bahrain eVisa', desc: 'Apply online at evisa.gov.bh — fee, documents and steps.', href: '/blog/pakistan-to-bahrain-visa-requirements-how-to-apply-2026', tag: 'Guide' },
]

// Working tools only — stubs (embassy-finder, cost-calculator) deliberately excluded.
const TOOLS = [
  { title: 'Document checklist', desc: 'What to gather before you apply.', href: '/checklist' },
  { title: 'Visa-free map', desc: 'Where your passport goes without a visa.', href: '/visa-free-map' },
  { title: 'Processing times', desc: 'How long a visa usually takes.', href: '/processing-times' },
  { title: 'AI visa wizard', desc: 'Answer a few questions, get guidance.', href: '/wizard' },
]

const STEPS = [
  { title: 'Pick your country', desc: 'Tap a card above, or choose your passport and destination in the search box.' },
  { title: 'Apply online with iVisa', desc: 'Fill in the form and pay. iVisa is a private company and charges a service fee. VisitPlane may earn a commission.' },
  { title: 'Get it by email', desc: 'The government decides. When it is approved, your document arrives by email.' },
]

// Destination pre-picked in the search box for some passports.
const SMART_DESTINATION: Record<string, string> = {
  'Pakistan':    'Saudi Arabia',
  'India':       'UAE',
  'Nigeria':     'United Kingdom',
  'Bangladesh':  'Malaysia',
  'Philippines': 'South Korea',
  'China':       'Japan',
  'Mexico':      'United States',
}

function ArrowRight({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
    </svg>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function HomePage() {
  const router = useRouter()
  const t = useTranslations()

  const [passport, setPassport]         = useState('')
  const [destination, setDestination]   = useState('')
  const [destinations, setDestinations] = useState<string[]>([])
  const [loadingDests, setLoadingDests] = useState(false)
  const [geoBadgeDismissed, setGeoBadgeDismissed] = useState(false)
  const [geoApplied, setGeoApplied] = useState(false)
  const [emailInput, setEmailInput] = useState('')
  const [emailStatus, setEmailStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [emailConsent, setEmailConsent] = useState(false)

  const { countryName, loading: geoLoading } = useUserCountry()

  // Auto-set passport country from IP geo (hook has a 2s timeout, so this resolves fast).
  useEffect(() => {
    if (countryName && !geoLoading && !geoApplied) {
      setPassport(countryName)
      const smartDest = SMART_DESTINATION[countryName]
      if (smartDest) setDestination(smartDest)
      setGeoApplied(true)
    }
  }, [countryName, geoLoading, geoApplied])

  useEffect(() => {
    if (!passport) { setDestinations([]); setDestination(''); return }
    setLoadingDests(true)
    setDestination('')
    getSupabase()
      .from('destinations')
      .select('country_name')
      .eq('passport_country', passport)
      .order('country_name')
      .then(({ data }) => {
        if (data) {
          const unique = [...new Set(data.map((r) => r.country_name))].sort()
          setDestinations(unique)
        }
        setLoadingDests(false)
      })
  }, [passport])

  const [redirecting, setRedirecting] = useState(false)
  const [noPassportError, setNoPassportError] = useState(false)

  const canSubmit = passport && destination && passport !== destination
  const handleCheck = () => {
    if (!canSubmit) return
    router.push(`/visa/${nameToSlug(passport)}/${nameToSlug(destination)}`)
  }

  const handleDestinationChange = (dest: string) => {
    if (!dest) return
    if (!passport) { setNoPassportError(true); return }
    setDestination(dest)
    setNoPassportError(false)
    setRedirecting(true)
    setTimeout(() => {
      router.push(`/visa/${nameToSlug(passport)}/${nameToSlug(dest)}`)
    }, 300)
  }

  const linkPassport = countryName || 'Pakistan'

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailInput || !emailInput.includes('@') || !emailConsent) return
    setEmailStatus('loading')
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.trim().toLowerCase(),
          passport: passport || null,
          destination: destination || null,
          captured_from: 'hero',
          consent: emailConsent,
        }),
      })
      if (!res.ok) throw new Error('non-ok')
      setEmailStatus('success')
      setEmailInput('')
    } catch {
      setEmailStatus('error')
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#0F1419] antialiased overflow-x-hidden">

      {/* ────────────────────── 1. HERO ──────────────────────────── */}
      {/* No overflow-hidden on the section itself — it would clip the open country
          dropdown. The decorative background below is clipped by its own
          overflow-hidden wrapper, so it stays contained regardless. */}
      <section className="relative pb-0" style={{ paddingTop: '24px', background: '#FFFFFF' }}>
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* iVisa-style soft green glow weighted to the right */}
          <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 95% at 100% 35%, #CFF5DD 0%, #E8FBF0 30%, transparent 62%)' }} />
          {/* faint cool tint in the lower-left */}
          <div className="absolute inset-0" style={{ background: 'radial-gradient(80% 75% at 0% 100%, #E7F3FB 0%, transparent 55%)' }} />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <motion.h1 initial={false} className="font-extrabold leading-[1.06]" style={{ fontSize: 'clamp(40px, 5vw, 64px)', color: '#0F1419', letterSpacing: '-0.02em' }}>
            The{' '}
            <RotatingWord />{' '}
            way{' '}
            <br />
            to check your travel visa
          </motion.h1>

          {/* Search card */}
          <motion.div id="passport-selector" initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.24 }} className="mx-auto max-w-3xl scroll-mt-24" style={{ marginTop: '28px' }}>
            <div aria-live="polite" className="sr-only">
              {redirecting && 'Loading visa information, redirecting now.'}
              {noPassportError && 'Please select your passport country first.'}
            </div>

            <div className="rounded-2xl p-3" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', boxShadow: '0 4px 24px rgba(15, 20, 25, 0.06)' }}>
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <CountrySelect
                  variant="light"
                  value={passport}
                  onChange={(v) => {
                    setPassport(v)
                    setGeoBadgeDismissed(true)
                    setNoPassportError(false)
                    try { if (v) localStorage.setItem('visitplane_passport', v) } catch {}
                  }}
                  placeholder={geoLoading ? '🌍 Detecting...' : t('hero.selectPassport')}
                  label={t('hero.passportLabel')}
                />

                <CountrySelect
                  variant="light"
                  value={destination}
                  onChange={handleDestinationChange}
                  placeholder={
                    !passport               ? t('hero.selectDestination') :
                    loadingDests            ? 'Loading…'                  :
                    destinations.length === 0 ? 'No destinations'         :
                                              'Traveling to...'
                  }
                  label={t('hero.destinationLabel')}
                  options={destinations.length > 0 ? destinations : undefined}
                  disabled={!passport || loadingDests}
                />

                <button
                  type="button"
                  onClick={handleCheck}
                  disabled={!canSubmit}
                  className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--accent-green)] px-7 py-3.5 text-base font-bold text-white transition hover:bg-emerald-600 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
                >
                  {t('hero.checkButton')}
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </div>

              {noPassportError && (
                <p className="mt-2 text-center text-xs font-semibold text-amber-600">Please select your passport first.</p>
              )}
              {redirecting && (
                <p className="mt-2 text-center text-xs font-semibold text-emerald-600 animate-pulse">Loading visa info...</p>
              )}
              {passport && destination && passport === destination && (
                <p className="mt-2 text-center text-xs text-amber-600">Please choose a different destination from your passport country.</p>
              )}
            </div>
          </motion.div>

        </div>

        <div className="mt-3 h-3" style={{ background: 'linear-gradient(to bottom, transparent, #FFFFFF)' }} />
      </section>

      {/* Apply list sits directly under the search box (Hamad, 26 Dec 2026). */}
      <IvisaStrip defaultPassport={passport} />

      <IvisaPartner />

      {/* ────────────── HOW APPLYING WORKS ────────────── */}
      <section className="bg-white py-12 sm:py-16" aria-labelledby="how-it-works">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 id="how-it-works" className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">How applying works</h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="border-t-2 border-gray-900 pt-4">
                <span className="text-sm font-bold text-emerald-700">Step {i + 1}</span>
                <h3 className="mt-1 text-lg font-bold text-gray-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ────────────── GUIDES ────────────── */}
      <section className="bg-gray-50 py-12 sm:py-16" aria-labelledby="guides">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <h2 id="guides" className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">Popular visa guides</h2>
            <Link href="/blog" className="shrink-0 text-sm font-bold text-emerald-700 hover:underline">All guides</Link>
          </div>
          <ul className="mt-6 grid gap-x-10 sm:grid-cols-2">
            {PROVEN_ROUTES.map((r) => (
              <li key={r.href} className="border-b border-gray-200">
                <Link href={r.href} className="group flex items-start gap-3 py-4">
                  {/* A picture: flag emoji show as two letters on Windows. */}
                  <img src={`https://flagcdn.com/w80/${r.flag}.png`} alt="" loading="lazy" width={28} height={28} className="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-bold text-gray-900 group-hover:text-emerald-700">{r.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-gray-600">{r.desc}</span>
                  </span>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-emerald-700" />
                </Link>
              </li>
            ))}
          </ul>

          <h3 className="mt-8 text-sm font-bold text-gray-900">Visa requirements by country</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {COUNTRY_LINKS.filter((c) => c !== linkPassport).map((c) => (
              <li key={c}>
                <Link href={`/visa/${nameToSlug(linkPassport)}/${nameToSlug(c)}`} className="block rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:border-gray-900">
                  {c}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/destinations" className="block rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800">All destinations</Link>
            </li>
          </ul>
        </div>
      </section>

      {/* ────────────── FREE TOOLS ────────────── */}
      <section className="bg-white py-12 sm:py-16" aria-labelledby="tools">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 id="tools" className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">Free travel tools</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLS.map((tool) => (
              <li key={tool.href}>
                <Link href={tool.href} className="group block h-full rounded-2xl border border-gray-200 p-5 transition hover:border-gray-900">
                  <span className="block text-base font-bold text-gray-900">{tool.title}</span>
                  <span className="mt-1 block text-sm text-gray-600">{tool.desc}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ShareBlock />

      {/* ────────────── WHO LOOKS AFTER THIS SITE ────────────── */}
      <section className="border-t border-gray-100 bg-white py-10">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-lg font-black text-white">
            {EDITOR.initials}
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-gray-900">{EDITOR.name}, {EDITOR.role}</p>
            <p className="mt-1 text-sm leading-relaxed text-gray-600">{EDITOR.bio}</p>
            <p className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-semibold text-emerald-700 sm:justify-start">
              <Link href={`/authors/${EDITOR.slug}`} className="hover:underline">Meet the editor</Link>
              <Link href="/editorial-standards" className="hover:underline">Editorial standards</Link>
              <Link href="/contact" className="hover:underline">Report a mistake</Link>
            </p>
          </div>
        </div>
      </section>

      {/* ────────────────────── 9. EMAIL CAPTURE ─────────────────── */}
      <section id="email-capture" className="scroll-mt-24 bg-[#FAFAFA] py-16">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-sm text-center">
            <h3 className="text-lg font-bold text-gray-900">Get a free visa-document checklist</h3>
            <p className="mt-2 text-sm text-gray-500">Join our list and we&apos;ll send the essential document checklist, plus alerts when visa rules change for your route.</p>
            {emailStatus === 'success' ? (
              <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-4 text-center">
                <p className="text-sm font-bold text-emerald-700">✓ Check your email to confirm</p>
                <p className="mt-1 text-xs text-emerald-600">We sent a confirmation link. Click it to activate your alerts.</p>
              </div>
            ) : (
              <form onSubmit={handleEmailSubmit} className="mt-5 flex flex-col gap-3">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="your@email.com"
                    required
                    className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-teal-400 focus:bg-white transition placeholder-gray-400"
                  />
                  <button type="submit" disabled={emailStatus === 'loading' || !emailConsent} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-600 disabled:opacity-60 transition whitespace-nowrap">
                    {emailStatus === 'loading' ? 'Saving…' : 'Get the checklist →'}
                  </button>
                </div>
                <label className="flex cursor-pointer items-start gap-2 text-xs text-gray-500">
                  <input type="checkbox" checked={emailConsent} onChange={(e) => setEmailConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-teal-500" />
                  I agree to receive the checklist and email alerts about visa rule changes. Unsubscribe anytime.
                </label>
              </form>
            )}
            {emailStatus === 'error' && <p className="mt-2 text-xs text-rose-500">Something went wrong. Please try again.</p>}
            <p className="mt-3 text-xs text-gray-400">No spam. Unsubscribe anytime.</p>
          </div>
        </div>
      </section>

    </div>
  )
}
