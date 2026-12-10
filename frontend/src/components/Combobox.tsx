import { useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Command } from 'cmdk'
import { ChevronsUpDown } from 'lucide-react'

export interface Option {
  value: number
  label: string
  hint?: string
}

interface Props {
  id: string
  value: number | null
  options: Option[]
  onChange: (value: number | null) => void
  placeholder: string
  noneLabel: string
  footer?: React.ReactNode
  invalid?: boolean
}

/** A searchable select (§5.4), with a "none" choice so a link can be cleared. */
export function Combobox({ id, value, options, onChange, placeholder, noneLabel, footer, invalid }: Props) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.value === value)
  const pick = (v: number | null) => {
    onChange(v)
    setOpen(false)
  }
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          className="combo-trigger"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-invalid={invalid || undefined}
        >
          <span className={selected ? undefined : 'muted'}>{selected ? selected.label : placeholder}</span>
          <ChevronsUpDown size={14} aria-hidden />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content id={`${id}-options`} className="combo-pop" align="start" sideOffset={4}>
          <Command label={placeholder}>
            <Command.Input placeholder="Type to search" />
            <Command.List>
              <Command.Empty>No matches.</Command.Empty>
              <Command.Item value={`__none ${noneLabel}`} onSelect={() => pick(null)}>
                <span className="muted">{noneLabel}</span>
              </Command.Item>
              {options.map((o) => (
                <Command.Item
                  key={o.value}
                  value={`${o.label} ${o.hint ?? ''} #${o.value}`}
                  onSelect={() => pick(o.value)}
                >
                  {o.label}
                  {o.hint && <span className="muted small"> · {o.hint}</span>}
                </Command.Item>
              ))}
            </Command.List>
            {footer}
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
