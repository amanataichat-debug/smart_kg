import Link from 'next/link'
import type { SiteSetting } from '@/payload-types'
import { LogoMark, WhatsAppIcon } from '../icons'
import { telHref } from '@/lib/format'
import { whatsappUrl } from '@/lib/whatsapp'

export function Footer({ s }: { s: SiteSetting }) {
  const year = new Date().getFullYear()
  return (
    <footer className="bg-night text-mist">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:py-20">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-9" />
            <span className="display text-2xl font-[640]">{s.siteName}</span>
          </div>
          <p className="mt-5 text-[15px] text-mist/70">
            Камеры видеонаблюдения с гарантией и установкой в Бишкеке и по Кыргызстану. Цены обновляются каждый день.
          </p>
          {s.whatsapp && (
            <a href={whatsappUrl(s.whatsapp)} target="_blank" rel="noopener" className="btn btn-wa mt-7">
              <WhatsAppIcon /> Написать в WhatsApp
            </a>
          )}
        </div>
        <div>
          <h2 className="text-[15px] font-[560] text-mist/60">Каталог</h2>
          <ul className="mt-4 space-y-2.5 text-[15px]">
            <li><Link className="hover:text-white" href="/catalog?type=ip">IP-камеры</Link></li>
            <li><Link className="hover:text-white" href="/catalog?type=wifi">Wi-Fi камеры</Link></li>
            <li><Link className="hover:text-white" href="/catalog?type=analog">Аналоговые камеры</Link></li>
            <li><Link className="hover:text-white" href="/catalog?form=ptz">Поворотные PTZ</Link></li>
            <li><Link className="hover:text-white" href="/montazh">Монтаж под ключ</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-[15px] font-[560] text-mist/60">Контакты</h2>
          <ul className="mt-4 space-y-2.5 text-[15px]">
            {s.phone && <li><a className="hover:text-white" href={telHref(s.phone)}>{s.phone}</a></li>}
            {s.email && <li><a className="hover:text-white" href={`mailto:${s.email}`}>{s.email}</a></li>}
            {s.address && <li>{s.address}</li>}
            {s.hours?.map((h) => (
              <li key={h.id ?? h.days} className="text-mist/70">
                {h.days}: {h.time}
              </li>
            ))}
            <li className="flex gap-4 pt-1">
              {s.instagram && <a className="underline-offset-4 hover:underline" href={s.instagram} target="_blank" rel="noopener">Instagram</a>}
              {s.telegram && <a className="underline-offset-4 hover:underline" href={s.telegram} target="_blank" rel="noopener">Telegram</a>}
            </li>
          </ul>
        </div>
      </div>
      <div className="container-x flex flex-col gap-2 border-t border-white/10 py-6 text-[13px] text-mist/50 md:flex-row md:justify-between">
        <span>© {year} {s.siteName}</span>
        <span>Цены указаны в сомах и могут измениться. Уточняйте наличие перед заказом.</span>
      </div>
    </footer>
  )
}
