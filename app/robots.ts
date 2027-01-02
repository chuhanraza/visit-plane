import { MetadataRoute } from 'next'
import {
  AI_SEARCH_ALLOWED_PAGES,
  AI_SEARCH_ALLOWED_PREFIXES,
  AI_SEARCH_BOT_USER_AGENTS,
  BLOCKED_BOT_USER_AGENTS,
} from '@/lib/security/botBlocklist'

// /go/* are affiliate click redirects. Crawlers following them create fake
// clicks at our partners (95% of logged clicks had no referrer, Dec 2026),
// so every crawler is told to stay off them.
const PRIVATE = ['/api/', '/go/', '/passport-scanner']

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/photo', '/api/og'],
        disallow: PRIVATE,
      },
      {
        // Allow Google to crawl everything it needs for indexing
        userAgent: 'Googlebot',
        allow: ['/', '/api/photo', '/api/og'],
        disallow: PRIVATE,
      },
      {
        // Allow Bing to crawl everything it needs for indexing
        userAgent: 'Bingbot',
        allow: ['/', '/api/photo', '/api/og'],
        disallow: PRIVATE,
      },
      // AI search crawlers: welcome on the pages listed in botBlocklist.ts, nowhere else.
      // "$" means that exact page only.
      // (Most-specific rule wins, so these Allow lines override the Disallow below.)
      {
        userAgent: [...AI_SEARCH_BOT_USER_AGENTS],
        allow: [...AI_SEARCH_ALLOWED_PREFIXES, ...AI_SEARCH_ALLOWED_PAGES.map((p) => `${p}$`)],
        disallow: '/',
      },
      // Advisory block for aggressive/non-essential crawlers (SEO scrapers,
      // AI training/browsing bots) — polite bots honor this; rude ones don't,
      // which is why middleware.ts also hard-blocks the same list at the edge.
      ...BLOCKED_BOT_USER_AGENTS.map((userAgent) => ({
        userAgent,
        disallow: '/',
      })),
    ],
    sitemap: [
      'https://www.visitplane.com/sitemap.xml',
      'https://www.visitplane.com/sitemap-blog.xml',
    ],
  }
}
