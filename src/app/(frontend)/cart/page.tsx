import type { Metadata } from 'next'
import { CartView } from '@/components/cart/CartView'
import { getSettings } from '@/lib/data'

export const metadata: Metadata = { title: 'Корзина', robots: { index: false } }

export default async function CartPage() {
  const s = await getSettings()
  return (
    <div className="container-x pb-24 pt-8 md:pt-12">
      <h1 className="display text-[clamp(30px,8.4vw,40px)] font-[660] md:text-[64px]">Корзина</h1>
      <CartView whatsapp={s.whatsapp} siteName={s.siteName ?? undefined} baseUrl={process.env.NEXT_PUBLIC_SERVER_URL || ''} />
    </div>
  )
}
