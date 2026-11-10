import React, { useState, useEffect, useRef } from 'react';
import { X, UserPlus, Users, AlertCircle, Trash2, Edit2, Camera, ImageOff, User } from 'lucide-react';
import { compressImage } from '../utils/imageHelper';
import { uploadClientPhoto } from '../utils/supabaseStorage';
import { getSupabaseClient } from '../utils/supabaseClient';
import ImageCropModal from './ImageCropModal';

export default function ClientModal({
  isOpen,
  onClose,
  onAdd,
  onUpdate,
  onDeleteClient,
  existingClients = [],
  editClient = null
}) {
  const isEditMode = Boolean(editClient);
  const fileInputRef = useRef(null);

  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [cropSrc, setCropSrc] = useState('');
  const [pendingDeleteName, setPendingDeleteName] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setClientName(editClient?.name || '');
    setPhone(editClient?.phone || '');
    setNotes(editClient?.notes || '');
    setPhoto(editClient?.photo || '');
    setError('');
    setCropSrc('');
    setPendingDeleteName('');
  }, [isOpen, editClient]);

  if (!isOpen) return null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, { maxWidth: 1000, maxHeight: 1000, quality: 0.85 });
      setCropSrc(dataUrl);
    } catch (err) {
      setError(err.message || 'Could not read that image.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = clientName.trim();
    if (!trimmedName) {
      setError('Client name is required.');
      return;
    }

    const nameChanged = !isEditMode || trimmedName.toLowerCase() !== editClient.name.toLowerCase();
    if (nameChanged) {
      const exists = existingClients.some(c => c.toLowerCase() === trimmedName.toLowerCase());
      if (exists) {
        setError(`Client "${trimmedName}" is already registered.`);
        return;
      }
    }

    setSaving(true);
    try {
      // If the photo is a fresh base64 data URL (just cropped), upload it to Storage
      let resolvedPhoto = photo;
      if (photo && photo.startsWith('data:') && getSupabaseClient()) {
        try {
          const supabase = getSupabaseClient();
          const resp = await fetch(photo);
          const blob = await resp.blob();
          resolvedPhoto = await uploadClientPhoto(supabase, trimmedName, blob, blob.type || 'image/jpeg');
        } catch {
          // Upload failed — keep the base64 as fallback rather than block the save
        }
      }

      const payload = { name: trimmedName, phone: phone.trim(), notes: notes.trim(), photo: resolvedPhoto };
      const ok = isEditMode ? await onUpdate(editClient.name, payload) : await onAdd(payload);
      if (ok === false) return;
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteName) return;
    const name = pendingDeleteName;
    setPendingDeleteName('');
    onDeleteClient(name);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
        <div
          className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full max-w-md max-h-[94dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden animate-slide-up"
          onClick={e => e.stopPropagation()}
        >
          {/* Drag handle (mobile bottom sheet) */}
          <div className="sm:hidden flex justify-center pt-3 shrink-0">
            <span className="w-10 h-1 rounded-full bg-field" />
          </div>

          {/* ── Modal Header ── */}
          <div className="px-5 pt-4 pb-3 sm:pt-5 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                {isEditMode
                  ? <Edit2 className="w-5 h-5" />
                  : <UserPlus className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-t-primary leading-tight truncate">
                  {isEditMode ? `Edit: ${editClient.name}` : 'Add New Client'}
                </h3>
                <p className="text-xs text-t-muted mt-0.5">
                  {isEditMode ? 'Update client profile' : 'Create client profile'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              type="button"
              aria-label="Close"
              className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* ── Form Body ── */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-2 pb-4 space-y-4">

            {/* Error banner */}
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-600 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* ── Profile Photo ── */}
            <div className="flex items-center gap-4 bg-tint rounded-2xl p-4">
              <div className="relative shrink-0">
                <div className="w-[72px] h-[72px] rounded-full overflow-hidden bg-app-surface text-t-muted flex items-center justify-center">
                  {photo ? (
                    <img src={photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-7 h-7" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={photo ? 'Change photo' : 'Add photo'}
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-pop text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-t-primary">Add client photo</p>
                <p className="text-xs text-t-muted mt-0.5">Optional</p>
                {photo && (
                  <button
                    type="button"
                    onClick={() => setPhoto('')}
                    className="mt-2 px-3 py-1.5 rounded-full bg-rose-50 text-rose-600 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <ImageOff className="w-3 h-3" /> Remove photo
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* ── Client Name ── */}
            <div>
              <label className="block text-xs font-semibold text-t-secondary mb-1.5">
                Client Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="e.g. Aslam Bhai, Royal Boutique"
                value={clientName}
                onChange={(e) => {
                  setClientName(e.target.value);
                  if (error) setError('');
                }}
                className="w-full bg-field rounded-xl px-4 py-3 text-sm text-t-primary font-medium placeholder:text-t-muted placeholder:font-normal focus:outline-none transition-colors"
              />
            </div>

            {/* ── Mobile / Contact ── */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-t-secondary">Mobile / Contact</label>
                <span className="text-t10 font-medium text-t-muted">Optional</span>
              </div>
              <input
                type="tel"
                inputMode="tel"
                placeholder="e.g. 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-field rounded-xl px-4 py-3 text-sm text-t-primary placeholder:text-t-muted focus:outline-none transition-colors"
              />
            </div>

            {/* ── Notes / Details ── */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-t-secondary">Notes / Details</label>
                <span className="text-t10 font-medium text-t-muted">Optional</span>
              </div>
              <textarea
                rows={3}
                placeholder="Address, market or other details..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-field rounded-xl px-4 py-3 text-sm text-t-primary placeholder:text-t-muted focus:outline-none transition-colors resize-none"
              />
            </div>

            {/* ── Registered Clients ── */}
            {!isEditMode && existingClients.length > 0 && (
              <div className="pt-1">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-base font-bold text-t-primary flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-pop-soft text-pop-dark flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </span>
                    Registered Clients
                  </span>
                  <span className="text-xs font-semibold text-pop-dark bg-pop-soft px-2.5 py-0.5 rounded-full">{existingClients.length}</span>
                </div>

                {/* Inline delete confirmation */}
                {pendingDeleteName && (
                  <div className="mb-3 p-4 rounded-2xl bg-rose-50">
                    <p className="text-sm font-bold text-rose-600">Delete {pendingDeleteName}?</p>
                    <p className="text-xs text-rose-600/80 mt-0.5">This action may affect related records.</p>
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => setPendingDeleteName('')}
                        className="px-4 py-2 rounded-full bg-app-surface text-t-primary text-xs font-semibold active:scale-95 transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDelete}
                        className="px-4 py-2 rounded-full bg-app-surface text-rose-600 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {existingClients.map(c => (
                    <div
                      key={c}
                      className={`flex items-center justify-between gap-3 pl-4 pr-2 py-2 min-h-[48px] rounded-2xl transition-colors ${
                        pendingDeleteName === c
                          ? 'bg-rose-50'
                          : 'bg-field'
                      }`}
                    >
                      <span className="text-sm text-t-primary font-semibold truncate">{c}</span>
                      {onDeleteClient && !pendingDeleteName && (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteName(c)}
                          title={`Delete "${c}"`}
                          className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            </div>

            {/* ── Action Buttons ── */}
            <div className="px-5 pt-3 pb-safe-bottom flex items-center gap-3 sm:justify-end shrink-0 bg-app-surface">
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 px-6 py-3 rounded-full bg-field text-t-primary text-sm font-semibold text-center active:scale-95 transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 sm:flex-none px-7 py-3 rounded-full text-sm font-semibold whitespace-nowrap bg-accent text-accent-text active:scale-95 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
              >
                {isEditMode ? <Edit2 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                <span>{isEditMode ? 'Save Changes' : 'Add Client'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <ImageCropModal
        isOpen={Boolean(cropSrc)}
        imageSrc={cropSrc}
        onCancel={() => setCropSrc('')}
        onCropped={(dataUrl) => { setPhoto(dataUrl); setCropSrc(''); }}
      />
    </>
  );
}
