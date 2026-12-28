import { useState, useEffect } from 'react';
import { getSupabaseClient } from './supabaseClient';

const STORAGE_KEY = 'ze_labour_workers_v1';
const DELETED_BACKUP_KEY = 'ze_labour_workers_deleted_backup_v1';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [];
    return parsed.map(w => ({ salary: 0, phone: '', city: '', joiningDate: '', profilePicture: '', shift: 'day', ...w }));
  } catch {
    return [];
  }
}

const DEFAULT_WORKERS = [
  { id: 'dilshad', name: 'Dilshad', isActive: true, salary: 0, phone: '', city: '', joiningDate: '', profilePicture: '', shift: 'night' },
  { id: 'sahil',   name: 'Sahil',   isActive: true, salary: 0, phone: '', city: '', joiningDate: '', profilePicture: '', shift: 'day'  }
];

const toDbWorker = (w) => ({
  id: w.id,
  name: w.name,
  phone: w.phone || '',
  city: w.city || '',
  salary: Number(w.salary) || 0,
  joining_date: w.joiningDate || null,
  profile_picture: w.profilePicture || null,
  is_active: w.isActive !== false,
  shift: w.shift || 'day',
  updated_at: new Date().toISOString()
});

const fromDbWorker = (row) => ({
  id: row.id,
  name: row.name,
  phone: row.phone || '',
  city: row.city || '',
  salary: Number(row.salary) || 0,
  joiningDate: row.joining_date || '',
  profilePicture: row.profile_picture || '',
  isActive: row.is_active !== false,
  shift: row.shift || 'day'
});

async function pushWorkerToSupabase(worker) {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('workers').upsert(toDbWorker(worker), { onConflict: 'id' });
  } catch (_) {}
}

async function deleteWorkerFromSupabase(id) {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('workers').delete().eq('id', id);
  } catch (_) {}
}

export function useLabourWorkers() {
  const [workers, setWorkers] = useState(() => {
    const local = loadFromStorage();
    return local.length ? local : DEFAULT_WORKERS;
  });

  // Sync from Supabase on mount — cloud is source of truth if table exists
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    supabase.from('workers').select('*').order('name')
      .then(({ data, error }) => {
        if (error) return; // Table doesn't exist yet — stay on localStorage
        if (!data) return;

        if (data.length > 0) {
          // Cloud has workers — use them (they may have details not in localStorage)
          const cloudWorkers = data.map(fromDbWorker);
          setWorkers(cloudWorkers);
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudWorkers)); } catch {}
        } else {
          // Cloud table is empty — migrate existing localStorage data up
          const localWorkers = loadFromStorage();
          const toMigrate = localWorkers.length ? localWorkers : DEFAULT_WORKERS;
          Promise.all(toMigrate.map(w => pushWorkerToSupabase(w))).catch(() => {});
        }
      });
  }, []);

  // Keep localStorage in sync with state
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(workers)); } catch {}
  }, [workers]);

  const addWorker = (data) => {
    const { name, isActive = true, salary = 0, phone = '', city = '', joiningDate = '', profilePicture = '', shift = 'day' } =
      typeof data === 'string' ? { name: data } : (data || {});
    const trimmed = (name || '').trim();
    if (!trimmed) return false;
    if (workers.some(w => w.name.toLowerCase() === trimmed.toLowerCase())) return false;
    const id = `${trimmed.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
    const newWorker = {
      id, name: trimmed, phone: (phone || '').trim(), isActive, salary: Number(salary) || 0,
      city: (city || '').trim(), joiningDate: joiningDate || '', profilePicture: profilePicture || '',
      shift: shift || 'day'
    };
    setWorkers(prev => [...prev, newWorker]);
    pushWorkerToSupabase(newWorker);
    return true;
  };

  const updateWorker = (id, updates) => {
    setWorkers(prev => {
      const updated = prev.map(w => w.id === id ? { ...w, ...updates } : w);
      const worker = updated.find(w => w.id === id);
      if (worker) pushWorkerToSupabase(worker);
      return updated;
    });
  };

  const toggleActive = (id) => {
    setWorkers(prev => {
      const updated = prev.map(w => w.id === id ? { ...w, isActive: !w.isActive } : w);
      const worker = updated.find(w => w.id === id);
      if (worker) pushWorkerToSupabase(worker);
      return updated;
    });
  };

  const removeWorker = (id) => {
    const toDelete = workers.find(w => w.id === id);
    if (!toDelete) return false;

    try {
      const backupRaw = localStorage.getItem(DELETED_BACKUP_KEY);
      const backupList = backupRaw ? JSON.parse(backupRaw) : [];
      backupList.push({ ...toDelete, deletedAt: new Date().toISOString() });
      localStorage.setItem(DELETED_BACKUP_KEY, JSON.stringify(backupList));
    } catch (e) {}

    setWorkers(prev => prev.filter(w => w.id !== id));
    deleteWorkerFromSupabase(id);
    return true;
  };

  const activeWorkers = workers.filter(w => w.isActive);

  return { workers, activeWorkers, addWorker, updateWorker, toggleActive, removeWorker };
}
