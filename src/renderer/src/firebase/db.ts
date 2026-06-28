import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
  limit,
  writeBatch,
  serverTimestamp,
  Timestamp,
  type FirestoreError,
} from 'firebase/firestore'
import { db } from './config'
import type { Step } from '../types'

// Data lives at users/{uid}/steps/{stepId}
function stepsCol(uid: string) {
  return collection(db, 'users', uid, 'steps')
}
function stepDoc(uid: string, stepId: string) {
  return doc(db, 'users', uid, 'steps', stepId)
}

export function subscribeToSteps(
  uid: string,
  onData: (steps: Step[]) => void,
  onError: (err: FirestoreError) => void
): () => void {
  const q = query(stepsCol(uid), orderBy('order', 'asc'))
  return onSnapshot(
    q,
    (snap) => {
      const steps = snap.docs.map((d) => {
        const data = d.data()
        return {
          id: d.id,
          text: data.text as string,
          order: data.order as number,
          completed: data.completed as boolean,
          createdAt: (data.createdAt as Timestamp | null)?.toMillis() ?? Date.now(),
          completedAt: data.completedAt
            ? (data.completedAt as Timestamp).toMillis()
            : undefined,
        } satisfies Step
      })
      onData(steps)
    },
    onError
  )
}

export async function addStep(uid: string, text: string, order: number): Promise<void> {
  await addDoc(stepsCol(uid), {
    text,
    order,
    completed: false,
    createdAt: serverTimestamp(),
    completedAt: null,
  })
}

export async function completeStep(uid: string, stepId: string): Promise<void> {
  await updateDoc(stepDoc(uid, stepId), {
    completed: true,
    completedAt: serverTimestamp(),
  })
}

export async function reorderSteps(uid: string, steps: Step[]): Promise<void> {
  const batch = writeBatch(db)
  steps.forEach((step, index) => {
    batch.update(stepDoc(uid, step.id), { order: index })
  })
  await batch.commit()
}

export async function deleteStep(uid: string, stepId: string): Promise<void> {
  await deleteDoc(stepDoc(uid, stepId))
}

export async function updateStepText(uid: string, stepId: string, text: string): Promise<void> {
  await updateDoc(stepDoc(uid, stepId), { text })
}

export async function restoreStep(uid: string, stepId: string, order: number): Promise<void> {
  await updateDoc(stepDoc(uid, stepId), {
    completed: false,
    completedAt: null,
    order,
  })
}

// Used by Quick Capture: one-shot fetch to find the current tail order, then appends.
export async function addQuickStep(uid: string, text: string): Promise<void> {
  const q = query(stepsCol(uid), orderBy('order', 'desc'), limit(1))
  const snap = await getDocs(q)
  const maxOrder: number = snap.empty ? 0 : ((snap.docs[0].data().order as number) ?? 0)
  await addDoc(stepsCol(uid), {
    text,
    order: maxOrder + 1,
    completed: false,
    createdAt: serverTimestamp(),
    completedAt: null,
  })
}

// Batch-deletes a set of completed steps. Only call with completed step IDs.
export async function clearCompleted(uid: string, stepIds: string[]): Promise<void> {
  if (stepIds.length === 0) return
  const batch = writeBatch(db)
  stepIds.forEach((id) => batch.delete(stepDoc(uid, id)))
  await batch.commit()
}
