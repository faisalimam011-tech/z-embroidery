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
    <div className="p-4 bg-tint rounded-3xl flex items-start gap-3">
      <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
        <Bell className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-base font-bold text-t-primary leading-tight">Shift Change Alerts</p>
        <p className="text-xs text-t-secondary mt-1 leading-relaxed">
          Get notified when the active worker changes shift — even when the app is closed.
        </p>
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <button
            type="button"
            disabled={loading}
            onClick={handleEnable}
            className="min-h-[40px] px-3.5 rounded-full text-t13 font-semibold whitespace-nowrap bg-accent text-accent-text flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {loading ? 'Enabling…' : 'Enable Alerts'}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[40px] px-3.5 rounded-full text-t13 font-semibold whitespace-nowrap bg-app-surface text-t-secondary transition-all active:scale-95 cursor-pointer"
          >
            Not now
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="w-8 h-8 flex items-center justify-center rounded-full bg-app-surface text-t-muted transition-colors shrink-0 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
