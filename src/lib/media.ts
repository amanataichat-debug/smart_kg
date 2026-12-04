import type { Media } from '@/payload-types'

export type ImageLike = Pick<Media, 'url' | 'alt' | 'width' | 'height' | 'sizes' | 'mimeType'>

export const isMedia = (m: unknown): m is Media => typeof m === 'object' && m !== null && 'url' in m

export const firstImage = (images?: (number | string | Media)[] | null): Media | null =>
  (images ?? []).find(isMedia) ?? null

/** Local uploads are served by this app: keep them relative so next/image treats them as local files. */
const normalize = (url?: string | null) => (url ? url.replace(/^https?:\/\/[^/]+(?=\/api\/media\/file\/)/, '') : null)

export const imageSrc = (m?: Media | null, size: 'card' | 'large' | 'original' = 'card') => {
  if (!m) return null
  if (size !== 'original') {
    const s = m.sizes?.[size]
    if (s?.url) return normalize(s.url)
  }
  return normalize(m.url)
}
