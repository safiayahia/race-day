/* Lets the app open with no internet. Online, it always asks for the newest version first. */
const PAGES = "r21-app-24", SDK = "r21-sdk-1", PAGE = new URL("./",self.location).href;
const FILES = ["./","manifest.webmanifest","sun-192.png","sun-512.png","sun-maskable.png","sun-touch.png"];

self.addEventListener("install",e => e.waitUntil(caches.open(PAGES).then(c => c.addAll(FILES.map(f => new Request(f,{cache:"no-cache"})))).then(() => self.skipWaiting())));
self.addEventListener("activate",e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("r21-") && k!==PAGES && k!==SDK).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function openPage(e){                    // newest page if the internet answers within 4 seconds, otherwise the saved one
  const cache = await caches.open(PAGES), saved = await cache.match(PAGE);
  const fresh = fetch(PAGE,{cache:"no-cache"}).then(async r => { if (r.ok) await cache.put(PAGE,r.clone()); return r; });
  e.waitUntil(fresh.catch(() => {}));
  if (!saved) return fresh;
  return Promise.race([fresh.then(r => r.ok ? r : saved).catch(() => saved),new Promise(r => setTimeout(() => r(saved),4000))]);
}
async function savedFirst(req,name){
  const cache = await caches.open(name), hit = await cache.match(req.url); if (hit) return hit;
  const r = await fetch(req); if (r.ok) await cache.put(req.url,r.clone()); return r;
}
self.addEventListener("fetch",e => {
  const q = e.request, u = new URL(q.url); if (q.method!=="GET") return;
  const own = u.origin===self.location.origin, path = u.origin+u.pathname;
  if (q.mode==="navigate" && (path===PAGE || path===PAGE+"index.html")) e.respondWith(openPage(e));
  else if (own && FILES.slice(1).some(f => path===PAGE+f)) e.respondWith(savedFirst(q,PAGES));
  else if (u.origin==="https://www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) e.respondWith(savedFirst(q,SDK));      // sign-in code only, never anyone's data
  else if (/^https:\/\/fonts\.g(oogleapis\.com\/css2\?family=Baloo\+Bhaijaan|static\.com\/s\/baloobhaijaan2\/)/.test(u.href)) e.respondWith(savedFirst(q,SDK));      // the Arabic font
});
