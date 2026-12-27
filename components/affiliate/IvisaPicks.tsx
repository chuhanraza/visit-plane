import { affiliateTrackingUrl } from '@/src/lib/affiliates'
import { ivisaOffersRoute } from '@/src/lib/ivisa-routes'
import { BY_NAME, COUNTRIES } from '@/lib/seo/countries'

/**
 * "Apply online" chips for list posts. Only destinations that the post names AND
 * iVisa sells for that passport are shown. Renders nothing when there are none.
 */
export default function IvisaPicks({
  passportName, contentHtml, blogSlug,
}: {
  passportName: string
  contentHtml: string
  blogSlug: string
}) {
  const pass = BY_NAME[passportName.toLowerCase()]?.iso3
  if (!pass) return null
  const text = contentHtml.replace(/<[^>]+>/g, ' ')
  const picks = COUNTRIES.filter(
    c => ivisaOffersRoute(pass, c.iso3) && new RegExp(`\\b${c.name}\\b`).test(text),
  ).slice(0, 10)
  if (picks.length === 0) return null

  return (
    <section className="not-prose my-8 rounded-2xl bg-white p-5" style={{ border: '1px solid var(--vp-hairline)' }} aria-labelledby="ivisa-picks">
      <h2 id="ivisa-picks" className="text-lg font-bold" style={{ color: 'var(--vp-ink)' }}>
        Apply online from this list
      </h2>
      <p className="mt-1 text-sm" style={{ color: 'var(--vp-muted)' }}>For {passportName} passport holders. Pick a country.</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {picks.map(c => (
          <li key={c.iso3}>
            <a
              href={affiliateTrackingUrl('ivisa', { placement: 'blog_post', destIso: c.iso3, routePassport: pass, blogSlug })}
              target="_blank"
              rel="nofollow sponsored noopener"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-emerald-700 px-5 py-2 text-sm font-bold text-white transition hover:bg-emerald-800"
            >
              <span aria-hidden>{c.flag}</span> {c.name}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs" style={{ color: 'var(--vp-muted)' }}>
        Opens on iVisa, a private company, not the government. It charges a service fee on top of any government fee,
        and you can also apply with the government directly. VisitPlane may earn a commission.
      </p>
    </section>
  )
}
