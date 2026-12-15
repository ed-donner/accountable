import * as Menu from '@radix-ui/react-dropdown-menu'
import { Check, LogOut, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { initials } from '../lib/initials'
import { applyTheme, readTheme, type Theme } from '../lib/theme'
import './UserMenu.css'

const CHOICES: { theme: Theme; label: string; icon: LucideIcon }[] = [
  { theme: 'light', label: 'Light', icon: Sun },
  { theme: 'dark', label: 'Dark', icon: Moon },
  { theme: 'system', label: 'System', icon: Monitor },
]

/** The person's button at the right of the top bar: their name, the theme choices and Sign out. */
export function UserMenu() {
  const { user, signOut } = useAuth()
  const [theme, setTheme] = useState(readTheme)
  if (!user) return null

  const choose = (next: Theme) => {
    applyTheme(next)
    setTheme(next)
  }

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="user-button" aria-label="Account menu">
        {initials(user.name)}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="user-menu" align="end" sideOffset={8}>
          <div className="user-menu-who">
            <p className="user-menu-name">{user.name}</p>
            <p className="muted user-menu-email">{user.email}</p>
          </div>
          <Menu.Separator className="user-menu-line" />
          <Menu.Label className="user-menu-label">Theme</Menu.Label>
          <Menu.RadioGroup value={theme} onValueChange={(value) => choose(value as Theme)}>
            {CHOICES.map(({ theme: value, label, icon: Icon }) => (
              <Menu.RadioItem
                key={value}
                value={value}
                className="menu-item"
                onSelect={(event) => event.preventDefault()}
              >
                <Icon size={15} aria-hidden /> {label}
                <Menu.ItemIndicator className="user-menu-check">
                  <Check size={14} aria-hidden />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
          <Menu.Separator className="user-menu-line" />
          <Menu.Item className="menu-item" onSelect={signOut}>
            <LogOut size={15} aria-hidden /> Sign out
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
