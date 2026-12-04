'use client'
import { Button, useFormFields } from '@payloadcms/ui'
import { useState } from 'react'

type Result = {
  startedAt?: string
  finishedAt?: string
  listed: number
  created: number
  updated: number
  priceChanged: number
  missing: number
  detailsPending: number
  skippedNoPrice?: number
  errors: string[]
}

const when = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bishkek' })
    : ''

function Summary({ r }: { r: Result }) {
  return (
    <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.7 }}>
      <li>Камер на Delta.kg с ценой: {r.listed}</li>
      <li>Добавлено новых: {r.created}</li>
      <li>Цена изменилась: {r.priceChanged}</li>
      <li>Пропали с Delta.kg (помечены «нет в наличии»): {r.missing}</li>
      {r.detailsPending > 0 && <li>Ещё {r.detailsPending} новых камер загрузятся при следующем запуске</li>}
      {r.errors?.length > 0 && (
        <li style={{ color: 'var(--theme-error-500)' }}>
          Ошибок: {r.errors.length}. Первая: {r.errors[0]}
        </li>
      )}
    </ul>
  )
}

export function DeltaSyncButton() {
  const last = useFormFields(([fields]) => fields.lastSync?.value) as Result | null | undefined
  const [state, setState] = useState<'idle' | 'running' | 'done' | 'error'>('idle')
  const [result, setResult] = useState<Result | null>(null)
  const [message, setMessage] = useState('')

  const run = async () => {
    setState('running')
    setMessage('')
    try {
      const res = await fetch('/api/delta-sync', { method: 'POST', credentials: 'include' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || `Ошибка ${res.status}`)
      setResult(json)
      setState('done')
    } catch (e) {
      setMessage((e as Error).message)
      setState('error')
    }
  }

  const shown = result ?? (last && typeof last === 'object' && 'listed' in last ? last : null)

  return (
    <div style={{ margin: '24px 0', padding: 20, border: '1px solid var(--theme-elevation-150)', borderRadius: 8 }}>
      <h4 style={{ margin: '0 0 6px' }}>Импорт с Delta.kg</h4>
      <p style={{ margin: '0 0 14px', color: 'var(--theme-elevation-600)' }}>
        Обновляет цены и наличие у всех камер и добавляет новые (до 25 за раз). Импорт также запускается автоматически
        каждую ночь.
      </p>
      <Button onClick={run} disabled={state === 'running'} buttonStyle="primary">
        {state === 'running' ? 'Импорт идёт, это 1–5 минут…' : 'Обновить цены сейчас'}
      </Button>
      {state === 'error' && <p style={{ marginTop: 12, color: 'var(--theme-error-500)' }}>{message}</p>}
      {shown && (
        <div style={{ marginTop: 16 }}>
          <strong>
            {state === 'done' ? 'Готово.' : 'Последний импорт'}
            {shown.finishedAt ? ` ${when(shown.finishedAt)}` : ''}
          </strong>
          <Summary r={shown} />
        </div>
      )}
    </div>
  )
}
