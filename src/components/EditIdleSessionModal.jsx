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
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-sm max-h-[92vh] overflow-y-auto animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile only) */}
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-t-primary leading-tight">Edit Idle Session</h3>
              <p className="text-xs text-t-muted mt-0.5 truncate">{session.labourName} · {session.businessDate}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-t-muted mb-1.5">
              Idle Start
            </label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={e => { setStartTime(e.target.value); setError(''); }}
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-t-muted mb-1.5">
              Idle End
            </label>
            <input
              type="datetime-local"
              value={endTime}
              onChange={e => { setEndTime(e.target.value); setError(''); }}
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none"
            />
          </div>

          {duration && !error && (
            <div className="flex items-center gap-3 px-3 py-2.5 bg-tint rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <span className="text-sm font-semibold text-t-primary">Duration: {duration}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-t-muted mb-1.5">
              Note <span className="font-normal text-t-muted">(optional)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Reason for idle time..."
              maxLength={120}
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 font-medium">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pb-6 flex gap-2.5">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !isValid}
            className="flex-1 py-3 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
