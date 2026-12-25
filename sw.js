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

// ----- Thông báo và số đỏ ở icon -----
const LOI = {
  vi: { cho: n => 'Có đơn mới cần bạn duyệt.' + (n ? ' Đang chờ: ' + n + ' đơn.' : ''), kq: () => 'Đơn của bạn đã có kết quả.', '': () => 'Có thông tin mới, bấm để xem.' },
  en: { cho: n => 'A new request needs your approval.' + (n ? ' Waiting: ' + n + '.' : ''), kq: () => 'Your request has been decided.', '': () => 'You have an update. Tap to view.' },
  ja: { cho: n => '新しい承認待ちの申請があります。' + (n ? '現在' + n + '件' : ''), kq: () => '申請の結果が出ました。', '': () => '新しいお知らせがあります。' }
};
self.addEventListener('push', e => e.waitUntil(coBao()));
/** Thông báo đẩy không kèm nội dung; hỏi máy chủ số đơn chờ. Hỏi không được vẫn phải hiện, vì iPhone tắt thông báo của app nhận mà không hiện. */
async function coBao() {
  let nn = 'vi', so = -1, loai = '';
  try {
    const x = await (await (await caches.open('bao-fcvn')).match('bao')).json(); nn = x.nn;
    const cat = new AbortController(), hen = setTimeout(() => cat.abort(), 15000);
    const r = await (await fetch(x.api, { method: 'POST', credentials: 'omit', signal: cat.signal, body: JSON.stringify({ ham: 'demBao', ts: [x.ma] }) })).json(); clearTimeout(hen);
    if (r.ok) { so = r.data.so; loai = r.data.loai; }
  } catch (err) {}
  try { if (so >= 0 && navigator.setAppBadge) await (so ? navigator.setAppBadge(so) : navigator.clearAppBadge()); } catch (err) {}
  const cau = LOI[nn] || LOI.vi;
  await self.registration.showNotification('FCVN Connect', { body: (cau[loai] || cau[''])(so > 0 ? so : 0), icon: 'icon-192.png', tag: 'fcvn-' + loai, renotify: true, data: { tab: loai === 'cho' ? 'duyet' : 'don' } });
}
self.addEventListener('notificationclick', e => {
  e.notification.close(); const tab = (e.notification.data || {}).tab || 'don';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ds => {
    const x = ds.find(d => /\/(index\.html)?$/.test(new URL(d.url).pathname));
    if (x) { x.postMessage({ moTab: tab }); return x.focus(); }
    return self.clients.openWindow('./?tab=' + tab);
  }));
});
