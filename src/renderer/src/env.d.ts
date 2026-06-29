/// <reference types="vite/client" />

interface Window {
  electronAPI?: {
    toggleAlwaysOnTop: () => Promise<boolean>
    getAlwaysOnTop: () => Promise<boolean>
    hideWindow: () => void
    openMainWindow: () => void
  }
}
