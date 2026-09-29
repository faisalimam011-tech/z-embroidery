import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Search, X, Scissors, Image, ExternalLink } from 'lucide-react';
import { getThumbUrl } from '../utils/supabaseStorage';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatDay(dateStr) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]}`;
}

function formatPiecesRate(w) {
  const p = Number(w.pieces || 0);
  const r = Number(w.price || 0);
  if (!p || !r) return null;
  return `${p} pcs × ₹${r.toLocaleString('en-IN')}`;
}

export default function DesignLibraryPage({
  workData = [],
  clientList = [],
  onBack,
  onNavigateToOrder,
}) {
  const [query, setQuery] = useState('');
  const [clientFilter, setClientFilter] = useState('All');
  // null = closed; number = index in `filtered` array
  const [previewIdx, setPreviewIdx] = useState(null);
  const [imgError, setImgError] = useState(false);

  // Flatten ALL images from ALL work orders — one card per (order, imageIndex)
  const allImages = useMemo(() => {
    const items = [];
    workData.forEach(w => {
      const urls = w.imageUrls?.length ? w.imageUrls : (w.imageUrl ? [w.imageUrl] : []);
      const coverIdx = w.thumbnailIndex ?? 0;
      urls.forEach((url, i) => {
        if (!url) return;
        items.push({ key: `${w.id}-${i}`, imageUrl: url, isCover: i === coverIdx, work: w });
      });
    });
    items.sort((a, b) => (b.work.date || '').localeCompare(a.work.date || ''));
    return items;
  }, [workData]);

  const filtered = useMemo(() => {
    const lo = query.trim().toLowerCase();
    return allImages.filter(item => {
      const w = item.work;
      if (clientFilter !== 'All' && w.clientName !== clientFilter) return false;
      if (!lo) return true;
      return (
        w.designNumber?.toLowerCase().includes(lo) ||
        w.compDesignNumber?.toLowerCase().includes(lo) ||
        w.clientName?.toLowerCase().includes(lo) ||
        w.notes?.toLowerCase().includes(lo)
      );
    });
  }, [allImages, query, clientFilter]);

  // ── preview helpers ──────────────────────────────────────────────────────────
  const preview = previewIdx !== null ? filtered[previewIdx] : null;

  const openPreview = useCallback((idx) => {
    setImgError(false);
    setPreviewIdx(idx);
  }, []);

  const closePreview = useCallback(() => setPreviewIdx(null), []);

  const goPrev = useCallback((e) => {
    e.stopPropagation();
    setImgError(false);
    setPreviewIdx(i => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback((e) => {
    e.stopPropagation();
    setImgError(false);
    setPreviewIdx(i => Math.min(filtered.length - 1, i + 1));
  }, [filtered.length]);

  // Body scroll lock while preview is open
  useEffect(() => {
    document.body.style.overflow = previewIdx !== null ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [previewIdx]);

  // Keyboard navigation
  useEffect(() => {
    if (previewIdx === null) return;
    const handler = (e) => {
      if (e.key === 'Escape') closePreview();
      else if (e.key === 'ArrowLeft') setPreviewIdx(i => { setImgError(false); return Math.max(0, i - 1); });
      else if (e.key === 'ArrowRight') setPreviewIdx(i => { setImgError(false); return Math.min(filtered.length - 1, i + 1); });
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [previewIdx, filtered.length, closePreview]);

  // ── main render ──────────────────────────────────────────────────────────────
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
              <h2 className="text-[15px] font-bold text-t-primary">Design Library</h2>
              <p className="text-[11px] text-t-muted">{allImages.length} design image{allImages.length !== 1 ? 's' : ''}</p>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex items-center gap-2 mt-2.5 px-3 py-2 bg-app-bg border border-app-border rounded-xl">
            <Search className="w-4 h-4 text-t-muted shrink-0" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search design, comp, client..."
              className="flex-1 bg-transparent text-sm text-t-primary placeholder:text-t-muted focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="p-0.5 rounded-lg hover:bg-app-border cursor-pointer">
                <X className="w-3.5 h-3.5 text-t-muted" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Client filter chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
          {['All', ...clientList].map(name => (
            <button
              key={name}
              type="button"
              onClick={() => setClientFilter(name)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                clientFilter === name
                  ? 'bg-accent text-white border-accent shadow-sm'
                  : 'bg-app-surface text-t-secondary border-app-border hover:border-accent/40'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {(query || clientFilter !== 'All') && (
          <p className="text-[12px] text-t-muted">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</p>
        )}

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Scissors className="w-8 h-8 text-t-muted mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium text-t-muted">No designs found</p>
            <p className="text-[11px] text-t-muted mt-1">
              {allImages.length === 0 ? 'Upload images to work orders to see them here.' : 'Try a different search or client.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filtered.map((item, idx) => {
              const w = item.work;
              const designLabel = w.designNumber || w.compDesignNumber || null;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => openPreview(idx)}
                  className="bg-app-surface border border-app-border rounded-2xl overflow-hidden text-left hover:border-accent/40 hover:shadow-sm active:scale-95 transition-all cursor-pointer group"
                >
                  <div className="w-full aspect-square bg-app-bg relative">
                    {item.imageUrl ? (
                      <img
                        src={getThumbUrl(item.imageUrl)}
                        alt={designLabel || w.clientName}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
                      />
                    ) : null}
                    <div
                      className="w-full h-full flex-col items-center justify-center gap-1"
                      style={{ display: item.imageUrl ? 'none' : 'flex' }}
                    >
                      <Image className="w-5 h-5 text-t-muted opacity-40" />
                      <span className="text-[9px] text-t-muted">No Image</span>
                    </div>
                    {item.isCover && (
                      <span className="absolute top-1.5 left-1.5 bg-black/60 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-md leading-tight">
                        Cover
                      </span>
                    )}
                    <div className="absolute inset-0 bg-accent/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="px-2.5 py-2">
                    {designLabel && (
                      <p className="text-[11px] font-bold text-t-primary font-mono truncate">{designLabel}</p>
                    )}
                    {w.compDesignNumber && w.designNumber && (
                      <p className="text-[10px] text-t-muted font-mono truncate">Comp: {w.compDesignNumber}</p>
                    )}
                    <p className="text-[10px] text-t-muted truncate mt-0.5">{w.clientName}</p>
                    <p className="text-[10px] text-t-muted">{formatDay(w.date)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Image Lightbox ────────────────────────────────────────────────────── */}
      {preview && (
        /* Backdrop — click closes preview */
        <div
          className="fixed inset-0 z-[90] bg-black/92 flex flex-col"
          onClick={closePreview}
        >
          {/* Top bar — counter + close */}
          <div
            className="flex items-center justify-between px-4 pt-safe-top py-3 shrink-0"
            onClick={e => e.stopPropagation()}
          >
            <span className="text-white/50 text-xs font-medium tabular-nums">
              {previewIdx + 1} / {filtered.length}
            </span>
            {preview.isCover && (
              <span className="text-[10px] font-semibold text-black bg-white/80 px-2 py-0.5 rounded-full">Cover</span>
            )}
            <button
              type="button"
              onClick={closePreview}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors active:scale-95 cursor-pointer"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Image area */}
          <div
            className="flex-1 flex items-center justify-center relative min-h-0 px-10"
            onClick={e => e.stopPropagation()}
          >
            {/* Prev */}
            {previewIdx > 0 && (
              <button
                type="button"
                onClick={goPrev}
                className="absolute left-1 p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors active:scale-95 cursor-pointer z-10"
              >
                <ChevronLeft className="w-5 h-5 text-white" />
              </button>
            )}

            {/* Image */}
            <div className="flex items-center justify-center w-full h-full">
              {imgError ? (
                <div className="flex flex-col items-center gap-2 text-white/50">
                  <Image className="w-10 h-10" />
                  <p className="text-sm">Image unavailable</p>
                </div>
              ) : (
                <img
                  key={preview.key}
                  src={preview.imageUrl}
                  alt={preview.work.clientName}
                  className="rounded-xl shadow-2xl"
                  style={{ maxWidth: '94vw', maxHeight: '72vh', objectFit: 'contain' }}
                  onError={() => setImgError(true)}
                  onClick={e => e.stopPropagation()}
                />
              )}
            </div>

            {/* Next */}
            {previewIdx < filtered.length - 1 && (
              <button
                type="button"
                onClick={goNext}
                className="absolute right-1 p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors active:scale-95 cursor-pointer z-10"
              >
                <ChevronRight className="w-5 h-5 text-white" />
              </button>
            )}
          </div>

          {/* Metadata + View Order */}
          <div
            className="shrink-0 px-4 pb-safe-bottom py-4 text-center space-y-1"
            onClick={e => e.stopPropagation()}
          >
            <p className="text-white text-sm font-semibold">{preview.work.clientName}</p>
            {(preview.work.designNumber || preview.work.compDesignNumber) && (
              <p className="text-white/60 text-xs font-mono">
                {[preview.work.designNumber, preview.work.compDesignNumber].filter(Boolean).join(' / ')}
              </p>
            )}
            <p className="text-white/50 text-xs">{formatDay(preview.work.date)}</p>
            {formatPiecesRate(preview.work) && (
              <p className="text-white/50 text-xs">{formatPiecesRate(preview.work)}</p>
            )}
            {onNavigateToOrder && (
              <button
                type="button"
                onClick={() => { closePreview(); onNavigateToOrder(preview.work.id); onBack(); }}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer active:scale-95"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                View Order
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
