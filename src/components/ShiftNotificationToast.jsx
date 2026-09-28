import React, { useEffect } from 'react';
import { Sun, Moon, X } from 'lucide-react';

export default function ShiftNotificationToast({ notification, onDismiss }) {
  useEffect(() => {
    if (!notification) return;
    const t = setTimeout(onDismiss, 5000);
    return () => clearTimeout(t);
  }, [notification, onDismiss]);

  if (!notification) return null;

  return (
    <div
      className="ze-toast-enter bg-app-surface border border-app-border rounded-2xl shadow-xl flex items-start gap-3"
      style={{
        position: 'fixed',
        top: 'calc(max(env(safe-area-inset-top, 0px), 8px) + 64px)',
        left: 12,
        right: 12,
        zIndex: 300,
        padding: '14px',
      }}
    >
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
          notification.isDay ? 'bg-sky-100' : 'bg-indigo-100'
        }`}
      >
        {notification.isDay
          ? <Sun className="w-4 h-4 text-sky-600" />
          : <Moon className="w-4 h-4 text-indigo-600" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-t-primary leading-tight">{notification.title}</p>
        <p className="text-[11px] text-t-muted mt-0.5">{notification.body}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="p-1 rounded-lg hover:bg-app-bg text-t-muted transition-colors shrink-0 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
