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
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
        <div
          className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-2xl border border-app-border w-full max-w-md overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
          onClick={e => e.stopPropagation()}
        >
          {/* ── Modal Header ── */}
          <div className="px-5 py-4 border-b border-app-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent-soft flex items-center justify-center shrink-0">
                {isEditMode
                  ? <Edit2 className="w-4 h-4 text-accent" />
                  : <UserPlus className="w-4 h-4 text-accent" />}
              </div>
              <div>
                <h3 className="text-[17px] font-semibold text-t-primary leading-tight">
                  {isEditMode ? `Edit: ${editClient.name}` : 'Add New Client'}
                </h3>
                <p className="text-[11px] text-t-muted font-normal mt-0.5">
                  {isEditMode ? 'Update client profile' : 'Create client profile'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              type="button"
              className="p-2 rounded-xl hover:bg-app-bg text-t-muted hover:text-t-primary transition-colors"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* ── Form Body ── */}
          <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">

            {/* Error banner */}
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[12px] flex items-center gap-2 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            {/* ── Profile Photo ── */}
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <div className="w-[76px] h-[76px] rounded-full overflow-hidden bg-app-bg border-2 border-app-border flex items-center justify-center">
                  {photo ? (
                    <img src={photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-7 h-7 text-t-muted" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={photo ? 'Change photo' : 'Add photo'}
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-accent hover:bg-accent-dark text-accent-text flex items-center justify-center shadow-md transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-t-primary">Add client photo</p>
                <p className="text-[11px] text-t-muted mt-0.5">Optional</p>
                {photo && (
                  <button
                    type="button"
                    onClick={() => setPhoto('')}
                    className="mt-1.5 text-[11px] font-medium text-rose-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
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
              <label className="block text-[13px] font-medium text-t-primary mb-1.5">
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
                className="w-full px-4 h-[48px] rounded-xl border border-app-border bg-app-bg text-[14px] text-t-primary font-medium placeholder:text-t-muted placeholder:font-normal focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
              />
            </div>

            {/* ── Mobile / Contact ── */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[13px] font-medium text-t-primary">Mobile / Contact</label>
                <span className="text-[11px] text-t-muted font-normal">Optional</span>
              </div>
              <input
                type="tel"
                inputMode="tel"
                placeholder="e.g. 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 h-[48px] rounded-xl border border-app-border bg-app-bg text-[14px] text-t-primary placeholder:text-t-muted placeholder:font-normal focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
              />
            </div>

            {/* ── Notes / Details ── */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[13px] font-medium text-t-primary">Notes / Details</label>
                <span className="text-[11px] text-t-muted font-normal">Optional</span>
              </div>
              <textarea
                rows={3}
                placeholder="Address, market or other details..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-app-border bg-app-bg text-[14px] text-t-primary placeholder:text-t-muted placeholder:font-normal focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all resize-none"
              />
            </div>

            {/* ── Registered Clients ── */}
            {!isEditMode && existingClients.length > 0 && (
              <div className="border-t border-app-border pt-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[13px] font-medium text-t-primary flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-t-muted" />
                    Registered Clients
                  </span>
                  <span className="text-[12px] font-medium text-t-muted">{existingClients.length}</span>
                </div>

                {/* Inline delete confirmation */}
                {pendingDeleteName && (
                  <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 animate-in fade-in duration-150">
                    <p className="text-[13px] font-semibold text-rose-800">Delete {pendingDeleteName}?</p>
                    <p className="text-[11px] text-rose-600 mt-0.5">This action may affect related records.</p>
                    <div className="flex items-center gap-2 mt-2.5">
                      <button
                        type="button"
                        onClick={() => setPendingDeleteName('')}
                        className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-t-secondary hover:bg-app-bg border border-app-border transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDelete}
                        className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  {existingClients.map(c => (
                    <div
                      key={c}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition-colors ${
                        pendingDeleteName === c
                          ? 'bg-rose-50 border-rose-200'
                          : 'bg-app-bg border-app-border'
                      }`}
                    >
                      <span className="text-[13px] text-t-primary font-medium">{c}</span>
                      {onDeleteClient && !pendingDeleteName && (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteName(c)}
                          title={`Delete "${c}"`}
                          className="p-1.5 rounded-lg text-t-muted hover:text-rose-500 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Action Buttons ── */}
            <div className="pt-2 flex items-center gap-3 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 h-[46px] rounded-xl text-[13px] font-medium text-t-secondary hover:bg-app-bg border border-app-border transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-[46px] px-5 rounded-xl text-[13px] font-semibold bg-accent hover:bg-accent-dark active:scale-95 text-accent-text flex items-center gap-2 transition-all disabled:opacity-60 shadow-sm"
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
