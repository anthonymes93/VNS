import { useState } from 'react'
import { TitleBar } from './components/TitleBar'
import { getTheme, setTheme, type Theme } from './theme'
import { AddStep } from './components/AddStep'
import { StepList } from './components/StepList'
import { DoneSection } from './components/DoneSection'
import { SignIn } from './components/SignIn'
import { useSteps } from './hooks/useSteps'
import { useAuth } from './hooks/useAuth'
import { signOut } from './firebase/auth'
import { configured } from './firebase/config'
import './App.css'

export default function App(): JSX.Element {
  const { user, loading: authLoading } = useAuth()
  const [theme, updateTheme] = useState<Theme>(getTheme)

  function toggleTheme(): void {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    updateTheme(next)
  }

  return (
    <div className="app">
      <TitleBar user={user} onSignOut={user ? signOut : undefined} theme={theme} onToggleTheme={toggleTheme} />

      <main className="content">
        {!configured ? (
          <p className="state-message error-message">
            Firebase not configured.{'\n'}
            Copy .env.example → .env and add your credentials.
          </p>
        ) : authLoading ? (
          <p className="state-message">Loading…</p>
        ) : !user ? (
          <SignIn />
        ) : (
          <StepsView uid={user.uid} />
        )}
      </main>
    </div>
  )
}

function StepsView({ uid }: { uid: string }): JSX.Element {
  const {
    active, done, loading, error,
    handleAdd, handleComplete, handleReorder, handleClearCompleted,
    handleEdit, handleDelete, handleRestore,
  } = useSteps(uid)

  if (error)   return <p className="state-message error-message">{error}</p>
  if (loading) return <p className="state-message">Loading…</p>

  const isEmpty = active.length === 0 && done.length === 0

  return (
    <>
      <AddStep onAdd={handleAdd} isEmpty={active.length === 0} />

      {isEmpty && (
        <p className="empty-hint">Type a step and press Enter</p>
      )}

      {active.length > 0 && (
        <StepList
          steps={active}
          onComplete={handleComplete}
          onReorder={handleReorder}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}
      <DoneSection
        steps={done}
        onClear={handleClearCompleted}
        onRestore={handleRestore}
      />
    </>
  )
}
