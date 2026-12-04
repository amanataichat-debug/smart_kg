import type { DeltaSpec } from './parse'

export type CameraType = 'ip' | 'wifi' | 'analog'
export type FormFactor = 'bullet' | 'dome' | 'turret' | 'ptz' | 'cube' | 'fisheye' | 'bulb' | 'other'
export type Feature =
  | 'poe'
  | 'mic'
  | 'wifi'
  | 'color-night'
  | 'outdoor'
  | 'ai'
  | 'sd'
  | 'speaker'
  | 'solar'
  | '4g'

export const BRANDS: { name: string; slug: string; match: RegExp }[] = [
  { name: 'HiLook', slug: 'hilook', match: /hilook/i },
  { name: 'HiWatch', slug: 'hiwatch', match: /hiwatch/i },
  { name: 'Hikvision', slug: 'hikvision', match: /hikvision|ds-2cd|ds-2ce|ds-2de/i },
  { name: 'Imou', slug: 'imou', match: /imou/i },
  { name: 'Ezviz', slug: 'ezviz', match: /ezviz/i },
  { name: 'TP-Link', slug: 'tp-link', match: /tp-?link|tapo|vigi/i },
  { name: 'Ajax', slug: 'ajax', match: /\bajax\b/i },
  // after Imou (Imou is a Dahua brand, but we keep it separate)
  { name: 'Dahua', slug: 'dahua', match: /dahua|\bdh-|\bdhi-/i },
]

export function detectBrand(title: string) {
  return BRANDS.find((b) => b.match.test(title)) ?? null
}

export function detectCameraType(title: string, fallback: CameraType): CameraType {
  if (/wi-?fi|беспровод/i.test(title)) return 'wifi'
  if (/\bip\b|ip-?камера|ipc/i.test(title)) return 'ip'
  if (/turbo ?hd|hdcvi|hd-?tvi|ahd|аналог/i.test(title)) return 'analog'
  return fallback
}

export function detectFormFactor(title: string): FormFactor {
  const t = title.toLowerCase()
  if (/лампоч|bulb/.test(t)) return 'bulb'
  if (/поворот|ptz|speed ?dome/.test(t)) return 'ptz'
  if (/fisheye|рыбий|панорамн/.test(t)) return 'fisheye'
  if (/турел|eyeball|turret/.test(t)) return 'turret'
  if (/купол|dome/.test(t)) return 'dome'
  if (/буллет|цилиндр|bullet/.test(t)) return 'bullet'
  if (/кубич|внутрен|настольн|cube/.test(t)) return 'cube'
  return 'other'
}

export function detectMegapixels(title: string, specs: DeltaSpec[] = []): number | null {
  const m = title.match(/(\d+(?:[.,]\d)?)\s*(?:MP|Мп|МП|mp)\b/i)
  if (m) return Number(m[1].replace(',', '.'))
  const spec = specs.find((s) => /разрешение|тип устройства/i.test(s.name))
  const m2 = spec?.value.match(/(\d+(?:[.,]\d)?)\s*(?:MP|Мп|МП)/i)
  if (m2) return Number(m2[1].replace(',', '.'))
  const m3 = title.match(/(\d{3,4})\s*[×xх]\s*(\d{3,4})/)
  if (m3) return Math.round((Number(m3[1]) * Number(m3[2])) / 100_000) / 10
  return null
}

export function detectLens(title: string): string | null {
  const m = title.match(/(\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?)\s*mm/i)
  return m ? `${m[1].replace(',', '.').replace(/\s/g, '')} мм` : null
}

export function detectFeatures(title: string, specs: DeltaSpec[] = [], bullets: string[] = []): Feature[] {
  const text = [title, ...bullets, ...specs.map((s) => `${s.name} ${s.value}`)].join(' ')
  const f = new Set<Feature>()
  if (/\bpoe\b/i.test(text)) f.add('poe')
  if (/\bmic\b|микрофон|аудио/i.test(text)) f.add('mic')
  if (/wi-?fi/i.test(text)) f.add('wifi')
  if (/colorvu|wizcolor|full ?colou?r|smart dual light|smart hybrid light|тепл(ая|ой) подсветк|цветн/i.test(text))
    f.add('color-night')
  if (/ip6[67]|уличн/i.test(text)) f.add('outdoor')
  if (/acusense|smd|wizsense|человек|транспорт|human|vehicle|ai\b/i.test(text)) f.add('ai')
  if (/micro ?sd|sd-?карт|карт[аы] памяти/i.test(text)) f.add('sd')
  if (/speaker|динамик/i.test(text)) f.add('speaker')
  if (/солнечн|solar/i.test(text)) f.add('solar')
  if (/\b4g\b|lte/i.test(text)) f.add('4g')
  return [...f]
}

export const CAMERA_TYPE_LABELS: Record<CameraType, string> = {
  ip: 'IP-камера',
  wifi: 'Wi-Fi камера',
  analog: 'Аналоговая (TurboHD / HDCVI)',
}

export const FORM_FACTOR_LABELS: Record<FormFactor, string> = {
  bullet: 'Цилиндрическая',
  dome: 'Купольная',
  turret: 'Турельная',
  ptz: 'Поворотная PTZ',
  cube: 'Внутренняя / кубическая',
  fisheye: 'Панорамная',
  bulb: 'Камера-лампочка',
  other: 'Другая',
}

export const FEATURE_LABELS: Record<Feature, string> = {
  poe: 'PoE-питание',
  mic: 'Микрофон',
  wifi: 'Wi-Fi',
  'color-night': 'Цветная ночью',
  outdoor: 'Уличная IP66/67',
  ai: 'Распознаёт людей и авто',
  sd: 'Слот microSD',
  speaker: 'Динамик',
  solar: 'Солнечная панель',
  '4g': '4G',
}
