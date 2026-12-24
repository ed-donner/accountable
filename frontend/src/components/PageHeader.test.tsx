import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { show } from '../test/helpers'
import { Details } from './Details'
import { PageHeader } from './PageHeader'
import { RecordActions } from './RecordActions'
import { StatusBadge } from './badges'
import { EmailLink, WebsiteLink } from './links'

test('l’en-tête nomme la page et l’onglet, et ramène à la liste', () => {
  show(
    <PageHeader
      title="Camille Roy"
      parent={{ to: '/contacts', label: 'Contacts' }}
      badge={<StatusBadge status="qualified" />}
    />,
  )
  expect(screen.getByRole('heading', { level: 1, name: 'Camille Roy' })).toBeVisible()
  expect(document.title).toBe('Camille Roy · Accountable')
  expect(screen.getByRole('link', { name: 'Contacts' })).toHaveAttribute('href', '/contacts')
  expect(screen.getByText('Qualifié')).toBeVisible()
})

test('les boutons Modifier et Supprimer déclenchent leur action', async () => {
  const onEdit = vi.fn()
  const onDelete = vi.fn()
  show(<RecordActions onEdit={onEdit} onDelete={onDelete} />)
  await userEvent.click(screen.getByRole('button', { name: 'Modifier' }))
  expect(onEdit).toHaveBeenCalledOnce()
  expect(onDelete).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
  expect(onDelete).toHaveBeenCalledOnce()
})

test('un champ vide affiche un tiret', () => {
  show(
    <Details
      items={[
        { label: 'Poste', value: 'Directrice' },
        { label: 'Téléphone', value: '' },
      ]}
    />,
  )
  expect(screen.getByText('Poste').nextElementSibling).toHaveTextContent('Directrice')
  expect(screen.getByText('Téléphone').nextElementSibling).toHaveTextContent('–')
})

test('un site web s’affiche sans son préfixe et s’ouvre dans un nouvel onglet', () => {
  show(<WebsiteLink url="https://www.novalys.example" />)
  const link = screen.getByRole('link', { name: 'novalys.example' })
  expect(link).toHaveAttribute('href', 'https://www.novalys.example')
  expect(link).toHaveAttribute('target', '_blank')
})

test('une adresse e-mail ouvre un message', () => {
  show(<EmailLink email="camille@novalys.example" />)
  expect(screen.getByRole('link', { name: 'camille@novalys.example' })).toHaveAttribute(
    'href',
    'mailto:camille@novalys.example',
  )
})

test('sans adresse, aucun lien', () => {
  show(
    <>
      <WebsiteLink url="" />
      <EmailLink email="" />
    </>,
  )
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
})
