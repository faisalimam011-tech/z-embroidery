import React, { useState } from 'react';
import { CheckCircle2, ArrowLeft, IndianRupee } from 'lucide-react';
import { getThumbUrl } from '../utils/supabaseStorage';

function billedAmount(item) {
  return Number(item.totalPrice) || Number(item.pieces) * Number(item.price) || 0;
}

function inr(n) {
  return '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
}

/**
 * Full-screen review sheet that appears when the user clicks "Settle" from the compact bar.
 * Shows all selected works with details, total, and a "Settle Down" confirm flow.
 */
export default function SettlementReviewSheet({
  isOpen,
  onClose,
  clientName,
  selectedItems = [],
  clientPhotos = {},
  onConfirm,
  onWhatsApp,
  isSharing = false,
  summary = null,
}) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [settling, setSettling] = useState(false);

  const total = selectedItems.reduce((s, it) => s + billedAmount(it), 0);

  const handleSettle = async () => {
    if (settling) return;
    setSettling(true);
    setShowConfirm(false);
    try {
      await onConfirm(selectedItems);
    } finally {
      setSettling(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Full-screen overlay */}
      <div className="fixed inset-0 z-[120] flex flex-col bg-app-bg animate-in slide-in-from-bottom duration-250">

        {/* ── Header ── */}
        <div className="bg-hero text-hero-text rounded-b-3xl px-4 py-4 flex items-center gap-3 shrink-0 safe-top">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer active:scale-95"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-pop text-white text-sm font-bold">
              {clientPhotos[clientName]
                ? <img src={clientPhotos[clientName]} alt="" className="w-full h-full object-cover" />
                : clientName?.charAt(0) ?? '?'}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm leading-tight truncate">{clientName}</p>
              <p className="text-t11 text-white/70 mt-0.5">{selectedItems.length} work{selectedItems.length !== 1 ? 's' : ''} selected</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-t10 text-white/70 uppercase font-semibold">Total</p>
            <p className="text-lg font-bold leading-none">{inr(total)}</p>
          </div>
        </div>

        {/* ── Work list ── */}
        <div className="flex-1 overflow-y-auto">
          {selectedItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-t-muted gap-3">
              <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center">
                <IndianRupee className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium">No works selected</p>
            </div>
          ) : (
            <div className="px-4 py-4 space-y-3">
              {selectedItems.map((item, idx) => {
                const amt = billedAmount(item);
                const imgs = Array.isArray(item.imageUrls) ? item.imageUrls : item.imageUrl ? [item.imageUrl] : [];
                const thumb = imgs.length > 0 ? (getThumbUrl(imgs[0]) || imgs[0]) : null;
                const tinted = idx % 2 === 1;
                return (
                  <div key={item.id} className={`rounded-2xl p-3.5 flex items-start gap-3 ${tinted ? 'bg-tint' : 'bg-app-surface'}`}>
                    {/* Thumbnail */}
                    {thumb ? (
                      <img src={thumb} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0" loading="lazy" />
                    ) : (
                      <div className={`w-14 h-14 rounded-xl shrink-0 flex items-center justify-center text-accent font-bold text-lg ${tinted ? 'bg-app-surface' : 'bg-tint'}`}>
                        {idx + 1}
                      </div>
                    )}

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className="text-xs font-bold text-t-primary">#{idx + 1}</span>
                        <span className="text-xs text-t-muted">{item.date}</span>
                        {item.addaNumber && (
                          <span className="text-t10 font-semibold bg-pop-soft text-pop-dark px-2 py-0.5 rounded-full">
                            Adda #{item.addaNumber}
                          </span>
                        )}
                        {item.designNumber && (
                          <span className="text-t10 font-semibold bg-field text-t-secondary px-2 py-0.5 rounded-full">
                            {item.designNumber}
                          </span>
                        )}
                      </div>
                      <p className="text-t11 text-t-secondary">
                        {item.pieces} pcs × ₹{item.price}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </p>
                      {item.clientName && item.clientName !== clientName && (
                        <p className="text-t10 text-t-muted mt-0.5">{item.clientName}</p>
                      )}
                    </div>

                    {/* Amount */}
                    <div className="text-right shrink-0">
                      <p className="text-base font-bold text-t-primary">{inr(amt)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-4 pt-4 pb-4 bg-app-surface rounded-t-3xl shadow-lg shrink-0 safe-bottom">
          {/* Total row */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <IndianRupee className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-t-secondary font-semibold uppercase tracking-wide">Grand Total</p>
                <p className="text-xs text-t-muted">{selectedItems.length} works</p>
              </div>
            </div>
            <p className="text-2xl font-bold text-t-primary">{inr(total)}</p>
          </div>

          {summary && <div className="mb-3">{summary}</div>}

          <div className="flex gap-2.5">
            {onWhatsApp && (
              <button
                type="button"
                onClick={onWhatsApp}
                disabled={isSharing || selectedItems.length === 0}
                className="shrink-0 px-5 py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-semibold text-sm transition-all flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-wait cursor-pointer"
              >
                {isSharing ? (
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                )}
                <span>{isSharing ? 'Loading…' : 'WhatsApp'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              disabled={selectedItems.length === 0 || settling}
              className="flex-1 py-3.5 rounded-full bg-pop hover:opacity-90 active:scale-95 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              {settling ? 'Settling…' : 'Settle Down'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Final Confirmation Popup ── */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setShowConfirm(false)}
        >
          <div
            className="bg-app-surface rounded-3xl p-5 max-w-xs w-full shadow-lg animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            {/* Icon */}
            <div className="flex justify-center mb-4">
              <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
            </div>

            {/* Title */}
            <h3 className="text-center font-bold text-t-primary text-lg mb-1">Confirm Settlement?</h3>
            <p className="text-center text-xs text-t-secondary mb-4 leading-relaxed">
              {selectedItems.length} work{selectedItems.length !== 1 ? 's' : ''} for <strong>{clientName}</strong> will be marked as settled.
            </p>

            {/* Amount highlight */}
            <div className="bg-hero text-hero-text rounded-2xl py-3 px-4 text-center mb-5">
              <p className="text-xs text-white/70 font-semibold uppercase tracking-wide">Total Amount</p>
              <p className="text-3xl font-bold mt-0.5">{inr(total)}</p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-3 rounded-full text-sm font-semibold text-t-primary bg-field active:scale-95 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSettle}
                className="flex-1 py-3 rounded-full text-sm font-semibold text-accent-text bg-accent active:scale-95 transition-all cursor-pointer"
              >
                Confirm ✓
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
