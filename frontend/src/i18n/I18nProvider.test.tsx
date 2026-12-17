import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, test } from 'vitest'
import { I18nProvider } from './I18nProvider'
import type { Catalog } from './catalogs'
import { en } from './catalogs/en'
import { useT } from './useT'

const named = (name: string): Catalog => ({ ...en, 'menu.language': name })
const catalogs = { en, es: named('Idioma'), fr: named('Langue'), de: named('Sprache'), nl: named('Taal') }

function Probe() {
  const { t, setLanguage } = useT()
  const [mounts] = useState(() => Math.random())
  return (
    <>
      <label>
        {t('menu.language')}
        <input data-mounts={mounts} />
      </label>
      <button onClick={() => setLanguage('es')}>Switch</button>
    </>
  )
}

const renderProbe = () =>
  render(
    <I18nProvider catalogs={catalogs}>
      <Probe />
    </I18nProvider>,
  )

describe('I18nProvider', () => {
  test('answers in English by default', () => {
    renderProbe()
    expect(screen.getByLabelText('Language')).toBeInTheDocument()
  })

  test('starts in the stored language', () => {
    localStorage.setItem('accountable-language', 'nl')
    renderProbe()
    expect(screen.getByLabelText('Taal')).toBeInTheDocument()
  })

  test('switching re-renders without remounting, so typed text and focus survive', async () => {
    renderProbe()
    const input = screen.getByLabelText('Language')
    await userEvent.type(input, 'half typed')
    const mounts = input.getAttribute('data-mounts')

    await userEvent.click(screen.getByRole('button', { name: 'Switch' }))

    const after = screen.getByLabelText('Idioma')
    expect(after).toHaveValue('half typed')
    expect(after.getAttribute('data-mounts')).toBe(mounts)
    expect(document.documentElement.lang).toBe('es')
  })

  test('follows a change made in another tab, keeping what was typed', async () => {
    renderProbe()
    await userEvent.type(screen.getByLabelText('Language'), 'half typed')

    act(() => {
      localStorage.setItem('accountable-language', 'fr')
      window.dispatchEvent(new StorageEvent('storage', { key: 'accountable-language', newValue: 'fr' }))
    })

    expect(screen.getByLabelText('Langue')).toHaveValue('half typed')
    expect(document.documentElement.lang).toBe('fr')
  })

  test('ignores other keys changing in storage', () => {
    renderProbe()
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'accountable-theme', newValue: 'dark' })))
    expect(screen.getByLabelText('Language')).toBeInTheDocument()
  })
})
