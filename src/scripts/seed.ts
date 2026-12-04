import type { Payload } from 'payload'

const CATEGORIES = [
  {
    title: 'IP-камеры',
    slug: 'ip-kamery',
    tagline: 'Чёткая картинка до 8 Мп, питание по одному кабелю PoE',
    order: 1,
    deltaType: 'ip' as const,
    deltaUrl: 'https://www.delta.kg/videonablyudenie/videonablyudenie/ip-videokamery/',
  },
  {
    title: 'Wi-Fi камеры',
    slug: 'wifi-kamery',
    tagline: 'Без проводов: для квартиры, офиса и дачи',
    order: 2,
    deltaType: 'wifi' as const,
    deltaUrl: 'https://www.delta.kg/videonablyudenie/videonablyudenie/ip-videokamery/wi-fi-kamery-ru-2/',
  },
  {
    title: 'Аналоговые камеры',
    slug: 'analogovye-kamery',
    tagline: 'TurboHD и HDCVI: недорогая замена старых камер',
    order: 3,
    deltaType: 'analog' as const,
    deltaUrl: 'https://www.delta.kg/videonablyudenie/videonablyudenie/analogovye-videokamery/',
  },
]

/** Creates the default categories and an admin user (dev only) when the database is empty. */
export async function ensureSeed(payload: Payload) {
  for (const c of CATEGORIES) {
    const found = await payload.find({ collection: 'categories', where: { slug: { equals: c.slug } }, limit: 1 })
    if (!found.docs.length) {
      await payload.create({ collection: 'categories', data: c, context: { skipRevalidate: true } })
      payload.logger.info(`Категория создана: ${c.title}`)
    }
  }
  const users = await payload.count({ collection: 'users' })
  if (!users.totalDocs && process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    await payload.create({
      collection: 'users',
      data: { email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD, name: 'Админ' },
    })
    payload.logger.info(`Администратор создан: ${process.env.SEED_ADMIN_EMAIL}`)
  }
}
