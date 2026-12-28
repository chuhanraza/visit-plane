import { applyPhoto } from '@/lib/data/applyPhotos'
import { BY_NAME } from '@/lib/seo/countries'

/** Top-of-page apply card for iVisa routes, with the destination's picture. Never says iVisa is official. */
export default function IvisaApplyBox({
  passportName, destinationName, href, govFee, shareUrl,
}: {
  passportName: string
  destinationName: string
  href: string
  govFee?: string // only when known from a sourced row, e.g. "USD 30" or "Free"
  shareUrl?: string // adds a "send to travel companions" link when given
}) {
  const knownFee = govFee && !govFee.startsWith('the fee') ? govFee : null
  const fee = govFee === 'Free'
    ? 'The government visa itself is free; iVisa charges a service fee for helping.'
    : knownFee
      ? `iVisa charges a service fee on top of the government fee (${knownFee}).`
      : 'iVisa charges a service fee on top of any government fee.'
  const iso3 = BY_NAME[destinationName.toLowerCase()]?.iso3
  const photo = iso3 ? applyPhoto(iso3) : null
  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6 mt-5 print:hidden" aria-labelledby="ivisa-apply">
      <div className="overflow-hidden rounded-[30px] bg-white shadow-lg ring-1 ring-gray-200 sm:flex">
        {photo && (
          <div className="relative aspect-[16/10] bg-slate-800 sm:aspect-auto sm:min-h-[300px] sm:w-64 sm:shrink-0">
            <img src={photo} alt="" width={600} height={960} decoding="async" className="absolute inset-0 h-full w-full object-cover object-[center_35%]" />
          </div>
        )}
        <div className="flex flex-1 flex-col justify-center p-5 sm:p-8">
          <h2 id="ivisa-apply" className="text-xl sm:text-2xl font-bold text-gray-900">
            Apply for your {destinationName} visa online
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            For {passportName} passport holders. iVisa checks your documents and files the application for you.
          </p>
          {knownFee && (
            <p className="mt-4 text-sm text-gray-500">
              Government fee <span className="ml-2 text-lg font-bold text-gray-900">{knownFee}</span>
            </p>
          )}
          <a
            href={href}
            target="_blank"
            rel="nofollow sponsored noopener"
            aria-label={`Apply for a ${destinationName} visa with iVisa`}
            className="mt-5 block rounded-full bg-emerald-700 px-8 py-3.5 text-center text-base font-bold text-white transition hover:bg-emerald-800"
          >
            Apply now
          </a>
          <p className="mt-3 text-xs text-gray-500">
            Opens on iVisa, a private company, not the government. {fee} You can also apply directly with the
            government, and only the government decides approval. VisitPlane may earn a commission.
          </p>
          {shareUrl && (
            <p className="mt-4 text-sm text-gray-600">
              Travelling with someone?{' '}
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${destinationName} visa for ${passportName} passport holders: ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block py-1 font-bold text-emerald-700 underline underline-offset-4"
              >
                Send this page on WhatsApp
              </a>
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
