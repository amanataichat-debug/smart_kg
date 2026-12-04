import 'server-only'
import fs from 'fs/promises'
import { unstable_cache } from 'next/cache'
import path from 'path'
import sharp from 'sharp'

/** Where the product itself sits inside its photo, without the white margins (in source pixels). */
export type Crop = { W: number; H: number; x: number; y: number; w: number; h: number }

const FILE = /^\/api\/media\/file\/([^?#]+)/

/** Read a product photo: from the local uploads folder, from Vercel Blob, or from the live site. */
async function load(src: string): Promise<Buffer | null> {
  const get = async (url: string) => {
    const r = await fetch(url, { signal: AbortSignal.timeout(5000) })
    return r.ok ? Buffer.from(await r.arrayBuffer()) : null
  }
  if (/^https?:\/\//.test(src)) return get(src)
  const m = src.match(FILE)
  if (!m) return null
  const name = decodeURIComponent(m[1])
  const local = await fs.readFile(path.join(process.cwd(), 'media', name)).catch(() => null)
  if (local) return local
  const store = process.env.BLOB_READ_WRITE_TOKEN?.match(/^vercel_blob_rw_([a-z\d]+)_/i)?.[1]
  if (store) {
    const b = await get(`https://${store.toLowerCase()}.public.blob.vercel-storage.com/${name}`).catch(() => null)
    if (b) return b
  }
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return host ? get(`https://${host}${src}`).catch(() => null) : null
}

async function measure(src: string): Promise<Crop | null> {
  try {
    const buf = await load(src)
    if (!buf) return null
    // scan a small greyscale copy for pixels that are not background white
    const S = 160
    const { data, info } = await sharp(buf)
      .flatten({ background: '#ffffff' })
      .greyscale()
      .resize(S, S, { fit: 'fill' })
      .raw()
      .toBuffer({ resolveWithObject: true })
    const meta = await sharp(buf).metadata()
    const W = meta.width
    const H = meta.height
    if (!W || !H) return null
    let x0 = S,
      y0 = S,
      x1 = -1,
      y1 = -1
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++)
        if (data[y * info.width + x] < 240) {
          if (x < x0) x0 = x
          if (x > x1) x1 = x
          if (y < y0) y0 = y
          if (y > y1) y1 = y
        }
    if (x1 < 0) return null
    const sx = W / info.width
    const sy = H / info.height
    // a little air around the product, so shadows and edges are not cut
    const pad = Math.round(Math.max((x1 - x0) * sx, (y1 - y0) * sy) * 0.04)
    const x = Math.max(0, Math.floor(x0 * sx) - pad)
    const y = Math.max(0, Math.floor(y0 * sy) - pad)
    const w = Math.min(W - x, Math.ceil((x1 + 1) * sx) - x + pad)
    const h = Math.min(H - y, Math.ceil((y1 + 1) * sy) - y + pad)
    return { W, H, x, y, w, h }
  } catch {
    return null
  }
}

/** Photos never change under the same file name, so the measurement is cached for good. */
export const getCrop = unstable_cache(measure, ['photo-crop-v3'], { revalidate: false })
