import React, { useState } from 'react';
import { X, Copy, Check, Share2 } from 'lucide-react';
import { billedAmount } from '../utils/dataIntegrity';
import { buildWorkOrderShareMessage, shareWorkOrder } from '../utils/workOrderShare';
import { getThumbUrl } from '../utils/supabaseStorage';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

function WhatsAppIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

export default function WorkOrderShareModal({ item, onClose }) {
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  if (!item) return null;

  const total = billedAmount(item);
  const pieces = Number(item.pieces || 0);
  const rate = Number(item.price || 0);
  const thumbSrc = item.imageUrl ? getThumbUrl(item.imageUrl) : null;

  async function handleShare(e) {
    e.stopPropagation();
    setSharing(true);
    try {
      await shareWorkOrder(item);
    } finally {
      setSharing(false);
    }
  }

  async function handleCopy(e) {
    e.stopPropagation();
    const text = buildWorkOrderShareMessage(item);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard may fail on non-secure context — silently ignore
    }
  }

  return (
    <div
      className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-sm bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg overflow-hidden animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile bottom sheet) */}
        <div className="sm:hidden flex justify-center pt-3">
          <span className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 sm:pt-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <p className="text-base font-bold text-t-primary leading-tight">Share Work Order</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Order summary */}
        <div className="mx-5 mb-4 flex gap-3 p-3 bg-tint rounded-2xl">
          {/* Thumbnail */}
          {thumbSrc && (
            <div className="w-[72px] h-[72px] rounded-2xl overflow-hidden shrink-0 bg-app-surface">
              <img
                src={thumbSrc}
                alt="Design"
                className="w-full h-full object-cover"
                onError={e => { e.currentTarget.parentElement.style.display = 'none'; }}
              />
            </div>
          )}

          {/* Info */}
          <div className="flex-1 min-w-0 space-y-0.5">
            <p className="text-sm font-bold text-t-primary truncate">{item.clientName}</p>
            <p className="text-xs text-t-muted">
              {[
                item.addaNumber ? `Adaa ${item.addaNumber}` : null,
                item.date ? formatDate(item.date) : null,
              ].filter(Boolean).join(' · ')}
            </p>
            {(item.designNumber || item.compDesignNumber) && (
              <p className="text-xs text-t-secondary font-mono truncate">
                {[item.designNumber, item.compDesignNumber].filter(Boolean).join(' / ')}
              </p>
            )}
            {(pieces > 0 || rate > 0) && (
              <p className="text-xs text-t-secondary">
                {pieces > 0 && rate > 0
                  ? `${pieces.toLocaleString('en-IN')} pcs × ₹${rate.toLocaleString('en-IN')}`
                  : pieces > 0
                    ? `${pieces.toLocaleString('en-IN')} pcs`
                    : `₹${rate.toLocaleString('en-IN')} / pc`}
              </p>
            )}
            {total > 0 && (
              <p className="text-sm font-extrabold text-t-primary">
                ₹{total.toLocaleString('en-IN')}
              </p>
            )}
            {item.status && (
              <p className="text-xs text-t-muted">{item.status}</p>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="px-5 pb-safe-bottom space-y-2.5">
          <button
            type="button"
            disabled={sharing}
            onClick={handleShare}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold text-white bg-[#25D366] active:scale-95 transition-all disabled:opacity-60"
          >
            <WhatsAppIcon className="w-4 h-4" />
            {sharing ? 'Opening…' : 'Share to WhatsApp'}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold text-t-primary bg-field active:scale-95 transition-all"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Details'}
          </button>
        </div>
      </div>
    </div>
  );
}
