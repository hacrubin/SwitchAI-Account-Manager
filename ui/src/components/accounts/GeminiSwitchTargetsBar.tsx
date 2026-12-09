import { useEffect, useState } from 'react'
import { AppWindow, Code2, Info, Terminal } from 'lucide-react'
import type { AntigravitySurface, AntigravitySurfaceId, AppSettings } from '../../types'
import {
  getInitialSurfaces,
  refreshAntigravitySurfaces
} from '../../utils/antigravitySurfaces'
import { createCompletionPoller } from '../../utils/polling'

type GeminiSwitchTargetsBarProps = {
  appSettings: AppSettings
  onSaveAppSettings: (settings: AppSettings) => Promise<unknown>
}

const SURFACE_ICONS: Record<AntigravitySurfaceId, typeof AppWindow> = {
  antigravity: AppWindow,
  ide: Code2,
  cli: Terminal
}

export function GeminiSwitchTargetsBar({
  appSettings,
  onSaveAppSettings
}: GeminiSwitchTargetsBarProps) {
  const [surfaces, setSurfaces] = useState<AntigravitySurface[]>(getInitialSurfaces)
  const [lastToggleWarning, setLastToggleWarning] = useState<string | null>(null)

  const activeTargets: string[] = appSettings.geminiSwitchTargets && appSettings.geminiSwitchTargets.length > 0
    ? appSettings.geminiSwitchTargets
    : ['antigravity']

  useEffect(() => {
    let cancelled = false

    const fetchSurfaces = async () => {
      try {
        const data = await refreshAntigravitySurfaces()
        if (cancelled || !data || data.length === 0) return

        setSurfaces(data)
      } catch {
        // preserve existing cache on error
      }
    }

    const poller = createCompletionPoller({ run: fetchSurfaces, intervalMs: 30000 })
    poller.setActive(document.visibilityState === 'visible')

    // Immediate refresh on window focus / tab visibility
    const handleFocus = () => {
      void poller.request()
    }
    const handleVisibility = () => {
      poller.setActive(document.visibilityState === 'visible')
    }
    window.addEventListener('focus', handleFocus)
    window.addEventListener('antigravity-surfaces-changed', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      cancelled = true
      poller.dispose()
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('antigravity-surfaces-changed', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  const handleToggle = (id: AntigravitySurfaceId) => {
    setLastToggleWarning(null)
    const isCurrentlyActive = activeTargets.includes(id)

    if (isCurrentlyActive && activeTargets.length <= 1) {
      setLastToggleWarning('At least one target must remain active')
      setTimeout(() => setLastToggleWarning(null), 3000)
      return
    }

    const nextTargets = isCurrentlyActive
      ? activeTargets.filter((t) => t !== id)
      : [...activeTargets, id]

    void onSaveAppSettings({
      ...appSettings,
      geminiSwitchTargets: nextTargets
    })
  }

  const surfaceItems: AntigravitySurface[] = surfaces.length > 0
    ? surfaces
    : getInitialSurfaces()

  return (
    <div className="gemini-targets-bar flex items-center justify-between gap-3 px-3.5 py-2 flex-wrap text-xs select-none">
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium text-ag-muted tracking-wide flex items-center gap-1.5">
          <span>Switch account in:</span>
        </span>
        {lastToggleWarning && (
          <span className="gemini-targets-warning flex items-center gap-1">
            <Info size={12} />
            {lastToggleWarning}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Antigravity switch targets">
        {surfaceItems.map((surface) => {
          const Icon = SURFACE_ICONS[surface.id] ?? AppWindow
          const isActive = activeTargets.includes(surface.id)
          const isOnlyActive = isActive && activeTargets.length <= 1

          return (
            <button
              key={surface.id}
              type="button"
              onClick={() => handleToggle(surface.id)}
              className={`gemini-target-pill inline-flex items-center gap-2 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ag-primary ${
                isActive ? 'gemini-target-pill-active' : ''
              }`}
              title={`${surface.name} (${surface.description})${surface.running ? ' · Currently running' : surface.installed ? ' · Detected' : ''}${isOnlyActive ? ' · At least one target must remain active' : ''}`}
              aria-pressed={isActive}
            >
              <span
                className={`gemini-target-dot ${
                  isActive
                    ? surface.running
                      ? 'gemini-target-dot-running'
                      : 'gemini-target-dot-active'
                    : ''
                }`}
              />
              <Icon size={13} aria-hidden="true" />
              <span>{surface.name}</span>
              {surface.running && (
                <span className="gemini-target-running-badge">
                  Running
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
