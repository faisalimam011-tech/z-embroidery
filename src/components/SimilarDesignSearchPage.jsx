import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, Upload, ScanSearch, Loader2, Image as ImageIcon, Search, X, RefreshCw } from 'lucide-react';
import { getThumbUrl } from '../utils/supabaseStorage';
import { safeComputeHash, searchSimilarDesigns } from '../utils/designSimilarity';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmtDate(iso) {
  if (!iso) return '';
  const [, m, d] = iso.split('-');
  return `${d} ${MONTH_SHORT[+m - 1]}`;
}

function SimilarityBadge({ similarity }) {
  const [label, cls] = similarity >= 92
    ? ['Very Similar', 'bg-rose-100 text-rose-700 border-rose-200']
    : similarity >= 84
    ? ['Similar', 'bg-amber-100 text-amber-700 border-amber-200']
    : ['Possible Match', 'bg-slate-100 text-slate-600 border-slate-200'];
  return (
    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border ${cls}`}>
      {similarity}% · {label}
    </span>
  );
}

/**
 * Full-screen similar design search.
 * Reference image is SEARCH INPUT ONLY — never stored in DB or Supabase Storage.
 */
export default function SimilarDesignSearchPage({
  allImages = [],
  workData = [],
  initialReferenceItem = null,
  onBack,
  onViewDesign,
  onNavigateToOrder,
}) {
  const fileRef = useRef(null);
  const blobUrlRef = useRef(null);

  const [referenceItem, setReferenceItem] = useState(initialReferenceItem);
  const [referenceFile, setReferenceFile] = useState(null);
  const [referencePreviewUrl, setReferencePreviewUrl] = useState(null);

  const [isComputing, setIsComputing] = useState(false);
  const [results, setResults] = useState(null);
  const [searchError, setSearchError] = useState('');
  const [pickQuery, setPickQuery] = useState('');

  const hasReference = !!(referenceItem || referenceFile);

  useEffect(() => {
    return () => { if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current); };
  }, []);

  const runSearch = useCallback(async () => {
    setIsComputing(true);
    setSearchError('');
    setResults(null);
    try {
      let hash = null;
      let excludeId = null;

      if (referenceItem) {
        const w = referenceItem.work;
        const urls = Array.isArray(w.imageUrls) ? w.imageUrls : (w.imageUrl ? [w.imageUrl] : []);
        const hashes = Array.isArray(w.imageHashes) ? w.imageHashes : [];
        const slotIdx = urls.findIndex(u => u === referenceItem.imageUrl);
        hash = slotIdx >= 0 ? (hashes[slotIdx] || null) : null;
        if (!hash) hash = await safeComputeHash(getThumbUrl(referenceItem.imageUrl) || referenceItem.imageUrl);
        excludeId = w.id;
      } else if (referenceFile) {
        const url = blobUrlRef.current;
        if (!url) { setSearchError('Image URL missing. Please re-upload.'); return; }
        hash = await safeComputeHash(url);
      }

      if (!hash) { setSearchError('Could not process image. Try a different one.'); return; }
      setResults(searchSimilarDesigns(hash, workData, excludeId));
    } catch {
      setSearchError('Search failed. Please try again.');
    } finally {
      setIsComputing(false);
    }
  }, [referenceItem, referenceFile, workData]);

  useEffect(() => {
    if (!hasReference) { setResults(null); return; }
    runSearch();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referenceItem, referenceFile]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    const url = URL.createObjectURL(file);
    blobUrlRef.current = url;
    setReferencePreviewUrl(url);
    setReferenceFile(file);
    setReferenceItem(null);
    if (e.target) e.target.value = '';
  };

  const handleSelectExisting = (item) => {
    if (blobUrlRef.current) { URL.revokeObjectURL(blobUrlRef.current); blobUrlRef.current = null; }
    setReferencePreviewUrl(null);
    setReferenceFile(null);
    setReferenceItem(item);
    setPickQuery('');
  };

  const handleReset = () => {
    if (blobUrlRef.current) { URL.revokeObjectURL(blobUrlRef.current); blobUrlRef.current = null; }
    setReferencePreviewUrl(null);
    setReferenceFile(null);
    setReferenceItem(null);
    setResults(null);
    setSearchError('');
  };

  const filteredPick = useMemo(() => {
    const lo = pickQuery.trim().toLowerCase();
    if (!lo) return allImages;
    return allImages.filter(item => {
      const w = item.work;
      return (
        w.clientName?.toLowerCase().includes(lo) ||
        w.designNumber?.toLowerCase().includes(lo) ||
        w.compDesignNumber?.toLowerCase().includes(lo)
      );
    });
  }, [allImages, pickQuery]);

  const refThumb = referenceItem
    ? (getThumbUrl(referenceItem.imageUrl) || referenceItem.imageUrl)
    : referencePreviewUrl;

  return (
    <div className="min-h-screen bg-app-bg pb-28">
      {/* Header */}
      <div className="bg-app-surface border-b border-app-border sticky top-0 z-20 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <button type="button" onClick={hasReference ? handleReset : onBack}
            className="p-2 rounded-xl hover:bg-app-bg transition-colors cursor-pointer">
            <ChevronLeft className="w-5 h-5 text-t-secondary" />
          </button>
          <div className="flex-1 min-w-0">
            <h2 className="text-[15px] font-bold text-t-primary">Find Similar Design</h2>
            <p className="text-[11px] text-t-muted leading-tight">
              {!hasReference && 'Select a reference image to search'}
              {isComputing && 'Searching designs…'}
              {hasReference && !isComputing && results !== null && `${results.length} result${results.length !== 1 ? 's' : ''} found`}
              {hasReference && !isComputing && results === null && !searchError && 'Ready'}
              {searchError && !isComputing && 'Search error'}
            </p>
          </div>
          {hasReference && !isComputing && (
            <button type="button" onClick={runSearch}
              className="p-2 rounded-xl hover:bg-app-bg transition-colors cursor-pointer"
              aria-label="Re-run search">
              <RefreshCw className="w-4 h-4 text-t-secondary" />
            </button>
          )}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4">

        {/* ── PICK SCREEN ──────────────────────────────────────────────────── */}
        {!hasReference && (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-t-secondary mb-2">Upload Reference Image</p>
              <button type="button" onClick={() => fileRef.current?.click()}
                className="w-full py-7 border-2 border-dashed border-app-border rounded-2xl flex flex-col items-center gap-2 text-t-muted hover:border-accent/50 hover:text-accent transition-colors cursor-pointer bg-app-surface hover:bg-accent/5">
                <Upload className="w-7 h-7" />
                <span className="text-sm font-semibold">Choose from Phone</span>
                <span className="text-[11px] opacity-60">Camera · Gallery · Files</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </div>

            {allImages.length > 0 && (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-app-border" />
                  <span className="text-[11px] font-semibold text-t-muted">or choose existing design</span>
                  <div className="flex-1 h-px bg-app-border" />
                </div>

                <div className="flex items-center gap-2 px-3 py-2 bg-app-bg border border-app-border rounded-xl">
                  <Search className="w-4 h-4 text-t-muted shrink-0" />
                  <input type="text" value={pickQuery} onChange={e => setPickQuery(e.target.value)}
                    placeholder="Search client, design number…"
                    className="flex-1 bg-transparent text-sm text-t-primary placeholder:text-t-muted focus:outline-none" />
                  {pickQuery && (
                    <button type="button" onClick={() => setPickQuery('')} className="p-0.5 rounded-lg hover:bg-app-border cursor-pointer">
                      <X className="w-3.5 h-3.5 text-t-muted" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {filteredPick.slice(0, 24).map(item => (
                    <button key={item.key} type="button" onClick={() => handleSelectExisting(item)}
                      className="aspect-square rounded-xl overflow-hidden bg-app-bg border border-app-border hover:border-accent/50 active:scale-95 transition-all cursor-pointer group relative">
                      {item.imageUrl ? (
                        <img src={getThumbUrl(item.imageUrl)} alt={item.work.clientName}
                          className="w-full h-full object-cover"
                          onError={e => { e.currentTarget.style.display = 'none'; }}
                          loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="w-5 h-5 text-t-muted opacity-30" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-accent/15 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl" />
                    </button>
                  ))}
                </div>
                {filteredPick.length === 0 && pickQuery && (
                  <p className="text-sm text-t-muted text-center py-4">No designs match &ldquo;{pickQuery}&rdquo;</p>
                )}
              </>
            )}

            {allImages.length === 0 && (
              <div className="py-12 text-center">
                <ImageIcon className="w-8 h-8 text-t-muted mx-auto mb-2 opacity-30" />
                <p className="text-sm text-t-muted">No designs in library yet.</p>
              </div>
            )}
          </div>
        )}

        {/* ── RESULTS SCREEN ───────────────────────────────────────────────── */}
        {hasReference && (
          <div className="space-y-4">
            {/* Reference strip */}
            <div className="flex items-center gap-3 bg-app-surface border border-app-border rounded-2xl px-3 py-2.5">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-app-bg border border-app-border shrink-0">
                {refThumb
                  ? <img src={refThumb} alt="Reference" className="w-full h-full object-cover"
                      onError={e => { e.currentTarget.style.display = 'none'; }} />
                  : <div className="w-full h-full flex items-center justify-center">
                      <ScanSearch className="w-4 h-4 text-t-muted opacity-40" />
                    </div>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-t-primary">Reference Image</p>
                <p className="text-[11px] text-t-muted truncate">
                  {referenceItem
                    ? `${referenceItem.work.clientName}${referenceItem.work.date ? ` · ${fmtDate(referenceItem.work.date)}` : ''}`
                    : 'Uploaded image (not stored)'}
                </p>
              </div>
              <button type="button" onClick={handleReset}
                className="text-[11px] font-semibold text-accent hover:text-accent/80 cursor-pointer shrink-0">
                Change
              </button>
            </div>

            {/* Computing spinner */}
            {isComputing && (
              <div className="py-14 flex flex-col items-center gap-3">
                <Loader2 className="w-7 h-7 text-accent animate-spin" />
                <p className="text-sm font-semibold text-t-secondary">Searching designs…</p>
                <p className="text-[11px] text-t-muted">Comparing fingerprints locally — no AI, no cost</p>
              </div>
            )}

            {/* Error */}
            {searchError && !isComputing && (
              <div className="py-8 text-center">
                <p className="text-sm text-rose-500">{searchError}</p>
                <button type="button" onClick={runSearch}
                  className="mt-3 text-xs font-semibold text-accent cursor-pointer">Try Again</button>
              </div>
            )}

            {/* Empty state */}
            {results?.length === 0 && !isComputing && !searchError && (
              <div className="py-14 text-center">
                <ScanSearch className="w-9 h-9 text-t-muted mx-auto mb-3 opacity-30" />
                <p className="text-sm font-bold text-t-primary">No Similar Designs Found</p>
                <p className="text-[12px] text-t-muted mt-1 px-6">
                  No close match in your Design Library. Run the Duplicate Detection backfill
                  to enable more comparisons.
                </p>
                <button type="button" onClick={handleReset}
                  className="mt-4 px-5 py-2 bg-accent text-white text-sm font-bold rounded-xl cursor-pointer hover:bg-accent/90 transition-colors active:scale-95">
                  Choose Another Image
                </button>
              </div>
            )}

            {/* Results list */}
            {results && results.length > 0 && !isComputing && (
              <div className="space-y-3 pb-4">
                <p className="text-[11px] font-bold text-t-muted uppercase tracking-wider">
                  {results.length} Similar Design{results.length !== 1 ? 's' : ''}
                </p>
                {results.map((match, idx) => {
                  const w = match.work;
                  const label = w.designNumber || w.compDesignNumber || null;
                  const imgItem = allImages.find(i => i.work.id === w.id && i.imageUrl === match.imageUrl)
                    || allImages.find(i => i.work.id === w.id);
                  return (
                    <div key={`${w.id}-${match.slotIndex}-${idx}`}
                      className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
                      <div className="flex gap-3 p-3">
                        <div className="w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-app-bg border border-app-border">
                          {match.thumbUrl
                            ? <img src={match.thumbUrl} alt={w.clientName}
                                className="w-full h-full object-cover"
                                onError={e => { e.currentTarget.style.display = 'none'; }}
                                loading="lazy" />
                            : <div className="w-full h-full flex items-center justify-center">
                                <ImageIcon className="w-5 h-5 text-t-muted opacity-30" />
                              </div>}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <SimilarityBadge similarity={match.similarity} />
                          <p className="text-sm font-bold text-t-primary truncate">{w.clientName || '—'}</p>
                          {w.addaNumber && <p className="text-[12px] text-t-secondary">Adaa #{w.addaNumber}</p>}
                          {w.date && <p className="text-[11px] text-t-muted">{fmtDate(w.date)}</p>}
                          {Number(w.pieces) > 0 && Number(w.price) > 0 && (
                            <p className="text-[11px] text-t-muted">
                              {w.pieces} pcs × ₹{Number(w.price).toLocaleString('en-IN')}
                            </p>
                          )}
                          {label && <p className="text-[10px] text-t-muted font-mono">{label}</p>}
                          {w.status && (
                            <p className={`text-[10px] font-semibold ${
                              w.status === 'Completed' ? 'text-emerald-600' :
                              w.status === 'In Progress' ? 'text-amber-600' : 'text-slate-500'
                            }`}>{w.status}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex border-t border-app-border divide-x divide-app-border">
                        {imgItem && onViewDesign && (
                          <button type="button" onClick={() => onViewDesign(imgItem)}
                            className="flex-1 py-2.5 text-[12px] font-semibold text-accent hover:bg-accent/5 transition-colors cursor-pointer text-center">
                            View Design
                          </button>
                        )}
                        {onNavigateToOrder && (
                          <button type="button" onClick={() => onNavigateToOrder(w.id)}
                            className="flex-1 py-2.5 text-[12px] font-semibold text-t-secondary hover:bg-app-bg transition-colors cursor-pointer text-center">
                            View Order
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
