import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'
import { anyone, loggedIn } from '../access'
import { CAMERA_TYPE_LABELS, FEATURE_LABELS, FORM_FACTOR_LABELS } from '../lib/delta/classify'
import { revalidateSite } from '../lib/revalidate'

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }))

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Товар', plural: 'Товары' },
  admin: {
    useAsTitle: 'title',
    group: 'Каталог',
    defaultColumns: ['title', 'price', 'inStock', 'category', 'brand', 'featured', 'hidden'],
    listSearchableFields: ['title', 'sku'],
    pagination: { defaultLimit: 50 },
    description:
      'Цены и описания подтягиваются с Delta.kg. Чтобы импорт не перезаписывал вашу цену или текст, включите замки во вкладке «Delta.kg».',
  },
  defaultSort: 'price',
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  hooks: {
    afterChange: [({ req }) => revalidateSite(req.context)],
    afterDelete: [({ req }) => revalidateSite(req.context)],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Название', required: true },
    slugField(),
    {
      type: 'row',
      fields: [
        { name: 'price', type: 'number', label: 'Цена на сайте, сом', min: 0, admin: { width: '33%' } },
        {
          name: 'oldPrice',
          type: 'number',
          label: 'Старая цена (зачёркнутая)',
          min: 0,
          admin: { width: '33%' },
        },
        { name: 'inStock', type: 'checkbox', label: 'В наличии', defaultValue: true, admin: { width: '33%' } },
      ],
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Основное',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'category', type: 'relationship', relationTo: 'categories', label: 'Категория' },
                { name: 'brand', type: 'relationship', relationTo: 'brands', label: 'Бренд' },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'cameraType',
                  type: 'select',
                  label: 'Тип камеры',
                  options: toOptions(CAMERA_TYPE_LABELS),
                },
                {
                  name: 'formFactor',
                  type: 'select',
                  label: 'Корпус',
                  options: toOptions(FORM_FACTOR_LABELS),
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'megapixels', type: 'number', label: 'Разрешение, Мп' },
                { name: 'lens', type: 'text', label: 'Объектив', admin: { placeholder: '2.8 мм' } },
              ],
            },
            {
              name: 'features',
              type: 'select',
              label: 'Возможности',
              hasMany: true,
              options: toOptions(FEATURE_LABELS),
            },
            {
              name: 'shortDescription',
              type: 'textarea',
              label: 'Короткое описание',
              admin: { description: 'Одно-два предложения: где и для чего эта камера.' },
            },
          ],
        },
        {
          label: 'Фото и видео',
          fields: [
            {
              name: 'images',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              label: 'Фото',
              admin: { description: 'Первое фото — главное. Перетаскивайте, чтобы поменять порядок.' },
            },
            { name: 'video', type: 'upload', relationTo: 'media', label: 'Видео (файл MP4)' },
            {
              name: 'videoUrl',
              type: 'text',
              label: 'Ссылка на видео YouTube',
              admin: { placeholder: 'https://youtu.be/...' },
            },
          ],
        },
        {
          label: 'Описание и характеристики',
          fields: [
            {
              name: 'bullets',
              type: 'array',
              label: 'Описание (пункты)',
              labels: { singular: 'Пункт', plural: 'Пункты' },
              fields: [{ name: 'text', type: 'text', label: 'Текст', required: true }],
            },
            {
              name: 'specs',
              type: 'array',
              label: 'Характеристики',
              labels: { singular: 'Характеристика', plural: 'Характеристики' },
              admin: { initCollapsed: true },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'group', type: 'text', label: 'Группа' },
                    { name: 'name', type: 'text', label: 'Параметр', required: true },
                    { name: 'value', type: 'textarea', label: 'Значение', required: true },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Delta.kg',
          description: 'Данные поставщика. Обновляются автоматически при импорте.',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'sku', type: 'text', label: 'Артикул Delta', index: true, unique: true },
                { name: 'deltaPrice', type: 'number', label: 'Цена на Delta, сом', admin: { readOnly: true } },
              ],
            },
            { name: 'deltaUrl', type: 'text', label: 'Страница на Delta.kg' },
            {
              type: 'row',
              fields: [
                {
                  name: 'lockPrice',
                  type: 'checkbox',
                  label: 'Не менять мою цену при импорте',
                },
                {
                  name: 'lockContent',
                  type: 'checkbox',
                  label: 'Не менять название, описание и фото при импорте',
                },
              ],
            },
            { name: 'syncedAt', type: 'date', label: 'Последний импорт', admin: { readOnly: true } },
            {
              name: 'missingAtDelta',
              type: 'checkbox',
              label: 'Пропал с Delta при последнем импорте',
              admin: { readOnly: true },
            },
          ],
        },
      ],
    },
    {
      name: 'featured',
      type: 'checkbox',
      label: 'Показывать на главной',
      admin: { position: 'sidebar' },
    },
    {
      name: 'hidden',
      type: 'checkbox',
      label: 'Скрыть с сайта',
      admin: { position: 'sidebar' },
    },
  ],
}
