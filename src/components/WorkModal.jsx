import React, { useState, useEffect, useRef } from 'react';
import { X, Calculator, AlertCircle, Check, Camera, Image as ImageIcon, Trash2, Eye, Loader2, Clock, Plus, Star, Library, ClipboardList, ChevronDown } from 'lucide-react';
import { STATUS_OPTIONS } from './StatusBadge';
import { CLIENT_LIST } from '../utils/sampleData';
import { compressImage } from '../utils/imageHelper';
import { optimizeForUpload } from '../utils/imageOptimizer';
import { uploadDesignImage, getThumbUrl } from '../utils/supabaseStorage';
import { getSupabaseClient } from '../utils/supabaseClient';
import DuplicateDesignModal from './DuplicateDesignModal';
import DesignGalleryPickerModal from './DesignGalleryPickerModal';
import { safeComputeHash, findSimilarDesigns, saveImageHashes } from '../utils/designSimilarity';
import { formatDateStr, resolveSubmittedDate } from '../utils/dateHelper';

// Flat form styling shared by every field in this sheet.
const LABEL_CLS = 'block text-xs font-semibold text-t-secondary mb-1.5';
const FIELD_CLS = 'w-full bg-field text-t-primary rounded-xl px-4 py-3 text-sm placeholder:text-t-muted focus:outline-none transition-colors';
const FIELD_ERR_CLS = ' outline outline-2 outline-rose-300';
const ERR_CLS = 'text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-medium';
const OPTIONAL_CLS = 'text-t10 font-medium text-t-muted';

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
  const today = formatDateStr(new Date());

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
  const [showDesignGallery, setShowDesignGallery] = useState(false);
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

  const handlePickFromGallery = (url) => {
    if (!url) return;
    if (imageUrls.length >= 3) {
      setImageError('Maximum 3 images already attached.');
      return;
    }
    if (imageUrls.includes(url)) {
      setImageError('This design is already added.');
      return;
    }
    setImageError('');
    const slot = targetSlot < imageUrls.length ? targetSlot : imageUrls.length;
    setImageUrls(prev => {
      const next = [...prev];
      if (slot < next.length) next[slot] = url;
      else next.push(url);
      return next.slice(0, 3);
    });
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
      submittedDate: resolveSubmittedDate({
        status: formData.status,
        previousStatus: editingItem?.status,
        previousSubmittedDate: editingItem?.submittedDate
      }),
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
    <DesignGalleryPickerModal
      isOpen={showDesignGallery}
      onClose={() => setShowDesignGallery(false)}
      onSelect={handlePickFromGallery}
      workData={workData}
    />
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div
        className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full max-w-xl max-h-[94dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile bottom sheet) */}
        <div className="sm:hidden flex justify-center pt-3 shrink-0">
          <span className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Modal Header */}
        <div className="px-5 pt-4 pb-3 sm:pt-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-t-primary leading-tight truncate">
              {editingItem ? 'Edit Work Order' : repeatValues ? 'Repeat Order (New Copy)' : 'Add Work Order'}
            </h3>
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

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-2 pb-4 space-y-4">
          {/* Client Selection */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-t-secondary">
                Client Name <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setIsCustomClient(!isCustomClient)}
                className="text-xs font-semibold text-pop-dark hover:opacity-80 transition-opacity cursor-pointer"
              >
                {isCustomClient ? 'Choose from list' : '+ Enter new client'}
              </button>
            </div>

            {!isCustomClient ? (
              <div className="relative">
                <select
                  value={formData.clientName}
                  onChange={e => {
                    setFormData({ ...formData, clientName: e.target.value });
                    if (errors.clientName) setErrors(prev => ({ ...prev, clientName: null }));
                  }}
                  className={`${FIELD_CLS} appearance-none pr-10 font-semibold${errors.clientName ? FIELD_ERR_CLS : ''}`}
                >
                  {clientList.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-t-muted absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            ) : (
              <input
                type="text"
                placeholder="Enter client name..."
                value={formData.clientName}
                onChange={e => {
                  setFormData({ ...formData, clientName: e.target.value });
                  if (errors.clientName) setErrors(prev => ({ ...prev, clientName: null }));
                }}
                className={`${FIELD_CLS}${errors.clientName ? FIELD_ERR_CLS : ''}`}
              />
            )}

            {errors.clientName && (
              <p className={ERR_CLS}>
                <AlertCircle className="w-3.5 h-3.5" /> {errors.clientName}
              </p>
            )}
          </div>

          {/* Date & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLS}>
                Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={e => {
                  setFormData({ ...formData, date: e.target.value });
                  if (errors.date) setErrors(prev => ({ ...prev, date: null }));
                }}
                className={`${FIELD_CLS} box-border appearance-none${errors.date ? FIELD_ERR_CLS : ''}`}
              />
              {errors.date && (
                <p className={ERR_CLS}>
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.date}
                </p>
              )}
            </div>

            <div>
              <label className={LABEL_CLS}>
                Status <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={formData.status}
                  onChange={e => {
                    setFormData(prev => ({ ...prev, status: e.target.value }));
                  }}
                  className={`${FIELD_CLS} appearance-none pr-10 font-medium`}
                >
                  {STATUS_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-t-muted absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Pieces & Cost (Price) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLS}>
                Number of Pieces <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 50"
                value={formData.pieces}
                onChange={e => handleNumberChange('pieces', e.target.value)}
                className={`${FIELD_CLS}${errors.pieces ? FIELD_ERR_CLS : ''}`}
              />
              {errors.pieces && (
                <p className={ERR_CLS}>
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.pieces}
                </p>
              )}
            </div>

            <div>
              <label className={LABEL_CLS}>
                Cost / Price (₹) <span className="text-t-muted font-normal">(optional)</span>
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="e.g. 350"
                value={formData.price}
                onChange={e => handleNumberChange('price', e.target.value)}
                className={`${FIELD_CLS}${errors.price ? FIELD_ERR_CLS : ''}`}
              />
              {errors.price && (
                <p className={ERR_CLS}>
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.price}
                </p>
              )}
            </div>
          </div>

          {/* Change 9.1: Total Price label changed to only "Total Price" */}
          <div className="bg-tint rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
                <Calculator className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-bold text-t-primary block">
                  Total Price
                </span>
                <span className="text-xs text-t-secondary">
                  {formData.pieces || 0} pcs × ₹{formData.price || 0}
                </span>
              </div>
            </div>
            <div className="text-2xl font-extrabold text-t-primary shrink-0">
              ₹{(formData.totalPrice || 0).toLocaleString('en-IN')}
            </div>
          </div>

          {/* Bill Settlement Status (Unsettled vs Settled) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label className="block text-xs font-semibold text-t-secondary">
                Bill Settlement Status
              </label>
              {Number(formData.price) <= 0 ? (
                <span className="text-xs text-pop-dark font-semibold bg-pop-soft px-2.5 py-0.5 rounded-full">
                  Rate ₹0 — Not Decided Yet
                </span>
              ) : formData.settled ? (
                <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  Settled
                </span>
              ) : (
                <span className="text-xs text-pop-dark font-semibold bg-pop-soft px-2.5 py-0.5 rounded-full">
                  Unsettled
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1 bg-field rounded-full p-1">
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, settled: false }))}
                className={`py-2.5 px-3 rounded-full text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  !formData.settled
                    ? 'bg-pop text-white'
                    : 'text-t-secondary'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Unsettled</span>
              </button>

              <button
                type="button"
                disabled={Number(formData.price) <= 0}
                onClick={() => {
                  if (Number(formData.price) <= 0) return;
                  setFormData(prev => ({ ...prev, settled: true }));
                }}
                className={`py-2.5 px-3 rounded-full text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  Number(formData.price) <= 0
                    ? 'text-t-muted opacity-60 cursor-not-allowed'
                    : formData.settled
                      ? 'bg-emerald-600 text-white cursor-pointer'
                      : 'text-t-secondary cursor-pointer'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>Settled</span>
              </button>
            </div>
            {Number(formData.price) <= 0 && (
              <p className="text-xs text-t-muted">
                * Order ko Settled karne ke liye Rate / Price enter karna zaroori hai.
              </p>
            )}
          </div>

          {/* Adda Number, Design Number & Comp Design Number */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold text-t-secondary">
                  Adda Number
                </label>
                <span className={OPTIONAL_CLS}>
                  Optional
                </span>
              </div>
              <input
                type="text"
                placeholder="e.g. 1, 2, Adda 3..."
                value={formData.addaNumber}
                onChange={e => setFormData({ ...formData, addaNumber: e.target.value })}
                className={FIELD_CLS}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold text-t-secondary">
                  Design Number
                </label>
                <span className={OPTIONAL_CLS}>
                  Optional
                </span>
              </div>
              <input
                type="text"
                placeholder="e.g. MB-409"
                value={formData.designNumber}
                onChange={e => setFormData({ ...formData, designNumber: e.target.value })}
                className={FIELD_CLS}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold text-t-secondary">
                  Comp. Design No.
                </label>
                <span className={OPTIONAL_CLS}>
                  Optional
                </span>
              </div>
              <input
                type="text"
                placeholder="e.g. EMB-9821"
                value={formData.compDesignNumber}
                onChange={e => setFormData({ ...formData, compDesignNumber: e.target.value })}
                className={FIELD_CLS}
              />
            </div>
          </div>

          {/* Notes / Description */}
          <div>
            <label className={LABEL_CLS}>
              Notes / Work Details (Optional)
            </label>
            <textarea
              rows="2"
              placeholder="e.g. Golden zari thread, lehenga border, front neck..."
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className={`${FIELD_CLS} resize-none`}
            />
          </div>

          {/* Change 9.2, 9.3, 9.4: Photos Section with 3 photo options, flex-wrap buttons, & popup lightbox */}
          <div ref={designSectionRef} className="bg-tint rounded-2xl p-4">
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

            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <label className="block text-sm font-bold text-t-primary leading-tight">
                  <span>Design Photos ({imageUrls.length}/3)</span>{' '}
                  <span className="text-t-muted font-normal text-xs">(optional)</span>
                </label>
                {imageUrls.length > 0 && (
                  <span className="mt-0.5 text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <Check className="w-3 h-3" /> {imageUrls.length} {imageUrls.length === 1 ? 'photo' : 'photos'} attached
                  </span>
                )}
              </div>
            </div>

            {imageProcessing && (
              <div className="py-4 mb-3 flex flex-col items-center justify-center gap-2 bg-app-surface rounded-2xl text-accent">
                <Loader2 className="w-5 h-5 animate-spin text-accent" />
                <span className="text-xs font-semibold">Optimizing & uploading photo...</span>
              </div>
            )}

            {/* List of Attached Photos */}
            {imageUrls.length > 0 && (
              <div className="space-y-2.5 mb-3">
                {imageUrls.map((img, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-app-surface p-3 rounded-2xl">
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
                        className="w-16 h-16 object-cover rounded-2xl bg-tint"
                      />
                      {thumbnailIndex === idx && imageUrls.length > 1 && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-pop rounded-full flex items-center justify-center">
                          <Star className="w-3 h-3 text-white fill-white" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/30 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Eye className="w-4 h-4 text-white" />
                      </div>
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm font-bold text-t-primary">Photo {idx + 1}</span>
                        <span className="text-t10 text-t-muted font-medium">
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
                            className={`px-3 py-1.5 text-xs font-semibold rounded-full flex items-center gap-1 transition-colors cursor-pointer ${
                              thumbnailIndex === idx
                                ? 'bg-pop-soft text-pop-dark'
                                : 'bg-field text-t-secondary'
                            }`}
                          >
                            <Star className={`w-3 h-3 ${thumbnailIndex === idx ? 'fill-pop text-pop' : ''}`} />
                            {thumbnailIndex === idx ? 'Cover ✓' : 'Set Cover'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => triggerUpload(idx, true)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-full bg-field text-t-secondary flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Camera className="w-3 h-3" /> Retake
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerUpload(idx, false)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-full bg-field text-t-secondary flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <ImageIcon className="w-3 h-3" /> Change
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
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
              <div className="p-4 bg-app-surface rounded-2xl border border-dashed border-blue-300 space-y-3">
                <p className="text-sm font-bold text-t-primary flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-tint text-accent flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4" />
                  </span>
                  <span>Add Photo {imageUrls.length + 1} of 3</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => triggerUpload(imageUrls.length, true)}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 bg-accent text-accent-text rounded-full text-xs font-semibold active:scale-95 transition-all cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Take Photo (Camera)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerUpload(imageUrls.length, false)}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 bg-field text-t-primary rounded-full text-xs font-semibold active:scale-95 transition-all cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>Upload from Gallery</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => { setTargetSlot(imageUrls.length); setShowDesignGallery(true); }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-pop-soft text-pop-dark rounded-full text-xs font-semibold active:scale-95 transition-all cursor-pointer"
                >
                  <Library className="w-4 h-4" />
                  <span>Pick from Used Designs</span>
                </button>
              </div>
            )}

            {imageError && (
              <p className="text-xs text-rose-600 mt-3 flex items-center gap-1.5 font-medium bg-rose-50 p-3 rounded-xl">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {imageError}
              </p>
            )}
          </div>
          </div>

          {/* Modal Actions */}
          <div className="px-5 pt-3 pb-safe-bottom flex items-center gap-3 sm:justify-end shrink-0 bg-app-surface">
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 px-6 py-3 rounded-full bg-field text-t-primary text-sm font-semibold text-center active:scale-95 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex-1 sm:flex-none px-7 py-3 rounded-full text-sm font-semibold whitespace-nowrap bg-accent text-accent-text transition-all flex items-center justify-center gap-2 cursor-pointer ${
                isSubmitting ? 'cursor-not-allowed opacity-60' : 'active:scale-95'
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
          className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-3 sm:p-5 cursor-pointer"
          onClick={() => setZoomImage(null)}
        >
          <div
            className="relative max-w-2xl max-h-[90vh] bg-app-surface rounded-3xl p-4 shadow-lg flex flex-col items-center"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between gap-3 pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <span className="text-base font-bold text-t-primary truncate">Design Photo Preview</span>
              </div>
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                aria-label="Close preview"
                className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={zoomImage}
              alt="Enlarged design"
              className="max-w-full max-h-[70vh] object-contain rounded-2xl"
            />
          </div>
        </div>
      )}
    </div>
    </>
  );
}
