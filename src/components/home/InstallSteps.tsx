import { WhatsAppIcon } from '../icons'
import { whatsappUrl } from '@/lib/whatsapp'

const STEPS = [
  { title: 'Заявка', text: 'Пишете в WhatsApp или звоните. Уточняем, что нужно охранять и какой бюджет.' },
  { title: 'Выезд и смета', text: 'Инженер приезжает на объект, показывает точки установки и считает стоимость.' },
  { title: 'Монтаж', text: 'Прокладываем кабель, ставим камеры и регистратор. Частный дом — обычно за один день.' },
  { title: 'Просмотр с телефона', text: 'Подключаем приложение и показываем, как смотреть камеры и архив из любой точки.' },
]

export function InstallSteps({
  whatsapp,
  compact = false,
  title = 'Монтаж под ключ',
}: {
  whatsapp?: string | null
  compact?: boolean
  title?: string
}) {
  return (
    <section className="bg-night py-20 text-mist md:py-28" aria-labelledby="install-title">
      <div className="container-x">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
          <h2 id="install-title" className="display text-[36px] font-[640] text-white md:text-[56px]">
            {title}
          </h2>
          <p className="max-w-[46ch] text-[17px] text-mist/70 lg:justify-self-end">
            Ставим камеры, которые продаём: в Бишкеке, Чуйской области и по всему Кыргызстану. Гарантия на работу —
            1 год.
          </p>
        </div>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-[var(--radius-photo)] bg-white/10 md:mt-16 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="bg-night p-6 md:p-8">
              <span className="osd text-[13px] text-rec">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="display mt-6 text-[24px] font-[620] text-white">{s.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-mist/70">{s.text}</p>
            </li>
          ))}
        </ol>
        {!compact && whatsapp && (
          <a
            href={whatsappUrl(whatsapp, 'Здравствуйте! Хочу заказать монтаж видеонаблюдения.')}
            target="_blank"
            rel="noopener"
            className="btn btn-wa mt-10"
          >
            <WhatsAppIcon /> Рассчитать монтаж в WhatsApp
          </a>
        )}
      </div>
    </section>
  )
}
