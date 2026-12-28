/**
 * A page cached before a deploy can ask for a file that no longer exists.
 * Reload it once with a new query string, which skips the cached copy.
 */
export function reloadIfNewBuild(error: Error): boolean {
  if (error.name !== 'ChunkLoadError' && !/Loading (CSS )?chunk \S+ failed/.test(error.message)) return false
  try {
    const key = `vp_reload:${window.location.pathname}`
    if (sessionStorage.getItem(key)) return false
    sessionStorage.setItem(key, '1')
    const url = new URL(window.location.href)
    url.searchParams.set('fresh', Date.now().toString(36))
    window.location.replace(url.toString())
    return true
  } catch {
    return false
  }
}
