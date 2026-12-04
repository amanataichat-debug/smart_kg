import type { Metadata } from 'next'
import { ContactBlock } from '@/components/home/ContactBlock'
import { getSettings } from '@/lib/data'

export const metadata: Metadata = { title: 'Контакты и адрес', description: 'Адрес магазина камер видеонаблюдения Smart KG в Бишкеке, телефон, WhatsApp и часы работы.' }
export const revalidate = 300

export default async function ContactsPage() {
  const s = await getSettings()
  return (
    <div className="pt-4">
      <ContactBlock s={s} heading="Контакты" asPageTitle />
    </div>
  )
}
