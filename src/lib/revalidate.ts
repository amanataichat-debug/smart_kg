import type { RequestContext } from 'payload'

/** Cache tag on the shared product list (see getCatalogItems). */
export const SITE_TAG = 'site'

/** Refreshes cached data and pages after content changes. Silently skipped outside Next.js (CLI import). */
export async function revalidateSite(context?: RequestContext) {
  if (context?.skipRevalidate) return
  try {
    const { revalidatePath, revalidateTag } = await import('next/cache')
    revalidateTag(SITE_TAG, { expire: 0 })
    revalidatePath('/', 'layout')
  } catch {
    // not running inside a Next.js request (e.g. CLI script)
  }
}
