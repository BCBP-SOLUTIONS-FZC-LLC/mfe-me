// A bounded list of short texts (AI templates and context snippets, G4): add, edit and remove rows, with a
// row counter and, when the service sets one, each row's length limit. It only edits the list; the rules
// (`planAiPreferences`) decide what may be saved, and a stored value above a limit is shown, not cut.
// Focus never falls to the page body: Add focuses the new row, Remove focuses the next row (or the previous,
// or Add when none is left), and the counter is a status line of its own, outside the legend.
import { useT } from '@bcbp-solutions-fzc-llc/frontend-sdk/react'
import { useEffect, useId, useRef } from 'react'
import { APP_ID } from '../../shared/constants/app'
import { btnDangerSm, btnOutline, input } from './styles'

export default function ListEditor({
  label,
  items,
  onChange,
  maxItems,
  maxLength,
  disabled = false,
  multiline = false,
}: {
  label: string
  items: readonly string[]
  onChange: (items: string[]) => void
  maxItems: number
  /** Only when the service sets a per-item length; none is invented (the counter and the over-limit mark appear with it). */
  maxLength?: number
  disabled?: boolean
  multiline?: boolean
}) {
  const t = useT(APP_ID)
  const id = useId()
  const addButton = useRef<HTMLButtonElement>(null)
  // The row to focus once the list has re-rendered: an index, or 'add' for the Add button.
  const focusNext = useRef<number | 'add' | undefined>(undefined)
  useEffect(() => {
    const target = focusNext.current
    focusNext.current = undefined
    if (target === 'add') addButton.current?.focus()
    else if (target !== undefined) document.getElementById(`${id}-${target}`)?.focus()
  })
  const set = (index: number, value: string) => onChange(items.map((item, i) => (i === index ? value : item)))
  const remove = (index: number) => {
    focusNext.current = items.length <= 1 ? 'add' : index < items.length - 1 ? index : index - 1
    onChange(items.filter((_, i) => i !== index))
  }
  const add = () => {
    focusNext.current = items.length
    onChange([...items, ''])
  }
  const atMax = items.length >= maxItems
  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <p role="status" className="text-xs text-aura-muted">
        {t('list.counter', { count: items.length, max: maxItems })}
      </p>
      {items.map((item, index) => {
        const rowId = `${id}-${index}`
        const rowLabel = t('list.item', { label, number: index + 1 })
        const over = maxLength !== undefined && item.length > maxLength
        const describedBy = maxLength !== undefined ? `${rowId}-count` : undefined
        return (
          <div key={rowId} className="flex items-start gap-2">
            {multiline ? (
              <textarea id={rowId} aria-label={rowLabel} aria-invalid={over || undefined} aria-describedby={describedBy} className={input} rows={3} value={item} onChange={(e) => set(index, e.target.value)} />
            ) : (
              <input id={rowId} aria-label={rowLabel} aria-invalid={over || undefined} aria-describedby={describedBy} className={input} value={item} onChange={(e) => set(index, e.target.value)} />
            )}
            {maxLength !== undefined && (
              <span id={`${rowId}-count`} className={`w-16 shrink-0 pt-2 text-end text-xs ${over ? 'text-status-error' : 'text-aura-muted'}`}>
                {item.length}/{maxLength}
                {over && <span className="sr-only"> {t('list.overLimit')}</span>}
              </span>
            )}
            <button type="button" className={btnDangerSm} aria-label={t('list.removeItem', { item: rowLabel })} onClick={() => remove(index)}>
              {t('list.remove')}
            </button>
          </div>
        )
      })}
      <div className="flex flex-wrap items-center gap-2">
        <button ref={addButton} type="button" className={btnOutline} aria-disabled={atMax || undefined} onClick={() => !atMax && add()}>
          {t('list.add')}
        </button>
        {atMax && <span className="text-xs text-aura-muted">{t('list.atMax', { max: maxItems })}</span>}
      </div>
    </fieldset>
  )
}
