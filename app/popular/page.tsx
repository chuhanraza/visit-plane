import type { Metadata } from 'next'
import Link from 'next/link'
import { getPostBySlug } from '@/src/lib/posts'
import { POPULAR_POSTS, POPULAR_ROUTES } from './data'

export const metadata: Metadata = {
  title: 'Popular visa pages and travel guides',
  description: 'The visa requirement pages and travel guides that VisitPlane readers open most, in one list.',
  alternates: { canonical: 'https://www.visitplane.com/popular' },
}

function cap(words: string): string {
  return words.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

function routeLabel(path: string): string {
  const pair = path.match(/^\/visa\/([^/]+)\/([^/]+)$/)
  if (pair) return `${pair[1]} passport: visa for ${pair[2]}`
  const guide = path.match(/^\/(.+)-visa-guide-for-(.+)$/)
  if (guide) return `${cap(guide[1])} visa guide for ${cap(guide[2])} citizens`
  const free = path.match(/^\/visa-free-countries-for-(.+)-passport$/)
  if (free) return `Visa-free countries for ${cap(free[1])} passport`
  return path
}

const linkClass = 'inline-block py-1.5 text-sm font-medium text-teal-800 underline-offset-4 hover:underline'

export default function PopularPage() {
  const posts = POPULAR_POSTS.flatMap((slug) => {
    const post = getPostBySlug(slug)
    return post ? [{ href: `/blog/${slug}`, label: post.title }] : []
  })
  const routes = POPULAR_ROUTES.map((path) => ({
    href: path.split('/').map(encodeURIComponent).join('/'),
    label: routeLabel(path),
  }))

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0f0c29]">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Popular visa pages</h1>
        <p className="mt-3 max-w-2xl text-sm text-gray-600">What our readers open most.</p>

        {[
          { title: 'Travel and visa guides', links: posts },
          { title: 'Visa requirements by passport', links: routes },
        ].map((group) => (
          <section key={group.title} className="mt-10">
            <h2 className="mb-3 text-xl font-bold">{group.title}</h2>
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} prefetch={false} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
