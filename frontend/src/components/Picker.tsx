import * as Popover from '@radix-ui/react-popover'
import { Command } from 'cmdk'
import { Check, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useT } from '../i18n/useT'
import './Picker.css'

export type PickerOption = { id: number; label: string; hint?: string; group?: string }

type Props = {
  id?: string
  options: PickerOption[]
  value: number | null
  onChange: (id: number | null) => void
  placeholder: string
  /** Label of the choice that clears an optional field, such as "No organization". */
  noneLabel?: string
  invalid?: boolean
}

const NONE = 'none'

/**
 * A select you can type into. Each option's value is its record id and its name is the
 * search keyword, so two records with the same name stay apart. The list renders inside
 * the surrounding dialog, not in a portal, so it scrolls.
 */
export function Picker({ id, options, value, onChange, placeholder, noneLabel, invalid }: Props) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.id === value)
  const groups = [...new Set(options.map((o) => o.group ?? ''))]

  const choose = (next: number | null) => {
    onChange(next)
    setOpen(false)
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger id={id} type="button" className="input picker-trigger" aria-invalid={invalid || undefined}>
        <span className={selected ? '' : 'muted'}>{selected ? selected.label : placeholder}</span>
        <ChevronDown size={16} aria-hidden />
      </Popover.Trigger>
      <Popover.Content className="picker" align="start" sideOffset={4}>
        <Command
          filter={(_value, search, keywords) =>
            keywords?.join(' ').toLowerCase().includes(search.toLowerCase()) ? 1 : 0
          }
        >
          <Command.Input className="picker-search" placeholder={t('picker.search')} />
          <Command.List className="picker-list">
            <Command.Empty className="picker-empty">{t('common.noMatches')}</Command.Empty>
            {noneLabel && (
              <Command.Item value={NONE} keywords={[noneLabel]} onSelect={() => choose(null)} className="picker-item">
                <span className="muted">{noneLabel}</span>
                {value === null && <Check size={14} />}
              </Command.Item>
            )}
            {groups.map((group) => (
              <Command.Group key={group} heading={group || undefined} className="picker-group">
                {options
                  .filter((o) => (o.group ?? '') === group)
                  .map((o) => (
                    <Command.Item
                      key={o.id}
                      value={String(o.id)}
                      keywords={[o.label, o.hint ?? '']}
                      onSelect={() => choose(o.id)}
                      className="picker-item"
                    >
                      <span>
                        {o.label}
                        {o.hint && <span className="muted picker-hint">{o.hint}</span>}
                      </span>
                      {o.id === value && <Check size={14} />}
                    </Command.Item>
                  ))}
              </Command.Group>
            ))}
          </Command.List>
        </Command>
      </Popover.Content>
    </Popover.Root>
  )
}
