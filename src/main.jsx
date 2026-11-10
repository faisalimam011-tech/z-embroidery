import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { ProcessingProvider } from './contexts/ProcessingContext.jsx'
import { registerServiceWorker } from './utils/pushNotifications.js'
import { applyTheme, readStoredTheme, applyFontScale, readStoredFontScale } from './utils/themes.js'
import { Shirt, RefreshCw } from 'lucide-react'

// Write the colour variables and text size before the first paint so there is no flash of the wrong look.
applyTheme(readStoredTheme())
applyFontScale(readStoredFontScale())

// Register service worker for push notifications
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { registerServiceWorker(); });
}

// Aggressively remove Netlify badge/feedback widget if injected by Netlify
const removeNetlifyBadge = () => {
  const selectors = [
    '[data-netlify-deploy-id]',
    '#netlify-badge',
    '.netlify-badge',
    '[class*="netlify-badge"]',
    '[id*="netlify-badge"]',
    '[class*="netlify-drawer"]',
    '[id*="netlify-drawer"]',
    'iframe[src*="netlify"]',
    'iframe[title*="Netlify"]',
    'netlify-drawer',
    'div[data-testid="netlify-drawer"]'
  ];
  selectors.forEach(sel => {
    document.querySelectorAll(sel).forEach(el => el.remove());
  });
  // Also scan any floating buttons/divs containing "Netlify"
  document.querySelectorAll('div, a, button').forEach(el => {
    if (el.innerText && (el.innerText.includes('Powered by Netlify') || el.innerText.includes('netlify'))) {
      if (el.style.position === 'fixed' || el.style.position === 'absolute' || window.getComputedStyle(el).position === 'fixed') {
        el.remove();
      }
    }
  });
};

// Run immediately and periodically/via MutationObserver
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', removeNetlifyBadge);
  window.addEventListener('load', removeNetlifyBadge);
  setInterval(removeNetlifyBadge, 1000);
  const observer = new MutationObserver(removeNetlifyBadge);
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("App Crash Caught by ErrorBoundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-app-bg text-t-primary flex flex-col items-center justify-center p-4 text-center">
          <div className="w-full max-w-sm bg-app-surface rounded-3xl p-6 flex flex-col items-center shadow-lg">
            <div className="w-16 h-16 rounded-2xl bg-hero text-pop flex items-center justify-center mb-4">
              <Shirt className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold mb-2 text-t-primary">Z. Embroidery</h2>
            <p className="text-sm text-t-secondary max-w-sm mb-6">
              Ek chota technical issue aaya hai. Kripya niche diye gaye button se page refresh karein, aapka sara data surakshit hai.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-accent text-accent-text font-semibold rounded-full transition-all active:scale-95 text-sm flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ProcessingProvider>
        <App />
      </ProcessingProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)

