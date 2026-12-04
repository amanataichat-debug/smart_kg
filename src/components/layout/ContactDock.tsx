'use client'
import clsx from 'clsx'
import { MessageCircle, Phone, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { WhatsAppIcon } from '../icons'
import { telHref } from '@/lib/format'
import { whatsappUrl } from '@/lib/whatsapp'

/** Floating contact button: WhatsApp, call, online chat. Hidden on product pages on mobile (they have their own bar). */
export function ContactDock({
  phone,
  whatsapp,
  chatLink,
  hasWidget,
}: {
  phone?: string | null
  whatsapp?: string | null
  chatLink?: string | null
  hasWidget: boolean
}) {
  const pathname = usePathname()
  // open state is tied to the page it was opened on, so navigating closes it
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const onProduct = pathname.startsWith('/catalog/')
  const onCart = pathname === '/cart'
  if (onCart) return null

  return (
    <div className={clsx('fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3', onProduct && 'max-md:hidden', hasWidget && 'bottom-24')}>
      <div
        className={clsx(
          'flex flex-col items-end gap-2 transition-[opacity,transform] duration-200',
          open ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0',
        )}
        aria-hidden={!open}
      >
        {chatLink && (
          <a href={chatLink} target="_blank" rel="noopener" tabIndex={open ? 0 : -1} className="btn btn-sm bg-panel shadow-lg">
            <MessageCircle className="size-[18px]" /> Онлайн-чат
          </a>
        )}
        {phone && (
          <a href={telHref(phone)} tabIndex={open ? 0 : -1} className="btn btn-sm bg-panel shadow-lg">
            <Phone className="size-[18px]" /> Позвонить
          </a>
        )}
        {whatsapp && (
          <a
            href={whatsappUrl(whatsapp, 'Здравствуйте! Хочу подобрать камеры.')}
            target="_blank"
            rel="noopener"
            tabIndex={open ? 0 : -1}
            className="btn btn-sm btn-wa shadow-lg"
          >
            <WhatsAppIcon className="size-[18px]" /> WhatsApp
          </a>
        )}
      </div>
      <button
        type="button"
        onClick={() => setOpenOn(open ? null : pathname)}
        aria-expanded={open}
        aria-label={open ? 'Скрыть контакты' : 'Связаться с нами'}
        className={clsx(
          'grid size-14 place-items-center rounded-full shadow-[0_10px_30px_-8px_rgba(13,27,42,.45)] transition-colors',
          open ? 'bg-lens text-housing' : 'bg-wa text-white',
        )}
      >
        {open ? <X className="size-6" /> : <WhatsAppIcon className="size-7" />}
      </button>
    </div>
  )
}
