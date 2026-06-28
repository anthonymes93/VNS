import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  toggleAlwaysOnTop: (): Promise<boolean> =>
    ipcRenderer.invoke('toggle-always-on-top'),

  getAlwaysOnTop: (): Promise<boolean> =>
    ipcRenderer.invoke('get-always-on-top'),

  // Hides whichever window this is called from (main or capture)
  hideWindow: (): void =>
    ipcRenderer.send('hide-window'),

  // Opens and focuses the main window (used by capture when user is not signed in)
  openMainWindow: (): void =>
    ipcRenderer.send('open-main-window'),
})
