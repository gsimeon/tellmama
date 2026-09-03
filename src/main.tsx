import React, { Component, ErrorInfo, ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('MAMA App runtime error caught by boundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          backgroundColor: '#070A08',
          color: '#E0E7E0',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
          <div style={{
            maxWidth: '540px',
            width: '100%',
            backgroundColor: '#111712',
            border: '1px solid #10B981',
            borderRadius: '12px',
            padding: '28px',
            textAlign: 'center',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
          }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>🩺</div>
            <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#34D399', marginBottom: '8px' }}>
              MAMA Initialization Notice
            </h2>
            <p style={{ fontSize: '14px', color: '#9CA3AF', marginBottom: '18px', lineHeight: 1.6 }}>
              The application encountered an unexpected runtime error. You can reset local storage to clear any stale cache and reload.
            </p>
            {this.state.error && (
              <pre style={{
                background: '#040604',
                border: '1px solid #27272A',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#F87171',
                overflowX: 'auto',
                textAlign: 'left',
                marginBottom: '20px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}>
                {this.state.error.message || String(this.state.error)}
              </pre>
            )}
            <button
              onClick={() => {
                try {
                  localStorage.removeItem('mama_active_tab');
                  localStorage.removeItem('mama_session_state');
                } catch (e) {
                  // ignore
                }
                window.location.reload();
              }}
              style={{
                backgroundColor: '#10B981',
                color: '#042F1E',
                border: 'none',
                padding: '10px 24px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              Reset &amp; Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
