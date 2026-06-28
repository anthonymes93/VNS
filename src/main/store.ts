import { app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync } from 'fs'

interface StoreData {
  windowBounds?: { x: number; y: number; width: number; height: number }
  alwaysOnTop: boolean
}

const DEFAULTS: StoreData = { alwaysOnTop: true }

function storePath(): string {
  return join(app.getPath('userData'), 'app-state.json')
}

export function getStore(): StoreData {
  try {
    const p = storePath()
    if (existsSync(p)) {
      return { ...DEFAULTS, ...JSON.parse(readFileSync(p, 'utf-8')) }
    }
  } catch {
    // ignore parse errors — use defaults
  }
  return { ...DEFAULTS }
}

export function setStore(data: Partial<StoreData>): void {
  try {
    writeFileSync(storePath(), JSON.stringify({ ...getStore(), ...data }))
  } catch {
    // ignore write errors
  }
}
