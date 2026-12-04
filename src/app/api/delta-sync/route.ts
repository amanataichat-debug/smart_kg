import config from '@payload-config'
import { headers as getHeaders } from 'next/headers'
import { getPayload } from 'payload'
import { syncDelta } from '@/lib/delta/sync'
import { ensureSeed } from '@/scripts/seed'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

async function authorized(request: Request) {
  const secret = process.env.CRON_SECRET
  if (secret && request.headers.get('authorization') === `Bearer ${secret}`) return true
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await getHeaders() })
  return Boolean(user)
}

async function run(request: Request) {
  if (!(await authorized(request))) {
    return Response.json({ error: 'Войдите в админку, чтобы запустить импорт' }, { status: 401 })
  }
  const payload = await getPayload({ config })
  // a fresh database gets its categories (with Delta.kg links) and the first administrator
  await ensureSeed(payload)
  // One run must fit ~5 minutes: refresh all prices and load up to 25 new products in detail
  // (?max=N, at most 50, lets the first import go faster).
  const max = Number(new URL(request.url).searchParams.get('max'))
  const maxDetails = Number.isInteger(max) && max > 0 ? Math.min(max, 50) : 25
  const result = await syncDelta(payload, { maxDetails, delayMs: 600 })
  return Response.json(result)
}

export const GET = run
export const POST = run
