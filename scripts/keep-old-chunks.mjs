// Cloudflare keeps serving HTML from earlier builds, and that HTML asks for
// hashed files that `next build` deletes, so visitors saw "Something went wrong".
// prebuild saves .next/static; postbuild puts the missing old files back.
// Must never fail a deploy.
import { cpSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'

const LIVE = '.next/static'
const ARCHIVE = '.static-archive'
const KEEP_MS = 14 * 24 * 60 * 60 * 1000
const copy = (from, to) => cpSync(from, to, { recursive: true, force: false, preserveTimestamps: true })

function prune(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) prune(path)
    else if (Date.now() - statSync(path).mtimeMs > KEEP_MS) rmSync(path)
  }
}

try {
  if (process.argv[2] === 'save' && existsSync(LIVE)) {
    copy(LIVE, ARCHIVE)
    prune(ARCHIVE)
  } else if (process.argv[2] === 'restore' && existsSync(ARCHIVE)) {
    copy(ARCHIVE, LIVE)
  }
  console.log(`keep-old-chunks: ${process.argv[2]} done`)
} catch (error) {
  console.warn('keep-old-chunks: skipped:', error.message)
}
