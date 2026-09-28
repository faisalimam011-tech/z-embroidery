import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, X, User, ShoppingBag, Scissors, Users } from 'lucide-react';

function highlight(text, query) {
  if (!query || !text) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-accent/20 text-accent font-semibold rounded-sm px-0.5">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
}

export default function GlobalSearch({
  isOpen,
  onClose,
  workData = [],
  clientList = [],
  workers = [],
  onSelectClient,
  onNavigateToOrder,
  onSelectWorker,
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim();
    if (q.length < 2) return null;
    const lo = q.toLowerCase();

    const clients = clientList
      .filter(c => c.toLowerCase().includes(lo))
      .slice(0, 5)
      .map(c => ({ type: 'client', label: c, sub: '' }));

    const seen = new Set();
    const orders = workData
      .filter(w =>
        w.clientName?.toLowerCase().includes(lo) ||
        String(w.id).toLowerCase().includes(lo) ||
        w.addaNumber?.toLowerCase().includes(lo) ||
        w.designNumber?.toLowerCase().includes(lo) ||
        w.compDesignNumber?.toLowerCase().includes(lo) ||
        w.notes?.toLowerCase().includes(lo)
      )
      .slice(0, 5)
      .map(w => {
        seen.add(w.id);
        const matchField = w.designNumber?.toLowerCase().includes(lo)
          ? `Design: ${w.designNumber}`
          : w.compDesignNumber?.toLowerCase().includes(lo)
            ? `Comp: ${w.compDesignNumber}`
            : w.addaNumber?.toLowerCase().includes(lo)
              ? `Adda: ${w.addaNumber}`
              : w.notes?.toLowerCase().includes(lo)
                ? 'Notes match'
                : w.clientName;
        return { type: 'order', id: w.id, label: `${w.clientName} — ${w.date || ''}`, sub: matchField, item: w };
      });

    const designs = workData
      .filter(w => !seen.has(w.id) && (w.designNumber?.toLowerCase().includes(lo) || w.compDesignNumber?.toLowerCase().includes(lo)))
      .slice(0, 5)
      .map(w => ({ type: 'design', id: w.id, label: w.designNumber || w.compDesignNumber, sub: w.clientName, item: w }));

    const labour = workers
      .filter(w => w.name.toLowerCase().includes(lo))
      .slice(0, 5)
      .map(w => ({ type: 'worker', label: w.name, sub: w.isActive ? 'Active' : 'Inactive' }));

    return { clients, orders, designs, labour };
  }, [query, workData, clientList, workers]);

  if (!isOpen) return null;

  const hasResults = results && (results.clients.length + results.orders.length + results.designs.length + results.labour.length) > 0;

  const handleSelect = (result) => {
    if (result.type === 'client') {
      onSelectClient?.(result.label);
    } else if (result.type === 'order' || result.type === 'design') {
      onNavigateToOrder?.(result.id);
    } else if (result.type === 'worker') {
      onSelectWorker?.(result.label);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs" />

      {/* Search panel - slides down from top */}
      <div
        className="relative mx-auto w-full max-w-lg mt-16 sm:mt-20 mx-4 sm:mx-auto animate-in slide-in-from-top-4 duration-200"
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: 'min(calc(100vw - 2rem), 520px)', margin: '4rem auto 0' }}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3.5 bg-app-surface rounded-2xl shadow-2xl border border-app-border">
          <Search className="w-5 h-5 text-t-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search clients, orders, designs, workers..."
            className="flex-1 bg-transparent text-sm text-t-primary placeholder:text-t-muted focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="p-1 rounded-lg hover:bg-app-bg transition-colors cursor-pointer">
              <X className="w-4 h-4 text-t-muted" />
            </button>
          )}
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-app-bg transition-colors cursor-pointer ml-1">
            <span className="text-xs text-t-muted font-semibold">ESC</span>
          </button>
        </div>

        {/* Results */}
        {query.length >= 2 && (
          <div className="mt-2 bg-app-surface rounded-2xl shadow-2xl border border-app-border overflow-hidden max-h-[60vh] overflow-y-auto">
            {!hasResults ? (
              <div className="px-4 py-8 text-center text-t-muted text-sm">
                No results for <strong className="text-t-primary">"{query}"</strong>
              </div>
            ) : (
              <div className="divide-y divide-app-border">
                {results.clients.length > 0 && (
                  <div>
                    <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-t-muted bg-app-bg">Clients</div>
                    {results.clients.map((r, i) => (
                      <button key={i} type="button" onClick={() => handleSelect(r)} className="w-full px-4 py-3 flex items-center gap-3 hover:bg-app-bg text-left transition-colors cursor-pointer">
                        <div className="w-7 h-7 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
                          <Users className="w-3.5 h-3.5 text-accent" />
                        </div>
                        <span className="text-sm font-semibold text-t-primary">{highlight(r.label, query)}</span>
                      </button>
                    ))}
                  </div>
                )}
                {results.orders.length > 0 && (
                  <div>
                    <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-t-muted bg-app-bg">Orders</div>
                    {results.orders.map((r, i) => (
                      <button key={i} type="button" onClick={() => handleSelect(r)} className="w-full px-4 py-3 flex items-center gap-3 hover:bg-app-bg text-left transition-colors cursor-pointer">
                        <div className="w-7 h-7 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
                          <ShoppingBag className="w-3.5 h-3.5 text-accent" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-t-primary truncate">{highlight(r.label, query)}</p>
                          <p className="text-[11px] text-t-muted">{highlight(r.sub, query)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {results.designs.length > 0 && (
                  <div>
                    <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-t-muted bg-app-bg">Designs</div>
                    {results.designs.map((r, i) => (
                      <button key={i} type="button" onClick={() => handleSelect(r)} className="w-full px-4 py-3 flex items-center gap-3 hover:bg-app-bg text-left transition-colors cursor-pointer">
                        <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
                          <Scissors className="w-3.5 h-3.5 text-purple-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-t-primary font-mono">{highlight(r.label, query)}</p>
                          <p className="text-[11px] text-t-muted">{r.sub}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {results.labour.length > 0 && (
                  <div>
                    <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-t-muted bg-app-bg">Labour</div>
                    {results.labour.map((r, i) => (
                      <button key={i} type="button" onClick={() => handleSelect(r)} className="w-full px-4 py-3 flex items-center gap-3 hover:bg-app-bg text-left transition-colors cursor-pointer">
                        <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                          <User className="w-3.5 h-3.5 text-amber-700" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-t-primary">{highlight(r.label, query)}</p>
                          <p className="text-[11px] text-t-muted">{r.sub}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {query.length > 0 && query.length < 2 && (
          <div className="mt-2 bg-app-surface rounded-2xl border border-app-border px-4 py-3 text-xs text-t-muted text-center">
            Type at least 2 characters to search
          </div>
        )}
      </div>
    </div>
  );
}
