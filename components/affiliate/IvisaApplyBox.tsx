/** Top-of-page apply box for iVisa routes. Never says iVisa is official. */
export default function IvisaApplyBox({
  passportName, destinationName, href, govFee,
}: {
  passportName: string
  destinationName: string
  href: string
  govFee?: string // only when known from a sourced row, e.g. "USD 30" or "Free"
}) {
  const fee = govFee === 'Free'
    ? 'The government visa itself is free; iVisa charges a service fee for helping.'
    : govFee && !govFee.startsWith('the fee')
      ? `iVisa charges a service fee on top of the government fee (${govFee}).`
      : 'iVisa charges a service fee on top of any government fee.'
  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6 mt-5 print:hidden" aria-labelledby="ivisa-apply">
      <div className="rounded-2xl border-2 border-emerald-600 bg-white p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <h2 id="ivisa-apply" className="text-lg sm:text-xl font-bold text-gray-900">
            Apply for your {destinationName} visa online
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            For {passportName} passport holders. iVisa checks your documents and files the application for you.
          </p>
        </div>
        <a
          href={href}
          target="_blank"
          rel="nofollow sponsored noopener"
          className="mt-4 block shrink-0 rounded-full bg-emerald-700 px-8 py-3.5 text-center text-base font-bold text-white transition hover:bg-emerald-800 sm:mt-0"
        >
          Apply with iVisa
        </a>
      </div>
      <p className="mt-2 text-xs text-gray-500">
        iVisa is a private company, not the government. {fee} You can also apply directly with the government,
        and only the government decides approval. VisitPlane may earn a commission.
      </p>
    </section>
  )
}
