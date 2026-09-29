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
        background: 'rgba(0,0,0,0.38)',
        backdropFilter: 'blur(3px)',
        WebkitBackdropFilter: 'blur(3px)',
      }}
    >
      <div
        className="bg-app-surface border border-app-border shadow-2xl flex flex-col items-center justify-center gap-4 px-7 py-8"
        style={{ width: hasActions ? 300 : 270, minHeight: 165, borderRadius: 18 }}
      >
        {state.type === 'loading' && (
          <>
            <div
              className="shrink-0 animate-spin"
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                border: '4px solid var(--app-border)',
                borderTopColor: 'var(--accent)',
              }}
            />
            <div className="text-center">
              <p className="text-[15px] font-semibold text-t-primary leading-snug">{state.title}</p>
              {state.message && (
                <p className="text-[12px] text-t-muted mt-1">{state.message}</p>
              )}
            </div>
          </>
        )}

        {state.type === 'success' && (
          <>
            <CheckCircle2 className="w-11 h-11 text-emerald-500 shrink-0" />
            <div className="text-center">
              <p className="text-[15px] font-semibold text-t-primary leading-snug">{state.title}</p>
              {state.message && (
                <p className="text-[12px] text-t-muted mt-1 whitespace-pre-line">{state.message}</p>
              )}
            </div>
            {hasActions && (
              <div className="flex flex-col gap-2 w-full mt-1">
                {state.actions.map((action, i) => (
                  <button
                    key={i}
                    onClick={action.onClick}
                    className={`w-full py-2.5 rounded-xl text-[13px] font-semibold transition-colors ${
                      action.primary
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'border border-app-border text-t-secondary hover:bg-app-bg'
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
            <AlertTriangle className="w-11 h-11 text-rose-500 shrink-0" />
            <div className="text-center">
              <p className="text-[15px] font-semibold text-t-primary leading-snug">{state.title}</p>
              {state.message && (
                <p className="text-[12px] text-t-muted mt-1">{state.message}</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
