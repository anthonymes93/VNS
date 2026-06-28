import { useState, useEffect, useRef, type KeyboardEvent } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Step } from '../types'

interface Props {
  step: Step
  onComplete: (id: string) => void
  onEdit: (id: string, text: string) => void
  onDelete: (id: string) => void
}

export function StepItem({ step, onComplete, onEdit, onDelete }: Props): JSX.Element {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(step.text)
  const [completing, setCompleting] = useState(false)
  const editRef = useRef<HTMLInputElement>(null)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: step.id,
    disabled: editing,
  })

  // Keep draft current if step.text changes from a remote update while not editing
  useEffect(() => {
    if (!editing) setDraft(step.text)
  }, [step.text, editing])

  // Focus + select-all when edit mode starts
  useEffect(() => {
    if (editing) {
      editRef.current?.focus()
      editRef.current?.select()
    }
  }, [editing])

  function startEdit(): void {
    setDraft(step.text)
    setEditing(true)
  }

  function save(): void {
    const trimmed = draft.trim()
    if (trimmed && trimmed !== step.text) onEdit(step.id, trimmed)
    setEditing(false)
  }

  function cancel(): void {
    setDraft(step.text)
    setEditing(false)
  }

  function handleEditKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key === 'Enter')  { e.preventDefault(); save()   }
    if (e.key === 'Escape') { e.preventDefault(); cancel() }
    e.stopPropagation()
  }

  function handleBlur(): void {
    if (!draft.trim()) { cancel(); return }
    save()
  }

  function handleCompleteClick(): void {
    if (editing || completing) return
    setCompleting(true)
    // Let the CSS animation play out (180ms) before the Firestore write removes the item
    setTimeout(() => onComplete(step.id), 180)
  }

  function handleDeleteClick(): void {
    if (!window.confirm(`Delete "${step.text}"?`)) return
    onDelete(step.id)
  }

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        'step-item',
        isDragging  ? 'dragging'   : '',
        editing     ? 'editing'    : '',
        completing  ? 'completing' : '',
      ].filter(Boolean).join(' ')}
    >
      <div
        className="drag-handle"
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
        title="Drag to reorder"
      >
        <DragIcon />
      </div>

      <button
        className="step-checkbox"
        onClick={handleCompleteClick}
        aria-label={`Mark complete: ${step.text}`}
        tabIndex={editing ? -1 : 0}
      />

      {editing ? (
        <input
          ref={editRef}
          type="text"
          className="step-edit-input"
          value={draft}
          aria-label="Edit step text"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleEditKeyDown}
          onBlur={handleBlur}
          spellCheck={false}
        />
      ) : (
        <span
          className="step-text"
          onDoubleClick={startEdit}
          title="Double-click to edit"
        >
          {step.text}
        </span>
      )}

      {!editing && (
        <button
          className="step-delete"
          onClick={handleDeleteClick}
          aria-label={`Delete: ${step.text}`}
          title="Delete"
          tabIndex={-1}
        >
          <TrashIcon />
        </button>
      )}
    </div>
  )
}

function DragIcon(): JSX.Element {
  return (
    <svg width="10" height="14" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">
      <circle cx="3" cy="3"  r="1.4" />
      <circle cx="7" cy="3"  r="1.4" />
      <circle cx="3" cy="8"  r="1.4" />
      <circle cx="7" cy="8"  r="1.4" />
      <circle cx="3" cy="13" r="1.4" />
      <circle cx="7" cy="13" r="1.4" />
    </svg>
  )
}

function TrashIcon(): JSX.Element {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}
