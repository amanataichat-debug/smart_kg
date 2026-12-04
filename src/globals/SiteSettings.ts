import type { GlobalConfig } from 'payload'
import { anyone, loggedIn } from '../access'
import { revalidateSite } from '../lib/revalidate'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Настройки сайта',
  admin: { group: 'Настройки' },
  access: { read: anyone, update: loggedIn },
  hooks: { afterChange: [({ req }) => revalidateSite(req.context)] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Контакты',
          fields: [
            { name: 'siteName', type: 'text', label: 'Название', defaultValue: 'Smart KG' },
            {
              type: 'row',
              fields: [
                { name: 'phone', type: 'text', label: 'Телефон', defaultValue: '+996 700 000 000' },
                {
                  name: 'whatsapp',
                  type: 'text',
                  label: 'Номер WhatsApp для заказов',
                  defaultValue: '996700000000',
                  admin: { description: 'Только цифры с кодом страны, без + и пробелов: 996700123456' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'email', type: 'email', label: 'Email' },
                { name: 'telegram', type: 'text', label: 'Telegram (ссылка)' },
                { name: 'instagram', type: 'text', label: 'Instagram (ссылка)' },
              ],
            },
            { name: 'address', type: 'text', label: 'Адрес', defaultValue: 'г. Бишкек' },
            { name: 'addressNote', type: 'text', label: 'Как найти', admin: { placeholder: 'Вход со двора, 2 этаж' } },
            {
              name: 'hours',
              type: 'array',
              label: 'Часы работы',
              defaultValue: [
                { days: 'Пн–Пт', time: '09:00–19:00' },
                { days: 'Сб', time: '10:00–17:00' },
                { days: 'Вс', time: 'выходной' },
              ],
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'days', type: 'text', label: 'Дни' },
                    { name: 'time', type: 'text', label: 'Время' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Карта',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'lat', type: 'number', label: 'Широта', defaultValue: 42.8746 },
                { name: 'lng', type: 'number', label: 'Долгота', defaultValue: 74.5698 },
              ],
            },
            { name: 'link2gis', type: 'text', label: 'Ссылка на 2ГИС' },
            { name: 'linkGoogle', type: 'text', label: 'Ссылка на Google Maps' },
            { name: 'linkYandex', type: 'text', label: 'Ссылка на Яндекс Карты' },
          ],
        },
        {
          label: 'Главная',
          fields: [
            {
              name: 'heroTitle',
              type: 'text',
              label: 'Заголовок',
              defaultValue: 'Камеры видеонаблюдения в Бишкеке',
            },
            {
              name: 'heroText',
              type: 'textarea',
              label: 'Текст под заголовком',
              defaultValue:
                'Hikvision, Dahua, Imou и TP-Link с официальной гарантией. Подберём камеры под ваш объект, привезём и установим.',
            },
            { name: 'heroVideo', type: 'upload', relationTo: 'media', label: 'Видео на фоне (необязательно)' },
            {
              name: 'stats',
              type: 'array',
              label: 'Цифры',
              maxRows: 4,
              defaultValue: [
                { value: '3 года', label: 'гарантии на Dahua' },
                { value: '1 день', label: 'монтаж частного дома' },
                { value: '24/7', label: 'запись и просмотр с телефона' },
              ],
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'value', type: 'text', label: 'Число' },
                    { name: 'label', type: 'text', label: 'Подпись' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Цены и импорт',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'markupPercent',
                  type: 'number',
                  label: 'Наценка к цене Delta, %',
                  defaultValue: 0,
                  admin: { description: '0 — цены как на Delta.kg' },
                },
                {
                  name: 'roundTo',
                  type: 'number',
                  label: 'Округлять до, сом',
                  defaultValue: 10,
                },
              ],
            },
            {
              name: 'hideOutOfStock',
              type: 'checkbox',
              label: 'Скрывать товары, которых нет в наличии',
              defaultValue: false,
            },
            {
              name: 'deltaSync',
              type: 'ui',
              admin: { components: { Field: '/components/admin/DeltaSyncButton#DeltaSyncButton' } },
            },
            // shown in a readable form by DeltaSyncButton
            { name: 'lastSync', type: 'json', label: 'Результат последнего импорта', admin: { hidden: true } },
          ],
        },
        {
          label: 'Чат и виджеты',
          fields: [
            {
              name: 'chatWidgetCode',
              type: 'textarea',
              label: 'Код виджета онлайн-чата / голосового ассистента (Voxy)',
              admin: {
                rows: 8,
                description:
                  'Вставьте код <script>, который выдаёт ваша система чата. Он появится на всех страницах сайта.',
              },
            },
            {
              name: 'chatLink',
              type: 'text',
              label: 'Ссылка на онлайн-чат',
              admin: { description: 'Если у чата есть отдельная страница — кнопка «Чат» откроет её.' },
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            {
              name: 'seoTitle',
              type: 'text',
              label: 'Заголовок для Google',
              defaultValue: 'Smart KG — камеры видеонаблюдения в Бишкеке с установкой',
            },
            {
              name: 'seoDescription',
              type: 'textarea',
              label: 'Описание для Google',
              defaultValue:
                'IP и Wi-Fi камеры Hikvision, Dahua, Imou, TP-Link. Цены, наличие, монтаж под ключ в Бишкеке и по Кыргызстану. Заказ в WhatsApp.',
            },
          ],
        },
      ],
    },
  ],
}
