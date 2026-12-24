self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// استقبال إشعارات الدفع (Web Push) حتى عند إغلاق المتصفح
self.addEventListener('push', (event) => {
  let data = { title: 'رسالة جديدة', body: 'لديك رد جديد من خدمة العملاء', url: './chat.html' };
  if (event.data) {
    try {
      data = Object.assign(data, event.data.json());
    } catch (_) {
      data.body = event.data.text();
    }
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: 'https://cdn-icons-png.flaticon.com/512/134/134914.png',
      badge: 'https://cdn-icons-png.flaticon.com/512/134/134914.png',
      dir: 'rtl',
      lang: 'ar',
      data: { url: data.url || './chat.html' }
    })
  );
});

// عند ضغط العميل على الإشعار يفتح صفحة الدردشة مباشرة
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './chat.html';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes('chat.html') && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});