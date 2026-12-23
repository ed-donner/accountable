import { useEffect, useRef } from 'react'

/** Le titre de l'onglet. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Accountable`
  }, [title])
}

/**
 * Rend le focus à l'élément qui a ouvert une fenêtre. Radix ne le fait que pour ses propres déclencheurs.
 * Si l'élément a disparu, par exemple avec sa ligne, le focus va au contenu de la page.
 */
export function useReturnFocus() {
  const opener = useRef(document.activeElement)
  return (event: Event) => {
    event.preventDefault()
    const target = opener.current
    if (target instanceof HTMLElement && target.isConnected && target !== document.body) target.focus()
    else document.querySelector<HTMLElement>('main')?.focus()
  }
}
