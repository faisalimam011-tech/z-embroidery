import React from 'react';
import { Scissors, ArrowDown, ChevronRight } from 'lucide-react';
import DesignThumbnail from './DesignThumbnail';

export default function AddaCuttingBanner({ workData = [], onNavigateToOrder }) {
  const cuttingItems = workData.filter(item => item.status === 'Cutting');

  if (cuttingItems.length === 0) return null;

  return (
    <div className="mb-4 rounded-3xl bg-app-surface p-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
            <Scissors className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-t-primary leading-tight">
              Adda Cutting
            </h3>
            <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-pop-soft text-pop-dark">
              {cuttingItems.length} {cuttingItems.length === 1 ? 'order' : 'orders'}
            </span>
          </div>
        </div>
        <span className="text-xs font-semibold text-pop-dark hidden sm:inline-flex items-center gap-1 shrink-0">
          <ArrowDown className="w-3.5 h-3.5" /> Tap to jump to order
        </span>
      </div>

      {/* Rows */}
      <div className="space-y-3">
        {cuttingItems.map(item => (
          <div
            key={item.id}
            onClick={() => onNavigateToOrder && onNavigateToOrder(item.id)}
            className="w-full rounded-2xl p-3 bg-tint active:scale-[0.99] cursor-pointer transition-all flex items-center gap-3"
          >
            {/* Thumbnail */}
            <DesignThumbnail
              src={item.imageUrl}
              alt="design"
              className="w-12 h-12 rounded-xl shrink-0"
            />

            {/* Info */}
            <div className="flex-1 min-w-0 flex items-center gap-1.5 flex-wrap">
              {/* Client name */}
              <span className="font-bold text-t-primary text-sm truncate max-w-[110px] sm:max-w-none">
                {item.clientName || '—'}
              </span>

              {/* Adda number */}
              {item.addaNumber && (
                <span className="font-semibold text-accent bg-app-surface px-2.5 py-0.5 rounded-full font-mono text-xs shrink-0">
                  #{item.addaNumber}
                </span>
              )}

              {/* Pieces */}
              <span className="bg-app-surface px-2.5 py-0.5 rounded-full text-xs font-bold text-t-primary shrink-0">
                {item.pieces || 0} <span className="text-t10 font-semibold text-t-muted">pcs</span>
              </span>

              {/* Status badge */}
              <span className="inline-flex items-center gap-1.5 font-semibold rounded-full bg-pop text-white px-2.5 py-0.5 text-xs shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-white"></span>
                Cutting
              </span>
            </div>

            {/* Jump indicator */}
            <ChevronRight className="w-4 h-4 text-t-muted shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
