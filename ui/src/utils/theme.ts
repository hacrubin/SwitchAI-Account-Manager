import type { AppTheme } from '../types'

export type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'switchai:theme'

export function normalizeTheme(value: unknown): AppTheme {
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (lower === 'light' || lower === 'dark' || lower === 'system') {
      return lower
    }
  }
  return 'dark'
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  }
  return 'dark'
}

export function resolveTheme(preference: AppTheme, systemTheme: ResolvedTheme = getSystemTheme()): ResolvedTheme {
  return preference === 'system' ? systemTheme : preference
}

export function readCachedTheme(): AppTheme {
  if (typeof window === 'undefined') return 'dark'
  try {
    return normalizeTheme(window.localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'dark'
  }
}

export function writeCachedTheme(preference: AppTheme): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function applyThemeToDocument(preference: AppTheme): ResolvedTheme {
  const resolved = resolveTheme(preference)
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = resolved
    document.documentElement.style.colorScheme = resolved
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
    if (meta) {
      meta.content = resolved
    }
  }
  return resolved
}
