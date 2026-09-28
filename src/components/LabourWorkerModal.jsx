import React, { useState, useEffect, useRef } from 'react';
import { X, UserPlus, Edit2, AlertCircle, Phone, MapPin, Calendar, Camera } from 'lucide-react';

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
      setError('');
    } else {
      setName('');
      setCity('');
      setPhone('');
      setJoiningDate('');
      setProfilePicture('');
      setSalary('');
      setIsActive(true);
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
      isActive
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

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-sm border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
        {/* Header */}
        <div className={`px-5 py-3.5 flex items-center justify-between text-white ${
          isEditMode ? 'bg-gradient-to-r from-indigo-600 to-violet-600' : 'bg-gradient-to-r from-amber-600 to-orange-600'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-white/20 rounded-lg">
              {isEditMode ? <Edit2 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            </div>
            <h3 className="font-bold text-base">{isEditMode ? `Edit: ${editWorker?.name}` : 'Add Labour Worker'}</h3>
          </div>
          <button onClick={handleClose} className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5 overflow-y-auto max-h-[72vh]">

          {/* Profile Picture */}
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-slate-200 bg-slate-100 flex items-center justify-center">
                {profilePicture
                  ? <img src={profilePicture} alt="Profile" className="w-full h-full object-cover" />
                  : <span className="text-2xl font-black text-slate-400">{name.charAt(0).toUpperCase() || '?'}</span>
                }
              </div>
              {profilePicture && (
                <button
                  type="button"
                  onClick={() => { setProfilePicture(''); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center shadow-md cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="flex-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Profile Photo <span className="text-slate-400 font-normal lowercase">(optional)</span>
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-slate-500" />
                {profilePicture ? 'Change Photo' : 'Upload Photo'}
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Worker Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              placeholder="e.g. Raju, Arjun, Karim..."
              autoFocus
              className={`w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none transition-all ${
                error && !name.trim() ? 'border-rose-400 bg-rose-50' : 'border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-100'
              }`}
            />
            {error && (
              <p className="text-xs text-rose-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {error}
              </p>
            )}
          </div>

          {/* City */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              City <span className="text-slate-400 font-normal lowercase">(optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <MapPin className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="e.g. Lucknow, Delhi..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 transition-all"
              />
            </div>
          </div>

          {/* Phone */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Phone <span className="text-slate-400 font-normal lowercase">(optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Phone className="w-3.5 h-3.5" />
              </span>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 transition-all font-medium"
              />
            </div>
          </div>

          {/* Joining Date */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Joining Date <span className="text-slate-400 font-normal lowercase">(optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
              </span>
              <input
                type="date"
                value={joiningDate}
                onChange={e => setJoiningDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 transition-all"
              />
            </div>
          </div>

          {/* Monthly Salary */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Monthly Salary (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-sm">₹</span>
              <input
                type="number"
                value={salary}
                onChange={e => setSalary(e.target.value)}
                placeholder="e.g. 15000"
                min="0"
                className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 transition-all"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Used to calculate salary due & absent deductions</p>
          </div>

          {/* Status toggle */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Status</label>
            <label className="flex items-center justify-between px-4 py-3 rounded-xl border cursor-pointer transition-all hover:bg-slate-50 border-slate-200">
              <div>
                <p className="text-sm font-bold text-slate-800">Active Worker</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isActive ? 'Visible in labour tabs' : 'Hidden from tabs, data stored'}
                </p>
              </div>
              <div
                onClick={() => setIsActive(p => !p)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${isActive ? 'bg-emerald-500' : 'bg-slate-300'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isActive ? 'translate-x-5' : 'translate-x-0'}`} />
              </div>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-6 pt-3 flex gap-2 border-t border-slate-100">
          <button onClick={handleClose} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md ${
              isEditMode ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-amber-600 hover:bg-amber-700 shadow-amber-200'
            }`}
          >
            {isEditMode ? <Edit2 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {isEditMode ? 'Save Changes' : 'Add Worker'}
          </button>
        </div>
      </div>
    </div>
  );
}
