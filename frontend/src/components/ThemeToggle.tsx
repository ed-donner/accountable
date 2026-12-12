import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { applyTheme, readTheme } from '../lib/theme'

/** The rail's light/dark switch: a moon in light mode, a sun in dark mode. */
export function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme)
  const next = theme === 'dark' ? 'light' : 'dark'
  const Icon = theme === 'dark' ? Sun : Moon

  const toggle = () => {
    applyTheme(next)
    setTheme(next)
  }

  return (
    <button type="button" className="rail-toggle" onClick={toggle} aria-label={`Switch to ${next} mode`}>
      <span className="rail-tile">
        <Icon size={20} strokeWidth={1.75} aria-hidden />
      </span>
    </button>
  )
}
