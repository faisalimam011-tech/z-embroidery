import React, { useMemo, useState } from 'react';
import { X, Search, Image as ImageIcon, Check } from 'lucide-react';
import { getThumbUrl } from '../utils/supabaseStorage';

/**
 * Collects all unique design images from workData and presents them
 * as a browsable grid so the user can reuse an existing design image
 * without uploading it again.
 */
export default function DesignGalleryPickerModal({ isOpen, onClose, onSelect, workData = [] }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  // Build a deduplicated list of { url, thumbUrl, label, date }
  const allDesigns = useMemo(() => {
    const seen = new Set();
    const result = [];
    // Iterate newest-first so the gallery shows recent designs at the top
    const sorted = [...workData].sort((a, b) => {
      const da = a.date || '';
      const db = b.date || '';
      return db.localeCompare(da);
    });
    for (const work of sorted) {
      const urls = Array.isArray(work.imageUrls) && work.imageUrls.length > 0
        ? work.imageUrls
        : work.imageUrl
          ? [work.imageUrl]
          : [];
      for (const url of urls) {
        if (!url || seen.has(url)) continue;
        seen.add(url);
        result.push({
          url,
          thumbUrl: getThumbUrl(url) || url,
          label: work.designNumber || work.compDesignNumber || '',
          client: work.clientName || '',
          date: work.date || '',
        });
      }
    }
    return result;
  }, [workData]);

  const filtered = useMemo(() => {
    if (!search.trim()) return allDesigns;
    const q = search.trim().toLowerCase();
    return allDesigns.filter(d =>
      d.label.toLowerCase().includes(q) ||
      d.client.toLowerCase().includes(q)
    );
  }, [allDesigns, search]);

  const handleSelect = (design) => {
    setSelected(design.url);
    onSelect(design.url);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full max-w-lg max-h-[92dvh] sm:max-h-[88dvh] flex flex-col overflow-hidden animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile bottom sheet) */}
        <div className="sm:hidden flex justify-center pt-3 shrink-0">
          <span className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-3 sm:pt-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-t-primary leading-tight">Used Designs Gallery</h3>
              <p className="text-xs text-t-muted">{allDesigns.length} unique designs found</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 pb-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-t-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by design no. or client..."
              className="w-full pl-10 pr-4 py-3 text-sm rounded-xl bg-field text-t-primary placeholder:text-t-muted focus:outline-none"
              autoFocus
            />
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-t-muted gap-3">
              <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center">
                <ImageIcon className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium">
                {allDesigns.length === 0 ? 'No designs uploaded yet.' : 'No designs match your search.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {filtered.map((design, i) => (
                <button
                  key={design.url + i}
                  type="button"
                  onClick={() => handleSelect(design)}
                  className="relative group rounded-2xl overflow-hidden focus:outline-none active:scale-95 transition-all cursor-pointer bg-tint"
                  title={design.label || design.client || 'Design'}
                >
                  <img
                    src={design.thumbUrl}
                    alt={design.label || 'Design'}
                    loading="lazy"
                    className="w-full aspect-square object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  {/* Overlay with label */}
                  <div className="absolute inset-x-0 bottom-0 bg-black/50 px-2 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    {design.label && (
                      <p className="text-t10 text-white font-bold truncate">{design.label}</p>
                    )}
                    {design.client && (
                      <p className="text-t9 text-white/80 truncate">{design.client}</p>
                    )}
                  </div>
                  {/* Selected checkmark */}
                  {selected === design.url && (
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="bg-accent text-accent-text rounded-full p-1">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pt-1 pb-safe-bottom shrink-0">
          <p className="text-xs text-t-secondary text-center bg-tint rounded-2xl px-4 py-3">
            Tap any design to use it — no re-upload needed.
          </p>
        </div>
      </div>
    </div>
  );
}
