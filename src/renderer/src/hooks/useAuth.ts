import { useState, useEffect } from 'react'
import { auth, onAuthStateChanged, type User } from '../firebase/auth'
import { configured } from '../firebase/config'

interface UseAuthResult {
  user: User | null
  loading: boolean
}

export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!configured) {
      setLoading(false)
      return
    }
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
    })
  }, [])

  return { user, loading }
}
