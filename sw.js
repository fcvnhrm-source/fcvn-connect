// Giữ giao diện trên máy để app mở ngay, kể cả khi mạng chậm. Chỉ giữ file giao diện, không giữ dữ liệu nhân viên.
const KHO = 'fcvn-1', TEP = ['index.html', 'quantri.html', 'huong-dan.html', 'manifest.json', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(KHO).then(c => c.addAll(TEP.map(u => new Request(u, { cache: 'no-cache' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ds => Promise.all(ds.filter(k => k.startsWith('fcvn-') && k !== KHO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), ten = u.pathname.split('/').pop() || 'index.html';
  if (e.request.method !== 'GET' || u.origin !== location.origin || !TEP.includes(ten)) return;
  e.respondWith(caches.open(KHO).then(c => c.match(ten)).then(r => r || fetch(e.request)));
  if (ten.endsWith('.html')) e.waitUntil(moi(ten).catch(() => {}));
});
/** Trả bản cũ trước, rồi hỏi bản mới; khác nhau thì thay và báo cho trang đang mở. */
async function moi(ten) {
  const r = await fetch(ten, { cache: 'no-cache' }); if (!r.ok || r.redirected) return;
  const c = await caches.open(KHO), cu = await c.match(ten), b = await r.clone().text();
  if (cu && await cu.text() === b) return;
  await c.put(ten, r);
  if (cu) (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(x => x.postMessage({ banMoi: ten }));
}
