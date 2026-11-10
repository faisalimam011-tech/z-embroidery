import React, { useState, useRef, useMemo } from 'react';
import { User, Calendar, X, Download, Camera, ChevronLeft, ChevronRight, ArrowDown, TrendingUp, PowerOff, Palmtree, Activity } from 'lucide-react';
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
      <div className={`mb-4 rounded-3xl p-4 ${noWorkStatus ? 'bg-field' : 'bg-tint'}`}>
        {/* Header bar */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${noWorkStatus ? 'bg-app-surface text-t-muted' : 'bg-hero text-pop'}`}>
              <Activity className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-t-primary leading-tight truncate">
                Live Orders in Progress
              </h3>
              <span className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${noWorkStatus ? 'bg-app-surface text-t-secondary' : 'bg-pop text-white'}`}>
                {inProgressItems.length} active
              </span>
            </div>
          </div>
          <span className="text-xs font-semibold text-pop-dark hidden sm:inline-flex items-center gap-1 shrink-0">
            <ArrowDown className="w-3.5 h-3.5" /> Tap to jump to order
          </span>
        </div>

        {/* No Work status banner */}
        {noWorkStatus && (
          <div className="mb-3 p-4 bg-app-surface rounded-2xl text-center">
            <div className="w-10 h-10 rounded-xl bg-field text-t-muted flex items-center justify-center mx-auto mb-2">
              {noWorkStatus.type === 'MACHINE_CLOSED'
                ? <PowerOff className="w-5 h-5" />
                : <Palmtree className="w-5 h-5" />
              }
            </div>
            <p className="text-sm font-bold text-t-primary tracking-wide">NO WORK</p>
            <p className={`text-xs font-semibold mt-0.5 ${noWorkStatus.type === 'HOLIDAY' ? 'text-accent' : 'text-t-secondary'}`}>
              {noWorkStatus.type === 'HOLIDAY' ? 'Holiday' : 'Machine Closed'}
              {noWorkStatus.note ? ` — ${noWorkStatus.note}` : ''}
            </p>
            <p className="text-t11 text-t-muted mt-1">Production paused today · Order resumes tomorrow</p>
          </div>
        )}

        {/* Card list */}
        <div className="space-y-3">
          {inProgressItems.map(item => (
            <div
              key={item.id}
              onClick={() => !noWorkStatus && onNavigateToOrder && onNavigateToOrder(item.id)}
              className={`w-full rounded-2xl p-3 flex gap-3 transition-all bg-app-surface ${
                noWorkStatus
                  ? 'opacity-60 cursor-default'
                  : 'active:scale-[0.99] cursor-pointer'
              }`}
            >
              {/* Left: design thumbnail — always shown, placeholder when no image */}
              <DesignThumbnail
                src={item.imageUrl}
                alt="design"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl self-center"
                onClick={item.imageUrl ? (e) => { e.stopPropagation(); openPreview(item, e); } : undefined}
              />

              {/* Right: all text content */}
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                {/* Top row: client name + adda + pieces */}
                <div className="flex items-start justify-between gap-2">
                  {/* Client name + date below */}
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-bold text-t-primary text-sm flex items-center gap-1.5 shrink-0">
                      <User className="w-3.5 h-3.5 text-pop-dark shrink-0" />
                      <span className="truncate max-w-[110px] sm:max-w-none">{item.clientName}</span>
                    </span>
                    {item.date && (
                      <span className="text-t11 font-medium text-t-muted flex items-center gap-1">
                        <Calendar className="w-3 h-3 shrink-0" />
                        {item.date}
                      </span>
                    )}
                  </div>

                  {/* Adda + pieces */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.addaNumber && (
                      <span className="font-semibold text-accent bg-accent-soft px-2.5 py-0.5 rounded-full font-mono text-xs">
                        #{item.addaNumber}
                      </span>
                    )}
                    <span className="bg-field px-2.5 py-0.5 rounded-full font-bold text-t-primary text-xs">
                      {item.pieces || 0} <span className="text-t10 font-semibold text-t-muted">pcs</span>
                    </span>
                  </div>
                </div>

                {/* Progress section — stopPropagation so card's jump-to-order is NOT triggered */}
                {Number(item.pieces) > 0 && (
                  <div
                    onClick={(e) => { e.stopPropagation(); onUpdateProgress && onUpdateProgress(item); }}
                    className="cursor-pointer"
                  >
                    {(() => {
                      const prog = getProgress(item);
                      if (!prog) {
                        return (
                          <button
                            type="button"
                            className="w-full min-h-[36px] text-xs font-semibold text-pop-dark bg-pop-soft px-3 py-1.5 rounded-full active:scale-95 transition-all flex items-center justify-center gap-1.5"
                          >
                            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                            Start Progress
                          </button>
                        );
                      }
                      return (
                        <>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-semibold text-t-secondary flex items-center gap-1.5">
                              <TrendingUp className="w-3.5 h-3.5 text-pop-dark shrink-0" />
                              Production Progress
                            </span>
                            <span className={`text-xs font-bold ${prog.pct === 100 ? 'text-emerald-600' : 'text-pop-dark'}`}>
                              {prog.pct}%
                            </span>
                          </div>
                          <div className="h-2 bg-field rounded-full overflow-hidden mb-1.5">
                            <div
                              className={`h-full rounded-full transition-all ${prog.pct === 100 ? 'bg-emerald-500' : 'bg-pop'}`}
                              style={{ width: `${prog.pct}%` }}
                            />
                          </div>
                          <p className="text-t11 text-t-muted">
                            {prog.done.toLocaleString('en-IN')} completed · {prog.remaining.toLocaleString('en-IN')} remaining
                          </p>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Bottom: design info + notes + jump indicator */}
                <div className="text-t11 text-t-muted flex items-center gap-2 overflow-hidden">
                  {item.designNumber && (
                    <span className="font-semibold text-t-secondary bg-field px-2 py-0.5 rounded-full shrink-0">
                      Design #{item.designNumber}
                    </span>
                  )}
                  {item.compDesignNumber && (
                    <span className="text-t-secondary font-medium shrink-0">
                      Comp: {item.compDesignNumber}
                    </span>
                  )}
                  {item.notes && (
                    <span className="text-t-muted italic truncate">
                      {item.notes}
                    </span>
                  )}
                  <span className="ml-auto flex items-center gap-0.5 text-pop-dark font-semibold shrink-0">
                    <ArrowDown className="w-3 h-3" />
                    <span className="text-t11">Jump</span>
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60"
          onClick={closePreview}
        >
          <div
            className="bg-hero text-hero-text rounded-3xl overflow-hidden shadow-lg max-w-2xl w-full flex flex-col max-h-[90vh] animate-bounce-in"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 bg-white/10 text-pop rounded-xl flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold truncate text-hero-text">
                    {previewImage.clientName} — Design Photo
                  </h4>
                  <p className="text-t11 text-white/70 flex items-center gap-2 flex-wrap">
                    <span>Date: {previewImage.date}</span>
                    {previewImage.addaNumber && <span>• Adda #{previewImage.addaNumber}</span>}
                    {previewImage.designNumber && <span>• Design #{previewImage.designNumber}</span>}
                    {previewImage.compDesignNumber && <span>• Comp: {previewImage.compDesignNumber}</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {previewImgs.length > 1 && (
                  <span className="text-xs text-hero-text bg-white/10 px-2.5 py-1 rounded-full font-semibold mr-1">
                    {slideIdx + 1}/{previewImgs.length}
                  </span>
                )}
                <a
                  href={previewImgs[slideIdx] || '#'}
                  download={`design-${previewImage.clientName}-${previewImage.designNumber || (slideIdx + 1)}.jpg`}
                  className="w-10 h-10 flex items-center justify-center rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                  onClick={e => e.stopPropagation()}
                >
                  <Download className="w-5 h-5" />
                </a>
                <button
                  type="button"
                  onClick={closePreview}
                  className="w-10 h-10 flex items-center justify-center rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Image viewport */}
            <div
              ref={viewportRef}
              className="relative flex-1 flex items-center justify-center bg-black/25 min-h-[280px] max-h-[65vh] overflow-hidden select-none"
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
                className="max-h-[60vh] max-w-full object-contain rounded-2xl touch-none"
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
                <div className="absolute top-2 right-2 bg-black/60 text-white text-t10 px-2 py-0.5 rounded-full font-bold pointer-events-none">
                  ×{imgPan.s.toFixed(1)}
                </div>
              )}

              {previewImgs.length > 1 && imgPan.s <= 1.05 && (
                <div className="absolute bottom-6 left-0 right-0 text-center pointer-events-none">
                  <span className="text-t10 text-white/25">Pinch to zoom · Swipe to browse</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
