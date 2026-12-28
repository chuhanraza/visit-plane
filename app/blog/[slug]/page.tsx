import Link from 'next/link'
import { notFound } from 'next/navigation'
import { blogPosts, getPostBySlug, getPostTags, toSlug } from '@/src/lib/posts'
import { getRelatedGuides } from '@/src/lib/relatedGuides'
import type { Metadata } from 'next'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { remark } from 'remark'
import remarkGfm from 'remark-gfm'
import remarkHtml from 'remark-html'
import { ReadingProgressBar, TableOfContents, MobileTableOfContents, SocialShare } from './BlogPostClient'
import {
  getBlogHeroImage,
  getBlogHeroSrcSet,
  BLOG_HERO_SIZES,
  getBlogCardImage,
  getArticleInlineImage,
  getDestinationCaption,
  CATEGORY_COLORS,
} from '@/utils/blogPhotos'
import BlogTripBox from '@/components/affiliate/BlogTripBox'
import DestinationCardList from '@/components/blog/DestinationCardList'
import IvisaPicks from '@/components/affiliate/IvisaPicks'
import { DESTINATION_LIST_ITEMS, DESTINATION_LIST_MARKER } from '@/src/lib/destinationListItems'
import AffiliateDisclosure from '@/components/affiliate/AffiliateDisclosure'
import BlogEmailCapture from '@/components/blog/BlogEmailCapture'
import BlogBreadcrumb from '@/components/blog/BlogBreadcrumb'
import { isInsuranceRequired, affiliateTrackingUrl } from '@/src/lib/affiliates'
import { noindexedPostSet } from '@/lib/data/noindexedPosts'
import { redirectedSlugSet } from '@/lib/data/blogRedirectSlugs'
import { fixDeadLinks } from '@/lib/data/deadLinks'
import Byline from '@/components/eeat/Byline'
import { getAuthor, authorPersonSchema } from '@/lib/data/authors'
import { clampDesc } from '@/lib/seo/clamp'
import { BY_NAME } from '@/lib/seo/countries'
import { fixArticles, searchTitle, shortTitle } from '@/lib/seo/searchTitle'

// High-intent pages where the mid-article capture offers the visa-checklist
// lead magnet (download on submit) instead of the generic newsletter signup.
const LEAD_MAGNET_SLUGS = new Set<string>([
  'dubai-tourist-visa-complete-guide-indians',
  'how-much-does-a-saudi-arabia-visa-cost-from-pakistan-2026-fees-hidden-charges',
  'transit-visa-dubai-requirements',
  '15-cheapest-countries-to-visit-from-pakistan-in-2026',
  'how-long-does-schengen-visa-take',
  'best-travel-insurance-schengen-visa',
  'germany-job-seeker-visa-complete-requirements',
])

const VISA_CHECKLIST_MAGNET = {
  url: '/lead-magnets/ultimate-visa-application-checklist.pdf',
  id: 'ultimate-visa-application-checklist',
  downloadLabel: 'Download the checklist (PDF)',
}

// ── Static params ─────────────────────────────────────────────────────────────
export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }))
}

// ── Metadata ──────────────────────────────────────────────────────────────────
/** The post with its title worded the way people search for it. */
function getSearchPost(slug: string) {
  const post = getPostBySlug(slug)
  return post && { ...post, title: searchTitle(slug, post.title), excerpt: fixArticles(post.excerpt) }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = getSearchPost(slug)
  if (!post) return { title: 'Post Not Found' }

  const ogUrl = `https://www.visitplane.com/api/og?title=${encodeURIComponent(post.title)}&category=${encodeURIComponent(post.category)}&emoji=${encodeURIComponent(post.coverEmoji)}`
  const canonical = `https://www.visitplane.com/blog/${post.slug}`
  const tags = getPostTags(post)

  return {
    // No brand suffix: post titles are written to the ~60-char SERP limit, and
    // even " | VisitPlane" (13 chars) truncated most of them. Google appends
    // the site name to SERP titles on its own.
    title: shortTitle(post.title),
    description: clampDesc(post.excerpt),
    alternates: { canonical },
    // Sprint 5 content prune: dead doorway clones are de-indexed (reversible —
    // removing the slug from noindexedPosts.ts restores indexing). follow:true so
    // link equity still flows to surviving pages.
    ...(noindexedPostSet.has(post.slug)
      ? { robots: { index: false, follow: true } }
      : {}),
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      url: canonical,
      siteName: 'VisitPlane',
      publishedTime: post.date,
      modifiedTime: post.date,
      authors: [getAuthor().name],
      section: post.category,
      tags,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@visitplane',
      creator: '@visitplane',
      title: post.title,
      description: post.excerpt,
      images: [ogUrl],
    },
  }
}

// ── Markdown loader ───────────────────────────────────────────────────────────
// fs.readFileSync only works where a real filesystem exists (Vercel/local
// build). On Cloudflare Workers there is none, so we fall back to reading the
// same markdown via the Workers ASSETS binding — the file is duplicated into
// public/blog-content/ at build time specifically so that binding can serve it.
async function readPostMarkdown(slug: string): Promise<string> {
  try {
    const filePath = path.join(process.cwd(), 'content', 'blog', `${slug}.md`)
    return fs.readFileSync(filePath, 'utf-8')
  } catch {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare')
    const { env } = getCloudflareContext()
    if (!env.ASSETS) throw new Error('no filesystem and no ASSETS binding available')
    const res = await env.ASSETS.fetch(`https://assets.local/blog-content/${slug}.md`)
    if (!res.ok) throw new Error(`ASSETS fetch failed: ${res.status}`)
    return res.text()
  }
}

async function getPostContent(slug: string): Promise<string> {
  try {
    const raw = await readPostMarkdown(slug)
    const { content } = matter(raw)
    const result = await remark().use(remarkGfm).use(remarkHtml).process(fixDeadLinks(content))
    // Inject sequential IDs into h2/h3 tags for TOC scroll-spy
    let idx = 0
    let html = result.toString().replace(/<(h[23])([^>]*)>/g, (_match, tag, rest) => {
      return `<${tag}${rest} id="heading-${idx++}">`
    })
    // Wrap tables in their own scroll container — a bare <table> with
    // overflow-x:auto relies on the browser's native scrollbar for the
    // "there's more" cue, which macOS/iOS hide as an overlay until the user
    // scrolls. The wrapper gets a forced-visible custom scrollbar instead
    // (see .blog-table-scroll in globals.css) so wide tables never read as
    // silently truncated.
    html = html.replace(/<table>/g, '<div class="blog-table-scroll"><table>').replace(/<\/table>/g, '</table></div>')
    return fixArticles(html)
  } catch {
    return '<p>Content not available.</p>'
  }
}

// ── Split HTML at </h2> boundaries near the given fractions ───────────────────
// Returns up to (fractions.length + 1) parts so we can inject inline photos
// between major sections. Falls back gracefully for short posts.
function splitAtHeadings(html: string, fractions: number[]): string[] {
  const positions: number[] = []
  const re = /<\/h2>/gi
  let m
  while ((m = re.exec(html)) !== null) positions.push(m.index + m[0].length)
  if (positions.length < fractions.length + 1) {
    // Not enough sections — split once near the middle if possible.
    if (positions.length >= 2) {
      const target = Math.floor(html.length * 0.45)
      const best = positions.reduce((p, c) =>
        Math.abs(c - target) < Math.abs(p - target) ? c : p)
      return [html.slice(0, best), html.slice(best)]
    }
    return [html]
  }
  const cuts: number[] = []
  for (const f of fractions) {
    const target = Math.floor(html.length * f)
    let best = positions.reduce((p, c) =>
      Math.abs(c - target) < Math.abs(p - target) ? c : p)
    // Avoid duplicate cut points
    if (cuts.includes(best)) {
      const alt = positions.find((p) => p > best && !cuts.includes(p))
      if (alt) best = alt
    }
    cuts.push(best)
  }
  cuts.sort((a, b) => a - b)
  const parts: string[] = []
  let prev = 0
  for (const c of cuts) { parts.push(html.slice(prev, c)); prev = c }
  parts.push(html.slice(prev))
  return parts
}

// Finds the index of the <h2> immediately following the section whose
// heading text contains `markerText` — i.e. the cut point right after that
// section ends. Returns html.length if the marker section runs to the end
// of the article, or null if the marker heading isn't present at all (posts
// without destination cards, or the marker got edited away).
function findCutAfterMarkerSection(html: string, markerText: string): number | null {
  const headingRe = /<h2[^>]*>([\s\S]*?)<\/h2>/gi
  let m: RegExpExecArray | null
  let foundMarker = false
  while ((m = headingRe.exec(html)) !== null) {
    if (foundMarker) return m.index
    if (m[1].replace(/<[^>]+>/g, '').includes(markerText)) foundMarker = true
  }
  return foundMarker ? html.length : null
}

// ── Icons ─────────────────────────────────────────────────────────────────────
function ArrowRight({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
    </svg>
  )
}

function ArrowLeft({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5" /><path d="m12 19-7-7 7-7" />
    </svg>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const post = getSearchPost(slug)
  if (!post) notFound()

  const contentHtml = await getPostContent(slug)
  // Sprint 8 internal-linking: 3–6 topically-related LIVE guides (never links to
  // noindexed/redirected slugs), biased toward proven-earner priority pages, with
  // category date-neighbours force-included so no LIVE post is left an orphan.
  const relatedPosts = getRelatedGuides({
    currentSlug: slug,
    allPosts: blogPosts,
    tagsOf: getPostTags,
    isExcluded: (s) => noindexedPostSet.has(s) || redirectedSlugSet.has(s),
    limit: 6,
    min: 3,
  })
  // Destination-card posts (15-cheapest-countries template): the numbered
  // country list has been replaced in the markdown by a single
  // "Your Cheapest Picks, Ranked" marker heading — cut the rendered HTML
  // right after that section so DestinationCardList can render in its place.
  const destinationItems = DESTINATION_LIST_ITEMS[slug]
  const markerCut = destinationItems ? findCutAfterMarkerSection(contentHtml, DESTINATION_LIST_MARKER) : null
  const preCardsHtml = markerCut !== null ? contentHtml.slice(0, markerCut) : null
  const bodyHtml = markerCut !== null ? contentHtml.slice(markerCut) : contentHtml
  const parts = splitAtHeadings(bodyHtml, preCardsHtml !== null ? [0.5] : [0.33, 0.66])

  // High-intent pages get the lead-magnet capture (checklist download) in place
  // of the generic newsletter — still exactly one capture block per page.
  const isHighIntent = LEAD_MAGNET_SLUGS.has(slug)

  const heroImg = getBlogHeroImage(slug)
  const heroSrcSet = getBlogHeroSrcSet(slug)
  const inlineImg = getArticleInlineImage(slug)
  // Second image to break up the article (real photo when key set, else cover).
  const secondaryImg = `/api/photo?slug=${encodeURIComponent(slug)}&v=alt&cb=6`
  const caption = getDestinationCaption(slug)
  const catColor = CATEGORY_COLORS[post.category] ?? { bg: '#0d9488', text: '#fff' }

  // FAQPage JSON-LD schema (only when post has faqs)
  const faqSchema = post.faqs && post.faqs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: post.faqs.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  } : null

  // BreadcrumbList JSON-LD schema
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.visitplane.com' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://www.visitplane.com/blog' },
      { '@type': 'ListItem', position: 3, name: post.category, item: `https://www.visitplane.com/blog/category/${toSlug(post.category)}` },
      { '@type': 'ListItem', position: 4, name: post.title, item: `https://www.visitplane.com/blog/${post.slug}` },
    ],
  }

  // BlogPosting JSON-LD schema
  const wordCount = contentHtml.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length
  const canonicalUrl = `https://www.visitplane.com/blog/${post.slug}`
  const author = getAuthor()
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    image: `https://www.visitplane.com${heroImg}`,
    url: canonicalUrl,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
    articleSection: post.category,
    keywords: getPostTags(post).join(', '),
    wordCount,
    author: {
      '@type': 'Person',
      name: author.name,
      jobTitle: author.role,
      url: author.url,
      ...(author.sameAs.length > 0 ? { sameAs: author.sameAs } : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: 'VisitPlane',
      url: 'https://www.visitplane.com',
      logo: { '@type': 'ImageObject', url: 'https://www.visitplane.com/logo-v2.png' },
    },
  }

  return (
    <div className="min-h-screen bg-white text-[#1A1A1A] antialiased">

      {/* JSON-LD: BreadcrumbList schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* JSON-LD: Article schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />

      {/* JSON-LD: FAQPage schema (when faqs present — enables Google rich results) */}
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      {/* Preload hero image — critical for LCP score. imageSrcSet keeps the
          preload aligned with the responsive <img> pick (a 375px phone grabs
          the 640/960px file, not the 445KB 1600px original). */}
      <link
        rel="preload"
        as="image"
        href={heroImg}
        imageSrcSet={heroSrcSet}
        imageSizes={BLOG_HERO_SIZES}
        fetchPriority="high"
      />

      {/* Reading progress bar — teal, fixed at very top */}
      <ReadingProgressBar />

      {/* Social share — fixed vertical strip on desktop left */}
      <SocialShare title={post.title} slug={slug} />

      {/* ── STICKY HEADER ────────────────────────────────────────────────── */}{/* ── IMMERSIVE HERO ───────────────────────────────────────────────── */}
      <div
        className="relative overflow-hidden"
        style={{ height: '70vh', minHeight: '480px', maxHeight: '780px' }}
      >
        {/* Country photo — LCP element, loaded eagerly */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroImg}
          srcSet={heroSrcSet}
          sizes={BLOG_HERO_SIZES}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ pointerEvents: 'none' }}
        />
        {/* Multi-stop gradient — dark at top-left and bottom, lighter in centre */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-transparent" />

        {/* Back link + category — top-left */}
        <div className="absolute left-5 top-5 z-10 flex flex-col items-start gap-2 sm:left-8 sm:top-7">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
          >
            <ArrowLeft className="h-3 w-3" />
            All Guides
          </Link>
          <span
            className="rounded-full px-3 py-1 text-xs font-bold text-white shadow"
            style={{ backgroundColor: catColor.bg }}
          >
            {post.category}
          </span>
        </div>

        {/* Title + meta — bottom centre */}
        <div className="absolute bottom-0 left-0 right-0 z-10 px-5 pb-10 text-center sm:px-8 sm:pb-14">
          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight text-white drop-shadow sm:text-4xl lg:text-5xl">
            {post.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm text-white/70">
            <span className="flex items-center gap-1.5">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
              </svg>
              {post.readTime}
            </span>
            <span>·</span>
            <time dateTime={post.date}>
              {new Date(post.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </time>
            <span>·</span>
            <span>{author.name}</span>
          </div>
          {/* Scroll indicator */}
          <div className="mt-5 animate-bounce text-lg text-white/50">↓</div>
        </div>
      </div>

      {/* ── BREADCRUMB ───────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <BlogBreadcrumb
          items={[
            { name: 'Home', href: '/' },
            { name: 'Blog', href: '/blog' },
            { name: post.category, href: `/blog/category/${toSlug(post.category)}` },
            { name: post.title },
          ]}
        />
      </div>

      {/* ── TWO-COLUMN LAYOUT: article + TOC sidebar ─────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-12 xl:gap-16">

          {/* ── Main article ────────────────────────────────────────────── */}
          {/* max-w-[720px] caps the reading measure at ~68-75ch — beyond that,
              eye-tracking research (Bringhurst / NN-g) shows line length hurts
              legibility and return-sweep accuracy on wide desktop viewports. */}
          <article className="min-w-0 max-w-[720px] flex-1">
            {/* Mobile-only collapsible TOC — desktop uses the sticky sidebar aside below */}
            <MobileTableOfContents contentHtml={contentHtml} />

            {/* Author byline — real, accountable human (E-E-A-T) */}
            <Byline updatedISO={post.date} readTime={post.readTime} />

            {/* ── AT A GLANCE — boarding-pass quick-facts card (signature element) ── */}
            <div className="mb-10 vp-boarding-pass">
              <div className="vp-boarding-pass__stub">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--vp-muted)' }}>Route</p>
                <p className="text-lg font-extrabold leading-tight tabular-nums" style={{ color: 'var(--vp-ink)' }}>
                  {post.passportCountry} <span style={{ color: 'var(--vp-green)' }}>→</span> {post.destinationCountry}
                </p>
                <Link
                  href={post.visaLink}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                  style={{ color: 'var(--vp-green)' }}
                >
                  Full requirements →
                </Link>
              </div>

              <div className="vp-boarding-pass__divider" aria-hidden="true" />

              <div className="vp-boarding-pass__details">
                <div className="grid grid-cols-3 gap-x-5 gap-y-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--vp-muted)' }}>Guide type</p>
                    <p className="text-sm font-bold" style={{ color: 'var(--vp-ink)' }}>{post.category}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--vp-muted)' }}>Read time</p>
                    <p className="text-sm font-bold tabular-nums" style={{ color: 'var(--vp-ink)' }}>{post.readTime}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--vp-muted)' }}>Updated</p>
                    <p className="text-sm font-bold tabular-nums" style={{ color: 'var(--vp-ink)' }}>{new Date(post.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</p>
                  </div>
                </div>
              </div>

              <div className="vp-boarding-pass__barcode" aria-hidden="true" />
            </div>

            {/* ── Destination cards (15-cheapest-countries template only) ─── */}
            {preCardsHtml !== null && (
              <>
                <div className="blog-prose max-w-none" dangerouslySetInnerHTML={{ __html: preCardsHtml }} />
                <DestinationCardList slug={slug} passportName={post.passportCountry} />
              </>
            )}

            {/* ── Apply chips on "which countries can I visit" lists without cards ── */}
            {preCardsHtml === null && /^(15-countries-with-evisa|20-best-visa-on-arrival|12-easiest-countries)-/.test(slug) && (
              <IvisaPicks passportName={post.passportCountry} contentHtml={contentHtml} blogSlug={slug} />
            )}

            {/* ── Article body — rich prose, with inline photos between sections ── */}
            <div className="blog-prose max-w-none" dangerouslySetInnerHTML={{ __html: parts[0] }} />

            {parts.length > 1 && (
              <figure className="my-12">
                <div className="aspect-video w-full overflow-hidden rounded-2xl shadow-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={inlineImg} srcSet={`${inlineImg}&w=640 640w, ${inlineImg}&w=1000 1000w`} sizes="(max-width: 768px) 100vw, 768px" alt={caption} width={1000} height={563} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                </div>
                <figcaption className="mt-3 text-center text-sm italic text-gray-400">{caption}</figcaption>
              </figure>
            )}

            {parts.length > 1 && (
              <div className="blog-prose max-w-none" dangerouslySetInnerHTML={{ __html: parts[1] }} />
            )}

            {/* ── MID-ARTICLE EMAIL CTA ──────────────────────────────────── */}
            <div className="my-12">
              <BlogEmailCapture
                variant="inline"
                capturedFrom={isHighIntent ? `leadmagnet_blog_${slug}` : 'blog_post'}
                passport={post.passportCountry}
                destination={post.destinationCountry}
                leadMagnet={isHighIntent ? VISA_CHECKLIST_MAGNET : undefined}
              />
            </div>

            {/* ── LETTER TOOL CARD (visa-application posts only) ─────────── */}
            {isHighIntent && (
              <aside className="my-10 rounded-2xl border border-emerald-200 bg-emerald-50 px-6 py-5" aria-label="Free visa letter generator">
                <p className="text-sm font-bold text-emerald-950">Writing a cover letter, NOC or sponsor letter for this application?</p>
                <p className="mt-1 text-sm leading-relaxed text-emerald-900">
                  Our free generator builds the letter from your facts and downloads as PDF or Word. Nothing is uploaded.
                </p>
                <Link
                  href={`/support-letter?type=cover${/^(Pakistan|India)$/.test(post.passportCountry) ? `&origin=${post.passportCountry.toLowerCase()}` : ''}`}
                  className="mt-3 inline-flex min-h-[44px] items-center rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  Open the letter generator
                </Link>
              </aside>
            )}

            {parts.length > 2 && (
              <figure className="my-12">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl shadow-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={secondaryImg} srcSet={`${secondaryImg}&w=640 640w, ${secondaryImg}&w=1000 1000w`} sizes="(max-width: 768px) 100vw, 768px" alt={`Travel and visa planning for ${post.destinationCountry}`} width={1000} height={563} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                </div>
                <figcaption className="mt-3 text-center text-sm italic text-gray-400">Plan your {post.destinationCountry} trip with confidence</figcaption>
              </figure>
            )}

            {parts.length > 2 && (
              <div className="blog-prose max-w-none" dangerouslySetInnerHTML={{ __html: parts[2] }} />
            )}

            {/* ── MID-ARTICLE CTA CARD ──────────────────────────────────── */}
            <div
              className="relative mt-12 overflow-hidden rounded-3xl p-8 text-center text-white shadow-xl"
              style={{ background: 'var(--vp-ink)' }}
            >
              <div className="absolute inset-x-0 top-0 h-[3px]" style={{ background: 'var(--vp-green)' }} />
              <p className="text-xl font-bold leading-tight">{post.ctaTitle}</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-white/65">
                Get instant visa requirements, fees, and processing times — completely free.
              </p>
              <Link
                href={post.visaLink}
                className="mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white shadow-lg transition hover:scale-105"
                style={{ background: 'var(--vp-green)' }}
              >
                Check Visa Requirements →
              </Link>
            </div>

            {/* ── INTERNAL VISA LINKS ───────────────────────────────────── */}
            <div className="mt-12 rounded-2xl p-6" style={{ border: '1px solid var(--vp-hairline)', background: 'var(--vp-paper)' }}>
              <p className="mb-3 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--vp-stamp)' }}>
                Check Visa Requirements
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={post.visaLink}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                  style={{ background: 'var(--vp-green)' }}
                >
                  {post.passportCountry} → {post.destinationCountry} Requirements →
                </Link>
                <Link
                  href={`/visa-free-countries-for-${post.passportCountry.toLowerCase().replace(/\s+/g, '-')}-passport`}
                  className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition hover:bg-white"
                  style={{ borderColor: 'var(--vp-green)', color: 'var(--vp-green)' }}
                >
                  All Visa-Free for {post.passportCountry} →
                </Link>
                <Link
                  href={`/visa-requirements-for-${BY_NAME[post.passportCountry.toLowerCase()]?.nationality ?? post.passportCountry.toLowerCase().replace(/\s+/g, '-')}-citizens`}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-sm font-semibold transition"
                  style={{ borderColor: 'var(--vp-hairline)', color: 'var(--vp-body)' }}
                >
                  Full Requirements Matrix →
                </Link>
                <Link
                  href="/checklist"
                  className="inline-flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-sm font-semibold transition"
                  style={{ borderColor: 'var(--vp-hairline)', color: 'var(--vp-body)' }}
                >
                  Document Checklist →
                </Link>
              </div>
            </div>

            {/* ── FAQ SECTION ───────────────────────────────────────────────── */}
            {post.faqs && post.faqs.length > 0 && (
              <div className="mt-14">
                <h2 className="mb-6 text-2xl font-bold" style={{ color: 'var(--vp-ink)' }}>Frequently Asked Questions</h2>
                <div className="space-y-3">
                  {post.faqs.map(({ q, a }) => (
                    <details
                      key={q}
                      className="group rounded-xl bg-white open:shadow-sm transition-shadow"
                      style={{ border: '1px solid var(--vp-hairline)' }}
                    >
                      <summary className="flex cursor-pointer items-start justify-between gap-4 px-5 py-4">
                        <span className="text-sm font-semibold leading-snug" style={{ color: 'var(--vp-ink)' }}>{q}</span>
                        <span className="mt-0.5 shrink-0 text-gray-400 group-open:rotate-180 transition-transform">▾</span>
                      </summary>
                      <p className="border-t px-5 pb-5 pt-3 text-sm leading-relaxed" style={{ borderColor: 'var(--vp-hairline)', color: 'var(--vp-body)' }}>
                        {a}
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            )}

            {/* ── TAGS ──────────────────────────────────────────────────────── */}
            <div className="mt-12 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--vp-muted)' }}>Tags:</span>
              {getPostTags(post).map((tag) => (
                <Link
                  key={tag}
                  href={`/blog/tag/${toSlug(tag)}`}
                  className="vp-tag-pill rounded-full px-3 py-1.5 text-xs font-medium transition"
                >
                  #{tag}
                </Link>
              ))}
            </div>

            {/* ── AFFILIATE: Recommended for this trip ────────────────────── */}
            <BlogTripBox
              destinationName={post.destinationCountry}
              passportCountry={post.passportCountry}
              blogSlug={slug}
            />

            {/* ── AFFILIATE: Inline insurance callout (Schengen only) ─────── */}
            {isInsuranceRequired(post.destinationCountry) && (
              <div className="mt-8 rounded-xl border border-red-200 bg-red-50/60 p-4 flex items-start gap-3">
                <span className="text-xl shrink-0 mt-0.5">⚠️</span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-red-700">
                    Required: Travel insurance covering {post.destinationCountry}
                  </p>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    Your {post.destinationCountry} visa application requires proof of travel
                    insurance covering €30,000+ medical emergencies. Check that the policy
                    certificate meets this before you buy.
                  </p>
                  <a
                    href={affiliateTrackingUrl('safetywing', {
                      placement: 'blog_post',
                      blogSlug: slug,
                    })}
                    rel="nofollow sponsored"
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700"
                  >
                    Get an insurance quote →
                  </a>
                </div>
              </div>
            )}

            {/* Social share (mobile — inline below FAQ) */}
            <SocialShare title={post.title} slug={slug} />
            <p className="mt-6 text-center text-sm text-gray-600">
              Something wrong or out of date in this guide?{' '}
              <Link href={`/contact?topic=${slug}`} className="font-semibold text-teal-700 underline underline-offset-4">
                Tell us and we will check it
              </Link>
            </p>

            {/* ── ABOUT VISITPLANE — brand + internal links ─────────────────── */}
            <div className="mt-12 rounded-2xl p-6" style={{ border: '1px solid var(--vp-hairline)', background: 'var(--vp-paper)' }}>
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl text-2xl text-white shadow-sm" style={{ background: 'var(--vp-stamp)' }}>
                  ✈️
                </div>
                <div className="min-w-0">
                  <p className="text-base font-bold" style={{ color: 'var(--vp-ink)' }}>About VisitPlane</p>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--vp-body)' }}>
                    <strong style={{ color: 'var(--vp-ink)' }}>VisitPlane</strong> is a free visa-requirements
                    platform covering 197 countries. We link every guide to the official government
                    portal, and visa rules change often — so always confirm the details there
                    before you apply. No signup required. Explore more VisitPlane tools below.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href={post.visaLink} className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90" style={{ background: 'var(--vp-green)' }}>
                      {post.passportCountry} → {post.destinationCountry} requirements →
                    </Link>
                    <Link href="/wizard" className="rounded-full border bg-white px-3.5 py-1.5 text-xs font-semibold transition" style={{ borderColor: 'var(--vp-hairline)', color: 'var(--vp-body)' }}>
                      VisitPlane Visa Wizard
                    </Link>
                    <Link href="/passport-strength" className="rounded-full border bg-white px-3.5 py-1.5 text-xs font-semibold transition" style={{ borderColor: 'var(--vp-hairline)', color: 'var(--vp-body)' }}>
                      Passport Strength
                    </Link>
                    <Link href="/destinations" className="rounded-full border bg-white px-3.5 py-1.5 text-xs font-semibold transition" style={{ borderColor: 'var(--vp-hairline)', color: 'var(--vp-body)' }}>
                      All destinations
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* ── BRAND TAGLINE ────────────────────────────────────────────── */}
            <p className="mt-12 border-t pt-8 text-center text-sm" style={{ borderColor: 'var(--vp-hairline)', color: 'var(--vp-muted)' }}>
              <strong style={{ color: 'var(--vp-green)' }}>VisitPlane</strong> — visa requirements, decoded
              in seconds. Free, accurate, always updated.{' '}
              <Link href="/destinations" className="font-semibold hover:underline" style={{ color: 'var(--vp-green)' }}>
                Check your visa requirements →
              </Link>
            </p>

          </article>

          {/* ── TOC Sidebar (desktop only) ─────────────────────────────── */}
          <aside className="hidden w-64 flex-shrink-0 xl:block">
            <TableOfContents contentHtml={contentHtml} />
          </aside>
        </div>
      </div>

      {/* ── AFFILIATE DISCLOSURE ───────────────────────────────────────────── */}
      <AffiliateDisclosure />

      {/* ── RELATED POSTS ──────────────────────────────────────────────────── */}
      <section className="border-t border-gray-100 bg-[#F9FAFB]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="mb-1 text-2xl font-bold text-[#1A1A1A]">Related Guides</h2>
          <p className="mb-8 text-sm text-gray-500">
            Hand-picked guides related to {post.passportCountry} passport holders and {post.destinationCountry} travel
          </p>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((related) => {
              const relCat = CATEGORY_COLORS[related.category] ?? { bg: '#0d9488', text: '#fff' }
              return (
                <Link
                  key={related.slug}
                  href={`/blog/${related.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-gray-200 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-[#10B981]/30"
                >
                  {/* Photo */}
                  <div className="relative h-44 overflow-hidden">
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                      style={{ backgroundImage: `url(${getBlogCardImage(related.slug)})` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                    {/* Category badge */}
                    <div className="absolute left-3 top-3">
                      <span
                        className="rounded-full px-2.5 py-1 text-xs font-bold text-white shadow"
                        style={{ backgroundColor: relCat.bg }}
                      >
                        {related.category}
                      </span>
                    </div>
                    {/* Title overlaid on photo bottom */}
                    <p className="absolute bottom-3 left-3 right-3 text-sm font-bold leading-snug text-white line-clamp-2 drop-shadow">
                      {related.title}
                    </p>
                  </div>

                  {/* Card body */}
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <p className="text-sm leading-relaxed text-gray-500 line-clamp-2">
                      {related.excerpt}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-2 border-t border-gray-100">
                      <span className="text-xs text-gray-400">{related.readTime}</span>
                      <span className="text-xs font-semibold text-[#10B981] transition group-hover:text-[#059669]">
                        Read more →
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 rounded-full border border-[#10B981] px-6 py-2.5 text-sm font-semibold text-[#10B981] transition hover:bg-[#10B981] hover:text-white"
            >
              View all visa guides
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section></div>
  )
}
