/**
 * Honest "apply yourself vs get help" box (9 Dec 2026).
 * Renders ONLY on iVisa-allowlisted routes with a sourced visa_requirements
 * row. Never claims iVisa is official or guarantees approval.
 */
import { affiliateTrackingUrl } from '@/src/lib/affiliates'
import { fixDeadLinks } from '@/lib/data/deadLinks'

export default function IvisaChoiceBox({
  passportName, destinationName, passportIso, destIso, portalUrl: rawPortalUrl, fee,
}: {
  passportName: string
  destinationName: string
  passportIso: string
  destIso: string
  portalUrl: string
  fee: string // e.g. "USD 30", "Free", or "the fee shown on the official portal"
}) {
  const portalUrl = fixDeadLinks(rawPortalUrl)
  const host = portalUrl.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  const href = affiliateTrackingUrl('ivisa', {
    placement: 'visa_page', destIso, routePassport: passportIso,
    source: `visa/${passportIso}-${destIso}`,
  })
  const govFee = fee === 'Free' ? 'no government fee' : fee
  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-6" aria-labelledby="apply-choice">
      <h2 id="apply-choice" className="text-lg sm:text-xl font-bold text-[#1F2937] mb-3">
        Two ways to apply for the {destinationName} eVisa ({passportName} passport)
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-teal-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Option A · Apply yourself</p>
          <p className="mt-2 text-sm text-gray-700">On the official government portal ({host}). You pay {govFee} only.</p>
          <p className="mt-2 text-sm text-gray-500">Best if you have a card the portal accepts and can match the photo and document rules yourself.</p>
          <a href={portalUrl} target="_blank" rel="noopener" className="mt-4 inline-block rounded-full bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700">Go to official portal →</a>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">Option B · Get help from iVisa</p>
          <p className="mt-2 text-sm text-gray-700">You pay {govFee === 'no government fee' ? 'iVisa’s service fee' : `${govFee} plus iVisa’s service fee`}. iVisa is a private company, not the government.</p>
          <p className="mt-2 text-sm text-gray-500">Can help if the portal rejects your local bank card, you want your photo and documents checked before you submit, or you want support while you apply. Approval is always decided by the government.</p>
          <a href={href} rel="nofollow sponsored" className="mt-4 inline-block rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-[#1F2937] hover:border-gray-400">Apply with iVisa →</a>
          <p className="mt-2 text-[11px] text-gray-400">VisitPlane may earn a commission if you use iVisa. It never changes the government fee.</p>
        </div>
      </div>
    </section>
  )
}
