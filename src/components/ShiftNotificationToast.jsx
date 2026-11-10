import React, { useEffect } from 'react';
import { Sun, Moon, X, AlertTriangle } from 'lucide-react';

export default function ShiftNotificationToast({ notification, onDismiss }) {
  useEffect(() => {
    if (!notification) return;
    const t = setTimeout(onDismiss, 5000);
    return () => clearTimeout(t);
  }, [notification, onDismiss]);

  if (!notification) return null;

  return (
    <div
      className="ze-toast-enter bg-app-surface rounded-3xl shadow-lg flex items-start gap-3"
      style={{
        position: 'fixed',
        top: 'calc(max(env(safe-area-inset-top, 0px), 8px) + 64px)',
        left: 12,
        right: 12,
        zIndex: 300,
        padding: '16px',
      }}
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
          notification.isAlert ? 'bg-rose-50 text-rose-600' : notification.isDay ? 'bg-tint text-pop-dark' : 'bg-hero text-pop'
        }`}
      >
        {notification.isAlert
          ? <AlertTriangle className="w-5 h-5" />
          : notification.isDay
            ? <Sun className="w-5 h-5" />
            : <Moon className="w-5 h-5" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-t-primary leading-tight">{notification.title}</p>
        <p className="text-xs text-t-muted mt-1">{notification.body}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="w-8 h-8 flex items-center justify-center rounded-full bg-field text-t-muted transition-colors shrink-0 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
