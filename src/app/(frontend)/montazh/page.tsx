import type { Metadata } from 'next'
import Link from 'next/link'
import { WhatsAppIcon } from '@/components/icons'
import { InstallSteps } from '@/components/home/InstallSteps'
import { LensPlanner } from '@/components/home/LensPlanner'
import { lensGroup } from '@/lib/catalog'
import { getCatalogItems, getSettings } from '@/lib/data'
import { whatsappUrl } from '@/lib/whatsapp'

export const metadata: Metadata = {
  title: 'Монтаж видеонаблюдения под ключ',
  description: 'Установка камер видеонаблюдения в Бишкеке и по Кыргызстану: выезд инженера, смета, монтаж и настройка просмотра с телефона.',
}
export const revalidate = 300

const INCLUDED = [
  'Выезд инженера и подбор точек установки',
  'Прокладка кабеля в гофре или кабель-канале',
  'Установка камер, регистратора и жёсткого диска',
  'Настройка записи, детекции движения и уведомлений',
  'Подключение просмотра на ваш телефон',
  'Гарантия на работу — 1 год',
]

export default async function MontazhPage() {
  const [s, items] = await Promise.all([getSettings(), getCatalogItems()])
  const lensCounts: Record<string, number> = {}
  for (const p of items) {
    const g = lensGroup(p.lens)
    if (g) lensCounts[g] = (lensCounts[g] ?? 0) + 1
  }
  return (
    <>
      <section className="container-x pb-20 pt-8 md:pb-28 md:pt-12">
        <h1 className="display max-w-[14ch] text-[clamp(30px,8.4vw,40px)] font-[660] md:text-[72px]">Монтаж видеонаблюдения под ключ</h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="max-w-[46ch] text-[19px] leading-relaxed text-steel">
              Подберём камеры под ваш объект, привезём оборудование и установим. После монтажа вы смотрите камеры с телефона,
              а мы остаёмся на связи, если понадобится помощь.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {s.whatsapp && (
                <a href={whatsappUrl(s.whatsapp, 'Здравствуйте! Хочу рассчитать монтаж видеонаблюдения.')} target="_blank" rel="noopener" className="btn btn-wa">
                  <WhatsAppIcon /> Рассчитать стоимость
                </a>
              )}
              <Link href="/catalog" className="btn btn-ghost">Выбрать камеры</Link>
            </div>
          </div>
          <ul className="space-y-3 text-[17px]">
            {INCLUDED.map((x) => (
              <li key={x} className="flex gap-3 border-b border-line pb-3">
                <span className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-rec" aria-hidden />
                {x}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <InstallSteps whatsapp={s.whatsapp} compact title="Как проходит монтаж" />
      <LensPlanner counts={lensCounts} />
    </>
  )
}
