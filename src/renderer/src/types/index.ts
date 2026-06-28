export interface Step {
  id: string
  text: string
  order: number
  completed: boolean
  createdAt: number    // Unix ms
  completedAt?: number // Unix ms, set when completed
}
