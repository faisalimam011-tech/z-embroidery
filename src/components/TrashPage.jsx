import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft, Trash2, RotateCcw, ShoppingBag, Wallet,
  Users, RefreshCw, AlertTriangle,
} from 'lucide-react';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatDeletedAt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const day = d.getDate();
  const mon = MONTH_SHORT[d.getMonth()];
  const h = d.getHours().toString().padStart(2, '0');
  const m = d.getMinutes().toString().padStart(2, '0');
  return `${day} ${mon} · ${h}:${m}`;
}

function formatDay(dateStr) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]}`;
}

function formatCurrency(val) {
  return '₹' + Math.round(val || 0).toLocaleString('en-IN');
}

const KIND_META = {
  work:    { label: 'Work Orders',     Icon: ShoppingBag, color: 'text-accent',     bg: 'bg-accent-soft',    border: 'border-accent/20'    },
  labour:  { label: 'Labour Entries',  Icon: Users,       color: 'text-amber-700',  bg: 'bg-amber-50',       border: 'border-amber-200'    },
  expense: { label: 'Expenses',        Icon: ShoppingBag, color: 'text-rose-700',   bg: 'bg-rose-50',        border: 'border-rose-200'     },
  payment: { label: 'Payments',        Icon: Wallet,      color: 'text-emerald-700',bg: 'bg-emerald-50',     border: 'border-emerald-200'  },
};

function itemSummary(kind, item) {
  if (kind === 'work') {
    return {
      title: item.clientName || 'Unknown Client',
      sub: `${formatDay(item.date)} · ${item.pieces} pcs · ${formatCurrency(item.price)}${item.designNumber ? ` · ${item.designNumber}` : ''}`,
    };
  }
  if (kind === 'labour') {
    return {
      title: item.labourName || 'Unknown Worker',
      sub: `${formatDay(item.date)} · ${item.isAbsent ? (item.isHalfDay ? 'Half Day Absent' : 'Absent') : `${formatCurrency(item.kharcha)}`}`,
    };
  }
  if (kind === 'expense') {
    return {
      title: item.productName || 'Expense',
      sub: `${formatDay(item.date)} · ${formatCurrency(item.total || item.price)}${item.category ? ` · ${item.category}` : ''}`,
    };
  }
  if (kind === 'payment') {
    return {
      title: item.clientName || 'Unknown Client',
      sub: `${formatDay(item.date)} · ${formatCurrency(item.amount)} via ${item.paymentMode || 'Cash'}`,
    };
  }
  return { title: item.id, sub: '' };
}

export default function TrashPage({ onBack, onRestore, onPermanentDelete, onFetchTrashed }) {
  const [trashed, setTrashed] = useState(null); // null = loading
  const [error, setError] = useState(null);
  const [confirmPerm, setConfirmPerm] = useState(null); // {kind, item}
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setError(null);
    setTrashed(null);
    try {
      const data = await onFetchTrashed();
      setTrashed(data);
    } catch (e) {
      setError(e.message || 'Failed to load trash.');
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const totalCount = useMemo(() => {
    if (!trashed) return 0;
    return Object.values(trashed).reduce((s, arr) => s + arr.length, 0);
  }, [trashed]);

  const handleRestore = async (kind, item) => {
    setBusyId(item.id);
    try {
      await onRestore(kind, item.id);
      setTrashed(prev => ({ ...prev, [kind]: prev[kind].filter(i => i.id !== item.id) }));
    } catch (e) {
      setError(e.message || 'Restore failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePermanentDelete = async () => {
    if (!confirmPerm) return;
    const { kind, item } = confirmPerm;
    setBusyId(item.id);
    setConfirmPerm(null);
    try {
      await onPermanentDelete(kind, item.id);
      setTrashed(prev => ({ ...prev, [kind]: prev[kind].filter(i => i.id !== item.id) }));
    } catch (e) {
      setError(e.message || 'Permanent delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-app-bg pb-28">
      {/* Header */}
      <div className="bg-app-surface border-b border-app-border sticky top-0 z-20 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="p-2 rounded-xl hover:bg-app-bg transition-colors cursor-pointer">
              <ChevronLeft className="w-5 h-5 text-t-secondary" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-[15px] font-bold text-t-primary">Recently Deleted</h2>
              <p className="text-[11px] text-t-muted">
                {trashed === null ? 'Loading…' : `${totalCount} item${totalCount !== 1 ? 's' : ''} in trash`}
              </p>
            </div>
            <button
              type="button"
              onClick={load}
              disabled={trashed === null}
              className="p-2 rounded-xl hover:bg-app-bg border border-app-border transition-colors cursor-pointer disabled:opacity-40"
              title="Refresh trash"
            >
              <RefreshCw className="w-4 h-4 text-t-muted" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Info banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-800 leading-relaxed">
            Deleted items are kept here. Tap <strong>Restore</strong> to bring them back, or <strong>Delete Forever</strong> to permanently remove. Permanent deletion cannot be undone.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 text-[12px] text-rose-700 font-medium">
            {error}
          </div>
        )}

        {/* Loading */}
        {trashed === null && !error && (
          <div className="py-16 text-center">
            <RefreshCw className="w-6 h-6 text-t-muted mx-auto mb-3 animate-spin" />
            <p className="text-[12px] text-t-muted">Loading deleted items…</p>
          </div>
        )}

        {/* Empty */}
        {trashed !== null && totalCount === 0 && (
          <div className="py-16 text-center">
            <Trash2 className="w-8 h-8 text-t-muted mx-auto mb-2 opacity-30" />
            <p className="text-sm font-medium text-t-muted">Trash is empty</p>
            <p className="text-[11px] text-t-muted mt-1">Deleted items will appear here.</p>
          </div>
        )}

        {/* Groups */}
        {trashed && Object.entries(KIND_META).map(([kind, meta]) => {
          const items = trashed[kind] || [];
          if (!items.length) return null;
          const { label, Icon, color, bg, border } = meta;
          return (
            <div key={kind} className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-app-border bg-app-bg flex items-center gap-2">
                <Icon className={`w-4 h-4 ${color}`} />
                <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider flex-1">{label}</p>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${bg} ${color} ${border}`}>{items.length}</span>
              </div>
              <div className="divide-y divide-app-border">
                {items.map(item => {
                  const { title, sub } = itemSummary(kind, item);
                  const isBusy = busyId === item.id;
                  return (
                    <div key={item.id} className={`flex items-start gap-3 px-4 py-3 ${isBusy ? 'opacity-50' : ''}`}>
                      <div className={`w-8 h-8 rounded-xl ${bg} border ${border} flex items-center justify-center shrink-0 mt-0.5`}>
                        <Icon className={`w-4 h-4 ${color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-semibold text-t-primary truncate">{title}</p>
                        <p className="text-[11px] text-t-muted truncate">{sub}</p>
                        <p className="text-[10px] text-t-muted mt-0.5 opacity-60">
                          Deleted {formatDeletedAt(item.deletedAt)}
                        </p>
                        <div className="flex gap-2 mt-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRestore(kind, item)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold hover:bg-emerald-100 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Restore
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmPerm({ kind, item })}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold hover:bg-rose-100 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete Forever
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Confirm permanent delete dialog */}
      {confirmPerm && (() => {
        const { kind, item } = confirmPerm;
        const { title } = itemSummary(kind, item);
        return (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-app-surface border border-app-border rounded-2xl p-5 max-w-sm w-full shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto mb-3">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <h3 className="text-[15px] font-bold text-t-primary text-center">Delete Forever?</h3>
              <p className="text-[12px] text-t-muted text-center mt-1.5 leading-relaxed">
                <strong className="text-t-primary">{title}</strong> will be permanently removed from the database. This cannot be undone.
              </p>
              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setConfirmPerm(null)}
                  className="flex-1 py-2 rounded-xl border border-app-border text-sm font-semibold text-t-secondary hover:bg-app-bg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePermanentDelete}
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold transition-colors cursor-pointer active:scale-95"
                >
                  Delete Forever
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
