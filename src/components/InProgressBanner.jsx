import React, { useState, useRef, useMemo } from 'react';
import { User, Calendar, X, Download, Camera, ChevronLeft, ChevronRight, ArrowDown, TrendingUp, PowerOff, Palmtree } from 'lucide-react';
import DesignThumbnail from './DesignThumbnail';

function getProgress(item) {
  const total = Number(item.pieces) || 0;
  if (total === 0 || item.completedPieces == null) return null;
  const done = Number(item.completedPieces);
  const pct = Math.min(Math.round((done / total) * 100), 100);
  return { done, total, pct, remaining: Math.max(total - done, 0) };
}

export default function InProgressBanner({ workData = [], labourData = [], dayStatuses = {}, onNavigateToOrder, onUpdateProgress }) {
  const inProgressItems = workData.filter(item => item.status === 'In Progress');
  const today = new Date().toISOString().slice(0, 10);

  const isMachineClosedToday = dayStatuses[today]?.type === 'MACHINE_CLOSED';
  const machineClosedNote = dayStatuses[today]?.note || '';

  const isHolidayToday = useMemo(() =>
    labourData.some(e => e.date === today && e.isHoliday),
  [labourData, today]);

  const noWorkStatus = isMachineClosedToday
    ? { type: 'MACHINE_CLOSED', note: machineClosedNote }
    : isHolidayToday
      ? { type: 'HOLIDAY', note: '' }
      : null;

  const [previewImage, setPreviewImage] = useState(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [imgPan, setImgPan] = useState({ s: 1, tx: 0, ty: 0 });
  const lbTouchRef = useRef(null);
  const viewportRef = useRef(null);

  const previewImgs = useMemo(() => {
    if (!previewImage) return [];
    if (Array.isArray(previewImage.imageUrls) && previewImage.imageUrls.filter(Boolean).length > 0) {
      return previewImage.imageUrls.filter(Boolean);
    }
    return [previewImage.imageUrl].filter(Boolean);
  }, [previewImage]);

  const openPreview = (item, e) => {
    e.stopPropagation();
    setPreviewImage(item);
    setSlideIdx(0);
    setImgPan({ s: 1, tx: 0, ty: 0 });
  };

  const closePreview = () => {
    setPreviewImage(null);
    setImgPan({ s: 1, tx: 0, ty: 0 });
    setSlideIdx(0);
  };

  if (inProgressItems.length === 0) return null;

  return (
    <>
      <div className={`mb-3 sm:mb-4 rounded-2xl p-2.5 sm:p-3 shadow-xs animate-in fade-in slide-in-from-top-2 duration-300 ${
        noWorkStatus
          ? 'bg-slate-100 border border-slate-300'
          : 'bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-orange-500/10 border border-amber-200/90'
      }`}>
        {/* Header bar */}
        <div className="flex items-center justify-between mb-2 px-1">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${noWorkStatus ? 'bg-slate-400' : 'bg-amber-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${noWorkStatus ? 'bg-slate-500' : 'bg-amber-500'}`}></span>
            </span>
            <h3 className="text-[11px] sm:text-xs font-black text-slate-800 uppercase tracking-wider">
              Live Orders in Progress
            </h3>
            <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${noWorkStatus ? 'bg-slate-200 text-slate-600' : 'bg-amber-200/90 text-amber-950'}`}>
              {inProgressItems.length} active
            </span>
          </div>
          <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium hidden sm:inline flex items-center gap-1">
            <ArrowDown className="w-3 h-3 inline" /> Tap to jump to order
          </span>
        </div>

        {/* No Work status banner */}
        {noWorkStatus && (
          <div className="mb-2.5 px-4 py-3 bg-white border border-slate-200 rounded-xl text-center shadow-sm">
            {noWorkStatus.type === 'MACHINE_CLOSED'
              ? <PowerOff className="w-5 h-5 text-slate-400 mx-auto mb-1" />
              : <Palmtree className="w-5 h-5 text-blue-400 mx-auto mb-1" />
            }
            <p className="text-sm font-black text-slate-600 tracking-wide">NO WORK</p>
            <p className={`text-xs font-bold mt-0.5 ${noWorkStatus.type === 'HOLIDAY' ? 'text-blue-600' : 'text-slate-500'}`}>
              {noWorkStatus.type === 'HOLIDAY' ? 'Holiday' : 'Machine Closed'}
              {noWorkStatus.note ? ` — ${noWorkStatus.note}` : ''}
            </p>
            <p className="text-[10px] text-slate-400 mt-1">Production paused today · Order resumes tomorrow</p>
          </div>
        )}

        {/* Card list */}
        <div className="space-y-1.5 sm:space-y-2">
          {inProgressItems.map(item => (
            <div
              key={item.id}
              onClick={() => !noWorkStatus && onNavigateToOrder && onNavigateToOrder(item.id)}
              className={`w-full rounded-xl px-3 py-2 sm:py-2.5 shadow-2xs border flex gap-2.5 transition-all ${
                noWorkStatus
                  ? 'bg-slate-50 border-slate-200 opacity-60 cursor-default'
                  : 'bg-white border-amber-200/80 hover:border-amber-300 hover:shadow-xs cursor-pointer'
              }`}
            >
              {/* Left: design thumbnail — always shown, placeholder when no image */}
              <DesignThumbnail
                src={item.imageUrl}
                alt="design"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg border border-amber-200 self-center"
                onClick={item.imageUrl ? (e) => { e.stopPropagation(); openPreview(item, e); } : undefined}
              />

              {/* Right: all text content */}
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                {/* Top row: client name + adda + pieces */}
                <div className="flex items-start justify-between gap-2">
                  {/* Client name + date below */}
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-black text-slate-800 text-xs flex items-center gap-1.5 shrink-0 mb-0.5">
                      <User className="w-3 h-3 text-amber-500 shrink-0" />
                      <span className="truncate max-w-[110px] sm:max-w-none">{item.clientName}</span>
                    </span>
                    {item.date && (
                      <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1 pl-0.5">
                        <Calendar className="w-3 h-3 text-slate-300" />
                        {item.date}
                      </span>
                    )}
                  </div>

                  {/* Adda + pieces */}
                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {item.addaNumber && (
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 font-mono text-[11px]">
                          #{item.addaNumber}
                        </span>
                      </div>
                    )}
                    <div className="bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-lg">
                      <span className="font-black text-slate-800 text-xs sm:text-sm">
                        {item.pieces || 0} <span className="text-[10px] font-bold text-slate-500">pcs</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress section — stopPropagation so card's jump-to-order is NOT triggered */}
                {Number(item.pieces) > 0 && (
                  <div
                    onClick={(e) => { e.stopPropagation(); onUpdateProgress && onUpdateProgress(item); }}
                    className="pt-1.5 border-t border-slate-100/80 cursor-pointer"
                  >
                    {(() => {
                      const prog = getProgress(item);
                      if (!prog) {
                        return (
                          <button
                            type="button"
                            className="w-full text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-1 rounded-lg hover:bg-amber-100 transition-colors flex items-center justify-center gap-1"
                          >
                            <TrendingUp className="w-3 h-3 shrink-0" />
                            Start Progress
                          </button>
                        );
                      }
                      return (
                        <>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-semibold text-slate-600 flex items-center gap-1">
                              <TrendingUp className="w-3 h-3 text-amber-500 shrink-0" />
                              Production Progress
                            </span>
                            <span className={`text-[11px] font-black ${prog.pct === 100 ? 'text-emerald-600' : 'text-amber-700'}`}>
                              {prog.pct}%
                            </span>
                          </div>
                          <div className="h-2 bg-amber-100 rounded-full overflow-hidden mb-1">
                            <div
                              className={`h-full rounded-full transition-all ${prog.pct === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                              style={{ width: `${prog.pct}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-slate-500">
                            {prog.done.toLocaleString('en-IN')} completed · {prog.remaining.toLocaleString('en-IN')} remaining
                          </p>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Bottom: design info + notes + jump indicator */}
                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100/80 flex items-center gap-2 overflow-hidden">
                  {item.designNumber && (
                    <span className="font-bold text-slate-700 bg-slate-100 px-1.5 py-0.2 rounded shrink-0">
                      Design #{item.designNumber}
                    </span>
                  )}
                  {item.compDesignNumber && (
                    <span className="text-slate-600 font-medium shrink-0">
                      Comp: {item.compDesignNumber}
                    </span>
                  )}
                  {item.notes && (
                    <span className="text-slate-500 italic truncate">
                      {item.notes}
                    </span>
                  )}
                  <span className="ml-auto flex items-center gap-0.5 text-amber-600 font-medium shrink-0">
                    <ArrowDown className="w-3 h-3" />
                    <span className="text-[10px]">Jump</span>
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-200"
          onClick={closePreview}
        >
          <div
            className="bg-slate-900 text-white rounded-3xl overflow-hidden shadow-2xl max-w-2xl w-full border border-slate-700/80 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-3.5 bg-slate-800/90 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 bg-indigo-600/30 text-indigo-400 rounded-xl">
                  <Camera className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold truncate text-white">
                    {previewImage.clientName} — Design Photo
                  </h4>
                  <p className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
                    <span>Date: {previewImage.date}</span>
                    {previewImage.addaNumber && <span>• Adda #{previewImage.addaNumber}</span>}
                    {previewImage.designNumber && <span>• Design #{previewImage.designNumber}</span>}
                    {previewImage.compDesignNumber && <span>• Comp: {previewImage.compDesignNumber}</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {previewImgs.length > 1 && (
                  <span className="text-xs text-slate-300 bg-slate-700 px-2.5 py-1 rounded-full font-bold mr-1">
                    {slideIdx + 1}/{previewImgs.length}
                  </span>
                )}
                <a
                  href={previewImgs[slideIdx] || '#'}
                  download={`design-${previewImage.clientName}-${previewImage.designNumber || (slideIdx + 1)}.jpg`}
                  className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
                  onClick={e => e.stopPropagation()}
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={closePreview}
                  className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Image viewport */}
            <div
              ref={viewportRef}
              className="relative flex-1 flex items-center justify-center bg-slate-950/70 min-h-[280px] max-h-[65vh] overflow-hidden select-none"
              onTouchStart={(e) => {
                if (e.touches.length === 2) {
                  const rect = viewportRef.current?.getBoundingClientRect();
                  const midX = rect ? (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left : 0;
                  const midY = rect ? (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top : 0;
                  lbTouchRef.current = {
                    mode: 'pinch',
                    dist: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY),
                    baseS: imgPan.s, baseTx: imgPan.tx, baseTy: imgPan.ty,
                    midX, midY,
                    containerW: rect?.width ?? 320,
                    containerH: rect?.height ?? 400
                  };
                } else if (e.touches.length === 1) {
                  lbTouchRef.current = {
                    mode: imgPan.s > 1.05 ? 'pan' : 'swipe',
                    startX: e.touches[0].clientX,
                    startY: e.touches[0].clientY,
                    baseTx: imgPan.tx,
                    baseTy: imgPan.ty
                  };
                }
              }}
              onTouchMove={(e) => {
                const t = lbTouchRef.current;
                if (!t) return;
                if (t.mode === 'pinch' && e.touches.length === 2) {
                  const newDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
                  const s = Math.min(5, Math.max(1, t.baseS * (newDist / t.dist)));
                  const ratio = s / t.baseS;
                  const hw = t.containerW / 2;
                  const hh = t.containerH / 2;
                  setImgPan({
                    s,
                    tx: (t.midX - hw) * (1 - ratio) + t.baseTx * ratio,
                    ty: (t.midY - hh) * (1 - ratio) + t.baseTy * ratio
                  });
                } else if (t.mode === 'pan' && e.touches.length === 1) {
                  setImgPan(prev => ({
                    ...prev,
                    tx: t.baseTx + (e.touches[0].clientX - t.startX),
                    ty: t.baseTy + (e.touches[0].clientY - t.startY)
                  }));
                }
              }}
              onTouchEnd={(e) => {
                const t = lbTouchRef.current;
                if (t?.mode === 'swipe' && imgPan.s <= 1.05) {
                  const endX = e.changedTouches[0]?.clientX ?? t.startX;
                  const dx = endX - t.startX;
                  if (dx < -60 && slideIdx < previewImgs.length - 1) {
                    setSlideIdx(i => i + 1);
                    setImgPan({ s: 1, tx: 0, ty: 0 });
                  } else if (dx > 60 && slideIdx > 0) {
                    setSlideIdx(i => i - 1);
                    setImgPan({ s: 1, tx: 0, ty: 0 });
                  }
                }
                if (imgPan.s < 1.05) setImgPan({ s: 1, tx: 0, ty: 0 });
                lbTouchRef.current = null;
              }}
            >
              <img
                src={previewImgs[slideIdx] || ''}
                alt={`${previewImage.clientName} design ${slideIdx + 1}`}
                className="max-h-[60vh] max-w-full object-contain rounded-2xl shadow-2xl border border-slate-800 touch-none"
                style={{
                  transform: `translate(${imgPan.tx}px, ${imgPan.ty}px) scale(${imgPan.s})`,
                  transformOrigin: 'center center',
                  transition: lbTouchRef.current ? 'none' : 'transform 0.15s ease-out'
                }}
                draggable={false}
              />

              {previewImgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => { setSlideIdx(i => Math.max(0, i - 1)); setImgPan({ s: 1, tx: 0, ty: 0 }); }}
                  disabled={slideIdx === 0}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 flex items-center justify-center text-white disabled:opacity-20 transition-all"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {previewImgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => { setSlideIdx(i => Math.min(previewImgs.length - 1, i + 1)); setImgPan({ s: 1, tx: 0, ty: 0 }); }}
                  disabled={slideIdx === previewImgs.length - 1}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 flex items-center justify-center text-white disabled:opacity-20 transition-all"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}

              {previewImgs.length > 1 && (
                <div className="absolute bottom-2 left-0 right-0 flex items-center justify-center gap-1.5 pb-1">
                  {previewImgs.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => { setSlideIdx(i); setImgPan({ s: 1, tx: 0, ty: 0 }); }}
                      className={`rounded-full transition-all ${i === slideIdx ? 'w-5 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/35 hover:bg-white/60'}`}
                    />
                  ))}
                </div>
              )}

              {imgPan.s > 1.1 && (
                <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full font-bold pointer-events-none">
                  ×{imgPan.s.toFixed(1)}
                </div>
              )}

              {previewImgs.length > 1 && imgPan.s <= 1.05 && (
                <div className="absolute bottom-6 left-0 right-0 text-center pointer-events-none">
                  <span className="text-[10px] text-white/25">Pinch to zoom · Swipe to browse</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
