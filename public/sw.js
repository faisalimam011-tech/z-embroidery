// Z. Embroidery — Service Worker
// Handles Web Push notifications for shift changes

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('push', (e) => {
  if (!e.data) return;

  let data;
  try {
    data = e.data.json();
  } catch {
    data = { title: 'Z. Embroidery', body: e.data.text() };
  }

  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      // Relay to any open window so it can show an in-app toast
      clients.forEach((c) => c.postMessage({ type: 'SHIFT_CHANGE', data }));

      // If a window is focused, skip system notification (in-app toast handles it)
      const hasFocused = clients.some((c) => c.focused);
      if (hasFocused) return;

      return self.registration.showNotification(data.title, {
        body: data.body,
        icon: data.icon || '/icons/icon-192.svg',
        badge: data.badge || '/icons/badge-72.svg',
        tag: data.tag || 'shift-change',
        renotify: false,
        vibrate: [200, 100, 200],
        data: { url: data.url || '/' },
      });
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || '/';

  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((c) => c.url.startsWith(self.location.origin));
      if (existing) return existing.focus();
      return self.clients.openWindow(url);
    })
  );
});
