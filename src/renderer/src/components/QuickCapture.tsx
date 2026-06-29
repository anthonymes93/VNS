import { useState, useEffect, useRef, type KeyboardEvent } from 'react'
import { useAuth } from '../hooks/useAuth'
import { addQuickStep } from '../firebase/db'
import '../App.css'

export function QuickCapture(): JSX.Element {
  const { user, loading } = useAuth()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Focus the input as soon as we mount — don't wait for auth resolution
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Once auth resolves: if no user, hand off to the main window
  useEffect(() => {
    if (loading) return
    if (!user) {
      window.electronAPI?.openMainWindow()
      window.electronAPI?.hideWindow()
    }
  }, [loading, user])

  async function submit(): Promise<void> {
    const trimmed = text.trim()
    if (!trimmed || !user || busy) return
    setBusy(true)
    try {
      await addQuickStep(user.uid, trimmed)
    } catch (e) {
      console.error('[VNS capture] Failed to add step:', e)
    }
    window.electronAPI?.hideWindow()
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key === 'Enter') submit()
    if (e.key === 'Escape') window.electronAPI?.hideWindow()
  }

  return (
    <div className="qc">
      <svg className="qc-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
      </svg>
      <input
        ref={inputRef}
        type="text"
        className="qc-input"
        placeholder="What's next?"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={busy || (loading && !user)}
        autoFocus
        spellCheck={false}
        aria-label="Quick capture — press Enter to add, Escape to close"
      />
    </div>
  )
}
