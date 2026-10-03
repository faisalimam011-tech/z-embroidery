// Business-level day status (Machine Closed, etc.)
// Stored in localStorage — not per-worker; applies to the whole business/shift.
// This avoids a DB migration while correctly modeling a business condition.

const KEY = 'ze_day_status_v1';

export function getDayStatuses() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export function getDayStatus(dateStr) {
  return getDayStatuses()[dateStr] || null;
}

export function setDayStatus(dateStr, type, note = '') {
  const all = getDayStatuses();
  all[dateStr] = { type, note: note || '', setAt: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify(all));
}

export function removeDayStatus(dateStr) {
  const all = getDayStatuses();
  delete all[dateStr];
  localStorage.setItem(KEY, JSON.stringify(all));
}
