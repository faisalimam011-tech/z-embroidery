import { CLIENT_LIST } from './sampleData';
import { parseSettled } from './dataIntegrity';

const WORK_STORAGE_KEY = 'embroidery_work_orders_v4';
const LABOUR_STORAGE_KEY = 'embroidery_labour_expenses_v4';
const EXPENSE_STORAGE_KEY = 'embroidery_material_expenses_v4';
const PAYMENT_STORAGE_KEY = 'embroidery_client_payments_v4';
const CLIENT_STORAGE_KEY = 'embroidery_client_list_v4';
const CLIENT_META_KEY = 'embroidery_client_meta_v1';
const CLIENT_PHOTOS_STORAGE_KEY = 'embroidery_client_photos_cache_v1';
const SHEET_CONFIG_KEY = 'embroidery_sheet_config_v4';

export const getStoredClientList = () => {
  try {
    const data = localStorage.getItem(CLIENT_STORAGE_KEY);
    if (!data) {
      localStorage.setItem(CLIENT_STORAGE_KEY, JSON.stringify(CLIENT_LIST));
      return CLIENT_LIST;
    }
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : CLIENT_LIST;
  } catch (e) {
    console.error('Failed to load client list:', e);
    return CLIENT_LIST;
  }
};

export const saveClientList = (clients) => {
  try {
    localStorage.setItem(CLIENT_STORAGE_KEY, JSON.stringify(clients || CLIENT_LIST));
  } catch (e) {
    console.error('Failed to save client list:', e);
  }
};

// Client profile photos live in Supabase (clients.photo_url) — this is just
// an instant-load cache mirror, refreshed from the cloud on every sync.
export const getStoredClientPhotos = () => {
  try {
    const data = localStorage.getItem(CLIENT_PHOTOS_STORAGE_KEY);
    if (!data) return {};
    const parsed = JSON.parse(data);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    console.error('Failed to load client photos cache:', e);
    return {};
  }
};

export const saveClientPhotos = (photos) => {
  try {
    localStorage.setItem(CLIENT_PHOTOS_STORAGE_KEY, JSON.stringify(photos || {}));
  } catch (e) {
    console.error('Failed to save client photos cache:', e);
  }
};

// Per-client phone/notes — kept local only (not in the shared Supabase
// `clients` table, which only has name + photo_url).
export const getStoredClientMeta = () => {
  try {
    const data = localStorage.getItem(CLIENT_META_KEY);
    if (!data) return {};
    const parsed = JSON.parse(data);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    console.error('Failed to load client meta:', e);
    return {};
  }
};

export const saveClientMeta = (meta) => {
  try {
    localStorage.setItem(CLIENT_META_KEY, JSON.stringify(meta || {}));
  } catch (e) {
    console.error('Failed to save client meta:', e);
  }
};

export const getStoredWorkData = () => {
  try {
    // Historical keys are kept for recovery.

    const data = localStorage.getItem(WORK_STORAGE_KEY);
    if (!data) {
      localStorage.setItem(WORK_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];
    
    return parsed.map(item => ({ ...item, settled: parseSettled(item.settled) }));
  } catch (e) {
    console.error('Failed to load work data:', e);
    return [];
  }
};

export const saveWorkData = (items) => {
  try {
    localStorage.setItem(WORK_STORAGE_KEY, JSON.stringify(items || []));
  } catch (e) {
    console.error('Failed to save work data to localStorage:', e);
  }
};

export const getStoredLabourData = () => {
  try {
    // Historical keys are kept for recovery.

    const data = localStorage.getItem(LABOUR_STORAGE_KEY);
    if (!data) {
      localStorage.setItem(LABOUR_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];

    return parsed;
  } catch (e) {
    console.error('Failed to load labour data:', e);
    return [];
  }
};

export const saveLabourData = (items) => {
  try {
    localStorage.setItem(LABOUR_STORAGE_KEY, JSON.stringify(items || []));
  } catch (e) {
    console.error('Failed to save labour data to localStorage:', e);
  }
};

export const getStoredExpenseData = () => {
  try {
    const data = localStorage.getItem(EXPENSE_STORAGE_KEY);
    if (!data) {
      localStorage.setItem(EXPENSE_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to load expense data:', e);
    return [];
  }
};

export const saveExpenseData = (items) => {
  try {
    localStorage.setItem(EXPENSE_STORAGE_KEY, JSON.stringify(items || []));
  } catch (e) {
    console.error('Failed to save expense data to localStorage:', e);
  }
};

export const getStoredPaymentData = () => {
  try {
    const data = localStorage.getItem(PAYMENT_STORAGE_KEY);
    if (!data) {
      localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to load payment data:', e);
    return [];
  }
};

export const savePaymentData = (items) => {
  try {
    localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(items || []));
  } catch (e) {
    console.error('Failed to save payment data to localStorage:', e);
  }
};

export const DEFAULT_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwbvT1XWu19syfQxc_exmIZ66Ov13xIv1gJJo9f8iQIUxgSOy1J2Ao1C927592x_Qpj/exec';

export const getSheetConfig = () => {
  try {
    const data = localStorage.getItem(SHEET_CONFIG_KEY);
    if (!data) {
      const def = {
        sheetUrl: 'https://docs.google.com/spreadsheets/d/1cSYbJvgttdnWssJggsQYVAr6BLBQUMaa-NXRXW2aaS8/edit?usp=sharing',
        scriptUrl: DEFAULT_SCRIPT_URL,
        autoSync: true,
      };
      localStorage.setItem(SHEET_CONFIG_KEY, JSON.stringify(def));
      return def;
    }
    const parsed = JSON.parse(data);
    if (!parsed.scriptUrl) {
      parsed.scriptUrl = DEFAULT_SCRIPT_URL;
    }
    return parsed;
  } catch (e) {
    return {
      sheetUrl: 'https://docs.google.com/spreadsheets/d/1cSYbJvgttdnWssJggsQYVAr6BLBQUMaa-NXRXW2aaS8/edit?usp=sharing',
      scriptUrl: DEFAULT_SCRIPT_URL,
      autoSync: true,
    };
  }
};

export const saveSheetConfig = (config) => {
  try {
    localStorage.setItem(SHEET_CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save sheet config:', e);
  }
};

export const clearAllDataPermanently = () => {
  try {
    localStorage.removeItem('embroidery_work_orders_v4');
    localStorage.removeItem('embroidery_labour_expenses_v4');
    localStorage.setItem(WORK_STORAGE_KEY, JSON.stringify([]));
    localStorage.setItem(LABOUR_STORAGE_KEY, JSON.stringify([]));
    localStorage.setItem(EXPENSE_STORAGE_KEY, JSON.stringify([]));
    localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify([]));
  } catch (e) {
    console.error('Failed to clear data permanently:', e);
  }
};

const BACKUP_STORAGE_KEY = 'embroidery_backups_v4';
const MAX_BACKUP_SNAPSHOTS = 25;

export const createBackupSnapshot = (
  workData, 
  labourData, 
  triggerReason = 'Manual Backup',
  meta = {},
  expenseData = [],
  paymentData = []
) => {
  try {
    const existing = getStoredBackupSnapshots();
    const newSnapshot = {
      id: 'backup-' + Date.now(),
      timestamp: new Date().toISOString(),
      displayDate: new Date().toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }),
      reason: triggerReason,
      targetType: meta.targetType || 'all', // 'client' | 'labour' | 'expense' | 'payment' | 'all'
      targetName: meta.targetName || null, // e.g. 'Munna Bhai', 'Dilshad', 'Expense', 'Payment'
      deletedItem: meta.deletedItem || null, // specific single deleted item if applicable
      workCount: (workData || []).length,
      labourCount: (labourData || []).length,
      expenseCount: (expenseData || []).length,
      paymentCount: (paymentData || []).length,
      workData: workData || [],
      labourData: labourData || [],
      expenseData: expenseData || [],
      paymentData: paymentData || []
    };

    // Keep the latest MAX_BACKUP_SNAPSHOTS
    const updated = [newSnapshot, ...existing].slice(0, MAX_BACKUP_SNAPSHOTS);
    localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(updated));
    return newSnapshot;
  } catch (e) {
    console.error('Failed to create backup snapshot:', e);
    return null;
  }
};

export const getStoredBackupSnapshots = () => {
  try {
    const data = localStorage.getItem(BACKUP_STORAGE_KEY);
    if (!data) return [];
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to get backup snapshots:', e);
    return [];
  }
};

export const deleteBackupSnapshot = (snapshotId) => {
  try {
    const snapshots = getStoredBackupSnapshots().filter(s => s.id !== snapshotId);
    localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(snapshots));
    return snapshots;
  } catch (e) {
    console.error('Failed to delete backup snapshot:', e);
    return [];
  }
};

export const downloadFullBackupFile = (workData, labourData, expenseData = [], paymentData = []) => {
  const backupObject = {
    appName: 'Embroidery Work & Labour Manager',
    version: '4.0',
    exportDate: new Date().toISOString(),
    totalWorkOrders: (workData || []).length,
    totalLabourEntries: (labourData || []).length,
    totalExpenseEntries: (expenseData || []).length,
    totalPaymentEntries: (paymentData || []).length,
    workData: workData || [],
    labourData: labourData || [],
    expenseData: expenseData || [],
    paymentData: paymentData || []
  };

  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObject, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `Embroidery_Full_Backup_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
};

