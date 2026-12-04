import type { MetadataRoute } from 'next'
import { getCatalogItems } from '@/lib/data'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
  const products = await getCatalogItems()
  return [
    { url: `${base}/`, priority: 1 },
    { url: `${base}/catalog`, priority: 0.9 },
    { url: `${base}/montazh`, priority: 0.6 },
    { url: `${base}/contacts`, priority: 0.6 },
    ...products.map((p) => ({ url: `${base}/catalog/${p.slug}`, priority: 0.7 })),
  ]
}
