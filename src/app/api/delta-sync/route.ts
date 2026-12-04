import config from '@payload-config'
import { headers as getHeaders } from 'next/headers'
import { getPayload } from 'payload'
import { syncDelta } from '@/lib/delta/sync'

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
  // On Vercel one run fits ~5 minutes: refresh all prices, load up to 25 new products in detail.
  const result = await syncDelta(payload, { maxDetails: 25, delayMs: 600 })
  return Response.json(result)
}

export const GET = run
export const POST = run
