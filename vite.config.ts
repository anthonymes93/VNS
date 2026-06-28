import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()]
  },
  preload: {
    plugins: [externalizeDepsPlugin()]
  },
  renderer: {
    plugins: [react()],
    server: {
      // Fixed port so Firebase redirect auth always returns to the same origin.
      // signInWithRedirect stores window.location.href as the return URL; if
      // Vite auto-increments to 5174/5175 on a second run, Firebase sends the
      // BrowserWindow back to a dead URL and getRedirectResult() fails.
      // strictPort: true makes the dev server die immediately instead of
      // silently picking a different port.
      port: 5173,
      strictPort: true,
    }
  }
})
