/* Service worker – Cổng hồ sơ Đầu tư: nhận thông báo điện thoại.
 * Máy chủ chỉ gửi "cú gõ" (không kèm nội dung); service worker gọi máy chủ lấy các thông báo mới của máy này rồi hiện lên.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function cauHinh() { try { const r = await (await caches.open('hsdt-tb')).match('./__tb'); return r ? await r.json() : null; } catch (e) { return null; } }
self.addEventListener('push', e => e.waitUntil((async () => {
  const ch = await cauHinh(); let ds = [];
  if (ch && ch.api && ch.tk) {
    try { const r = await fetch(ch.api, { method: 'POST', body: JSON.stringify({ fn: 'tbMoi', sid: '', args: [ch.tk] }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' });
      const j = await r.json(); if (j.ok && Array.isArray(j.data)) ds = j.data; } catch (err) { }
  }
  if (!ds.length) ds = [{ tieuDe: 'Cổng hồ sơ Đầu tư', nd: 'Có thông báo mới', url: self.registration.scope }];   /* iPhone bắt buộc mỗi cú gõ phải hiện 1 thông báo */
  /* số trên biểu tượng app = số thông báo chưa đọc (mở app thì về 0); báo cho cửa sổ đang mở tải lại dữ liệu */
  try { const c = await caches.open('hsdt-tb'), r = await c.match('./__dem'), n = (r ? +(await r.text()) || 0 : 0) + ds.length;
    await c.put('./__dem', new Response(String(n))); if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n); } catch (err) { }
  try { (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(w => w.postMessage({ loai: 'tbmoi' })); } catch (err) { }
  await Promise.all(ds.slice(-5).map(x => self.registration.showNotification(x.tieuDe || 'Cổng hồ sơ Đầu tư', { body: x.nd || '', tag: x.id || undefined, data: { url: x.url || self.registration.scope }, icon: 'icon-192.png', badge: 'favicon-32.png' })));
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil((async () => {
    const ws = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of ws) if (w.url.startsWith(self.registration.scope) && 'focus' in w) { await w.focus(); if (url.startsWith(self.registration.scope)) { try { await w.navigate(url); } catch (err) { } } return; }
    await self.clients.openWindow(url);
  })());
});
