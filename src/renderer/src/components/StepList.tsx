import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { StepItem } from './StepItem'
import type { Step } from '../types'

interface Props {
  steps: Step[]
  onComplete: (id: string) => void
  onReorder: (steps: Step[]) => void
  onEdit: (id: string, text: string) => void
  onDelete: (id: string) => void
}

export function StepList({ steps, onComplete, onReorder, onEdit, onDelete }: Props): JSX.Element {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      // 5px threshold prevents accidental drags on clicks or double-clicks
      activationConstraint: { distance: 5 },
    })
  )

  function handleDragEnd(event: DragEndEvent): void {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = steps.findIndex((s) => s.id === active.id)
    const newIndex = steps.findIndex((s) => s.id === over.id)
    onReorder(arrayMove(steps, oldIndex, newIndex))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={steps.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <div className="step-list">
          {steps.map((step) => (
            <StepItem
              key={step.id}
              step={step}
              onComplete={onComplete}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
