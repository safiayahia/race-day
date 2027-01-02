/* Lets the app open with no internet. Online, it always asks for the newest version first. */
// Raise V in every release, together with the ?v= numbers in index.html.
const V = "30", PAGES = "r21-app-"+V, SDK = "r21-sdk-1", PAGE = new URL("./",self.location).href;
const CODE = [
  "css/fonts.css", "css/base.css", "css/pages.css", "css/sign-in.css", "css/run-wheels.css", "css/print.css", "css/arabic.css", "css/theme.css", "css/motion.css",
  "js/start.js", "js/core/opening.js", "js/i18n/arabic-text.js", "js/i18n/arabic.js", "js/data/workouts.js", "js/data/icons.js", "js/core/helpers.js",
  "js/plan/plan-maker.js", "js/plan/logged-runs.js", "js/core/updates.js", "js/gym/own-workouts.js", "js/core/state.js", "js/plan/plan.js",
  "js/plan/coach.js", "js/pages/run-form.js", "js/pages/run-wheels.js", "js/pages/run-walk-timer.js", "js/pages/help.js", "js/pages/pages.js", "js/gym/gym.js",
  "js/pages/look-around.js", "js/cards/card.js", "js/cards/share.js", "js/cards/orders.js", "js/pages/print.js", "js/core/render.js",
  "js/pages/questions.js", "js/account/account.js", "js/account/reminders.js", "js/core/motion.js", "js/core/events.js"].map(f => f+"?v="+V);
const FILES = ["./", "manifest.webmanifest", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon-maskable.png", "assets/icons/apple-touch-icon.png"];

self.addEventListener("install",e => e.waitUntil(caches.open(PAGES).then(c => c.addAll([...FILES,...CODE].map(f => new Request(f,{cache:"no-cache"})))).then(() => self.skipWaiting())));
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
  else if (own && /^(css|js)\//.test(path.slice(PAGE.length))) e.respondWith(savedFirst(q,PAGES));
  else if (own && FILES.slice(1).some(f => path===PAGE+f)) e.respondWith(savedFirst(q,PAGES));
  else if (u.origin==="https://www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) e.respondWith(savedFirst(q,SDK));      // sign-in code only, never anyone's data
  else if (/^https:\/\/fonts\.g(oogleapis\.com\/css2\?family=Baloo\+Bhaijaan|static\.com\/s\/baloobhaijaan2\/)/.test(u.href)) e.respondWith(savedFirst(q,SDK));      // the Arabic font
});
