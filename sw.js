/* Cotizador Vector · funciona sin conexión. Solo guarda los archivos de la app; los datos comerciales viven en IndexedDB. */
const C = 'cotizador-vector-v1.4.0';
const CORE = ['./', 'index.html', 'app.js', 'core.js', 'docs.js', 'pdf.js', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
const SHARE = 'cotizador-vector-share';
self.addEventListener('fetch', e => {
  const r = e.request;
  // Compartir → Cotizador (WhatsApp, Gmail, Drive…): se guarda el archivo recibido y la app lo carga al abrir
  if (r.method === 'POST' && new URL(r.url).pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try { const fd = await r.formData(); const f = fd.getAll('datos').filter(x => x && typeof x !== 'string')[0];
        if (f) { const c = await caches.open(SHARE); await c.put('archivo', new Response(f, { headers: { 'x-nombre': encodeURIComponent(f.name || 'datos') } })); } } catch (err) { }
      return Response.redirect(new URL('./?compartido=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
});
