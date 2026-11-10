import React, { useState, useMemo } from 'react';
import { X, Scissors, Edit2, Trash2, Calendar, Filter } from 'lucide-react';
import { useDeleteMode } from '../contexts/DeleteModeContext';

export default function StitchViewModal({
  isOpen,
  onClose,
  stitchData = [],
  workers = [],
  defaultWorkerName = '',
  onEdit,
  onDelete
}) {
  const deleteMode = useDeleteMode();
  const [selectedWorker, setSelectedWorker] = useState(defaultWorkerName || workers[0]?.name || '');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const thisMonthFrom = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const thisMonthTo = new Date().toISOString().slice(0, 10);
  const isThisMonth = dateFrom === thisMonthFrom && dateTo === thisMonthTo;

  // Sync when defaultWorkerName changes (modal re-opens)
  React.useEffect(() => {
    if (isOpen) {
      setSelectedWorker(defaultWorkerName || workers[0]?.name || '');
      setDateFrom('');
      setDateTo('');
    }
  }, [isOpen, defaultWorkerName]);

  const worker = useMemo(() =>
    workers.find(w => w.name === selectedWorker),
  [workers, selectedWorker]);

  const entries = useMemo(() =>
    stitchData
      .filter(s => {
        if (s.labourName !== selectedWorker) return false;
        if (dateFrom && s.date < dateFrom) return false;
        if (dateTo && s.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date)),
  [stitchData, selectedWorker, dateFrom, dateTo]);

  const totalStitches = useMemo(() =>
    entries.reduce((s, e) => s + (Number(e.stitchCount) || 0), 0),
  [entries]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-md flex flex-col max-h-[92vh] sm:max-h-[85vh] animate-slide-up">

        {/* Drag handle (mobile only) */}
        <div className="flex justify-center pt-3 sm:hidden shrink-0">
          <div className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <Scissors className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-t-primary truncate">Stitch Records</h3>
          </div>
          <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Worker selector + profile */}
        <div className="px-5 pt-3 pb-3 shrink-0 space-y-3">
          {/* Dropdown to switch worker */}
          {workers.length > 1 && (
            <select
              value={selectedWorker}
              onChange={e => setSelectedWorker(e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-t-primary focus:outline-none"
            >
              {workers.map(w => (
                <option key={w.id || w.name} value={w.name}>{w.name}</option>
              ))}
            </select>
          )}

          {/* Profile pic + name + total */}
          <div className="bg-hero text-hero-text rounded-3xl p-4 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white/15 shrink-0">
              {worker?.profilePicture
                ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-pop font-bold text-2xl">
                    {(selectedWorker || '?').charAt(0)}
                  </div>
              }
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold truncate">{selectedWorker || '—'}</p>
              <p className="text-xs text-white/70 mt-0.5">{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</p>
            </div>
          </div>

          {/* Date filter */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => { setDateFrom(thisMonthFrom); setDateTo(thisMonthTo); }}
              className={`flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-full text-xs font-semibold transition-colors active:scale-95 ${
                isThisMonth ? 'bg-accent text-accent-text' : 'bg-field text-t-secondary'
              }`}
            >
              <Filter className="w-3.5 h-3.5" /> This Month
            </button>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => { setDateFrom(''); setDateTo(''); }}
                className="px-2 min-h-[40px] text-xs font-semibold text-pop-dark"
              >
                Clear
              </button>
            )}
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="flex-1 min-w-[120px] text-xs rounded-xl px-3 py-2 text-t-primary focus:outline-none"
            />
            <span className="text-xs text-t-muted">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="flex-1 min-w-[120px] text-xs rounded-xl px-3 py-2 text-t-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Entries list */}
        <div className="flex-1 overflow-y-auto px-5 pb-2 space-y-3">
          {entries.length === 0 ? (
            <div className="py-12 text-center text-t-muted rounded-2xl bg-tint">
              <div className="w-12 h-12 rounded-xl bg-app-surface text-accent flex items-center justify-center mx-auto mb-3">
                <Scissors className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-t-secondary">No stitch records yet</p>
              <p className="text-xs mt-1">Add stitch entries from the sidebar</p>
            </div>
          ) : entries.map((entry, idx) => (
            <div key={entry.id} className={`rounded-2xl p-4 ${idx % 2 === 0 ? 'bg-app-surface' : 'bg-tint'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-accent ${idx % 2 === 0 ? 'bg-tint' : 'bg-app-surface'}`}>
                  <Scissors className="w-5 h-5" />
                </div>
                {/* Left: stitch count + date + reason */}
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-bold text-t-primary leading-none">
                    {Number(entry.stitchCount).toLocaleString('en-IN')}
                    <span className="text-xs font-semibold text-t-muted ml-1.5">stitches</span>
                  </p>
                  <p className="text-xs text-t-muted flex items-center gap-1 mt-1.5">
                    <Calendar className="w-3 h-3 shrink-0" />
                    {entry.date}
                  </p>
                  {entry.reason && (
                    <p className="text-xs text-t-secondary mt-1 leading-relaxed">{entry.reason}</p>
                  )}
                </div>

                {/* Right: edit + delete icons */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onEdit && onEdit(entry)}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-accent active:scale-95 transition-all"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {deleteMode && (
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete ${entry.stitchCount} stitch entry for ${entry.date}?`)) {
                          onDelete && onDelete(entry.id);
                        }
                      }}
                      className="w-10 h-10 flex items-center justify-center rounded-full bg-rose-50 text-rose-600 active:scale-95 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 pb-6 pt-3 shrink-0">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
