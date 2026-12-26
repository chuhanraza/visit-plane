/**
 * Partnership banner (not clickable). Text is live HTML so it stays sharp on phones.
 * iVisa is VisitPlane's affiliate partner. The rating belongs to iVisa, not VisitPlane:
 * keep that sentence, and re-check the numbers when editing.
 * No Trustpilot logo or stars: using them needs a licence from Trustpilot.
 * public/ivisa-logo.webp is iVisa's own logo file, unaltered.
 */
import Image from 'next/image'

const TRUSTPILOT_URL = 'https://www.trustpilot.com/review/ivisa.com'
const CHECKED = '26 December 2026'

export default function IvisaPartner() {
  return (
    <section aria-labelledby="partner-heading" className="bg-white px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl" style={{ containerType: 'inline-size' }}>
        <div className="flex flex-col overflow-hidden rounded-2xl bg-[#F0F6F2] md:grid md:aspect-[21/9] md:grid-cols-[49%_51%]">
          {/* Photo: on top on phones, right half on wider screens */}
          <div className="relative aspect-[4/3] md:order-2 md:aspect-auto">
            <Image
              src="/partner-traveller.jpg"
              alt="Traveller holding a passport and boarding pass at an airport window at golden hour"
              fill
              sizes="(min-width: 768px) 590px, 100vw"
              className="object-cover object-[50%_25%]"
            />
          </div>

          <div className="flex flex-col justify-center gap-4 px-5 py-6 md:order-1 md:gap-[3cqw] md:py-0 md:pl-[5cqw] md:pr-0">
            <div>
              <div className="flex items-center gap-2.5 md:gap-[1cqw]">
                <Image src="/logo-v2.png" alt="" width={96} height={96} className="h-10 w-10 rounded-[22%] md:h-[4.4cqw] md:w-[4.4cqw]" />
                <span className="text-xl font-extrabold tracking-tight text-[#0F1419] md:text-[2.3cqw]">
                  Visit<span className="text-emerald-700">Plane</span>
                </span>
                <span aria-hidden="true" className="text-lg text-gray-400 md:text-[2cqw]">×</span>
                <Image src="/ivisa-logo.webp" alt="iVisa" width={504} height={96} className="h-[22px] w-auto md:h-[2.5cqw]" />
              </div>
              <p className="mt-2 text-sm font-medium text-gray-600 md:mt-[1cqw] md:text-[clamp(12px,1.35cqw,16px)]">
                Official iVisa partner
              </p>
            </div>

            <h2 id="partner-heading" className="text-4xl font-extrabold leading-[1.08] tracking-tight text-[#111A2E] md:text-[5.6cqw]">
              Your next trip
              <br />
              starts here
            </h2>

            <p className="text-sm text-[#111A2E] md:text-[clamp(12px,1.3cqw,16px)]">
              <strong>4.5 out of 5</strong> on Trustpilot
              <span aria-hidden="true" className="mx-2 text-gray-300">|</span>
              75,000+ reviews of iVisa
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs text-gray-500">
          iVisa is a private company that charges a service fee. The rating is iVisa&apos;s, not
          VisitPlane&apos;s (checked {CHECKED}). VisitPlane earns a commission when you apply.{' '}
          <a href={TRUSTPILOT_URL} target="_blank" rel="noopener noreferrer nofollow" className="underline">
            See the reviews
          </a>
        </p>
      </div>
    </section>
  )
}
