import { useState, useEffect } from 'react';

const STORAGE_KEY = 'ze_labour_workers_v1';
const DELETED_BACKUP_KEY = 'ze_labour_workers_deleted_backup_v1';

const DEFAULT_WORKERS = [
  { id: 'dilshad', name: 'Dilshad', isActive: true, salary: 0, phone: '', shift: 'night' },
  { id: 'sahil',   name: 'Sahil',   isActive: true, salary: 0, phone: '', shift: 'day'   }
];

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WORKERS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_WORKERS;
    // Migrate old entries — add any missing fields
    return parsed.map(w => ({ salary: 0, phone: '', city: '', joiningDate: '', profilePicture: '', shift: '', ...w }));
  } catch {
    return DEFAULT_WORKERS;
  }
}

export function useLabourWorkers() {
  const [workers, setWorkers] = useState(loadFromStorage);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(workers)); } catch {}
  }, [workers]);

  const addWorker = (data) => {
    const { name, isActive = true, salary = 0, phone = '', city = '', joiningDate = '', profilePicture = '', shift = '' } =
      typeof data === 'string' ? { name: data } : (data || {});
    const trimmed = (name || '').trim();
    if (!trimmed) return false;
    if (workers.some(w => w.name.toLowerCase() === trimmed.toLowerCase())) return false;
    const id = `${trimmed.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
    setWorkers(prev => [...prev, {
      id, name: trimmed, phone: (phone || '').trim(), isActive, salary: Number(salary) || 0,
      city: (city || '').trim(), joiningDate: joiningDate || '', profilePicture: profilePicture || '',
      shift: shift || ''
    }]);
    return true;
  };

  const updateWorker = (id, updates) => {
    setWorkers(prev => prev.map(w => w.id === id ? { ...w, ...updates } : w));
  };

  const toggleActive = (id) => {
    setWorkers(prev => prev.map(w => w.id === id ? { ...w, isActive: !w.isActive } : w));
  };

  const removeWorker = (id) => {
    const toDelete = workers.find(w => w.id === id);
    if (!toDelete) return false;

    // Securely backup deleted labour worker before deletion
    try {
      const backupRaw = localStorage.getItem(DELETED_BACKUP_KEY);
      const backupList = backupRaw ? JSON.parse(backupRaw) : [];
      backupList.push({
        ...toDelete,
        deletedAt: new Date().toISOString()
      });
      localStorage.setItem(DELETED_BACKUP_KEY, JSON.stringify(backupList));
    } catch (e) {
      console.error('Failed to backup deleted worker:', e);
    }

    setWorkers(prev => prev.filter(w => w.id !== id));
    return true;
  };

  const activeWorkers = workers.filter(w => w.isActive);

  return { workers, activeWorkers, addWorker, updateWorker, toggleActive, removeWorker };
}
