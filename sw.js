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
  /* số trên biểu tượng app = số thông báo chưa đọc do máy chủ đếm (đọc mục nào mới trừ mục đó); máy chủ cũ không gửi số thì cộng dồn như trước */
  try { const c = await caches.open('hsdt-tb'), cuoi = ds[ds.length - 1], r = await c.match('./__dem'), n = cuoi && cuoi.chua != null ? +cuoi.chua || 0 : (r ? +(await r.text()) || 0 : 0) + ds.length;
    await c.put('./__dem', new Response(String(n))); if (self.navigator.setAppBadge) await (n ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge()); } catch (err) { }
  try { (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(w => w.postMessage({ loai: 'tbmoi' })); } catch (err) { }
  await Promise.all(ds.slice(-5).map(x => self.registration.showNotification(x.tieuDe || 'Cổng hồ sơ Đầu tư', { body: x.nd || '', tag: x.id || undefined, data: { url: x.url || self.registration.scope, id: x.id || '' }, icon: 'icon-192.png', badge: 'favicon-32.png' })));
})()));
/* Điện thoại / trình duyệt tự làm mới đăng ký nhận thông báo: đăng ký lại ngay và báo máy chủ địa chỉ mới (nếu không, thông báo sẽ không tới nữa) */
self.addEventListener('pushsubscriptionchange', e => e.waitUntil((async () => {
  try { let s = e.newSubscription; if (!s && e.oldSubscription && e.oldSubscription.options) s = await self.registration.pushManager.subscribe(e.oldSubscription.options); if (!s) return;
    const ch = await cauHinh(); if (ch && ch.api && ch.tk) await fetch(ch.api, { method: 'POST', body: JSON.stringify({ fn: 'tbDoiMay', sid: '', args: [ch.tk, s.endpoint] }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' }); } catch (err) { }
})()));
/* link thuộc app (cùng địa chỉ GitHub; chấp nhận thiếu dấu / cuối như ".../repo?td=…") */
const trongApp = u => { try { const a = new URL(u), s = new URL(self.registration.scope); return a.origin === s.origin && (a.pathname.replace(/\/?$/, '/')).startsWith(s.pathname); } catch (err) { return false; } };
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || self.registration.scope, id = e.notification.data && e.notification.data.id;
  e.waitUntil((async () => {
    /* Mở đúng chỗ trước (iPhone chỉ cho mở / chuyển app ngay lúc chạm), rồi mới báo máy chủ đã đọc.
       App đang mở: chuyển app lên và nhắn app tự mở đúng mục (không tải lại trang); app không trả lời trong 2 giây thì chuyển hẳn tới link */
    const ws = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = ws.find(c => trongApp(c.url));
    if (w) {
      try { await w.focus(); } catch (err) { }
      if (trongApp(url)) {
        const daNhan = await new Promise(ok => { const ch = new MessageChannel(), hen = setTimeout(() => ok(false), 2000); ch.port1.onmessage = () => { clearTimeout(hen); ok(true); }; try { w.postMessage({ loai: 'mo', url }, [ch.port2]); } catch (err) { clearTimeout(hen); ok(false); } });
        if (!daNhan) { try { await w.navigate(url); } catch (err) { } }
      }
    } else { try { await self.clients.openWindow(url); } catch (err) { } }
    /* chạm vào thông báo = đã đọc thông báo đó: báo máy chủ, cập nhật số trên biểu tượng app */
    if (id) { try { const ch = await cauHinh(); if (ch && ch.api && ch.tk) { const r = await fetch(ch.api, { method: 'POST', body: JSON.stringify({ fn: 'tbDocMay', sid: '', args: [ch.tk, id] }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' });
      const j = await r.json(); if (j.ok && j.data && j.data.chua != null) { const n = +j.data.chua || 0; await (await caches.open('hsdt-tb')).put('./__dem', new Response(String(n))); if (self.navigator.setAppBadge) await (n ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge()); } } } catch (err) { } }
  })());
});
