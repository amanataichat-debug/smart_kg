import type { CollectionConfig } from 'payload'
import { loggedIn } from '../access'

export const Leads: CollectionConfig = {
  slug: 'leads',
  labels: { singular: 'Заявка', plural: 'Заявки' },
  admin: {
    useAsTitle: 'summary',
    group: 'Продажи',
    defaultColumns: ['summary', 'phone', 'total', 'status', 'createdAt'],
    description: 'Заказы, отправленные с сайта в WhatsApp, и заявки на звонок.',
  },
  defaultSort: '-createdAt',
  access: {
    read: loggedIn,
    update: loggedIn,
    delete: loggedIn,
    // Created only through the /api/order endpoint (validated server-side)
    create: loggedIn,
  },
  fields: [
    { name: 'summary', type: 'text', label: 'Заявка', admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      label: 'Статус',
      defaultValue: 'new',
      options: [
        { label: 'Новая', value: 'new' },
        { label: 'В работе', value: 'in-progress' },
        { label: 'Выполнена', value: 'done' },
        { label: 'Отменена', value: 'cancelled' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'channel',
      type: 'select',
      label: 'Откуда',
      options: [
        { label: 'WhatsApp', value: 'whatsapp' },
        { label: 'Обратный звонок', value: 'callback' },
        { label: 'Онлайн-чат', value: 'chat' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'name', type: 'text', label: 'Имя' },
    { name: 'phone', type: 'text', label: 'Телефон' },
    { name: 'comment', type: 'textarea', label: 'Комментарий' },
    {
      name: 'items',
      type: 'array',
      label: 'Товары',
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products', label: 'Товар' },
        { name: 'title', type: 'text', label: 'Название' },
        { name: 'sku', type: 'text', label: 'Артикул' },
        { name: 'qty', type: 'number', label: 'Кол-во' },
        { name: 'price', type: 'number', label: 'Цена, сом' },
      ],
    },
    { name: 'total', type: 'number', label: 'Сумма, сом' },
    { name: 'page', type: 'text', label: 'Страница', admin: { readOnly: true } },
  ],
}
