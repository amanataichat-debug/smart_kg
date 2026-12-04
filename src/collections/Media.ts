import type { CollectionConfig } from 'payload'
import { anyone, loggedIn } from '../access'
import { revalidateSite } from '../lib/revalidate'

export const Media: CollectionConfig = {
  slug: 'media',
  hooks: {
    afterChange: [({ req }) => revalidateSite(req.context)],
    afterDelete: [({ req }) => revalidateSite(req.context)],
  },
  labels: { singular: 'Файл', plural: 'Фото и видео' },
  admin: { group: 'Каталог', description: 'Фото товаров, видео, баннеры. Можно загружать JPG, PNG, WebP, MP4, WebM.' },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  fields: [{ name: 'alt', type: 'text', label: 'Описание (для поиска и незрячих)' }],
  upload: {
    mimeTypes: ['image/*', 'video/mp4', 'video/webm', 'video/quicktime'],
    focalPoint: true,
    imageSizes: [
      { name: 'card', width: 640, height: 640, fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 }, formatOptions: { format: 'webp', options: { quality: 82 } } },
      { name: 'large', width: 1400, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 85 } } },
    ],
    adminThumbnail: 'card',
  },
}
