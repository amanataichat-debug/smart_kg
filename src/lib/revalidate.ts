import type { RequestContext } from 'payload'

/** Refreshes cached pages after content changes. Silently skipped outside Next.js (CLI import). */
export async function revalidateSite(context?: RequestContext) {
  if (context?.skipRevalidate) return
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    // not running inside a Next.js request (e.g. CLI script)
  }
}
