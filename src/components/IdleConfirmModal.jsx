import React from 'react';
import { X, PauseCircle, PlayCircle } from 'lucide-react';

export default function IdleConfirmModal({ isOpen, onClose, onConfirm, mode, workerName }) {
  if (!isOpen) return null;

  const isStart = mode === 'start';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-xs border border-slate-100 animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`bg-gradient-to-r ${isStart ? 'from-slate-600 to-slate-500' : 'from-emerald-600 to-teal-500'} px-5 py-4 rounded-t-2xl flex items-center justify-between text-white`}>
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-lg">
              {isStart ? <PauseCircle className="w-4 h-4" /> : <PlayCircle className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-bold text-sm leading-none">
                {isStart ? 'Start Idle Time' : 'Resume Work'}
              </h3>
              <p className="text-xs text-white/80 mt-0.5">{workerName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4">
          <p className="text-sm text-slate-700 leading-relaxed">
            {isStart
              ? `Mark ${workerName} as IDLE? Idle timer will start immediately.`
              : `Resume work for ${workerName}? This idle session will be closed.`}
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              isStart ? 'bg-slate-700 hover:bg-slate-800' : 'bg-emerald-600 hover:bg-emerald-700'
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
