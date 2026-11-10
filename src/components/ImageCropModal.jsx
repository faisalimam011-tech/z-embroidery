import React, { useEffect, useRef, useState } from 'react';
import { X, ZoomIn, Check, AlertCircle, Crop } from 'lucide-react';

const VIEW = 260;
const OUTPUT = 480;

export default function ImageCropModal({ isOpen, imageSrc, onCancel, onCropped }) {
  const imgRef = useRef(null);
  const dragRef = useRef(null);
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNatural({ w: 0, h: 0 });
    setLoadError(false);
  }, [isOpen, imageSrc]);

  // Some browsers finish loading (esp. cached/instant data URLs) before React
  // attaches the onLoad listener, so it never fires — poll `complete` as a fallback.
  useEffect(() => {
    if (!isOpen || !imageSrc) return undefined;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth) {
      setNatural({ w: img.naturalWidth, h: img.naturalHeight });
      return undefined;
    }
    const id = setInterval(() => {
      const el = imgRef.current;
      if (el && el.complete && el.naturalWidth) {
        setNatural({ w: el.naturalWidth, h: el.naturalHeight });
        clearInterval(id);
      }
    }, 100);
    return () => clearInterval(id);
  }, [isOpen, imageSrc]);

  const baseScale = natural.w && natural.h ? Math.max(VIEW / natural.w, VIEW / natural.h) : 1;
  const scale = baseScale * zoom;
  const dispW = natural.w * scale;
  const dispH = natural.h * scale;
  const maxOffsetX = Math.max(0, (dispW - VIEW) / 2);
  const maxOffsetY = Math.max(0, (dispH - VIEW) / 2);

  const clampOffset = (o) => ({
    x: Math.min(maxOffsetX, Math.max(-maxOffsetX, o.x)),
    y: Math.min(maxOffsetY, Math.max(-maxOffsetY, o.y)),
  });

  // Re-clamp whenever zoom or the loaded image size changes the bounds
  useEffect(() => {
    setOffset(prev => clampOffset(prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, natural.w, natural.h]);

  if (!isOpen) return null;

  const handlePointerDown = (e) => {
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not supported on this device, dragging still works */ }
    dragRef.current = { x: e.clientX, y: e.clientY, offset };
  };
  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setOffset(clampOffset({ x: dragRef.current.offset.x + dx, y: dragRef.current.offset.y + dy }));
  };
  const handlePointerUp = () => { dragRef.current = null; };

  const handleConfirm = () => {
    if (!imgRef.current || !natural.w) return;
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const ctx = canvas.getContext('2d');
    const imgLeft = VIEW / 2 - dispW / 2 + offset.x;
    const imgTop = VIEW / 2 - dispH / 2 + offset.y;
    const srcX = -imgLeft / scale;
    const srcY = -imgTop / scale;
    const srcSize = VIEW / scale;
    ctx.drawImage(imgRef.current, srcX, srcY, srcSize, srcSize, 0, 0, OUTPUT, OUTPUT);
    onCropped(canvas.toDataURL('image/jpeg', 0.85));
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-sm max-h-[96dvh] overflow-y-auto animate-slide-up">
        {/* Drag handle (mobile bottom sheet) */}
        <div className="sm:hidden flex justify-center pt-3">
          <span className="w-10 h-1 rounded-full bg-field" />
        </div>

        <div className="px-5 pt-4 pb-1 sm:pt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <Crop className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-t-primary leading-tight">Adjust Photo</h3>
          </div>
          <button
            onClick={onCancel}
            type="button"
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-4 pb-5 flex flex-col items-center gap-4">
          <div
            className="relative overflow-hidden rounded-full bg-field touch-none cursor-grab active:cursor-grabbing select-none"
            style={{ width: VIEW, height: VIEW }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt=""
              draggable={false}
              onLoad={(e) => setNatural({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
              onError={() => setLoadError(true)}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: dispW || 'auto',
                height: dispH || 'auto',
                maxWidth: 'none',
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px)`,
              }}
            />
          </div>

          <div className="w-full flex items-center gap-3 bg-tint rounded-2xl px-4 py-3">
            <ZoomIn className="w-4 h-4 text-accent shrink-0" />
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              disabled={!natural.w}
              className="w-full accent-indigo-600 disabled:opacity-40"
            />
          </div>
          {loadError ? (
            <p className="text-xs text-rose-600 text-center flex items-center gap-1 font-medium">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Could not load that photo. Try a different one.
            </p>
          ) : (
            <p className="text-xs text-t-muted text-center">
              {natural.w ? 'Drag to reposition · Slide to zoom' : 'Loading photo…'}
            </p>
          )}
        </div>

        <div className="px-5 pb-safe-bottom flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-full bg-field text-t-primary text-sm font-semibold active:scale-95 transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!natural.w || loadError}
            className="flex-1 py-3 rounded-full bg-accent text-accent-text text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check className="w-4 h-4" /> Use Photo
          </button>
        </div>
      </div>
    </div>
  );
}
