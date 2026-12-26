/**
 * Partnership banner (not clickable): Hamad's own artwork, public/partner-banner.webp.
 * One edit only: the fifth Trustpilot star is half grey, because the rating is 4.5.
 * The rating belongs to iVisa, not VisitPlane: keep that sentence, and re-check the
 * numbers when editing. Trustpilot licenses its logo, so ask before reusing it.
 */
import Image from 'next/image'

const TRUSTPILOT_URL = 'https://www.trustpilot.com/review/ivisa.com'
const CHECKED = '26 December 2026'

export default function IvisaPartner() {
  return (
    <section aria-label="VisitPlane and iVisa partnership" className="bg-white px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Image
          src="/partner-banner.webp"
          alt="VisitPlane and iVisa Official Visa Partnership campaign showing a traveler at an airport at golden hour with Trustpilot rating: iVisa is rated 4.5 out of 5 from 75,000+ reviews"
          width={2576}
          height={1104}
          unoptimized
          className="h-auto w-full rounded-2xl"
        />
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
