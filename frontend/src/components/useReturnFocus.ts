import { useState } from 'react'

/** The element that opened the dialog. A menu item closes with its menu, so use the menu's button. */
function findOpener(): HTMLElement | null {
  const focused = document.activeElement as HTMLElement | null
  const menu = focused?.closest('[role="menu"]')
  const menuButton = menu && document.getElementById(menu.getAttribute('aria-labelledby') ?? '')
  return menuButton ?? focused
}

/**
 * Focuses the element that opened a dialog when it closes.
 * Radix only does this for a Dialog.Trigger, and our dialogs are opened from state.
 * The dialog must mount when it opens, so the focused element at mount is its opener.
 */
export function useReturnFocus() {
  const [opener] = useState(findOpener)
  return (event: Event) => {
    event.preventDefault()
    if (opener?.isConnected) opener.focus()
  }
}
