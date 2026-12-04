export const formatPrice = (n?: number | null) =>
  n == null ? '' : `${new Intl.NumberFormat('ru-RU').format(n).replace(/ /g, ' ')} сом`

export const plural = (n: number, forms: [string, string, string]) => {
  const n10 = n % 10
  const n100 = n % 100
  if (n10 === 1 && n100 !== 11) return forms[0]
  if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return forms[1]
  return forms[2]
}

export const cameraWord = (n: number) => `${n} ${plural(n, ['камера', 'камеры', 'камер'])}`

/** "+996 700 000 000" → "tel:+996700000000" */
export const telHref = (phone?: string | null) => `tel:${(phone ?? '').replace(/[^\d+]/g, '')}`
