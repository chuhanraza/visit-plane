/**
 * Keep pages visible when the mini PC's internet drops.
 *
 * Next sends `s-maxage` on cached pages, and Cloudflare will not serve an expired
 * copy of a response that has it. `CDN-Cache-Control` is read by Cloudflare only,
 * so we give it the same lifetime plus `stale-if-error`: when the origin fails or
 * cannot be reached, the saved page is shown instead of an error.
 *
 * Added here, not in next.config headers(), so that only successful cached pages
 * get it. An error page must never be marked as cacheable.
 */
import http from 'node:http'

const STALE_SECONDS = 3 * 24 * 60 * 60

export function cdnHeaderFor(status: number, cacheControl: unknown, hasCookie: boolean): string | null {
  if (status !== 200 || hasCookie || typeof cacheControl !== 'string') return null
  const m = /^s-maxage=(\d+)(?:, stale-while-revalidate=\d+)?$/.exec(cacheControl)
  return m ? `max-age=${m[1]}, stale-if-error=${STALE_SECONDS}` : null
}

export function installEdgeStale(): void {
  const proto = http.ServerResponse.prototype
  const original = proto.writeHead
  proto.writeHead = function (this: http.ServerResponse, ...args: unknown[]) {
    try {
      const status = typeof args[0] === 'number' ? args[0] : this.statusCode
      const value = cdnHeaderFor(status, this.getHeader('cache-control'), this.hasHeader('set-cookie'))
      if (value && !this.headersSent && !this.hasHeader('cdn-cache-control')) {
        this.setHeader('CDN-Cache-Control', value)
      }
    } catch { /* a header must never break a response */ }
    return (original as (...a: unknown[]) => http.ServerResponse).apply(this, args)
  } as typeof proto.writeHead
}
