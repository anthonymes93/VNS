import {
  app,
  BrowserWindow,
  Tray,
  Menu,
  globalShortcut,
  ipcMain,
  nativeImage,
  screen,
  session,
} from 'electron'
import { join } from 'path'
import { getStore, setStore } from './store'

let mainWindow: BrowserWindow | null = null
let captureWindow: BrowserWindow | null = null
let tray: Tray | null = null

// ── Stable userData path ─────────────────────────────────────────────
// Must be called BEFORE app.ready so all storage (IndexedDB, localStorage,
// session cookies) uses this directory.
//
// Without this, multiple Electron dev server restarts share the same default
// userData dir. Concurrent BrowserWindow instances (main + capture) write to
// the same Chromium quota management database, causing the "Could not open
// the quota database, resetting." warning, which corrupts Firebase Auth's
// IndexedDB storage and produces auth/internal-error on getRedirectResult().
//
// In dev mode we use a dedicated "VNS-dev" folder so it never collides with
// a packaged production build (which would use the app's product name).
if (process.env['ELECTRON_RENDERER_URL']) {
  app.setPath('userData', join(app.getPath('appData'), 'VNS-dev'))
}
console.log('[VNS main] userData:', app.getPath('userData'))

// -------------------------------------------------------------------
// Main window
// -------------------------------------------------------------------

function createWindow(): void {
  const { windowBounds, alwaysOnTop } = getStore()

  mainWindow = new BrowserWindow({
    width: windowBounds?.width ?? 380,
    height: windowBounds?.height ?? 580,
    x: windowBounds?.x,
    y: windowBounds?.y,
    frame: false,
    transparent: false,
    alwaysOnTop: alwaysOnTop ?? true,
    skipTaskbar: true,
    show: false,
    resizable: true,
    minWidth: 300,
    minHeight: 400,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  mainWindow.on('close', (e) => {
    e.preventDefault()
    mainWindow?.hide()
  })

  mainWindow.on('moved', saveWindowBounds)
  mainWindow.on('resized', saveWindowBounds)

  // ── Renderer → terminal log forwarding ────────────────────────────
  // Renderer console.* calls go to Chromium DevTools, not the terminal.
  // This pipes [VNS-prefixed messages to stdout so they're visible alongside
  // main-process logs without needing DevTools open.
  mainWindow.webContents.on('console-message', (_e, level, message) => {
    if (message.startsWith('[VNS')) {
      const prefix = level === 3 ? 'ERR' : level === 2 ? 'WRN' : 'INF'
      process.stdout.write(`[renderer:${prefix}] ${message}\n`)
    }
  })

  // Deny all window.open() calls — no legitimate flow requires them.
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  loadRenderer(mainWindow)
}

function saveWindowBounds(): void {
  if (!mainWindow) return
  setStore({ windowBounds: mainWindow.getBounds() })
}

// -------------------------------------------------------------------
// Quick Capture window
// -------------------------------------------------------------------

function createCaptureWindow(): void {
  captureWindow = new BrowserWindow({
    width: 400,
    height: 72,
    frame: false,
    transparent: false,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    show: false,
    movable: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  // Auto-hide when the user clicks away
  captureWindow.on('blur', () => captureWindow?.hide())

  // Never actually close — keep in memory for instant re-open
  captureWindow.on('close', (e) => {
    e.preventDefault()
    captureWindow?.hide()
  })

  loadRenderer(captureWindow, 'capture')
}

function showCapture(): void {
  if (!captureWindow) return
  // Center on whichever screen the cursor is currently on
  const cursor = screen.getCursorScreenPoint()
  const display = screen.getDisplayNearestPoint(cursor)
  const { bounds } = display
  const x = Math.round(bounds.x + (bounds.width - 380) / 2)
  const y = Math.round(bounds.y + (bounds.height - 60) / 3)
  captureWindow.setPosition(x, y)
  captureWindow.show()
  captureWindow.focus()
}

// -------------------------------------------------------------------
// Renderer loading helper
// -------------------------------------------------------------------

function loadRenderer(win: BrowserWindow, hash?: string): void {
  const base = process.env['ELECTRON_RENDERER_URL']
  if (base) {
    win.loadURL(hash ? `${base}#${hash}` : base)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'), hash ? { hash } : undefined)
  }
}

// -------------------------------------------------------------------
// Tray
// -------------------------------------------------------------------

function createTray(): void {
  const icon = buildTrayIcon()
  tray = new Tray(icon)
  tray.setToolTip('VNS — Very Next Steps')

  const menu = Menu.buildFromTemplate([
    {
      label: 'Show VNS',
      click: () => { mainWindow?.show(); mainWindow?.focus() },
    },
    {
      label: 'Quick Capture',
      click: showCapture,
    },
    { type: 'separator' },
    { label: 'Quit', click: () => app.exit(0) },
  ])
  tray.setContextMenu(menu)

  tray.on('click', () => {
    if (mainWindow?.isVisible()) {
      mainWindow.hide()
    } else {
      mainWindow?.show()
      mainWindow?.focus()
    }
  })
}

function buildTrayIcon(): Electron.NativeImage {
  const size = 22
  const buf = Buffer.alloc(size * size * 4, 0)
  const cx = size / 2
  const cy = size / 2
  const r = size / 2 - 1
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
      const i = (y * size + x) * 4
      if (dist <= r) {
        buf[i] = 40; buf[i + 1] = 40; buf[i + 2] = 40; buf[i + 3] = 255
      }
    }
  }
  return nativeImage.createFromBuffer(buf, { width: size, height: size })
}

// -------------------------------------------------------------------
// Global shortcuts
// -------------------------------------------------------------------

function registerShortcuts(): void {
  // Toggle main window
  const ok1 = globalShortcut.register('CommandOrControl+Shift+N', () => {
    if (mainWindow?.isVisible()) {
      mainWindow.hide()
    } else {
      mainWindow?.show()
      mainWindow?.focus()
    }
  })
  if (!ok1) console.warn('[VNS] Ctrl+Shift+N could not be registered')

  // Quick Capture
  const ok2 = globalShortcut.register('CommandOrControl+Alt+N', () => {
    if (captureWindow?.isVisible()) {
      captureWindow.hide()
    } else {
      showCapture()
    }
  })
  if (!ok2) console.warn('[VNS] Ctrl+Alt+N could not be registered')
}

// -------------------------------------------------------------------
// IPC
// -------------------------------------------------------------------

// Hide whichever window sent this message (works for both main + capture)
ipcMain.on('hide-window', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.hide()
})

ipcMain.on('open-main-window', () => {
  mainWindow?.show()
  mainWindow?.focus()
})

ipcMain.handle('toggle-always-on-top', (): boolean => {
  if (!mainWindow) return true
  const next = !mainWindow.isAlwaysOnTop()
  mainWindow.setAlwaysOnTop(next)
  setStore({ alwaysOnTop: next })
  return next
})

ipcMain.handle('get-always-on-top', (): boolean => {
  return mainWindow?.isAlwaysOnTop() ?? true
})

// -------------------------------------------------------------------
// App lifecycle
// -------------------------------------------------------------------

app.whenReady().then(() => {
  // Strip "Electron/x.y.z" from the default session UA.
  // app.userAgentFallback is only used when no session UA is configured — it
  // never fires in practice. session.defaultSession.setUserAgent() is the
  // correct API and affects every window, including auth popups.
  const rawUA = session.defaultSession.getUserAgent()
  const cleanUA = rawUA.replace(/\s*Electron\/\S+/g, '')
  session.defaultSession.setUserAgent(cleanUA)
  console.log(`[VNS] Session UA set to: ${cleanUA}`)

  if (process.platform === 'darwin') app.dock?.hide()

  createWindow()
  createCaptureWindow()
  createTray()
  registerShortcuts()
})

app.on('will-quit', () => globalShortcut.unregisterAll())

app.on('window-all-closed', () => { /* tray app — never quit on window close */ })
