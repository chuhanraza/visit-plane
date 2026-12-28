'use client'

/** Lets a visitor send the site to the people travelling with them. */
import { useState } from 'react'
import Link from 'next/link'
import InstallButton from '@/components/InstallButton'

const SHARE_URL = 'https://www.visitplane.com/?utm_source=share'
const WHATSAPP = `https://wa.me/?text=${encodeURIComponent(`Check your visa and apply online here: ${SHARE_URL}`)}`

export default function ShareBlock() {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_URL)
      setCopied(true)
    } catch {
      // Clipboard blocked: the WhatsApp button still works.
    }
  }

  return (
    <section className="bg-emerald-950 py-12 sm:py-16" aria-labelledby="share-us">
      <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
        <h2 id="share-us" className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Travelling with family or friends?</h2>
        <p className="mt-3 text-base text-emerald-100">Send them VisitPlane so they can check their own visa.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#25D366] px-7 py-3.5 text-base font-bold text-emerald-950 transition hover:brightness-105">
            Share on WhatsApp
          </a>
          <button type="button" onClick={copy} className="rounded-full border border-white/40 px-7 py-3.5 text-base font-bold text-white transition hover:border-white">
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>
        <p className="mt-6 text-sm text-emerald-100">
          Already got your visa?{' '}
          <Link href="/contact" className="font-bold text-white underline underline-offset-4">Tell us how it went</Link>
        </p>
        <div className="mt-5 flex justify-center empty:hidden">
          <InstallButton />
        </div>
      </div>
    </section>
  )
}
