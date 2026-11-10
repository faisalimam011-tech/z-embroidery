import React from 'react';
import { X, PauseCircle, PlayCircle } from 'lucide-react';

export default function IdleConfirmModal({ isOpen, onClose, onConfirm, mode, workerName }) {
  if (!isOpen) return null;

  const isStart = mode === 'start';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-app-surface rounded-3xl p-5 shadow-lg w-full max-w-xs animate-bounce-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isStart ? 'bg-tint text-accent' : 'bg-emerald-100 text-emerald-600'
            }`}>
              {isStart ? <PauseCircle className="w-5 h-5" /> : <PlayCircle className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-t-primary leading-tight">
                {isStart ? 'Start Idle Time' : 'Resume Work'}
              </h3>
              <p className="text-xs text-t-muted mt-0.5 truncate">{workerName}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="mt-4 rounded-2xl bg-tint px-4 py-3">
          <p className="text-sm text-t-primary leading-relaxed">
            {isStart
              ? `Mark ${workerName} as IDLE? Idle timer will start immediately.`
              : `Resume work for ${workerName}? This idle session will be closed.`}
          </p>
        </div>

        {/* Footer */}
        <div className="mt-5 flex gap-2.5">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-3 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
              isStart ? 'bg-accent text-accent-text' : 'bg-pop text-white'
            }`}
          >
            {isStart ? <PauseCircle className="w-4 h-4" /> : <PlayCircle className="w-4 h-4" />}
            {isStart ? 'Start Idle' : 'Resume Work'}
          </button>
        </div>
      </div>
    </div>
  );
}
