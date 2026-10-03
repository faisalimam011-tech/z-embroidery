import React, { useState, useEffect, useRef } from 'react';
import { X, Calculator, AlertCircle, Check, Camera, Image as ImageIcon, Trash2, Eye, Loader2, Clock, Plus, Star } from 'lucide-react';
import { STATUS_OPTIONS } from './StatusBadge';
import { CLIENT_LIST } from '../utils/sampleData';
import { compressImage } from '../utils/imageHelper';
import { optimizeForUpload } from '../utils/imageOptimizer';
import { uploadDesignImage, getThumbUrl } from '../utils/supabaseStorage';
import { getSupabaseClient } from '../utils/supabaseClient';
import DuplicateDesignModal from './DuplicateDesignModal';
import { safeComputeHash, findSimilarDesigns, saveImageHashes } from '../utils/designSimilarity';

export default function WorkModal({
  isOpen,
  onClose,
  onSave,
  onSetThumbnail,
  editingItem,
  repeatValues = null,
  defaultClient = 'Munna Bhai',
  clientList = CLIENT_LIST,
  scrollToDesign = false,
  workData = [],
  onViewExistingDesign = null,
}) {
  const today = new Date().toISOString().slice(0, 10);

  const [formData, setFormData] = useState({
    clientName: defaultClient || 'Munna Bhai',
    date: today,
    addaNumber: '',
    pieces: '',
    price: '',
    totalPrice: 0,
    status: 'In Progress',
    settled: false,
    designNumber: '',
    compDesignNumber: '',
    notes: '',
    imageUrl: ''
  });

  // Multiple photos (up to 3 photos)
  const [imageUrls, setImageUrls] = useState([]);
  const [thumbnailIndex, setThumbnailIndex] = useState(0);
  const [targetSlot, setTargetSlot] = useState(0);
  const [zoomImage, setZoomImage] = useState(null);

  const [errors, setErrors] = useState({});
  const [isCustomClient, setIsCustomClient] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageError, setImageError] = useState('');
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const designSectionRef = useRef(null);

  // Duplicate detection state
  const [dupMatches, setDupMatches] = useState([]);     // top similar designs found
  const [pendingImageUrl, setPendingImageUrl] = useState(null); // URL waiting on dup check
  const [pendingSlot, setPendingSlot] = useState(0);
  const pendingHashRef = useRef(null);  // computed hash for the pending image
  const imageHashesRef = useRef({});    // slot → hash, accumulated during this modal session

  useEffect(() => {
    setIsSubmitting(false);
    setImageProcessing(false);
    setImageError('');
    setDraftId(crypto.randomUUID());
    setZoomImage(null);

    if (editingItem) {
      const isPredefined = clientList.includes(editingItem.clientName);
      setIsCustomClient(!isPredefined);

      // Extract existing images
      const initialImages = [];
      if (Array.isArray(editingItem.imageUrls) && editingItem.imageUrls.length > 0) {
        initialImages.push(...editingItem.imageUrls);
      } else if (editingItem.imageUrl) {
        initialImages.push(editingItem.imageUrl);
      }
      setImageUrls(initialImages.slice(0, 3));
      setThumbnailIndex(Number(editingItem.thumbnailIndex) || 0);

      setFormData({
        clientName: editingItem.clientName || defaultClient || 'Munna Bhai',
        date: editingItem.date || today,
        addaNumber: editingItem.addaNumber || '',
        pieces: editingItem.pieces !== undefined ? editingItem.pieces : '',
        price: editingItem.price !== undefined ? editingItem.price : '',
        totalPrice: editingItem.totalPrice || 0,
        status: editingItem.status || 'In Progress',
        settled: Boolean(editingItem.settled),
        designNumber: editingItem.designNumber || '',
        compDesignNumber: editingItem.compDesignNumber || '',
        notes: editingItem.notes || '',
        imageUrl: editingItem.imageUrl || ''
      });
    } else if (repeatValues) {
      // Repeat Order: prefill reusable fields, generate fresh ID on submit
      const initClient = repeatValues.clientName || defaultClient || clientList[0] || 'Munna Bhai';
      setIsCustomClient(!clientList.includes(initClient));
      const repeatImgs = Array.isArray(repeatValues.imageUrls) ? repeatValues.imageUrls.slice(0, 3) : (repeatValues.imageUrl ? [repeatValues.imageUrl] : []);
      setImageUrls(repeatImgs);
      setThumbnailIndex(Number(repeatValues.thumbnailIndex) || 0);
      setFormData({
        clientName: initClient,
        date: today,
        addaNumber: '',
        pieces: '',
        price: repeatValues.price !== undefined ? repeatValues.price : '',
        totalPrice: 0,
        status: 'In Progress',
        settled: false,
        designNumber: repeatValues.designNumber || '',
        compDesignNumber: repeatValues.compDesignNumber || '',
        notes: '',
        imageUrl: repeatValues.imageUrl || ''
      });
    } else {
      const initClient = defaultClient && defaultClient !== 'All' ? defaultClient : (clientList[0] || 'Munna Bhai');
      setIsCustomClient(!clientList.includes(initClient));
      setImageUrls([]);
      setThumbnailIndex(0);
      setFormData({
        clientName: initClient,
        date: today,
        addaNumber: '',
        pieces: '',
        price: '',
        totalPrice: 0,
        status: 'In Progress',
        settled: false,
        designNumber: '',
        compDesignNumber: '',
        notes: '',
        imageUrl: ''
      });
    }
    setErrors({});
  }, [editingItem, repeatValues, defaultClient, isOpen]);

  useEffect(() => {
    if (!isOpen || !scrollToDesign) return;
    const timer = setTimeout(() => {
      designSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 350);
    return () => clearTimeout(timer);
  }, [isOpen, scrollToDesign]);

  const handleImageSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    // Validate overall limit
    if (files.length > 3) {
      setImageError('You can upload up to 3 images for one work order.');
      if (e.target) e.target.value = '';
      return;
    }

    setImageError('');
    setImageProcessing(true);

    // Replacing a specific existing slot → only use first selected file
    const isReplacing = targetSlot < imageUrls.length;
    const slotsAvailable = 3 - imageUrls.length;
    const filesToProcess = isReplacing ? [files[0]] : files.slice(0, Math.max(0, slotsAvailable));

    if (!isReplacing && files.length > slotsAvailable && slotsAvailable > 0) {
      setImageError(`Only ${slotsAvailable} slot${slotsAvailable === 1 ? '' : 's'} remaining. Adding first ${filesToProcess.length}.`);
    } else if (!isReplacing && slotsAvailable <= 0) {
      setImageError('Maximum 3 images already attached.');
      setImageProcessing(false);
      if (e.target) e.target.value = '';
      return;
    }

    try {
      const workId = editingItem?.id || `work-${draftId}`;
      const supabase = getSupabaseClient();
      const collected = []; // { slot, url }

      for (let i = 0; i < filesToProcess.length; i++) {
        const file = filesToProcess[i];
        const slot = isReplacing ? targetSlot : targetSlot + i;

        let imageUrl;
        let storageOk = false;
        if (supabase) {
          try {
            const { fullBlob, thumbBlob, mime } = await optimizeForUpload(file);
            const { fullUrl } = await uploadDesignImage(supabase, workId, slot, fullBlob, thumbBlob, mime);
            imageUrl = fullUrl;
            storageOk = true;
          } catch (storageErr) {
            console.warn('[WorkModal] Storage upload failed, using base64 fallback:', storageErr.message);
          }
        }
        if (!storageOk) {
          imageUrl = await compressImage(file, { maxWidth: 900, maxHeight: 900, quality: 0.72 });
        }

        // ── Duplicate detection — only first file to keep multi-select flow smooth ──
        if (i === 0) {
          try {
            const thumbForHash = getThumbUrl(imageUrl) || imageUrl;
            const newHash = await safeComputeHash(thumbForHash);
            if (newHash) {
              imageHashesRef.current[slot] = newHash;
              const excludeId = editingItem?.id || null;
              const matches = findSimilarDesigns(newHash, workData, excludeId);
              if (matches.length > 0) {
                pendingHashRef.current = newHash;
                setPendingImageUrl(imageUrl);
                setPendingSlot(slot);
                setDupMatches(matches);
                return; // do NOT add yet — wait for user decision
              }
            }
          } catch {
            // Hash comparison failed — continue normally, never block upload
          }
        }
        // ──────────────────────────────────────────────────────────────────────────

        collected.push({ slot, url: imageUrl });
      }

      // Apply all collected images in one state update (avoids stale closure issues)
      if (collected.length > 0) {
        setImageUrls(prev => {
          const next = [...prev];
          for (const { slot, url } of collected) {
            if (slot < next.length) next[slot] = url;
            else next.push(url);
          }
          return next.slice(0, 3);
        });
      }
    } catch (err) {
      console.error('Error processing image:', err);
      setImageError(err.message || 'Failed to process image. Please try again.');
    } finally {
      setImageProcessing(false);
      if (e.target) e.target.value = '';
    }
  };

  // User chose "Continue Anyway" after seeing the duplicate warning
  const handleDupContinue = () => {
    if (pendingImageUrl != null) {
      const slot = pendingSlot;
      setImageUrls(prev => {
        const next = [...prev];
        if (slot < next.length) next[slot] = pendingImageUrl;
        else next.push(pendingImageUrl);
        return next.slice(0, 3);
      });
    }
    setDupMatches([]);
    setPendingImageUrl(null);
  };

  // User chose "Cancel Upload" after seeing the duplicate warning
  const handleDupCancel = () => {
    // Discard the pending image — remove the hash we tentatively stored
    delete imageHashesRef.current[pendingSlot];
    setDupMatches([]);
    setPendingImageUrl(null);
  };

  const handleRemoveImage = (indexToRemove) => {
    setImageUrls(prev => prev.filter((_, i) => i !== indexToRemove));
    setThumbnailIndex(prev => {
      if (prev === indexToRemove) return 0;
      if (prev > indexToRemove) return prev - 1;
      return prev;
    });
    setImageError('');
  };

  const handleSetThumbnail = (idx) => {
    setThumbnailIndex(idx);
    if (editingItem && onSetThumbnail) {
      onSetThumbnail(editingItem.id, idx, imageUrls);
    }
  };

  const triggerUpload = (slotIndex, useCamera = false) => {
    setTargetSlot(slotIndex);
    if (useCamera) {
      cameraInputRef.current?.click();
    } else {
      fileInputRef.current?.click();
    }
  };

  // Auto-calculate Total Price whenever pieces or price changes
  const handleNumberChange = (field, value) => {
    const nextFormData = { ...formData, [field]: value };
    const p = parseFloat(field === 'pieces' ? value : formData.pieces) || 0;
    const rate = parseFloat(field === 'price' ? value : formData.price) || 0;
    nextFormData.totalPrice = Math.round(p * rate);
    setFormData(nextFormData);

    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.clientName.trim()) {
      errs.clientName = 'Please select or enter a client name.';
    }
    if (!formData.date) {
      errs.date = 'Date is required.';
    }
    if (!formData.pieces || Number(formData.pieces) <= 0) {
      errs.pieces = 'Pieces must be at least 1.';
    }
    if (formData.price !== '' && formData.price !== undefined && Number(formData.price) < 0) {
      errs.price = 'Cost cannot be negative.';
    }
    if (!formData.status) {
      errs.status = 'Please select a status.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validate()) return;

    setIsSubmitting(true);
    const priceNum = formData.price !== '' && formData.price !== undefined ? Number(formData.price) : 0;
    const piecesNum = Number(formData.pieces) || 0;
    const totalPriceNum = Number(formData.totalPrice) || (piecesNum * priceNum);
    const isPriced = priceNum > 0 && totalPriceNum > 0;
    const isSettled = isPriced ? Boolean(formData.settled) : false;

    const payload = {
      ...formData,
      id: editingItem ? editingItem.id : 'work-' + draftId,
      pieces: piecesNum,
      price: priceNum,
      totalPrice: totalPriceNum,
      settled: isSettled,
      settledDate: isSettled ? (editingItem?.settledDate || today) : null,
      imageUrl: imageUrls[thumbnailIndex] || imageUrls[0] || '',
      imageUrls: imageUrls,
      thumbnailIndex: imageUrls.length > 1 ? thumbnailIndex : 0
    };

    try {
      const savedItem = await onSave(payload, editingItem);
      if (savedItem !== false) {
        // Save pHashes for all image slots (fire-and-forget — silently ignored pre-migration)
        const savedId = (savedItem && savedItem.id) ? savedItem.id : payload.id;
        if (savedId && Object.keys(imageHashesRef.current).length > 0) {
          const slots = payload.imageUrls.length;
          const hashes = Array.from({ length: slots }, (_, i) => imageHashesRef.current[i] || null);
          saveImageHashes(savedId, hashes).catch(() => {});
        }
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
    {dupMatches.length > 0 && (
      <DuplicateDesignModal
        matches={dupMatches}
        onContinue={handleDupContinue}
        onCancel={handleDupCancel}
        onViewExisting={onViewExistingDesign}
      />
    )}
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-xl my-4 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/20 rounded-xl">
              <Calculator className="w-5 h-5 text-indigo-100" />
            </div>
            <h3 className="font-bold text-sm leading-tight">
              {editingItem ? 'Edit Work Order' : repeatValues ? 'Repeat Order (New Copy)' : 'Add Work Order'}
            </h3>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Client Selection */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Client Name <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setIsCustomClient(!isCustomClient)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
              >
                {isCustomClient ? 'Choose from list' : '+ Enter new client'}
              </button>
            </div>

            {!isCustomClient ? (
              <select
                value={formData.clientName}
                onChange={e => {
                  setFormData({ ...formData, clientName: e.target.value });
                  if (errors.clientName) setErrors(prev => ({ ...prev, clientName: null }));
                }}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none transition-all font-semibold ${
                  errors.clientName ? 'border-rose-400 bg-rose-50/40 text-slate-800' : 'border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-slate-800'
                }`}
              >
                {clientList.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                placeholder="Enter client name..."
                value={formData.clientName}
                onChange={e => {
                  setFormData({ ...formData, clientName: e.target.value });
                  if (errors.clientName) setErrors(prev => ({ ...prev, clientName: null }));
                }}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                  errors.clientName ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                }`}
              />
            )}

            {errors.clientName && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.clientName}
              </p>
            )}
          </div>

          {/* Date & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={e => {
                  setFormData({ ...formData, date: e.target.value });
                  if (errors.date) setErrors(prev => ({ ...prev, date: null }));
                }}
                className={`w-full bg-white text-slate-800 px-4 py-2.5 rounded-xl border text-sm focus:outline-none transition-all box-border appearance-none ${
                  errors.date ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                }`}
              />
              {errors.date && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.date}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Status <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 font-medium text-slate-700"
              >
                {STATUS_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Pieces & Cost (Price) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Number of Pieces <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 50"
                value={formData.pieces}
                onChange={e => handleNumberChange('pieces', e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                  errors.pieces ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                }`}
              />
              {errors.pieces && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.pieces}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Cost / Price (₹) <span className="text-slate-400 font-normal lowercase">(optional)</span>
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="e.g. 350"
                value={formData.price}
                onChange={e => handleNumberChange('price', e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                  errors.price ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                }`}
              />
              {errors.price && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.price}
                </p>
              )}
            </div>
          </div>

          {/* Change 9.1: Total Price label changed to only "Total Price" */}
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200/80 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-600 text-white rounded-xl">
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase text-indigo-900 block">
                  Total Price
                </span>
                <span className="text-xs text-indigo-700/80">
                  {formData.pieces || 0} pcs × ₹{formData.price || 0}
                </span>
              </div>
            </div>
            <div className="text-2xl font-black text-indigo-900">
              ₹{(formData.totalPrice || 0).toLocaleString('en-IN')}
            </div>
          </div>

          {/* Bill Settlement Status (Unsettled vs Settled) */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 space-y-2">
            <div className="w-full">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Bill Settlement Status
              </label>
              <div className="mt-1 w-full">
                {Number(formData.price) <= 0 ? (
                  <span className="block w-full text-[11px] text-amber-700 font-semibold bg-amber-50 px-2 py-1 rounded-lg border border-amber-200">
                    Rate ₹0 — Not Decided Yet
                  </span>
                ) : formData.settled ? (
                  <span className="block w-full text-[11px] text-emerald-800 font-bold bg-emerald-100 px-2 py-1 rounded-lg border border-emerald-200">
                    Settled
                  </span>
                ) : (
                  <span className="block w-full text-[11px] text-amber-800 font-bold bg-amber-100 px-2 py-1 rounded-lg border border-amber-200">
                    Unsettled
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, settled: false }))}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  !formData.settled
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Unsettled</span>
              </button>

              <button
                type="button"
                disabled={Number(formData.price) <= 0}
                onClick={() => {
                  if (Number(formData.price) <= 0) return;
                  setFormData(prev => ({ ...prev, settled: true }));
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  Number(formData.price) <= 0
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                    : formData.settled
                      ? 'bg-emerald-700 text-white shadow-xs cursor-pointer'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>Settled</span>
              </button>
            </div>
            {Number(formData.price) <= 0 && (
              <p className="text-[11px] text-slate-500 italic">
                * Order ko Settled karne ke liye Rate / Price enter karna zaroori hai.
              </p>
            )}
          </div>

          {/* Adda Number, Design Number & Comp Design Number */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Adda Number
                </label>
                <span className="text-[10px] text-slate-400 uppercase font-medium bg-slate-100 px-1.5 py-0.5 rounded">
                  Optional
                </span>
              </div>
              <input
                type="text"
                placeholder="e.g. 1, 2, Adda 3..."
                value={formData.addaNumber}
                onChange={e => setFormData({ ...formData, addaNumber: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 font-medium"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Design Number
                </label>
                <span className="text-[10px] text-slate-400 uppercase font-medium bg-slate-100 px-1.5 py-0.5 rounded">
                  Optional
                </span>
              </div>
              <input
                type="text"
                placeholder="e.g. MB-409"
                value={formData.designNumber}
                onChange={e => setFormData({ ...formData, designNumber: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Comp. Design No.
                </label>
                <span className="text-[10px] text-slate-400 uppercase font-medium bg-slate-100 px-1.5 py-0.5 rounded">
                  Optional
                </span>
              </div>
              <input
                type="text"
                placeholder="e.g. EMB-9821"
                value={formData.compDesignNumber}
                onChange={e => setFormData({ ...formData, compDesignNumber: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          {/* Notes / Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Notes / Work Details (Optional)
            </label>
            <textarea
              rows="2"
              placeholder="e.g. Golden zari thread, lehenga border, front neck..."
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 resize-none"
            />
          </div>

          {/* Change 9.2, 9.3, 9.4: Photos Section with 3 photo options, flex-wrap buttons, & popup lightbox */}
          <div ref={designSectionRef} className="bg-slate-50/80 rounded-2xl p-3.5 border border-slate-200">
            {/* Hidden File Inputs */}
            <input 
              type="file" 
              ref={cameraInputRef} 
              accept="image/*" 
              capture="environment" 
              className="hidden" 
              onChange={handleImageSelect} 
            />
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImageSelect}
            />

            <div className="mb-2.5">
              <label className="w-full text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Design Photos ({imageUrls.length}/3)</span>
                <span className="text-slate-400 font-normal lowercase">(optional)</span>
              </label>
              {imageUrls.length > 0 && (
                <span className="mt-1 text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                  <Check className="w-3 h-3" /> {imageUrls.length} {imageUrls.length === 1 ? 'photo' : 'photos'} attached
                </span>
              )}
            </div>

            {imageProcessing && (
              <div className="py-4 my-2 flex flex-col items-center justify-center gap-2 bg-white rounded-xl border border-indigo-200 text-indigo-600">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                <span className="text-xs font-semibold">Optimizing & uploading photo...</span>
              </div>
            )}

            {/* List of Attached Photos */}
            {imageUrls.length > 0 && (
              <div className="space-y-2 mb-3">
                {imageUrls.map((img, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                    {/* Change 9.4: Click image to open enlarged popup */}
                    <button
                      type="button"
                      onClick={() => setZoomImage(img)}
                      className="relative group cursor-pointer focus:outline-none shrink-0"
                      title="Click to view full photo"
                    >
                      <img
                        src={img}
                        alt={`Photo ${idx + 1}`}
                        className={`w-14 h-14 sm:w-16 sm:h-16 object-cover rounded-xl group-hover:scale-105 transition-transform ${
                          thumbnailIndex === idx && imageUrls.length > 1
                            ? 'border-2 border-amber-400'
                            : 'border border-indigo-100'
                        }`}
                      />
                      {thumbnailIndex === idx && imageUrls.length > 1 && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center shadow">
                          <Star className="w-2.5 h-2.5 text-white fill-white" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/30 rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Eye className="w-4 h-4 text-white drop-shadow" />
                      </div>
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className="text-xs font-bold text-slate-800">Photo {idx + 1}</span>
                        <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded font-medium">
                          Tap image to enlarge
                        </span>
                      </div>

                      {/* Change 9.3: flex-wrap so buttons break to next line if overflow */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {imageUrls.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleSetThumbnail(idx)}
                            title={thumbnailIndex === idx ? 'Cover photo' : 'Set as cover photo'}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors cursor-pointer border ${
                              thumbnailIndex === idx
                                ? 'bg-amber-50 text-amber-700 border-amber-300'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-transparent'
                            }`}
                          >
                            <Star className={`w-3 h-3 ${thumbnailIndex === idx ? 'fill-amber-500 text-amber-500' : ''}`} />
                            {thumbnailIndex === idx ? 'Cover ✓' : 'Set Cover'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => triggerUpload(idx, true)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Camera className="w-3 h-3" /> Retake
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerUpload(idx, false)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <ImageIcon className="w-3 h-3" /> Change
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center transition-colors cursor-pointer"
                          title="Remove Photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Change 9.2: Upload button for up to 3 photos */}
            {imageUrls.length < 3 && (
              <div className="p-3 bg-white rounded-xl border border-dashed border-indigo-200 space-y-2">
                <p className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Add Photo {imageUrls.length + 1} of 3</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => triggerUpload(imageUrls.length, true)}
                    className="flex items-center justify-center gap-2 py-2 px-3 bg-indigo-50/60 hover:bg-indigo-100/80 border border-indigo-200 rounded-xl text-xs font-bold text-indigo-700 transition-all cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Take Photo (Camera)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerUpload(imageUrls.length, false)}
                    className="flex items-center justify-center gap-2 py-2 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-all cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Upload from Gallery</span>
                  </button>
                </div>
              </div>
            )}

            {imageError && (
              <p className="text-xs text-rose-500 mt-2 flex items-center gap-1 font-medium bg-rose-50 p-2 rounded-lg border border-rose-200">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {imageError}
              </p>
            )}
          </div>

          {/* Modal Actions */}
          <div className="pt-4 pb-6 sm:pb-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-3 sm:py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors text-center cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full sm:w-auto px-7 py-3 sm:py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                isSubmitting ? 'bg-indigo-400 cursor-not-allowed opacity-75' : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95 shadow-indigo-200'
              }`}
            >
              <Check className="w-4 h-4" />
              {isSubmitting ? 'Saving...' : editingItem ? 'Update Work Order' : 'Submit Work Order'}
            </button>
          </div>
        </form>
      </div>

      {/* Change 9.4: Full Photo Lightbox Popup */}
      {zoomImage && (
        <div 
          className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 cursor-pointer animate-in fade-in duration-200"
          onClick={() => setZoomImage(null)}
        >
          <div 
            className="relative max-w-2xl max-h-[90vh] bg-slate-900 rounded-3xl p-3 border border-slate-700 shadow-2xl flex flex-col items-center"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-2 px-2 text-white">
              <span className="text-xs font-bold text-slate-300">Design Photo Preview</span>
              <button 
                type="button" 
                onClick={() => setZoomImage(null)} 
                className="p-1 rounded-full hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img 
              src={zoomImage} 
              alt="Enlarged design" 
              className="max-w-full max-h-[75vh] object-contain rounded-2xl" 
            />
          </div>
        </div>
      )}
    </div>
    </>
  );
}
