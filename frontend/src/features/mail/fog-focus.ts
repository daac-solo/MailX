/**
 * Fog focus switch: hides the AI assistant, Now page, translation suggestions,
 * and compose templates from the UI. The toggle lives in localStorage so
 * the Rust core settings schema stays unchanged. On by default.
 */

const KEY = 'fog-focus'

export function isFogFocusOn(): boolean {
  try {
    const value = localStorage.getItem(KEY)
    if (value === null) return true
    return value === 'true'
  } catch { return true }
}

export function setFogFocus(on: boolean) {
  try { localStorage.setItem(KEY, String(on)) } catch { /* empty */ }
}
