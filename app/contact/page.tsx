'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'

function ArrowRight({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
    </svg>
  )
}

const CONTACT_CARDS = [
  {
    icon: '✉️',
    title: 'General Inquiries',
    desc: 'Questions about VisitPlane, visa data, or partnerships.',
    email: 'hello@visitplane.com',
  },
  {
    icon: '🔒',
    title: 'Privacy & Data',
    desc: 'Data requests, GDPR inquiries, or privacy concerns.',
    email: 'privacy@visitplane.com',
  },
  {
    icon: '⚖️',
    title: 'Legal',
    desc: 'Terms of service questions, copyright, or legal notices.',
    email: 'legal@visitplane.com',
  },
  {
    icon: '🐛',
    title: 'Report Wrong Data',
    desc: 'Found incorrect visa information? Please tell us — it helps everyone.',
    email: 'hello@visitplane.com',
  },
]

// ── Formspree endpoint ─────────────────────────────────────────────────────
// Replace meedvaee with the ID from formspree.io/forms after creating a
// free form at https://formspree.io (email: hello@visitplane.com)
const FORMSPREE_URL = 'https://formspree.io/f/meedvaee'

// Founder photo (public/founder-hamad.jpg, square 800x800 JPG). Set to null to
// fall back to the initials placeholder.
const FOUNDER_PHOTO_SRC: string | null = '/founder-hamad.jpg'

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')

  // "Tell us" links on guides arrive as /contact?topic=<slug>.
  useEffect(() => {
    const topic = new URLSearchParams(window.location.search).get('topic')
    if (topic) setForm(f => ({ ...f, subject: `Wrong info: /blog/${topic.slice(0, 120)}` }))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('sending')
    try {
      const res = await fetch(FORMSPREE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(form),
      })
      if (res.ok) {
        setStatus('success')
        setForm({ name: '', email: '', subject: '', message: '' })
      } else {
        setStatus('error')
      }
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0f0c29] antialiased overflow-x-hidden">
      {/* HERO */}
      <section className="relative pt-16 pb-12 overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(20,184,166,0.1),transparent_60%)]" />
        </div>
        <div className="relative mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex justify-center mb-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/25 bg-teal-500/10 px-4 py-1.5 text-xs font-bold text-teal-400">
              💬 Get in Touch
            </div>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08 }}
            className="text-4xl font-extrabold tracking-tight sm:text-5xl text-[#0f0c29]"
          >
            Contact Us
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16 }}
            className="mt-4 max-w-xl mx-auto text-sm leading-relaxed text-gray-500"
          >
            Have a question, spotted incorrect visa data, or want to share feedback? We read every message and reply within 48 hours.
          </motion.p>
        </div>
      </section>

      {/* BUSINESS INFORMATION */}
      <section className="pb-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
            className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8"
          >
            <h2 className="mb-4 text-lg font-bold text-[#0f0c29]">Business Information</h2>
            <p className="mb-5 text-sm leading-relaxed text-gray-500">
              VisitPlane is operated by <strong className="font-semibold text-[#0f0c29]">Relian Trading</strong>, a
              business providing visa and travel information for travelers worldwide, generating
              revenue through affiliate partnerships with travel insurance, flight booking, and
              visa-processing providers.
            </p>
            <div className="mb-6 flex items-center gap-4">
              {FOUNDER_PHOTO_SRC ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={FOUNDER_PHOTO_SRC}
                  alt="Muhammad Hamad Ashraf, Founder of VisitPlane"
                  width={96}
                  height={96}
                  className="h-24 w-24 rounded-2xl border border-gray-100 object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-24 w-24 items-center justify-center rounded-2xl border border-gray-100 bg-teal-500/10 text-2xl font-extrabold text-teal-500"
                >
                  MH
                </div>
              )}
              <div>
                <p className="text-sm font-bold text-[#0f0c29]">Muhammad Hamad Ashraf</p>
                <p className="text-xs text-gray-500">Founder, Relian Trading — operator of VisitPlane</p>
              </div>
            </div>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">Website Name</dt>
                <dd className="mt-1 text-sm text-[#0f0c29]">VisitPlane</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">Website URL</dt>
                <dd className="mt-1 text-sm">
                  <a href="https://www.visitplane.com" className="font-semibold text-teal-500 hover:text-teal-600 transition">
                    https://www.visitplane.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">Trading Name</dt>
                <dd className="mt-1 text-sm text-[#0f0c29]">Relian Trading</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">Founder</dt>
                <dd className="mt-1 text-sm text-[#0f0c29]">Muhammad Hamad Ashraf, Founder</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">Business Email</dt>
                <dd className="mt-1 text-sm">
                  <a href="mailto:reliantrading@gmail.com" className="font-semibold text-teal-500 hover:text-teal-600 transition">
                    reliantrading@gmail.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">Business Phone</dt>
                <dd className="mt-1 text-sm">
                  <a href="tel:+923334602602" className="font-semibold text-teal-500 hover:text-teal-600 transition">
                    +92 333 4602602
                  </a>
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">Business Address</dt>
                <dd className="mt-1 text-sm text-[#0f0c29]">
                  <span className="block">MUHAMMAD ASHRAF KHAN</span>
                  <span className="block">WALAYAT KHAN</span>
                  <span className="block">NARGATE STREET</span>
                  <span className="block">SIALKOT</span>
                </dd>
              </div>
            </dl>
          </motion.div>
        </div>
      </section>

      {/* CONTACT CARDS */}
      <section className="pb-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CONTACT_CARDS.map((card, i) => (
              <motion.a
                key={card.title}
                href={`mailto:${card.email}`}
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.5 }}
                className="group rounded-2xl border border-gray-100 bg-white p-5 transition hover:border-teal-500/30"
              >
                <div className="mb-3 text-2xl">{card.icon}</div>
                <h3 className="mb-1 text-sm font-bold text-[#0f0c29]">{card.title}</h3>
                <p className="mb-3 text-xs leading-relaxed text-gray-500">{card.desc}</p>
                <span className="text-xs font-semibold text-teal-400 group-hover:text-teal-300 transition">{card.email}</span>
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT FORM */}
      <section className="pb-24">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
            className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8"
          >
            <h2 className="mb-2 text-lg font-bold text-[#0f0c29]">Send a Message</h2>
            <p className="mb-6 text-xs text-gray-400">We reply within 48 hours. For wrong visa data, please include the passport country, destination, and a link to the official source if you have one.</p>

            {status === 'success' ? (
              <div className="rounded-xl border border-teal-500/25 bg-teal-500/10 p-6 text-center">
                <div className="mb-2 text-3xl">✅</div>
                <p className="text-sm font-semibold text-teal-400">Message sent — thank you!</p>
                <p className="mt-1 text-xs text-gray-500">We will reply to your email within 48 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-500">Your Name *</label>
                    <input
                      type="text" required value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-[#0f0c29] placeholder-gray-300 outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/30 transition"
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-500">Email Address *</label>
                    <input
                      type="email" required value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-[#0f0c29] placeholder-gray-300 outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/30 transition"
                      placeholder="you@example.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-500">Subject</label>
                  <input
                    type="text" value={form.subject}
                    onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-[#0f0c29] placeholder-gray-300 outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/30 transition"
                    placeholder="e.g. Wrong visa info for Pakistan → Japan"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-500">Message *</label>
                  <textarea
                    required rows={5} value={form.message}
                    onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-[#0f0c29] placeholder-gray-300 outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/30 transition resize-none"
                    placeholder="Tell us what's on your mind…"
                  />
                </div>

                {status === 'error' && (
                  <p className="text-xs text-rose-400">Something went wrong. Please email us directly at hello@visitplane.com</p>
                )}

                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-teal-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-500/25 transition hover:bg-teal-600 hover:-translate-y-px disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {status === 'sending' ? 'Sending…' : <>Send Message <ArrowRight className="h-3.5 w-3.5" /></>}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  )
}
