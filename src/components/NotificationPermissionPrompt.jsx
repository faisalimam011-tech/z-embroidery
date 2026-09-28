import React, { useState } from 'react';
import { Bell, X } from 'lucide-react';

export default function NotificationPermissionPrompt({ onEnable, onDismiss }) {
  const [loading, setLoading] = useState(false);

  const handleEnable = async () => {
    setLoading(true);
    await onEnable();
    setLoading(false);
  };

  return (
    <div className="p-3.5 bg-app-surface border border-app-border rounded-2xl shadow-sm flex items-start gap-3 animate-in slide-in-from-top-2 fade-in duration-200">
      <div className="w-9 h-9 rounded-xl bg-accent-soft flex items-center justify-center shrink-0 mt-0.5">
        <Bell className="w-4 h-4 text-accent" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-t-primary leading-tight">Shift Change Alerts</p>
        <p className="text-[11px] text-t-muted mt-0.5 leading-relaxed">
          Get notified when the active worker changes shift — even when the app is closed.
        </p>
        <div className="flex items-center gap-2 mt-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={handleEnable}
            className="h-8 px-3.5 rounded-xl text-[12px] font-semibold bg-accent hover:bg-accent-dark text-accent-text flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            {loading ? 'Enabling…' : 'Enable Alerts'}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="h-8 px-3 rounded-xl text-[12px] font-medium text-t-muted hover:bg-app-bg border border-app-border transition-all cursor-pointer"
          >
            Not now
          </button>
        </div>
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
