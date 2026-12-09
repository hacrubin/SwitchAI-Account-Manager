import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, ChevronDown, Loader2, LogIn, RefreshCw, Search, UserPlus, X } from 'lucide-react'
import type { AccountProvider, AppSettings, AutoRefreshStatus } from '../../types'
import { useSharedTicker } from '../../hooks/useSharedTicker'
import { formatAgo, formatTimeUntil } from '../../utils/format'

type AccountsToolbarProps = {
  accountCount: number
  provider?: AccountProvider
  refreshingAll: boolean
  addingAccount: boolean
  importingSession?: boolean
  importingAntigravity?: boolean
  appSettings: AppSettings
  autoRefreshStatus: AutoRefreshStatus | null
  searchTerm?: string
  onSearchChange?: (value: string) => void
  onAddAccount: () => void
  onCancelAddAccount: () => void
  onImportSession?: () => void
  onImportAntigravity?: () => void
  onRefreshAll: () => void
}

function refreshStatusText(settings: AppSettings, status: AutoRefreshStatus | null, now: number): string {
  if (status?.inFlight) return 'Updating limits…'
  const updated = status?.lastFinishedAt ? `Updated ${formatAgo(status.lastFinishedAt, now)}` : null
  if (!settings.autoRefreshEnabled) return updated ? `${updated} · auto-refresh off` : 'Auto-refresh off'
  const next = status?.nextRunAt && status.nextRunAt * 1000 > now
    ? `next ${formatTimeUntil(status.nextRunAt, now)}`
    : null
  return [updated, next].filter(Boolean).join(' · ') || 'Auto-refresh on'
}

export function AccountsToolbar({
  accountCount,
  provider,
  refreshingAll,
  addingAccount,
  importingSession,
  importingAntigravity = false,
  appSettings,
  autoRefreshStatus,
  searchTerm = '',
  onSearchChange,
  onAddAccount,
  onCancelAddAccount,
  onImportSession,
  onImportAntigravity,
  onRefreshAll
}: AccountsToolbarProps) {
  const isGoogle = provider === 'gemini'
  const minute = useSharedTicker()
  const isImporting = importingSession ?? importingAntigravity
  const accountActionBusy = addingAccount || isImporting
  const progress = autoRefreshStatus?.progress?.find((run) => run.provider === (provider ?? 'codex'))
  const providerRefreshing = refreshingAll || Boolean(progress)
  const handleImport = onImportSession ?? onImportAntigravity
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!dropdownOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false)
        if (dropdownRef.current?.contains(document.activeElement)) {
          dropdownRef.current.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus()
        }
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [dropdownOpen])

  return (
    <div className="accounts-toolbar flex items-center justify-between gap-3 flex-wrap">
      <div className="accounts-toolbar-primary inline-flex items-center gap-2 flex-wrap">
        {handleImport ? (
          <div className="relative inline-flex items-center" ref={dropdownRef}>
            <button
              type="button"
              className="toolbar-btn-primary"
              onClick={() => {
                if (accountActionBusy) return
                setDropdownOpen((prev) => !prev)
              }}
              disabled={accountActionBusy}
              aria-haspopup="menu"
              aria-expanded={dropdownOpen && !accountActionBusy}
              title={isGoogle ? 'Add a Gemini account' : 'Add a ChatGPT account'}
            >
              {accountActionBusy ? (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              ) : (
                <UserPlus size={15} aria-hidden="true" />
              )}
              <span>
                {addingAccount
                  ? (isGoogle ? 'Waiting for Google…' : 'Waiting for sign-in…')
                  : isImporting
                    ? 'Importing session…'
                    : 'Add account'}
              </span>
              {!accountActionBusy && (
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-150 opacity-80 ${dropdownOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              )}
            </button>

            <div
              className="account-add-menu"
              role="menu"
              inert={!dropdownOpen || accountActionBusy}
            >
              <button
                type="button"
                role="menuitem"
                className="account-add-menu-item"
                onClick={() => {
                  setDropdownOpen(false)
                  onAddAccount()
                }}
              >
                <div className="account-add-menu-icon account-add-menu-icon-primary">
                  <LogIn size={15} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="account-add-menu-title">
                    {isGoogle ? 'Sign in with Google' : 'Sign in with ChatGPT'}
                  </span>
                  <span className="text-[11px] text-ag-muted leading-snug">
                    Authorize account via browser OAuth
                  </span>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                className="account-add-menu-item"
                onClick={() => {
                  setDropdownOpen(false)
                  handleImport()
                }}
              >
                <div className="account-add-menu-icon account-add-menu-icon-success">
                  <ArrowDownToLine size={15} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="account-add-menu-title">
                    Import current session
                  </span>
                  <span className="text-[11px] text-ag-muted leading-snug">
                    {isGoogle
                      ? 'Import active Antigravity credentials'
                      : 'Import active session from ~/.codex/auth.json'}
                  </span>
                </div>
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="toolbar-btn-primary"
            onClick={onAddAccount}
            disabled={accountActionBusy}
            title={isGoogle ? 'Add a Gemini account' : 'Add a ChatGPT account'}
          >
            {addingAccount ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus size={15} aria-hidden="true" />
            )}
            {addingAccount ? 'Waiting for sign-in…' : 'Add account'}
          </button>
        )}

        {addingAccount && (
          <button
            className="toolbar-btn-secondary toolbar-btn-icon"
            onClick={onCancelAddAccount}
            title="Cancel"
            aria-label="Cancel"
            type="button"
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          className="toolbar-btn-secondary"
          onClick={onRefreshAll}
          disabled={providerRefreshing || accountCount === 0}
        >
          {providerRefreshing
            ? <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            : <RefreshCw size={14} aria-hidden="true" />}
          Refresh
        </button>
        {progress && (
          <span className="text-xs text-ag-muted" role="status">
            Processed {progress.completed} of {progress.total}
            {progress.failed > 0 ? ` · ${progress.failed} failed` : ''}
          </span>
        )}

        {onSearchChange && (
          <div className="account-search-wrapper">
            <Search size={14} className="absolute left-2.5 text-ag-muted pointer-events-none" />
            <input
              type="text"
              placeholder="Search accounts..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="account-search-input"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="account-search-clear"
                title="Clear search"
                aria-label="Clear search"
              >
                <X size={12} strokeWidth={2} />
              </button>
            )}
          </div>
        )}

        {addingAccount && (
          <span className="text-xs text-ag-muted ml-2" role="status" aria-live="polite">
            Complete sign-in in your browser. This window will update automatically.
          </span>
        )}
      </div>

      <div className="accounts-toolbar-status ml-auto text-xs text-ag-muted flex items-center gap-2.5 flex-wrap justify-end">
        <div
          className="inline-flex items-center gap-1.5 cursor-default select-none"
          title={
            autoRefreshStatus?.lastFinishedAt
              ? `Last updated: ${new Date(autoRefreshStatus.lastFinishedAt * 1000).toLocaleTimeString()}`
              : 'Auto-refresh active'
          }
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              !appSettings.autoRefreshEnabled
                ? 'status-dot-idle'
                : autoRefreshStatus?.inFlight
                  ? 'bg-ag-primary'
                  : 'bg-ag-success'
            }`}
          />
          <span className="text-ag-muted">{refreshStatusText(appSettings, autoRefreshStatus, minute * 60_000)}</span>
        </div>
      </div>
    </div>
  )
}
