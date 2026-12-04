import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'
import { anyone, loggedIn } from '../access'
import { revalidateSite } from '../lib/revalidate'

export const Categories: CollectionConfig = {
  slug: 'categories',
  hooks: {
    afterChange: [({ req }) => revalidateSite(req.context)],
    afterDelete: [({ req }) => revalidateSite(req.context)],
  },
  labels: { singular: 'Категория', plural: 'Категории' },
  admin: {
    useAsTitle: 'title',
    group: 'Каталог',
    defaultColumns: ['title', 'order', 'deltaUrl'],
  },
  defaultSort: 'order',
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  fields: [
    { name: 'title', type: 'text', label: 'Название', required: true },
    slugField(),
    { name: 'tagline', type: 'text', label: 'Подзаголовок', admin: { description: 'Одна строка под названием на главной' } },
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Картинка' },
    { name: 'order', type: 'number', label: 'Порядок', defaultValue: 10 },
    {
      name: 'deltaUrl',
      type: 'text',
      label: 'Раздел на Delta.kg',
      admin: {
        position: 'sidebar',
        description: 'Ссылка на раздел Delta.kg, из которого импортируются товары этой категории. Оставьте пустым, если товары добавляются вручную.',
      },
    },
    {
      name: 'deltaType',
      type: 'select',
      label: 'Тип камер по умолчанию',
      defaultValue: 'ip',
      options: [
        { label: 'IP', value: 'ip' },
        { label: 'Wi-Fi', value: 'wifi' },
        { label: 'Аналоговые', value: 'analog' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
}
