import { useState } from 'react'
import type { Step } from '../types'

interface Props {
  steps: Step[]
  onClear?: () => void
  onRestore?: (id: string) => void
}

export function DoneSection({ steps, onClear, onRestore }: Props): JSX.Element | null {
  const [expanded, setExpanded] = useState(false)

  if (steps.length === 0) return null

  function handleClear(): void {
    if (steps.length > 10) {
      if (!window.confirm(`Delete all ${steps.length} completed steps? This can't be undone.`)) return
    }
    onClear?.()
  }

  return (
    <div className="done-section">
      <button
        className="done-toggle"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls="done-list"
      >
        <ChevronIcon expanded={expanded} />
        <span>Done ({steps.length})</span>
      </button>

      {/* Grid animation: 0fr → 1fr for expand, 1fr → 0fr for collapse */}
      <div
        id="done-list"
        className={`done-list-wrapper ${expanded ? 'open' : ''}`}
        aria-hidden={!expanded}
      >
        <div className="done-list">
          {steps.map((step) => (
            <div key={step.id} className="done-item">
              <span className="done-check" aria-hidden="true"><CheckIcon /></span>
              <span className="done-text">{step.text}</span>
              {onRestore && (
                <button
                  className="done-restore-btn"
                  onClick={() => onRestore(step.id)}
                  aria-label={`Restore: ${step.text}`}
                  title="Move back to active"
                  tabIndex={expanded ? 0 : -1}
                >
                  Restore
                </button>
              )}
            </div>
          ))}

          {onClear && (
            <div className="done-actions">
              <button
                className="clear-btn"
                onClick={handleClear}
                aria-label={`Clear all ${steps.length} completed steps`}
                tabIndex={expanded ? 0 : -1}
              >
                Clear completed
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ChevronIcon({ expanded }: { expanded: boolean }): JSX.Element {
  return (
    <svg
      width="11" height="11" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true"
      className={`chevron ${expanded ? 'open' : ''}`}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function CheckIcon(): JSX.Element {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}
