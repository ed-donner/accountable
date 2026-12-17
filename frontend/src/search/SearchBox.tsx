import * as Popover from '@radix-ui/react-popover'
import { Command } from 'cmdk'
import { Search } from 'lucide-react'
import { useRef, useState, type ComponentProps } from 'react'
import { useNavigate } from 'react-router'
import { StageChip } from '../components/StageChip'
import type { MessageKey } from '../i18n/catalogs/en'
import { useT } from '../i18n/useT'
import type { Hit } from './types'
import { useSearch } from './useSearch'
import './SearchBox.css'

type Kind = 'organizations' | 'contacts' | 'deals'

const GROUPS: { kind: Kind; heading: MessageKey }[] = [
  { kind: 'organizations', heading: 'page.organizations' },
  { kind: 'contacts', heading: 'page.contacts' },
  { kind: 'deals', heading: 'page.deals' },
]

/** The input cmdk fills in. It says whether the panel shows; cmdk alone always says it does. */
function ExpandedInput({ expanded, ...props }: ComponentProps<'input'> & { expanded: boolean }) {
  return <input {...props} role="combobox" aria-controls={props['aria-controls']} aria-expanded={expanded} />
}

/** The top bar's search: matches names as you type, in a panel of results grouped by kind. */
export function SearchBox() {
  const { t } = useT()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { data } = useSearch(text)

  const typed = text.trim() !== ''
  const empty = data && GROUPS.every(({ kind }) => data[kind].length === 0)
  const shown = open && typed && data !== undefined
  const show = (value: boolean) => setOpen(value && typed)

  const choose = (kind: Kind, hit: Hit) => {
    setOpen(false)
    navigate(`/${kind}/${hit.id}`)
  }

  return (
    <Command shouldFilter={false} label={t('search.label')} className="top-search">
      <Popover.Root open={shown} onOpenChange={setOpen}>
        <Popover.Anchor asChild>
          <div className="search-field" ref={field}>
            <Search size={16} aria-hidden />
            <Command.Input
              asChild
              className="search-input"
              aria-label={t('search.label')}
              placeholder={t('search.placeholder')}
              value={text}
              onValueChange={(value) => {
                setText(value)
                setOpen(value.trim() !== '')
              }}
              onFocus={() => show(true)}
              onClick={() => show(true)}
            >
              <ExpandedInput expanded={shown} />
            </Command.Input>
          </div>
        </Popover.Anchor>
        <Popover.Content
          className="search-panel"
          align="start"
          sideOffset={6}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => field.current?.contains(e.target as Node) && e.preventDefault()}
        >
          <Command.List className="search-list">
            {empty && <p className="search-empty serif">{t('common.noMatches')}</p>}
            {data &&
              GROUPS.map(({ kind, heading }) =>
                data[kind].length === 0 ? null : (
                  <Command.Group key={kind} heading={t(heading)} className="search-group">
                    {data[kind].map((hit) => (
                      <Command.Item
                        key={hit.id}
                        value={`${kind}-${hit.id}`}
                        onSelect={() => choose(kind, hit)}
                        className="search-item"
                      >
                        <span className="search-name">{hit.name}</span>
                        {hit.secondary && <span className="muted search-secondary">{hit.secondary}</span>}
                        {'stage' in hit && <StageChip stage={hit.stage} />}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ),
              )}
          </Command.List>
        </Popover.Content>
      </Popover.Root>
    </Command>
  )
}
