import { useSyncExternalStore } from 'react'

/**
 * One light/dark theme for every IGNO view: the intro page, the guidebook and the workstation
 * (the last two also run inside the intro's overlay iframes, which share this origin).
 *
 * The theme lives on <html data-theme> (the Liquid Glass kit and Tailwind's `dark:` variant both
 * read it) and in localStorage, so a change in one document reaches the others through the
 * `storage` event. index.html sets it before the first paint, so no view flashes the wrong theme.
 */
export type Theme = 'light' | 'dark'

const KEY = 'igno-theme'
const listeners = new Set<() => void>()

function stored(): Theme | null {
  try {
    const v = window.localStorage.getItem(KEY)
    return v === 'dark' || v === 'light' ? v : null
  } catch {
    return null
  }
}

function preferred(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function getTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

function apply(theme: Theme) {
  const root = document.documentElement
  if (root.getAttribute('data-theme') === theme) return
  root.setAttribute('data-theme', theme)
  root.style.colorScheme = theme
  listeners.forEach((fn) => fn())
}

export function setTheme(theme: Theme) {
  try {
    window.localStorage.setItem(KEY, theme)
  } catch {
    /* private mode: the theme still applies to this page */
  }
  apply(theme)
}

export function toggleTheme() {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark')
}

let wired = false
/** Applies the saved (or system) theme and follows changes made in other IGNO documents. */
export function initTheme() {
  apply(stored() ?? preferred())
  if (wired) return
  wired = true
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) apply(stored() ?? preferred())
  })
  // Until the visitor picks a theme, follow the system.
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!stored()) apply(preferred())
  })
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, () => 'light')
}
