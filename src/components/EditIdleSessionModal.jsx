import React, { useState, useEffect } from 'react';
import { X, Clock } from 'lucide-react';

function formatDuration(startIso, endIso) {
  if (!startIso || !endIso) return null;
  const secs = Math.max(0, Math.floor((new Date(endIso) - new Date(startIso)) / 1000));
  if (secs <= 0) return null;
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

function toDatetimeLocal(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EditIdleSessionModal({ isOpen, onClose, onSave, session }) {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && session) {
      setStartTime(toDatetimeLocal(session.idleStart));
      setEndTime(session.idleEnd ? toDatetimeLocal(session.idleEnd) : '');
      setNote(session.note || '');
      setError('');
      setIsSaving(false);
    }
  }, [isOpen, session]);

  if (!isOpen || !session) return null;

  const startIso = startTime ? new Date(startTime).toISOString() : '';
  const endIso = endTime ? new Date(endTime).toISOString() : '';
  const duration = startIso && endIso ? formatDuration(startIso, endIso) : null;

  const endAfterStart = startIso && endIso && new Date(endIso) > new Date(startIso);
  const endNotFuture = endIso && new Date(endIso) <= Date.now() + 60000;
  const isValid = startIso && endIso && endAfterStart && endNotFuture;

  const handleSave = async () => {
    if (!startTime) { setError('Start time is required.'); return; }
    if (!endTime) { setError('End time is required.'); return; }
    if (!endAfterStart) { setError('End time must be after start time.'); return; }
    if (!endNotFuture) { setError('End time cannot be in the future.'); return; }
    setError('');
    setIsSaving(true);
    try {
      await onSave({ id: session.id, idleStart: startIso, idleEnd: endIso, note: note.trim() || null });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-100 animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-600 to-slate-500 px-5 py-4 rounded-t-2xl flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-none">Edit Idle Session</h3>
              <p className="text-xs text-white/80 mt-0.5">{session.labourName} · {session.businessDate}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Idle Start
            </label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={e => { setStartTime(e.target.value); setError(''); }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Idle End
            </label>
            <input
              type="datetime-local"
              value={endTime}
              onChange={e => { setEndTime(e.target.value); setError(''); }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
            />
          </div>

          {duration && !error && (
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200">
              <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="text-xs font-semibold text-slate-700">Duration: {duration}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Note <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Reason for idle time..."
              maxLength={120}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 font-medium">{error}</p>
          )}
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
            onClick={handleSave}
            disabled={isSaving || !isValid}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-700 hover:bg-slate-800 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
