import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'
import { anyone, loggedIn } from '../access'
import { revalidateSite } from '../lib/revalidate'

export const Brands: CollectionConfig = {
  slug: 'brands',
  hooks: {
    afterChange: [({ req }) => revalidateSite(req.context)],
    afterDelete: [({ req }) => revalidateSite(req.context)],
  },
  labels: { singular: 'Бренд', plural: 'Бренды' },
  admin: { useAsTitle: 'name', group: 'Каталог', defaultColumns: ['name', 'slug'] },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  fields: [
    { name: 'name', type: 'text', label: 'Название', required: true, unique: true },
    slugField({ useAsSlug: 'name' }),
    { name: 'logo', type: 'upload', relationTo: 'media', label: 'Логотип' },
    { name: 'about', type: 'textarea', label: 'Коротко о бренде' },
  ],
}
