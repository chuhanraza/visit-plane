/**
 * Next.js instrumentation entry. The Node-only code lives in instrumentation-node.ts and is
 * imported only when the runtime is Node.js, so the edge/browser bundles never see `node:` imports.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./instrumentation-node')
  }
}
