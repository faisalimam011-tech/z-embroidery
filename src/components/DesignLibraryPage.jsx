import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Search, X, Scissors, Image, ScanSearch, Loader2, CheckCircle2 } from 'lucide-react';
import { getThumbUrl } from '../utils/supabaseStorage';
import { countMissingHashes, backfillHashes } from '../utils/designSimilarity';
import SimilarDesignSearchPage from './SimilarDesignSearchPage';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatDay(dateStr) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]}`;
}

function formatDayFull(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]} ${y}`;
}

function buildMetaLine(w) {
  const parts = [];
  if (w.date) parts.push(formatDayFull(w.date));
  const p = Number(w.pieces || 0);
  const r = Number(w.price || 0);
  if (p && r) parts.push(`${p} pcs × ₹${r.toLocaleString('en-IN')}`);
  else if (p) parts.push(`${p} pcs`);
  return parts.join(' • ');
}


export default function DesignLibraryPage({
  workData = [],
  clientList = [],
  onBack,
  onNavigateToOrder,
  onDataRefresh = null,
}) {
  const [query, setQuery] = useState('');
  const [clientFilter, setClientFilter] = useState('All');
  const [previewIdx, setPreviewIdx] = useState(null);
  const [imgError, setImgError] = useState(false);
  const scrollPosRef = useRef(0);
  const pendingPreviewKey = useRef(null);

  // Backfill state
  const missingCount = useMemo(() => countMissingHashes(workData), [workData]);
  const [backfillRunning, setBackfillRunning] = useState(false);
  const [backfillDone, setBackfillDone] = useState(0);
  const [backfillTotal, setBackfillTotal] = useState(0);
  const [backfillResult, setBackfillResult] = useState(null);

  // Similar design search mode: null = library; { referenceItem } = search page
  const [searchMode, setSearchMode] = useState(null);

  const handleBackfill = async () => {
    setBackfillRunning(true);
    setBackfillDone(0);
    setBackfillTotal(missingCount);
    setBackfillResult(null);
    try {
      const result = await backfillHashes(workData, (done, total) => {
        setBackfillDone(done);
        setBackfillTotal(total);
      });
      setBackfillResult(result);
      onDataRefresh?.();
    } catch {
      setBackfillResult({ processed: 0, failed: ['Backfill failed unexpectedly.'] });
    } finally {
      setBackfillRunning(false);
    }
  };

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

  // ── search mode helpers ──────────────────────────────────────────────────────
  const openSearch = useCallback((referenceItem = null) => {
    closePreview();
    setSearchMode({ referenceItem });
  }, [closePreview]);

  const closeSearch = useCallback(() => setSearchMode(null), []);

  // Called from SimilarDesignSearchPage "View Design" button
  const handleViewDesignFromSearch = useCallback((item) => {
    setSearchMode(null);
    setQuery('');
    setClientFilter('All');
    pendingPreviewKey.current = item.key;
  }, []);

  // After searchMode exits and filters are cleared, open the pending preview
  useEffect(() => {
    if (searchMode !== null || !pendingPreviewKey.current) return;
    const key = pendingPreviewKey.current;
    pendingPreviewKey.current = null;
    const idx = allImages.findIndex(i => i.key === key);
    if (idx !== -1) { setImgError(false); setPreviewIdx(idx); }
  }, [searchMode, allImages]);

  // Body scroll lock while preview is open — iOS-safe: save + restore position
  useEffect(() => {
    if (previewIdx !== null) {
      scrollPosRef.current = window.scrollY;
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollPosRef.current}px`;
      document.body.style.width = '100%';
    } else {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      window.scrollTo(0, scrollPosRef.current);
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
    };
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

  // ── full-screen search replaces the library view ─────────────────────────────
  if (searchMode !== null) {
    return (
      <SimilarDesignSearchPage
        allImages={allImages}
        workData={workData}
        initialReferenceItem={searchMode?.referenceItem || null}
        onBack={closeSearch}
        onViewDesign={handleViewDesignFromSearch}
        onNavigateToOrder={onNavigateToOrder}
      />
    );
  }

  // ── main render ──────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-app-bg pb-28">
      {/* Header */}
      <div className="bg-app-bg sticky top-0 z-20 px-4 pt-3 pb-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="w-10 h-10 rounded-full bg-app-surface text-accent flex items-center justify-center active:scale-95 transition-all cursor-pointer">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold text-t-primary leading-tight">Design Library</h2>
              <p className="text-xs text-t-muted">{allImages.length} design image{allImages.length !== 1 ? 's' : ''}</p>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex items-center gap-2 mt-3 px-4 py-3 bg-field rounded-xl">
            <Search className="w-4 h-4 text-t-muted shrink-0" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search design, comp, client..."
              className="flex-1 bg-transparent text-sm text-t-primary placeholder:text-t-muted focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="p-1 rounded-full bg-app-surface cursor-pointer">
                <X className="w-3.5 h-3.5 text-t-muted" />
              </button>
            )}
          </div>

          {/* Find Similar Design */}
          <button
            type="button"
            onClick={() => openSearch()}
            className="mt-3 w-full flex items-center gap-3 p-3 bg-tint rounded-2xl text-sm font-semibold text-t-primary active:scale-[0.98] transition-all cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
              <ScanSearch className="w-5 h-5" />
            </span>
            <span className="flex-1 text-left">Find Similar Design</span>
            <ChevronRight className="w-4 h-4 text-t-muted shrink-0" />
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-1 space-y-4">
        {/* Client filter chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
          {['All', ...clientList].map(name => (
            <button
              key={name}
              type="button"
              onClick={() => setClientFilter(name)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 ${
                clientFilter === name
                  ? 'bg-accent text-accent-text'
                  : 'bg-app-surface text-t-secondary'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {(query || clientFilter !== 'All') && (
          <p className="text-xs font-semibold text-t-muted">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</p>
        )}

        {/* Duplicate detection backfill banner */}
        {!backfillResult && missingCount > 0 && (
          <div className="flex items-center gap-3 p-4 bg-tint rounded-2xl">
            <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
              <ScanSearch className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-t-primary">Set up Duplicate Detection</p>
              <p className="text-xs text-t-secondary leading-tight mt-0.5">
                {backfillRunning
                  ? `Processing… ${backfillDone} / ${backfillTotal}`
                  : `${missingCount} design${missingCount !== 1 ? 's' : ''} need fingerprinting`}
              </p>
              {backfillRunning && backfillTotal > 0 && (
                <div className="mt-2 h-1.5 bg-app-surface rounded-full overflow-hidden">
                  <div
                    className="h-full bg-pop rounded-full transition-all"
                    style={{ width: `${Math.round((backfillDone / backfillTotal) * 100)}%` }}
                  />
                </div>
              )}
            </div>
            {!backfillRunning && (
              <button
                type="button"
                onClick={handleBackfill}
                className="shrink-0 px-5 py-2.5 bg-accent text-accent-text text-sm font-semibold rounded-full active:scale-95 transition-all cursor-pointer"
              >
                Start
              </button>
            )}
            {backfillRunning && (
              <Loader2 className="w-5 h-5 text-accent animate-spin shrink-0" />
            )}
          </div>
        )}
        {backfillResult && (
          <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-2xl">
            <div className="w-10 h-10 rounded-xl bg-white text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-emerald-700 leading-snug">
              Duplicate detection ready — {backfillResult.processed} design{backfillResult.processed !== 1 ? 's' : ''} fingerprinted.
              {backfillResult.failed?.length > 0 && ` ${backfillResult.failed.length} skipped.`}
              {` Refresh to apply.`}
            </p>
          </div>
        )}

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="py-14 text-center bg-tint rounded-3xl px-6">
            <div className="w-14 h-14 rounded-2xl bg-app-surface text-accent flex items-center justify-center mx-auto mb-3">
              <Scissors className="w-6 h-6" />
            </div>
            <p className="text-base font-bold text-t-primary">No designs found</p>
            <p className="text-xs text-t-secondary mt-1">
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
                  className="bg-app-surface rounded-2xl overflow-hidden text-left active:scale-95 transition-all cursor-pointer group"
                >
                  <div className="w-full aspect-square bg-tint relative">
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
                      <span className="text-t9 text-t-muted">No Image</span>
                    </div>
                    {item.isCover && (
                      <span className="absolute top-2 left-2 bg-pop text-white text-t10 font-semibold px-2 py-0.5 rounded-full leading-tight">
                        Cover
                      </span>
                    )}
                    <div className="absolute inset-0 bg-blue-600/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="px-3 py-2.5">
                    {designLabel && (
                      <p className="text-xs font-bold text-t-primary font-mono truncate">{designLabel}</p>
                    )}
                    {w.compDesignNumber && w.designNumber && (
                      <p className="text-t10 text-t-muted font-mono truncate">Comp: {w.compDesignNumber}</p>
                    )}
                    <p className="text-t10 text-t-muted truncate mt-0.5">{w.clientName}</p>
                    <p className="text-t10 text-t-muted">{formatDay(w.date)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Image Lightbox (portal → renders at document.body, no z-index conflicts) ── */}
      {preview && createPortal(
        <div
          className="fixed inset-0 z-[200] bg-black/90"
          onClick={closePreview}
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
        >
          <button
            type="button"
            aria-label="Close preview"
            className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform hover:bg-black/80"
            onClick={e => { e.stopPropagation(); closePreview(); }}
          >
            <X className="w-5 h-5 text-white" />
          </button>

          {previewIdx > 0 && (
            <button
              type="button"
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform hover:bg-white/25"
              onClick={goPrev}
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </button>
          )}

          {previewIdx < filtered.length - 1 && (
            <button
              type="button"
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform hover:bg-white/25"
              onClick={goNext}
            >
              <ChevronRight className="w-5 h-5 text-white" />
            </button>
          )}

          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ paddingLeft: '3.25rem', paddingRight: '3.25rem' }}
          >
            <div
              className="relative"
              style={{ maxWidth: '94vw', maxHeight: '90vh' }}
              onClick={e => e.stopPropagation()}
            >
              {imgError ? (
                <div className="flex flex-col items-center gap-3 text-white/60 bg-white/10 rounded-3xl p-12">
                  <Image className="w-10 h-10" />
                  <p className="text-sm font-medium">Image unavailable</p>
                </div>
              ) : (
                <img
                  key={preview.key}
                  src={preview.imageUrl}
                  alt={preview.work.clientName}
                  className="block rounded-2xl"
                  style={{ maxWidth: '100%', maxHeight: '90vh', objectFit: 'contain' }}
                  onError={() => setImgError(true)}
                />
              )}

              {!imgError && (
                <div className="absolute bottom-0 left-0 right-0 rounded-b-2xl overflow-hidden pointer-events-none">
                  <div className="absolute inset-0 bg-black/70" />
                  <div className="relative px-4 pt-3 pb-3 pointer-events-auto">
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <p className="text-white text-t13 font-semibold leading-tight truncate max-w-[80%]">
                            {preview.work.clientName}
                          </p>
                          {(preview.work.designNumber || preview.work.compDesignNumber) && (
                            <span className="text-white/45 font-mono text-t10 leading-tight shrink-0 truncate">
                              {preview.work.designNumber || preview.work.compDesignNumber}
                            </span>
                          )}
                          {preview.isCover && (
                            <span className="text-t10 font-semibold bg-white/15 text-white/80 px-2 py-0.5 rounded-full leading-tight shrink-0">
                              Cover
                            </span>
                          )}
                        </div>
                        {buildMetaLine(preview.work) && (
                          <p className="text-white/65 text-t11 mt-0.5 leading-relaxed">
                            {buildMetaLine(preview.work)}
                          </p>
                        )}
                        {/* Find Similar — opens the dedicated search page */}
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); openSearch(preview); }}
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-pop px-3.5 py-2 rounded-full active:scale-95 transition-all cursor-pointer"
                        >
                          <ScanSearch className="w-3 h-3" />
                          Find Similar
                        </button>
                      </div>
                      <span className="text-white/35 text-t11 font-medium tabular-nums shrink-0 self-end pb-0.5">
                        {previewIdx + 1}/{filtered.length}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
