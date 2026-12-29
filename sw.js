/* LIFE·RPG DEV: zuerst das Netz (damit neue Versionen sofort ankommen), offline aus dem Speicher */
const CACHE = 'devrpg-v1'; /* eigener Name: der Speicher der echten App bleibt unberuehrt */
const CORE = ['./', './index.html', './manifest-dev.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('devrpg') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return; /* Kalender-Abrufe nie zwischenspeichern */
  const page = e.request.mode === 'navigate', key = page ? './index.html' : e.request;
  const net = fetch(page ? new Request(u.href, { cache: 'no-cache' }) : e.request).then(r => { if (r.status === 200) { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return r; });
  const stored = () => caches.open(CACHE).then(c => c.match(key));
  /* Haengt das Netz, startet die App nach 4 Sekunden mit der gespeicherten Version */
  e.respondWith(Promise.race([net, new Promise((r, j) => setTimeout(() => stored().then(s => s ? r(s) : null), 4000))]).catch(() => stored().then(s => s || Response.error())));
  e.waitUntil(net.catch(() => {}));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(cl => { for (const c of cl) if ('focus' in c) return c.focus(); if (clients.openWindow) return clients.openWindow('./'); })); });
/* Pausentimer: laeuft hier weiter, auch wenn Chrome die App im Hintergrund schlafen legt (bis rund 5 Minuten) */
let job = null;
const stopJob = () => { if (job) { clearTimeout(job.t); job.done(); job = null; } };
self.addEventListener('message', e => {
  const m = e.data || {};
  if (m.type === 'rest-cancel') return stopJob();
  if (m.type !== 'rest') return;
  stopJob();
  e.waitUntil(new Promise(done => {
    const t = setTimeout(() => { job = null; self.registration.showNotification(m.title, m.opts).then(done, done); }, Math.max(0, m.endsAt - Date.now()));
    job = { t, done };
  }));
});
