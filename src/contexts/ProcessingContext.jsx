import React, { createContext, useContext, useRef, useState } from 'react';

const ProcessingContext = createContext(null);

export function ProcessingProvider({ children }) {
  const [state, setState] = useState(null);
  const timerRef = useRef(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const showProcessing = (title, message = 'Please wait...') => {
    clearTimer();
    setState({ type: 'loading', title, message });
  };

  // options.actions: array of { label, onClick, primary? } — when present, overlay stays
  // open until an action is clicked (no auto-dismiss).
  const showSuccess = (title, message, { delayMs = 650, actions = null } = {}) => {
    clearTimer();
    setState({ type: 'success', title, message, actions });
    if (!actions) {
      timerRef.current = setTimeout(() => {
        setState(null);
        timerRef.current = null;
      }, delayMs);
    }
  };

  const showError = (title, message, delayMs = 2500) => {
    clearTimer();
    setState({ type: 'error', title, message });
    timerRef.current = setTimeout(() => {
      setState(null);
      timerRef.current = null;
    }, delayMs);
  };

  const hide = () => {
    clearTimer();
    setState(null);
  };

  return (
    <ProcessingContext.Provider value={{ state, showProcessing, showSuccess, showError, hide }}>
      {children}
    </ProcessingContext.Provider>
  );
}

export const useProcessing = () => {
  const ctx = useContext(ProcessingContext);
  if (!ctx) throw new Error('useProcessing must be used inside ProcessingProvider');
  return ctx;
};
