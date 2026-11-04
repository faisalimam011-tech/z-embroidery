import React, { useState, useEffect, useRef } from 'react';
import { X, UserPlus, Edit2, AlertCircle, Phone, MapPin, Calendar, Camera, Sun, Moon } from 'lucide-react';

export default function LabourWorkerModal({ isOpen, onClose, onAdd, onUpdate, editWorker = null }) {
  const isEditMode = Boolean(editWorker);
  const fileInputRef = useRef(null);

  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  const [salary, setSalary] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [shift, setShift] = useState('day');
  const [error, setError] = useState('');

  useEffect(() => {
    if (editWorker) {
      setName(editWorker.name || '');
      setCity(editWorker.city || '');
      setPhone(editWorker.phone || '');
      setJoiningDate(editWorker.joiningDate || '');
      setProfilePicture(editWorker.profilePicture || '');
      setSalary(editWorker.salary > 0 ? String(editWorker.salary) : '');
      setIsActive(editWorker.isActive !== false);
      setShift(editWorker.shift || 'day');
      setError('');
    } else {
      setName('');
      setCity('');
      setPhone('');
      setJoiningDate('');
      setProfilePicture('');
      setSalary('');
      setIsActive(true);
      setShift('day');
      setError('');
    }
  }, [editWorker, isOpen]);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setError('Photo too large (max 4MB).'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 300;
        const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        setProfilePicture(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) { setError('Worker name is required.'); return; }
    const data = {
      name: trimmed,
      city: city.trim(),
      phone: phone.trim(),
      joiningDate,
      profilePicture,
      salary: Number(salary) || 0,
      isActive,
      shift,
    };
    if (isEditMode) {
      onUpdate(editWorker.id, data);
      onClose();
    } else {
      const ok = onAdd(data);
      if (ok === false) { setError('A worker with this name already exists.'); return; }
      onClose();
    }
  };

  const handleClose = () => { setError(''); onClose(); };

  if (!isOpen) return null;

  const labelCls = 'block text-xs font-medium text-t-muted mb-1.5';
  const optionalCls = 'text-t-muted font-normal';

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/40">
      <div className="bg-app-surface rounded-t-3xl sm:rounded-3xl shadow-lg w-full sm:max-w-sm overflow-hidden animate-slide-up">
        {/* Drag handle (mobile only) */}
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-field" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              {isEditMode ? <Edit2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <h3 className="font-bold text-base text-t-primary truncate">{isEditMode ? `Edit: ${editWorker?.name}` : 'Add Labour Worker'}</h3>
          </div>
          <button onClick={handleClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-field text-t-secondary active:scale-95 transition-all cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto max-h-[68vh]">

          {/* Profile Picture */}
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-tint flex items-center justify-center">
                {profilePicture
                  ? <img src={profilePicture} alt="Profile" className="w-full h-full object-cover" />
                  : <span className="text-2xl font-bold text-accent">{name.charAt(0).toUpperCase() || '?'}</span>
                }
              </div>
              {profilePicture && (
                <button
                  type="button"
                  onClick={() => { setProfilePicture(''); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                  className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-rose-500 text-white rounded-full flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="flex-1">
              <label className={labelCls}>
                Profile Photo <span className={optionalCls}>(optional)</span>
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-full bg-field text-xs font-semibold text-t-primary active:scale-95 transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4 text-accent" />
                {profilePicture ? 'Change Photo' : 'Upload Photo'}
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </div>
          </div>

          {/* Name */}
          <div>
            <label className={labelCls}>
              Worker Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              placeholder="e.g. Raju, Arjun, Karim..."
              autoFocus
              className={`w-full px-4 py-3 rounded-xl text-sm focus:outline-none transition-all ${
                error && !name.trim() ? 'outline outline-2 outline-rose-300' : ''
              }`}
            />
            {error && (
              <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3 h-3" /> {error}
              </p>
            )}
          </div>

          {/* City */}
          <div>
            <label className={labelCls}>
              City <span className={optionalCls}>(optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-t-muted">
                <MapPin className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="e.g. Lucknow, Delhi..."
                className="w-full pl-11 pr-4 py-3 rounded-xl text-sm focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Phone */}
          <div>
            <label className={labelCls}>
              Phone <span className={optionalCls}>(optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-t-muted">
                <Phone className="w-4 h-4" />
              </span>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full pl-11 pr-4 py-3 rounded-xl text-sm focus:outline-none transition-all font-medium"
              />
            </div>
          </div>

          {/* Joining Date */}
          <div>
            <label className={labelCls}>
              Joining Date <span className={optionalCls}>(optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-t-muted z-10 pointer-events-none">
                <Calendar className="w-4 h-4" />
              </span>
              <input
                type="date"
                value={joiningDate}
                onChange={e => setJoiningDate(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl text-sm focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Monthly Salary */}
          <div>
            <label className={labelCls}>
              Monthly Salary (₹)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-t-muted font-bold text-sm">₹</span>
              <input
                type="number"
                value={salary}
                onChange={e => setSalary(e.target.value)}
                placeholder="e.g. 15000"
                min="0"
                className="w-full pl-9 pr-4 py-3 rounded-xl text-sm focus:outline-none transition-all"
              />
            </div>
            <p className="text-t11 text-t-muted mt-1.5">Used to calculate salary due & absent deductions</p>
          </div>

          {/* Shift selector */}
          <div>
            <label className={labelCls}>Shift</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShift('day')}
                className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all active:scale-95 cursor-pointer ${
                  shift === 'day' ? 'bg-amber-100 text-amber-800' : 'bg-field text-t-muted'
                }`}
              >
                <Sun className="w-4 h-4" /> Day
              </button>
              <button
                type="button"
                onClick={() => setShift('night')}
                className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all active:scale-95 cursor-pointer ${
                  shift === 'night' ? 'bg-indigo-100 text-indigo-800' : 'bg-field text-t-muted'
                }`}
              >
                <Moon className="w-4 h-4" /> Night
              </button>
            </div>
            <p className="text-t11 text-t-muted mt-1.5">Day: 9 AM – 9 PM · Night: 9 PM – 9 AM</p>
          </div>

          {/* Status toggle */}
          <div>
            <label className={labelCls}>Status</label>
            <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-tint cursor-pointer transition-all">
              <div>
                <p className="text-sm font-bold text-t-primary">Active Worker</p>
                <p className="text-xs text-t-secondary mt-0.5">
                  {isActive ? 'Visible in labour tabs' : 'Hidden from tabs, data stored'}
                </p>
              </div>
              <div
                onClick={() => setIsActive(p => !p)}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${isActive ? 'bg-emerald-500' : 'bg-slate-300'}`}
              >
                <span className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${isActive ? 'translate-x-5' : 'translate-x-0'}`} />
              </div>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-6 pt-2 flex gap-2.5">
          <button onClick={handleClose} className="flex-1 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all cursor-pointer">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-3 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isEditMode ? <Edit2 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {isEditMode ? 'Save Changes' : 'Add Worker'}
          </button>
        </div>
      </div>
    </div>
  );
}
