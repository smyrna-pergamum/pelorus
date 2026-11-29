import { useState, type FormEvent } from 'react'
import { SEVERITIES, type Severity } from '../../api/types'
import { useI18n } from '../../i18n'

interface Props {
  readonly busy: boolean
  readonly onCreate: (input: { title: string; description?: string; severity: Severity }) => void
}

export function CreateCaseForm({ busy, onCreate }: Props) {
  const { t } = useI18n()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [severity, setSeverity] = useState<Severity>('medium')

  function submit(e: FormEvent) {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    const desc = description.trim()
    onCreate(desc ? { title: trimmed, description: desc, severity } : { title: trimmed, severity })
    setTitle('')
    setDescription('')
  }

  return (
    <form className="card create-case" onSubmit={submit}>
      <h2>{t('newCase')}</h2>
      <label>
        {t('title')}
        <input value={title} maxLength={300} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label>
        {t('description')}
        <textarea value={description} maxLength={20000} rows={3} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label>
        {t('severity')}
        <select value={severity} onChange={(e) => setSeverity(e.target.value as Severity)}>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={busy}>
        {t('create')}
      </button>
    </form>
  )
}
