import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft, Trash2, RotateCcw, ShoppingBag, Wallet,
  Users, RefreshCw, AlertTriangle, X,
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
  work:    { label: 'Work Orders',     Icon: ShoppingBag, color: 'text-accent',      bg: 'bg-tint'        },
  labour:  { label: 'Labour Entries',  Icon: Users,       color: 'text-pop-dark',    bg: 'bg-pop-soft'    },
  expense: { label: 'Expenses',        Icon: ShoppingBag, color: 'text-rose-600',    bg: 'bg-rose-50'     },
  payment: { label: 'Payments',        Icon: Wallet,      color: 'text-emerald-600', bg: 'bg-emerald-50'  },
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
      <div className="bg-app-bg sticky top-0 z-20 px-4 pt-3 pb-2">
        <div className="max-w-2xl mx-auto bg-app-surface rounded-2xl p-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-t-primary leading-tight">Recently Deleted</h2>
              <p className="text-xs text-t-muted">
                {trashed === null ? 'Loading…' : `${totalCount} item${totalCount !== 1 ? 's' : ''} in trash`}
              </p>
            </div>
            <button
              type="button"
              onClick={load}
              disabled={trashed === null}
              className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer disabled:opacity-40"
              title="Refresh trash"
              aria-label="Refresh trash"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-5">
        {/* Info banner */}
        <div className="bg-tint rounded-2xl p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-xs text-t-secondary leading-relaxed pt-0.5">
            Deleted items are kept here. Tap <strong className="text-t-primary">Restore</strong> to bring them back, or <strong className="text-t-primary">Delete Forever</strong> to permanently remove. Permanent deletion cannot be undone.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-rose-50 rounded-2xl px-4 py-3 text-xs text-rose-600 font-medium">
            {error}
          </div>
        )}

        {/* Loading */}
        {trashed === null && !error && (
          <div className="py-16 text-center">
            <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-3">
              <RefreshCw className="w-6 h-6 animate-spin" />
            </div>
            <p className="text-xs text-t-muted">Loading deleted items…</p>
          </div>
        )}

        {/* Empty */}
        {trashed !== null && totalCount === 0 && (
          <div className="py-16 text-center">
            <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-t-primary">Trash is empty</p>
            <p className="text-xs text-t-muted mt-1">Deleted items will appear here.</p>
          </div>
        )}

        {/* Groups */}
        {trashed && Object.entries(KIND_META).map(([kind, meta]) => {
          const items = trashed[kind] || [];
          if (!items.length) return null;
          const { label, Icon, color, bg } = meta;
          return (
            <section key={kind}>
              <div className="flex items-center justify-between mb-3 px-1">
                <p className="text-base font-bold text-t-primary">{label}</p>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${bg} ${color}`}>{items.length}</span>
              </div>
              <div className="space-y-3">
                {items.map((item, idx) => {
                  const { title, sub } = itemSummary(kind, item);
                  const isBusy = busyId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center gap-3 p-4 rounded-2xl ${idx % 2 === 0 ? 'bg-app-surface' : 'bg-tint'} ${isBusy ? 'opacity-50' : ''}`}
                    >
                      <div className={`w-10 h-10 rounded-xl ${idx % 2 === 0 ? bg : 'bg-app-surface'} flex items-center justify-center shrink-0`}>
                        <Icon className={`w-5 h-5 ${color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-t-primary truncate">{title}</p>
                        <p className="text-xs text-t-secondary truncate">{sub}</p>
                        <p className="text-t10 text-t-muted mt-0.5">
                          Deleted {formatDeletedAt(item.deletedAt)}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRestore(kind, item)}
                          title="Restore"
                          aria-label="Restore"
                          className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmPerm({ kind, item })}
                          title="Delete Forever"
                          aria-label="Delete Forever"
                          className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Confirm permanent delete dialog */}
      {confirmPerm && (() => {
        const { kind, item } = confirmPerm;
        const { title } = itemSummary(kind, item);
        return (
          <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
            <div className="bg-app-surface rounded-t-3xl sm:rounded-3xl sm:max-w-sm w-full shadow-lg animate-slide-up">
              {/* Drag handle (mobile bottom sheet) */}
              <div className="sm:hidden flex justify-center pt-3">
                <span className="w-10 h-1 rounded-full bg-field" />
              </div>
              <div className="px-5 pt-4 sm:pt-5 pb-safe-bottom">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5">
                    <h3 className="text-base font-bold text-t-primary leading-tight">Delete Forever?</h3>
                    <p className="text-xs text-t-secondary mt-1.5 leading-relaxed">
                      <strong className="text-t-primary">{title}</strong> will be permanently removed from the database. This cannot be undone.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmPerm(null)}
                    aria-label="Close"
                    className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex gap-3 mt-5">
                  <button
                    type="button"
                    onClick={() => setConfirmPerm(null)}
                    className="flex-1 py-3 rounded-full bg-field text-t-primary text-sm font-semibold active:scale-95 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handlePermanentDelete}
                    className="flex-1 py-3 rounded-full bg-rose-50 text-rose-600 text-sm font-bold active:scale-95 transition-all cursor-pointer"
                  >
                    Delete Forever
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
