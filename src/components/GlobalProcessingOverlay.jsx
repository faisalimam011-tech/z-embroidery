import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { useProcessing } from '../contexts/ProcessingContext';

export default function GlobalProcessingOverlay() {
  const { state } = useProcessing();

  useEffect(() => {
    if (state) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [state]);

  if (!state) return null;

  const hasActions = state.type === 'success' && Array.isArray(state.actions) && state.actions.length > 0;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.4)',
      }}
    >
      <div
        className="bg-app-surface rounded-3xl shadow-lg flex flex-col items-center justify-center gap-4 p-6 animate-bounce-in"
        style={{ width: hasActions ? 300 : 270, minHeight: 165 }}
      >
        {state.type === 'loading' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-tint flex items-center justify-center shrink-0">
              <div
                className="shrink-0 animate-spin"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  border: '4px solid var(--field-bg)',
                  borderTopColor: 'var(--pop)',
                }}
              />
            </div>
            <div className="text-center">
              <p className="text-base font-bold text-t-primary leading-snug">{state.title}</p>
              {state.message && (
                <p className="text-xs text-t-muted mt-1">{state.message}</p>
              )}
            </div>
          </>
        )}

        {state.type === 'success' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="text-center">
              <p className="text-base font-bold text-t-primary leading-snug">{state.title}</p>
              {state.message && (
                <p className="text-xs text-t-muted mt-1 whitespace-pre-line">{state.message}</p>
              )}
            </div>
            {hasActions && (
              <div className="flex flex-col gap-2 w-full mt-1">
                {state.actions.map((action, i) => (
                  <button
                    key={i}
                    onClick={action.onClick}
                    className={`w-full min-h-[44px] py-2.5 rounded-full text-sm font-semibold active:scale-95 transition-all ${
                      action.primary
                        ? 'bg-accent text-accent-text'
                        : 'bg-field text-t-primary'
                    }`}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {state.type === 'error' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="text-center">
              <p className="text-base font-bold text-t-primary leading-snug">{state.title}</p>
              {state.message && (
                <p className="text-xs text-t-muted mt-1">{state.message}</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
