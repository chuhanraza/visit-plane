/**
 * Partnership banner (not clickable): Hamad's own artwork, public/partner-banner.webp.
 * One edit only: the fifth Trustpilot star is half grey, because the rating is 4.5.
 * The rating in the artwork is iVisa's (checked 26 December 2026), not VisitPlane's.
 * The text note under it was removed at the owner's request.
 */
import Image from 'next/image'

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
      </div>
    </section>
  )
}
