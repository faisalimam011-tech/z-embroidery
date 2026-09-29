import React, { useState, useEffect, useRef } from 'react';
import {
  X, Scissors, Edit2, AlertCircle, User,
  FileImage, CheckCircle2, AlertTriangle, RotateCcw, Camera,
} from 'lucide-react';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const today = () => new Date().toISOString().slice(0, 10);

function fmtDate(iso) {
  if (!iso || !ISO_DATE_RE.test(iso)) return iso || '';
  const [, m, d] = iso.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]}`;
}

// Compress image client-side before sending: max 1600px, quality 0.85 → typically 150-500KB
function compressForAnalysis(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image.'));
    reader.onload = (e) => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Failed to load image.'));
      img.onload = () => {
        const MAX = 1600;
        let { width, height } = img;
        if (width > MAX || height > MAX) {
          const ratio = Math.min(MAX / width, MAX / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Compute entry status given existing DB records and all other entries in this batch
function computeStatus(entry, stitchData, allEntries) {
  const name = (entry.workerName || '').trim();
  const date = (entry.date || '').trim();
  const stitches = Number(entry.stitches);
  if (!name || !ISO_DATE_RE.test(date) || stitches <= 0) return 'needs-review';
  if (stitchData.some(s => s.labourName === name && s.date === date)) return 'duplicate';
  const others = allEntries.filter(e => e._id !== entry._id);
  if (others.some(e => (e.workerName || '').trim() === name && (e.date || '').trim() === date)) return 'duplicate';
  return 'ready';
}

export default function StitchModal({
  isOpen,
  onClose,
  onSave,
  onBatchSave,
  onAnalyzeImage,
  editStitch = null,
  workers = [],
  defaultWorkerName = '',
  stitchData = [],
}) {
  const isEditMode = Boolean(editStitch);
  const fileRef = useRef(null);

  // ── Manual form state ───────────────────────────────────────────────────────
  const [labourName, setLabourName] = useState('');
  const [date, setDate] = useState(today());
  const [stitchCount, setStitchCount] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  // ── Import tab state ────────────────────────────────────────────────────────
  const [tab, setTab] = useState('manual');
  const [imgFile, setImgFile] = useState(null);
  const [imgPreviewUrl, setImgPreviewUrl] = useState('');
  const [entries, setEntries] = useState([]);
  const [analyzed, setAnalyzed] = useState(false);
  const [importError, setImportError] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Reset all state when modal opens / item changes
  useEffect(() => {
    if (!isOpen) return;
    if (isEditMode && editStitch) {
      setLabourName(editStitch.labourName || '');
      setDate(editStitch.date || today());
      setStitchCount(editStitch.stitchCount > 0 ? String(editStitch.stitchCount) : '');
      setReason(editStitch.reason || '');
    } else {
      setLabourName(defaultWorkerName || workers[0]?.name || '');
      setDate(today());
      setStitchCount('');
      setReason('');
    }
    setErrors({});
    setIsSaving(false);
    setTab('manual');
    setImgFile(null);
    setImgPreviewUrl('');
    setEntries([]);
    setAnalyzed(false);
    setImportError('');
    setIsAnalyzing(false);
  }, [isOpen, editStitch, defaultWorkerName]); // eslint-disable-line

  // Cleanup object URLs
  useEffect(() => () => { if (imgPreviewUrl) URL.revokeObjectURL(imgPreviewUrl); }, [imgPreviewUrl]);

  // ── Manual save ─────────────────────────────────────────────────────────────
  const handleSave = async () => {
    const errs = {};
    if (!labourName) errs.labourName = 'Select a labour worker.';
    if (!stitchCount || Number(stitchCount) <= 0) errs.stitchCount = 'Enter a valid stitch count.';
    if (!date) errs.date = 'Date is required.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const item = isEditMode
      ? { ...editStitch, labourName, date, stitchCount: Number(stitchCount), reason: reason.trim() }
      : { id: `${labourName.toLowerCase().replace(/\s+/g, '-')}-stitch-${crypto.randomUUID()}`, labourName, date, stitchCount: Number(stitchCount), reason: reason.trim(), updatedAt: null };
    setIsSaving(true);
    const result = await onSave(item, isEditMode ? editStitch : null);
    setIsSaving(false);
    if (result !== false) onClose();
  };

  // ── Image pick ───────────────────────────────────────────────────────────────
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setImportError('Use JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 10_000_000) {
      setImportError('Image too large. Maximum 10MB.');
      return;
    }
    setImportError('');
    setAnalyzed(false);
    setEntries([]);
    if (imgPreviewUrl) URL.revokeObjectURL(imgPreviewUrl);
    setImgFile(file);
    setImgPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (imgPreviewUrl) URL.revokeObjectURL(imgPreviewUrl);
    setImgFile(null);
    setImgPreviewUrl('');
    setAnalyzed(false);
    setEntries([]);
    setImportError('');
    if (fileRef.current) fileRef.current.value = '';
  };

  // ── Analyze ──────────────────────────────────────────────────────────────────
  const handleAnalyze = async () => {
    if (!imgFile || !onAnalyzeImage || isAnalyzing) return;
    setImportError('');
    setIsAnalyzing(true);
    try {
      const dataUrl = await compressForAnalysis(imgFile);
      const base64 = dataUrl.split(',')[1];
      const context = labourName || defaultWorkerName || '';
      const rawEntries = await onAnalyzeImage(base64, 'image/jpeg', context);

      // Deduplicate within batch (same worker+date → mark second as duplicate)
      const seen = new Map();
      const processed = rawEntries.map(re => {
        const name = (re.workerName || '').trim();
        const date = (re.date || '').trim();
        const key = `${name}|${date}`;
        const isBatchDup = name && date && seen.has(key);
        if (name && date) seen.set(key, true);
        const needsReview = !name || !ISO_DATE_RE.test(date) || Number(re.stitches) <= 0;
        const isDbDup = !needsReview && stitchData.some(s => s.labourName === name && s.date === date);
        const status = needsReview ? 'needs-review' : (isBatchDup || isDbDup) ? 'duplicate' : 'ready';
        return {
          _id: crypto.randomUUID(),
          workerName: name,
          date: date,
          stitches: re.stitches,
          confidence: re.confidence,
          status,
          selected: status === 'ready',
        };
      });

      if (processed.length === 0) setImportError('No stitch entries could be detected. Try a clearer image.');
      setEntries(processed);
      setAnalyzed(true);
    } catch (err) {
      setImportError(err.message || 'Image analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // ── Update/toggle entry ───────────────────────────────────────────────────────
  const updateEntry = (id, field, value) => {
    setEntries(prev => {
      const next = prev.map(e => e._id !== id ? e : { ...e, [field]: value });
      // Recompute status for changed entry with updated sibling list
      return next.map(e => {
        if (e._id !== id) return e;
        const status = computeStatus(e, stitchData, next);
        return { ...e, status, selected: status === 'ready' };
      });
    });
  };

  const toggleEntry = (id) =>
    setEntries(prev => prev.map(e =>
      e._id === id && e.status === 'ready' ? { ...e, selected: !e.selected } : e
    ));

  // ── Batch submit ──────────────────────────────────────────────────────────────
  const handleImportSubmit = async () => {
    if (!onBatchSave) return;
    const toSave = entries.filter(e => e.selected && e.status === 'ready');
    const skippedCount = entries.filter(e => e.status === 'duplicate').length;
    if (!toSave.length) return;
    const items = toSave.map(e => ({
      id: `${(e.workerName).toLowerCase().replace(/\s+/g, '-')}-stitch-${crypto.randomUUID()}`,
      labourName: e.workerName,
      date: e.date,
      stitchCount: Number(e.stitches),
      reason: '',
      updatedAt: null,
    }));
    const result = await onBatchSave(items, skippedCount);
    if (result !== false) onClose();
  };

  const readyCount = entries.filter(e => e.selected && e.status === 'ready').length;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-sm border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">

        {/* Header */}
        <div className={`px-5 py-3.5 flex items-center justify-between text-white ${
          isEditMode ? 'bg-gradient-to-r from-indigo-600 to-violet-600' : 'bg-gradient-to-r from-sky-600 to-blue-600'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-lg">
              {isEditMode ? <Edit2 className="w-4 h-4" /> : <Scissors className="w-4 h-4" />}
            </div>
            <h3 className="font-bold text-base">{isEditMode ? 'Edit Stitch Entry' : 'Add Stitch Count'}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab bar (add mode only) */}
        {!isEditMode && (
          <div className="flex border-b border-slate-100 bg-slate-50">
            <button type="button" onClick={() => { setTab('manual'); setImportError(''); }}
              className={`flex-1 py-2.5 text-xs font-bold transition-colors ${
                tab === 'manual' ? 'text-sky-600 border-b-2 border-sky-500 bg-white' : 'text-slate-500 hover:text-slate-700'
              }`}>
              Manual Entry
            </button>
            <button type="button" onClick={() => setTab('import')}
              className={`flex-1 py-2.5 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                tab === 'import' ? 'text-sky-600 border-b-2 border-sky-500 bg-white' : 'text-slate-500 hover:text-slate-700'
              }`}>
              <Camera className="w-3.5 h-3.5" />
              Import from Image
            </button>
          </div>
        )}

        {/* ── MANUAL tab ─────────────────────────────────────────────────────── */}
        {(isEditMode || tab === 'manual') && (
          <>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Labour Worker <span className="text-rose-500">*</span>
                </label>
                <select value={labourName}
                  onChange={e => { setLabourName(e.target.value); setErrors(p => ({ ...p, labourName: null })); }}
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 bg-white transition-all ${
                    errors.labourName ? 'border-rose-400 focus:ring-rose-100' : 'border-slate-300 focus:border-sky-400 focus:ring-sky-100'
                  }`}>
                  <option value="">— Select Worker —</option>
                  {workers.map(w => <option key={w.id || w.name} value={w.name}>{w.name}</option>)}
                </select>
                {errors.labourName && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.labourName}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Date <span className="text-rose-500">*</span>
                </label>
                <input type="date" value={date}
                  onChange={e => { setDate(e.target.value); setErrors(p => ({ ...p, date: null })); }}
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                    errors.date ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100'
                  }`} />
                {errors.date && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.date}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Stitch Count <span className="text-rose-500">*</span>
                </label>
                <input type="number" value={stitchCount}
                  onChange={e => { setStitchCount(e.target.value); setErrors(p => ({ ...p, stitchCount: null })); }}
                  onKeyDown={e => e.key === 'Enter' && handleSave()}
                  placeholder="e.g. 1250" min="1" autoFocus={!isEditMode}
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                    errors.stitchCount ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-100'
                  }`} />
                {errors.stitchCount && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.stitchCount}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Reason / Notes <span className="text-slate-400 font-normal lowercase">(optional)</span>
                </label>
                <input type="text" value={reason} onChange={e => setReason(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSave()}
                  placeholder="e.g. Design A, Bulk order, Special work..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 transition-all" />
              </div>
            </div>

            <div className="px-5 pb-6 pt-1 flex gap-2 border-t border-slate-100">
              <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer">
                Cancel
              </button>
              <button onClick={handleSave} disabled={isSaving}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md disabled:opacity-60 ${
                  isEditMode ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-sky-600 hover:bg-sky-700 shadow-sky-200'
                }`}>
                {isEditMode ? <Edit2 className="w-4 h-4" /> : <Scissors className="w-4 h-4" />}
                {isSaving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Add Stitch'}
              </button>
            </div>
          </>
        )}

        {/* ── IMPORT tab ─────────────────────────────────────────────────────── */}
        {!isEditMode && tab === 'import' && (
          <div className="flex flex-col" style={{ maxHeight: '72vh' }}>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-0">

              {/* Error */}
              {importError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{importError}</span>
                </div>
              )}

              {/* Image picker */}
              {!imgFile ? (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">Stitch Sheet Photo</p>
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="w-full py-8 border-2 border-dashed border-slate-300 rounded-2xl flex flex-col items-center gap-2 text-slate-400 hover:border-sky-400 hover:text-sky-600 transition-colors cursor-pointer bg-slate-50 hover:bg-sky-50">
                    <FileImage className="w-8 h-8" />
                    <span className="text-sm font-semibold">Take or choose a photo</span>
                    <span className="text-xs opacity-70">JPEG · PNG · WebP · max 10MB</span>
                  </button>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp"
                    capture="environment" onChange={handleFileChange} className="hidden" />
                </div>
              ) : (
                <>
                  {/* Image preview */}
                  <div className="relative rounded-xl overflow-hidden bg-slate-100">
                    <img src={imgPreviewUrl} alt="Stitch sheet" className="w-full object-contain max-h-40" />
                    <button type="button" onClick={handleRemoveImage}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Analyze / Re-analyze */}
                  {!analyzed ? (
                    <button type="button" onClick={handleAnalyze} disabled={isAnalyzing}
                      className={`w-full py-2.5 rounded-xl bg-sky-600 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm shadow-sky-200 ${isAnalyzing ? 'opacity-60 cursor-not-allowed' : 'hover:bg-sky-700 active:scale-95 cursor-pointer'}`}>
                      <Scissors className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
                      {isAnalyzing ? 'Analyzing...' : 'Analyze Sheet'}
                    </button>
                  ) : (
                    <button type="button" onClick={() => { setAnalyzed(false); setEntries([]); setImportError(''); }}
                      className="w-full py-2 rounded-xl border border-slate-300 text-slate-600 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-slate-50 transition-colors cursor-pointer">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Re-analyze
                    </button>
                  )}
                </>
              )}

              {/* Extracted entries */}
              {analyzed && entries.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      {entries.length} {entries.length === 1 ? 'Entry' : 'Entries'} Detected
                    </p>
                    <span className="text-[10px] text-slate-500">
                      {readyCount} ready · {entries.filter(e => e.status === 'duplicate').length} duplicate · {entries.filter(e => e.status === 'needs-review').length} review
                    </span>
                  </div>
                  <div className="space-y-2">
                    {entries.map(entry => (
                      <div key={entry._id} className={`border rounded-xl overflow-hidden ${
                        entry.status === 'ready' ? 'border-slate-200 bg-white' :
                        entry.status === 'duplicate' ? 'border-amber-200 bg-amber-50/60' :
                        'border-rose-200 bg-rose-50/50'
                      }`}>
                        <div className="flex items-start gap-2 px-3 py-2.5">
                          <input type="checkbox" checked={entry.selected} disabled={entry.status !== 'ready'}
                            onChange={() => toggleEntry(entry._id)}
                            className="w-4 h-4 rounded accent-sky-600 mt-0.5 shrink-0 cursor-pointer disabled:opacity-40" />

                          <div className="flex-1 min-w-0 space-y-1.5">
                            <select value={entry.workerName}
                              onChange={e => updateEntry(entry._id, 'workerName', e.target.value)}
                              className="w-full text-xs font-semibold border border-slate-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:border-sky-400 cursor-pointer">
                              <option value="">— Select Worker —</option>
                              {workers.map(w => <option key={w.id || w.name} value={w.name}>{w.name}</option>)}
                            </select>
                            <div className="flex gap-1.5">
                              <input type="date" value={entry.date}
                                onChange={e => updateEntry(entry._id, 'date', e.target.value)}
                                className="flex-1 text-xs border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-sky-400 min-w-0" />
                              <input type="number" value={entry.stitches} min="1"
                                onChange={e => updateEntry(entry._id, 'stitches', Number(e.target.value) || 0)}
                                className="w-24 shrink-0 text-xs border border-slate-200 rounded-lg px-2 py-1 text-right focus:outline-none focus:border-sky-400" />
                            </div>
                          </div>

                          <div className="shrink-0 mt-0.5">
                            {entry.status === 'ready' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                            {entry.status === 'duplicate' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                            {entry.status === 'needs-review' && <AlertCircle className="w-4 h-4 text-rose-400" />}
                          </div>
                        </div>

                        <div className={`px-3 py-1 text-[10px] font-semibold border-t ${
                          entry.status === 'ready' ? 'border-slate-100 text-emerald-700 bg-emerald-50/60' :
                          entry.status === 'duplicate' ? 'border-amber-100 text-amber-700' :
                          'border-rose-100 text-rose-600'
                        }`}>
                          {entry.status === 'ready' && `Ready — ${fmtDate(entry.date)}`}
                          {entry.status === 'duplicate' && 'Already exists — will be skipped'}
                          {entry.status === 'needs-review' && 'Needs review — correct worker, date, or stitch count'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analyzed && entries.length === 0 && !importError && (
                <p className="text-center text-sm text-slate-500 py-4">No stitch entries detected. Try a clearer image.</p>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 pb-6 pt-3 flex gap-2 border-t border-slate-100 shrink-0">
              <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer">
                Cancel
              </button>
              {analyzed && readyCount > 0 && (
                <button type="button" onClick={handleImportSubmit}
                  className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-sky-200 active:scale-95 transition-all">
                  <CheckCircle2 className="w-4 h-4" />
                  Import {readyCount} Record{readyCount !== 1 ? 's' : ''}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
