/**
 * Import cameras from Delta.kg into the local database.
 *   npm run sync:delta            — full import
 *   npm run sync:delta -- --max 20 — at most 20 new products in detail
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'
import { syncDelta } from '../lib/delta/sync'
import { ensureSeed } from './seed'

const maxArg = process.argv.indexOf('--max')
const maxDetails = maxArg > -1 ? Number(process.argv[maxArg + 1]) : Infinity

const payload = await getPayload({ config })
await ensureSeed(payload)
const result = await syncDelta(payload, { maxDetails, log: (m) => console.log(m) })
if (result.errors.length) console.log('Ошибки:\n' + result.errors.slice(0, 30).join('\n'))
process.exit(0)
