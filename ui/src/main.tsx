import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { PrivacyProvider } from './context/PrivacyContext.tsx'
import { applyThemeToDocument, readCachedTheme } from './utils/theme.ts'

applyThemeToDocument(readCachedTheme())

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled UI error caught by ErrorBoundary:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          height: '100vh',
          width: '100vw',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--ag-bg, #111214)',
          color: 'rgb(var(--ag-text, 241 243 245))',
          padding: '24px',
          boxSizing: 'border-box',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
        }}>
          <div style={{
            maxWidth: '540px',
            width: '100%',
            backgroundColor: 'rgb(var(--ag-card, 23 24 28))',
            border: '1px solid var(--ag-danger-border, rgba(239, 68, 68, 0.35))',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: 'var(--shadow-dialog, 0 16px 40px rgba(0, 0, 0, 0.35))'
          }}>
            <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--ag-danger-text, #ef4444)', margin: '0 0 8px 0' }}>
              Something went wrong
            </h2>
            <p style={{ fontSize: '13px', color: 'rgb(var(--ag-muted, 139 147 161))', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              An unexpected error occurred while rendering the interface.
            </p>
            {this.state.error && (
              <pre style={{
                fontSize: '11px',
                backgroundColor: 'var(--ag-well-bg, rgba(0, 0, 0, 0.16))',
                padding: '12px',
                borderRadius: '8px',
                color: 'var(--ag-danger-text, #fca5a5)',
                overflowX: 'auto',
                marginBottom: '16px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all'
              }}>
                {this.state.error.message || String(this.state.error)}
              </pre>
            )}
            <button
              onClick={() => window.location.reload()}
              style={{
                backgroundColor: 'rgb(var(--ag-primary, 37 99 235))',
                color: '#ffffff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              Reload
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <PrivacyProvider>
        <App />
      </PrivacyProvider>
    </ErrorBoundary>
  </StrictMode>,
)
