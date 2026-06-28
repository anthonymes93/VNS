import { useState, useRef, useEffect, type KeyboardEvent } from 'react'

interface Props {
  onAdd: (text: string) => void
  isEmpty: boolean
}

export function AddStep({ onAdd, isEmpty }: Props): JSX.Element {
  const [text, setText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Ctrl+K (or Cmd+K) focuses the input from anywhere in the main window
  useEffect(() => {
    function onGlobalKey(e: globalThis.KeyboardEvent): void {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onGlobalKey)
    return () => document.removeEventListener('keydown', onGlobalKey)
  }, [])

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key === 'Enter') {
      const trimmed = text.trim()
      if (trimmed) {
        onAdd(trimmed)
        setText('')
        // Input stays focused — no blur, so next step can be typed immediately
      }
    }
    if (e.key === 'Escape') {
      setText('')
      // Intentionally no blur — keep the cursor in place
    }
  }

  return (
    <div className="add-step">
      <svg className="add-step-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
      </svg>
      <input
        ref={inputRef}
        type="text"
        className="add-step-input"
        placeholder={isEmpty ? "What's the next step?" : 'Add another step…'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        autoFocus
        spellCheck={false}
        aria-label="New step text — press Enter to add"
      />
    </div>
  )
}
