import React, { useState, useMemo } from 'react';
import { ChevronLeft, Search, X, Scissors, Image } from 'lucide-react';
import DesignThumbnail from './DesignThumbnail';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatDay(dateStr) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]}`;
}

export default function DesignLibraryPage({
  workData = [],
  clientList = [],
  onBack,
  onNavigateToOrder,
}) {
  const [query, setQuery] = useState('');
  const [clientFilter, setClientFilter] = useState('All');

  // Deduplicate by designNumber/compDesignNumber — keep most recent record per design
  const designs = useMemo(() => {
    const seen = new Map(); // key → best order

    workData.forEach(w => {
      const key = [w.designNumber, w.compDesignNumber].filter(Boolean).join('|');
      if (!key) return;
      const existing = seen.get(key);
      if (!existing || (w.date || '') > (existing.date || '')) {
        seen.set(key, w);
      }
    });

    return Array.from(seen.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [workData]);

  const filtered = useMemo(() => {
    const lo = query.trim().toLowerCase();
    return designs.filter(d => {
      const matchesClient = clientFilter === 'All' || d.clientName === clientFilter;
      if (!matchesClient) return false;
      if (!lo) return true;
      return (
        d.designNumber?.toLowerCase().includes(lo) ||
        d.compDesignNumber?.toLowerCase().includes(lo) ||
        d.clientName?.toLowerCase().includes(lo) ||
        d.notes?.toLowerCase().includes(lo)
      );
    });
  }, [designs, query, clientFilter]);

  // Thumbnail URL: prefer stored thumbnailIndex from imageUrls
  function getThumbnailUrl(w) {
    if (w.imageUrls?.length) {
      const idx = w.thumbnailIndex ?? 0;
      return w.imageUrls[idx] || w.imageUrls[0];
    }
    return w.imageUrl || null;
  }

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
              <p className="text-[11px] text-t-muted">{designs.length} unique designs</p>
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

        {/* Count */}
        {query || clientFilter !== 'All' ? (
          <p className="text-[12px] text-t-muted">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</p>
        ) : null}

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Scissors className="w-8 h-8 text-t-muted mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium text-t-muted">No designs found</p>
            <p className="text-[11px] text-t-muted mt-1">Try a different search or client.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filtered.map(w => {
              const thumbUrl = getThumbnailUrl(w);
              const designLabel = w.designNumber || w.compDesignNumber || '—';
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => { onNavigateToOrder?.(w.id); onBack(); }}
                  className="bg-app-surface border border-app-border rounded-2xl overflow-hidden text-left hover:border-accent/40 hover:shadow-sm active:scale-95 transition-all cursor-pointer group"
                >
                  {/* Thumbnail */}
                  <div className="w-full aspect-square bg-app-bg relative">
                    {thumbUrl ? (
                      <img src={thumbUrl} alt={designLabel} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                        <Image className="w-5 h-5 text-t-muted opacity-40" />
                        <span className="text-[9px] text-t-muted">No Image</span>
                      </div>
                    )}
                    {/* hover overlay */}
                    <div className="absolute inset-0 bg-accent/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>

                  {/* Info */}
                  <div className="px-2.5 py-2">
                    <p className="text-[11px] font-bold text-t-primary font-mono truncate">{designLabel}</p>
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
    </div>
  );
}
