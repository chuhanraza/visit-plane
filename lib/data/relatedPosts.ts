import { blogPosts } from '@/src/lib/posts'
import { redirectedSlugSet } from '@/lib/data/blogRedirectSlugs'
import { noClickPosts } from '@/lib/data/noClickPosts'

export type RelatedPost = { slug: string; title: string; coverEmoji: string; readTime: string }

const quiet = new Set(noClickPosts)

/**
 * Three guides for one route, destination matches first. Server only: the post
 * list is about 1.7 MB and must not be sent to the visitor's browser.
 */
export function relatedPosts(passport: string, destination: string): RelatedPost[] {
  const p = passport.toLowerCase()
  const d = destination.toLowerCase()
  return blogPosts
    .filter(post => !redirectedSlugSet.has(post.slug))
    .map(post => {
      const title = post.title.toLowerCase()
      const score =
        (post.destinationCountry?.toLowerCase() === d ? 4 : 0) +
        (title.includes(d) ? 3 : 0) +
        (post.passportCountry?.toLowerCase() === p ? 2 : 0) +
        (title.includes(p) ? 1 : 0)
      return { post, score: score && score + (quiet.has(post.slug) ? 0 : 0.5) }
    })
    .filter(x => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ post }) => ({ slug: post.slug, title: post.title, coverEmoji: post.coverEmoji, readTime: post.readTime }))
}
