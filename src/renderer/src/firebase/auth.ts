import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword as _signInWithEmail,
  createUserWithEmailAndPassword as _createAccount,
  signOut as _signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth'
import { auth } from './config'

export type { User }
export { onAuthStateChanged, auth }

// Detect Electron by the presence of our contextBridge-exposed API.
export function isElectron(): boolean {
  return typeof window !== 'undefined' &&
    typeof (window as typeof window & { electronAPI?: unknown }).electronAPI !== 'undefined'
}

// Browser / PWA only — popup works in a real browser context.
export async function signInWithGoogle(): Promise<void> {
  const provider = new GoogleAuthProvider()
  provider.addScope('email')
  provider.addScope('profile')
  const result = await signInWithPopup(auth, provider)
  console.log('[VNS auth] signInWithPopup success:', result.user.email)
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const result = await _signInWithEmail(auth, email, password)
  console.log('[VNS auth] signInWithEmailAndPassword success:', result.user.email)
}

export async function createAccount(email: string, password: string): Promise<void> {
  const result = await _createAccount(auth, email, password)
  console.log('[VNS auth] createUserWithEmailAndPassword success:', result.user.email)
}

export async function signOut(): Promise<void> {
  await _signOut(auth)
}
