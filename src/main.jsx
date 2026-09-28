import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { ProcessingProvider } from './contexts/ProcessingContext.jsx'
import { registerServiceWorker } from './utils/pushNotifications.js'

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
        <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center text-3xl mb-4 shadow-lg shadow-indigo-500/30">
            🧵
          </div>
          <h2 className="text-xl font-bold mb-2">Z. Embroidery</h2>
          <p className="text-sm text-slate-300 max-w-sm mb-6">
            Ek chota technical issue aaya hai. Kripya niche diye gaye button se page refresh karein, aapka sara data surakshit hai.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-md transition-all active:scale-95 text-sm"
          >
            🔄 Refresh App
          </button>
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

