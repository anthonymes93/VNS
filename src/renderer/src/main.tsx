import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { initializeTheme } from './theme'
import { QuickCapture } from './components/QuickCapture'

initializeTheme()

// The capture window loads index.html#capture — everything else is the main app.
const isCapture = window.location.hash === '#capture'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isCapture ? <QuickCapture /> : <App />}
  </React.StrictMode>
)
