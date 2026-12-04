export type Theme = 'dark' | 'light'

const THEME_KEY = 'vns-theme'

export function getTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  try {
    window.localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Local storage may be unavailable; theme still applies this session.
  }
}

export function initializeTheme(): void {
  document.documentElement.dataset.theme = getTheme()
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_KEY) {
      document.documentElement.dataset.theme = event.newValue === 'light' ? 'light' : 'dark'
    }
  })
}
