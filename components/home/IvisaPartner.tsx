// iVisa is VisitPlane's affiliate partner. The rating below belongs to iVisa, not
// VisitPlane — keep that sentence, and re-check the numbers when editing.
// No Trustpilot logo or stars: using them needs a licence from Trustpilot.
// Banners are iVisa's own files from the affiliate dashboard (Assets tab), unaltered.
import { affiliateTrackingUrl } from '@/src/lib/affiliates'

const BANNER_URL = affiliateTrackingUrl('ivisa', { placement: 'homepage', source: 'home/banner' })
const TRUSTPILOT_URL = 'https://www.trustpilot.com/review/ivisa.com'
const CHECKED = '26 December 2026'

export default function IvisaPartner() {
  return (
    <section aria-labelledby="partner-heading" className="border-y border-gray-100 bg-white py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 id="partner-heading" className="text-2xl font-extrabold tracking-tight text-[#0F1419]">
              Our visa application partner is iVisa
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-gray-600">
              When you apply from VisitPlane, iVisa checks your documents and files your application.
              iVisa is a private company that charges a service fee.
            </p>
          </div>
          <a
            href={TRUSTPILOT_URL}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="group block shrink-0 rounded-2xl border border-gray-200 px-6 py-4 transition hover:border-emerald-600"
          >
            <span className="block text-3xl font-extrabold text-[#0F1419]">4.5 out of 5</span>
            <span className="mt-1 block text-sm font-semibold text-gray-700">
              iVisa is rated Excellent on Trustpilot
            </span>
            <span className="mt-0.5 block text-sm text-emerald-800 underline underline-offset-2">
              Read 75,000+ reviews of iVisa
            </span>
          </a>
        </div>
        <a href={BANNER_URL} target="_blank" rel="nofollow sponsored noopener" className="mx-auto mt-6 block w-fit max-w-full">
          <picture>
            <source media="(min-width: 768px)" srcSet="/partners/ivisa-728x90.png" width={650} height={80} />
            <img src="/partners/ivisa-300x250.png" alt="iVisa: apply for your travel visa" width={300} height={250} loading="lazy" className="h-auto max-w-full rounded-lg border border-gray-200" />
          </picture>
        </a>
        <p className="mt-5 text-xs text-gray-500">
          These reviews are about iVisa, not VisitPlane. Checked {CHECKED}. VisitPlane is an iVisa
          affiliate and may earn a commission when you apply.
        </p>
      </div>
    </section>
  )
}
