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
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md border border-slate-100 flex flex-col max-h-[92vh] sm:max-h-[85vh] animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">

        {/* Header */}
        <div className="bg-gradient-to-r from-sky-600 to-blue-600 px-5 py-3.5 flex items-center justify-between text-white shrink-0 rounded-t-3xl sm:rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-lg">
              <Scissors className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-base">Stitch Records</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Worker selector + profile */}
        <div className="px-5 pt-4 pb-3 shrink-0 border-b border-slate-100">
          {/* Dropdown to switch worker */}
          {workers.length > 1 && (
            <select
              value={selectedWorker}
              onChange={e => setSelectedWorker(e.target.value)}
              className="w-full mb-3 px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 bg-white"
            >
              {workers.map(w => (
                <option key={w.id || w.name} value={w.name}>{w.name}</option>
              ))}
            </select>
          )}

          {/* Profile pic + name + total */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden border-4 border-sky-100 shadow-md shrink-0">
              {worker?.profilePicture
                ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center bg-sky-100 text-sky-700 font-black text-2xl">
                    {(selectedWorker || '?').charAt(0)}
                  </div>
              }
            </div>
            <div>
              <p className="text-lg font-black text-slate-800">{selectedWorker || '—'}</p>
              <p className="text-xs text-slate-500 mt-0.5">{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</p>
            </div>
          </div>

          {/* Date filter */}
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <button
              onClick={() => { setDateFrom(thisMonthFrom); setDateTo(thisMonthTo); }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                isThisMonth ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Filter className="w-3 h-3" /> This Month
            </button>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => { setDateFrom(''); setDateTo(''); }}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 transition-colors"
              >
                Clear
              </button>
            )}
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="text-[11px] border border-slate-200 rounded-lg px-2 py-1 text-slate-700 focus:outline-none focus:border-sky-400 bg-white"
            />
            <span className="text-[11px] text-slate-400">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="text-[11px] border border-slate-200 rounded-lg px-2 py-1 text-slate-700 focus:outline-none focus:border-sky-400 bg-white"
            />
          </div>
        </div>

        {/* Entries list */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {entries.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <Scissors className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-medium">No stitch records yet</p>
              <p className="text-xs mt-1">Add stitch entries from the sidebar</p>
            </div>
          ) : entries.map((entry) => (
            <div key={entry.id} className="px-5 py-3.5">
              <div className="flex items-start justify-between gap-3">
                {/* Left: stitch count + date + reason */}
                <div className="flex-1 min-w-0">
                  <p className="text-xl font-black text-slate-800 leading-none">
                    {Number(entry.stitchCount).toLocaleString('en-IN')}
                    <span className="text-xs font-semibold text-slate-400 ml-1.5">stitches</span>
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    <Calendar className="w-3 h-3 shrink-0" />
                    {entry.date}
                  </p>
                  {entry.reason && (
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{entry.reason}</p>
                  )}
                </div>

                {/* Right: edit + delete icons */}
                <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                  <button
                    onClick={() => onEdit && onEdit(entry)}
                    className="p-1.5 rounded-lg text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {deleteMode && (
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete ${entry.stitchCount} stitch entry for ${entry.date}?`)) {
                          onDelete && onDelete(entry.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 pb-6 pt-3 border-t border-slate-100 shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
