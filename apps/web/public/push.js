// Shows notifications while the app is closed. Only there after someone turned that on under Settings. It is separate from
// sw.js and in charge of no page, so turning notifications on keeps nothing about anyone's money on the device.

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('push', event => {
  const { title, body, link, unread } = event.data.json();
  const shown = self.registration.showNotification(title, {
    body: body ?? undefined,
    icon: '/icon-192.png',
    data: { link: link ?? '/notifications' },
  });
  // The number on the app's icon. Not every phone has one.
  const counted = navigator.setAppBadge?.(unread).catch(() => {});
  event.waitUntil(Promise.all([shown, counted]));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const { link } = event.notification.data;
  const open = async () => {
    const [page] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (!page) return self.clients.openWindow(link);
    // The app is open already, so it goes there itself, without loading everything again.
    page.postMessage({ open: link });
    return page.focus();
  };
  event.waitUntil(open());
});
