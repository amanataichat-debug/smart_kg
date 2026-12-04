'use client'
import clsx from 'clsx'
import { Menu, Phone, ShoppingBag, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCart } from '../cart/CartProvider'
import { LogoMark, WhatsAppIcon } from '../icons'
import { telHref } from '@/lib/format'
import { whatsappUrl } from '@/lib/whatsapp'

const NAV = [
  { href: '/catalog', label: 'Каталог' },
  { href: '/catalog?type=wifi', label: 'Wi-Fi камеры' },
  { href: '/montazh', label: 'Монтаж' },
  { href: '/contacts', label: 'Контакты' },
]

const MENU_ID = 'mobile-menu'
const supportsPopover = () => typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype

/** Closes the mobile menu (native popover, or the class fallback for older browsers). */
function closeMenu() {
  const el = document.getElementById(MENU_ID)
  if (!el) return
  if (supportsPopover()) {
    if (el.matches(':popover-open')) el.hidePopover()
  } else el.classList.remove('is-open')
}

export function Header({ phone, whatsapp, siteName }: { phone?: string | null; whatsapp?: string | null; siteName: string }) {
  const { count, ready } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  // a page change always closes the menu
  useEffect(() => closeMenu(), [pathname])

  return (
    <header
      className={clsx(
        'site-header sticky top-0 z-40 transition-[background-color,box-shadow,color] duration-300',
        scrolled ? 'is-scrolled bg-housing/95 shadow-[0_1px_0_var(--color-line)] md:bg-housing/85 md:backdrop-blur-xl' : 'bg-transparent',
      )}
    >
      <div className="container-x flex h-16 items-center gap-6 md:h-[72px]">
        <Link href="/" className="flex items-center gap-2.5" aria-label={`${siteName}: на главную`}>
          <LogoMark className="size-8" />
          <span className="display text-[21px] font-[640]">{siteName}</span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Основное меню">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                'rounded-full px-4 py-2 text-[15px] transition-colors hover:bg-panel hover:text-lens',
                pathname === n.href.split('?')[0] && !n.href.includes('?') && 'bg-panel font-[560] text-lens',
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {phone && (
            <a href={telHref(phone)} className="hidden items-center gap-2 px-3 text-[15px] font-[560] xl:flex">
              <Phone className="size-4" aria-hidden />
              {phone}
            </a>
          )}
          {whatsapp && (
            <a
              href={whatsappUrl(whatsapp, 'Здравствуйте! Хочу проконсультироваться по камерам.')}
              target="_blank"
              rel="noopener"
              className="btn btn-wa btn-sm hidden md:inline-flex"
            >
              <WhatsAppIcon className="size-[18px]" />
              Написать
            </a>
          )}
          <Link
            href="/cart"
            className="relative grid size-11 place-items-center rounded-full bg-panel text-lens transition-[background-color,color,transform] duration-150 hover:bg-lens hover:text-housing active:scale-90"
            aria-label={`Корзина${count ? `, товаров: ${count}` : ''}`}
          >
            <ShoppingBag className="size-5" aria-hidden />
            {ready && count > 0 && (
              <span
                key={count}
                className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-rec px-1 text-[11px] font-[640] leading-5 text-white motion-safe:animate-[pop_.35s_var(--ease-out-quart)]"
              >
                {count}
              </span>
            )}
          </Link>
          {/* native popover: opens on the first tap, even before the page scripts have loaded */}
          <button
            type="button"
            popoverTarget={MENU_ID}
            onClick={(e) => {
              if (supportsPopover()) return
              e.preventDefault()
              document.getElementById(MENU_ID)?.classList.toggle('is-open')
            }}
            className="menu-toggle grid size-11 place-items-center rounded-full bg-panel text-lens transition-transform duration-150 active:scale-90 lg:hidden"
            aria-controls={MENU_ID}
            aria-label="Меню"
          >
            <Menu className="menu-icon-open size-5" aria-hidden />
            <X className="menu-icon-close size-5" aria-hidden />
          </button>
        </div>
      </div>

      <div id={MENU_ID} popover="auto" data-lenis-prevent className="mobile-menu lg:hidden">
        <nav className="container-x flex flex-col pb-10 pt-2" aria-label="Мобильное меню">
          {NAV.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={closeMenu}
              className="mobile-menu-link display border-b border-line py-5 text-[30px] font-[600] active:text-steel"
              style={{ '--i': i } as React.CSSProperties}
            >
              {n.label}
            </Link>
          ))}
          <div className="mobile-menu-link mt-8 flex flex-col gap-3" style={{ '--i': NAV.length } as React.CSSProperties}>
            {whatsapp && (
              <a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener" className="btn btn-wa">
                <WhatsAppIcon /> Написать в WhatsApp
              </a>
            )}
            {phone && (
              <a href={telHref(phone)} className="btn btn-ghost">
                <Phone className="size-5" /> {phone}
              </a>
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}
