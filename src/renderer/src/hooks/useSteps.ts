import { useState, useEffect } from 'react'
import {
  subscribeToSteps,
  addStep,
  completeStep,
  reorderSteps,
  clearCompleted,
  deleteStep,
  updateStepText,
  restoreStep,
} from '../firebase/db'
import type { Step } from '../types'

interface UseStepsResult {
  active: Step[]
  done: Step[]
  loading: boolean
  error: string | null
}

interface UseStepsActions {
  handleAdd: (text: string) => Promise<void>
  handleComplete: (id: string) => Promise<void>
  handleReorder: (steps: Step[]) => Promise<void>
  handleClearCompleted: () => Promise<void>
  handleEdit: (id: string, text: string) => Promise<void>
  handleDelete: (id: string) => Promise<void>
  handleRestore: (id: string) => Promise<void>
}

export function useSteps(uid: string): UseStepsResult & UseStepsActions {
  const [steps, setSteps] = useState<Step[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    const unsub = subscribeToSteps(
      uid,
      (data) => { setSteps(data); setLoading(false); setError(null) },
      (err) => { setError(`Firestore error: ${err.message}`); setLoading(false) }
    )
    return unsub
  }, [uid])

  // Active steps: only incomplete, always sorted by order ASC
  const active = steps.filter((s) => !s.completed).sort((a, b) => a.order - b.order)
  // Done steps: only complete, always sorted by completedAt DESC
  const done = steps.filter((s) => s.completed).sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))

  async function handleAdd(text: string): Promise<void> {
    const maxOrder = active.length > 0 ? Math.max(...active.map((s) => s.order)) : -1
    await addStep(uid, text, maxOrder + 1)
  }

  async function handleComplete(id: string): Promise<void> {
    await completeStep(uid, id)
  }

  async function handleReorder(reordered: Step[]): Promise<void> {
    // Optimistic: update only active steps, leave done steps untouched
    setSteps((prev) => [...reordered, ...prev.filter((s) => s.completed)])
    await reorderSteps(uid, reordered)
  }

  async function handleClearCompleted(): Promise<void> {
    await clearCompleted(uid, done.map((s) => s.id))
  }

  async function handleEdit(id: string, text: string): Promise<void> {
    // Optimistic: update text locally so the UI doesn't flicker while Firestore writes
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, text } : s)))
    await updateStepText(uid, id, text)
  }

  async function handleDelete(id: string): Promise<void> {
    await deleteStep(uid, id)
  }

  async function handleRestore(id: string): Promise<void> {
    // Put the restored step at the bottom of the active list
    const maxOrder = active.length > 0 ? Math.max(...active.map((s) => s.order)) : -1
    await restoreStep(uid, id, maxOrder + 1)
  }

  return {
    active, done, loading, error,
    handleAdd, handleComplete, handleReorder, handleClearCompleted,
    handleEdit, handleDelete, handleRestore,
  }
}
