// VAPID public key — safe to expose in frontend
const VAPID_PUBLIC_KEY = 'BCEckeU7HEqvmgyzfuk4Sp-iN13fuXjC6PbCb0JhCkSihSw93_ayn8EJ_9BMU5ucfBJR-VzRhln3EzX4M2rYslI';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    await reg.update();
    return reg;
  } catch (err) {
    console.error('[SW] Registration failed:', err);
    return null;
  }
}

export async function getSwRegistration() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.getRegistration('/sw.js');
  } catch {
    return null;
  }
}

export async function subscribeToPush({ dayWorkerName, nightWorkerName } = {}) {
  const reg = await getSwRegistration();
  if (!reg) throw new Error('Service worker not registered');

  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
  });

  const subJson = sub.toJSON();
  await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: subJson, dayWorkerName, nightWorkerName }),
  });

  return sub;
}

export async function unsubscribeFromPush() {
  const reg = await getSwRegistration();
  if (!reg) return;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe();
  await fetch('/api/push/unsubscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint }),
  });
}

export async function getCurrentPushSubscription() {
  const reg = await getSwRegistration();
  if (!reg) return null;
  try {
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function triggerShiftPush({ workerName, isDay }) {
  try {
    await fetch('/api/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workerName, isDay }),
    });
  } catch (err) {
    console.warn('[push] Failed to trigger server push:', err);
  }
}

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission; // 'default' | 'granted' | 'denied'
}

export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return await Notification.requestPermission();
}

export async function syncShiftConfig({ dayWorkerName, nightWorkerName }) {
  try {
    await fetch('/api/push/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dayWorkerName, nightWorkerName }),
    });
  } catch (err) {
    console.warn('[push] Config sync failed:', err);
  }
}
