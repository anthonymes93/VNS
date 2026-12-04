import { useState, useEffect, useRef } from 'react'
import type { User } from '../firebase/auth'

interface Props {
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  user?: User | null
  onSignOut?: () => Promise<void>
}

export function TitleBar({ user, onSignOut, theme, onToggleTheme }: Props): JSX.Element {
  const [pinned, setPinned]     = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const helpRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    window.electronAPI?.getAlwaysOnTop().then(setPinned)
  }, [])

  useOutsideClick(menuRef, menuOpen, () => setMenuOpen(false))
  useOutsideClick(helpRef, helpOpen, () => setHelpOpen(false))

  async function togglePin(): Promise<void> {
    const next = await window.electronAPI?.toggleAlwaysOnTop()
    if (next !== undefined) setPinned(next)
  }

  const initial = (user?.displayName ?? user?.email ?? '?')[0].toUpperCase()

  return (
    <div className={`titlebar ${pinned ? 'pinned' : ''}`} role="banner">
      <span className="titlebar-title" aria-label="VNS — Very Next Steps">VNS</span>

      <div className="titlebar-actions">
        <button
          className="titlebar-btn theme-btn"
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <ThemeIcon theme={theme} />
        </button>
        {/* Shortcuts help */}
        <div className="tb-popover-widget" ref={helpRef}>
          <button
            className="titlebar-btn help-btn"
            onClick={() => { setHelpOpen((v) => !v); setMenuOpen(false) }}
            aria-label="Keyboard shortcuts"
            aria-expanded={helpOpen}
            aria-haspopup="dialog"
          >
            ?
          </button>
          {helpOpen && (
            <div className="tb-popover help-popover" role="dialog" aria-label="Keyboard shortcuts">
              {SHORTCUTS.map(([key, label]) => (
                <div key={key} className="help-row">
                  <kbd>{key}</kbd>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* User avatar + sign-out */}
        {user && onSignOut && (
          <div className="tb-popover-widget" ref={menuRef}>
            <button
              className="user-avatar-btn"
              onClick={() => { setMenuOpen((v) => !v); setHelpOpen(false) }}
              aria-label={`Account menu for ${user.email ?? 'signed-in user'}`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt="" className="user-avatar-img" referrerPolicy="no-referrer" />
              ) : (
                <span className="user-avatar-initial" aria-hidden="true">{initial}</span>
              )}
            </button>

            {menuOpen && (
              <div className="tb-popover user-menu" role="menu">
                <span className="user-menu-email" role="none">{user.email}</span>
                <button
                  className="user-menu-signout"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); onSignOut() }}
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        )}

        {window.electronAPI && (
          <button
            className={`titlebar-btn pin-btn ${pinned ? 'active' : ''}`}
            onClick={togglePin}
            aria-label={pinned ? 'Unpin: disable always-on-top' : 'Pin: enable always-on-top'}
            aria-pressed={pinned}
          >
            <PinIcon />
          </button>
        )}

        {window.electronAPI && (
          <button
            className="titlebar-btn close-btn"
            onClick={() => window.electronAPI?.hideWindow()}
            aria-label="Hide to tray (Ctrl+Shift+N)"
          >
            <CloseIcon />
          </button>
        )}
      </div>
    </div>
  )
}

const SHORTCUTS: [string, string][] = [
  ['Ctrl+Shift+N', 'Toggle window'],
  ['Ctrl+Alt+N',   'Quick Capture'],
  ['Ctrl+K',       'Focus input'],
  ['Enter',        'Add / save'],
  ['Escape',       'Clear / cancel'],
  ['Double-click', 'Edit step'],
]

function useOutsideClick(
  ref: React.RefObject<HTMLElement | null>,
  active: boolean,
  onClose: () => void
): void {
  useEffect(() => {
    if (!active) return
    function handler(e: MouseEvent): void {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [active, ref, onClose])
}

function PinIcon(): JSX.Element {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="17" x2="12" y2="22" />
      <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" />
    </svg>
  )
}

function CloseIcon(): JSX.Element {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

function ThemeIcon({ theme }: { theme: 'dark' | 'light' }): JSX.Element {
  return theme === 'dark' ? (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.95 13.35A9 9 0 0 1 10.65 3.05 9 9 0 1 0 20.95 13.35Z" />
    </svg>
  )
}
