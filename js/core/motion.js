/* ===================== pull down to refresh, waiting, and the hi after a break ===================== */
const waitSun = () => calm.matches ? "One moment…" : `<span class="waits"><span class="sr">One moment…</span><i aria-hidden="true"><svg viewBox="-115 -115 230 230"><circle r="114" fill="${ART.W}"/>${ART.sun}</svg></i></span>`;

// Refreshing saves to and reads from the account, draws the page again, and opens the newest version of the app if there is one.
async function refresh(){
  const mine = +document.querySelector('script[src*="core/events.js"]').src.split("v=")[1], page = location.origin+location.pathname;
  const newer = fetch(page,{cache:"no-cache"}).then(r => r.ok ? r.text() : "").then(t => +(t.match(/core\/events\.js\?v=(\d+)/)?.[1] || 0)>mine).catch(() => false);
  const saved = user && !demo ? sync().catch(() => false) : Promise.resolve(true);
  const r = await Promise.race([Promise.all([newer,saved]),new Promise(r => setTimeout(() => r(null),6000))]);
  if (!editing()) render();
  return r;
}
function refreshed(r){
  if (r?.[0] && !editing() && !document.querySelector("dialog[open]")) return location.reload();
  if (navigator.onLine===false) toast("You're offline. Everything here is safe on this device.");
  else if (r?.[1]) toast("You're up to date.");
  else if (r && cloudMsg && cloudMsg!=="Saving…") toast(cloudMsg,5000);
}

const PULL = {ms:2300,on:false,from:null,far:0};      // on = a strip is showing, from = where the finger started, far = how far it's pulled, 0 to 1
const pullPage = () => [...document.querySelectorAll("#hint,.topbar,#main,.foot")].concat(innerWidth>=860 ? $(".nav") : []);
function pullOpen(){
  const e = document.createElement("div"); e.id = "pull"; e.className = "held"; e.setAttribute("aria-hidden","true"); e.style.paddingTop = "env(safe-area-inset-top)"; document.body.append(e);
  const top = parseFloat(getComputedStyle(e).paddingTop) || 0, w = innerWidth, [bg,art] = ART.PULLS[ART.next("race-day-pulls",ART.PULLS.length)](w); e.style.paddingTop = 0;
  e.style.background = bg; e.style.setProperty("--top",top+"px"); e.innerHTML = `<svg viewBox="0 0 ${w} 160" style="--T:${PULL.ms}ms">${art}</svg>`;
  const d = 160+top, o = {duration:PULL.ms,fill:"both"}, move = (a,b) => [{...a,offset:0,easing:"linear"},{...b,offset:.4},{...b,offset:.82,easing:"ease-in-out"},{...a,offset:1}];
  PULL.on = true; PULL.e = e;
  PULL.all = [...e.getAnimations({subtree:true}),e.animate(move({height:"0px"},{height:d+"px"}),o),...pullPage().map(x => x.animate(move({transform:"translateY(0)"},{transform:`translateY(${d}px)`}),o))];
  for (const a of PULL.all) a.pause(); pullTo(0);
}
function pullTo(far){ PULL.far = far; for (const a of PULL.all) a.currentTime = far*.4*PULL.ms; }
function pullEnd(){ for (const a of PULL.all) a.cancel(); PULL.e.remove(); PULL.on = false; PULL.all = []; }
function pullBack(){
  const t0 = performance.now(), was = PULL.far;
  (function step(t){ const far = Math.max(0,was*(1-(t-t0)/200)); pullTo(far); if (far>0) requestAnimationFrame(step); else pullEnd(); })(t0);
}
async function pullGo(){
  pullTo(1); PULL.e.classList.remove("held"); for (const a of PULL.all) a.play();
  const r = refresh(); await new Promise(r => setTimeout(r,PULL.ms*.6)); pullEnd(); refreshed(await r);
}
const pullable = e => scrollY<=0 && !PULL.on && e.touches.length===1 && S.asked && !document.body.matches(".pv") && !document.querySelector("dialog[open],#opening") && !e.target.closest("input,textarea,select,.wheel,#toast,#restbar") && !editing();
document.addEventListener("touchstart",e => { if (PULL.on && PULL.from) return; PULL.from = pullable(e) ? {x:e.touches[0].clientX,y:e.touches[0].clientY} : null; },{passive:true});
document.addEventListener("touchmove",e => {
  const f = PULL.from; if (!f) return; const x = e.touches[0].clientX-f.x, y = e.touches[0].clientY-f.y;
  if (!f.go) {
    if (e.touches.length>1 || y<0 || Math.abs(x)>y) { PULL.from = null; return; }
    if (e.cancelable) e.preventDefault(); if (y<8) return;      // the first move decides whether the phone scrolls by itself
    f.go = true; if (!calm.matches) pullOpen();
  }
  if (e.cancelable) e.preventDefault(); const far = Math.min(1,Math.max(0,(y-8)/170)); PULL.on ? pullTo(far) : PULL.far = far;
},{passive:false});
for (const k of ["touchend","touchcancel"]) document.addEventListener(k,() => {
  const f = PULL.from; PULL.from = null; if (!f?.go) return; const go = k==="touchend" && PULL.far>.85;
  if (PULL.on) go ? pullGo() : pullBack(); else if (go) refresh().then(refreshed);
});

// Back after half an hour or more, with the app still open: the sun looks up from behind the tabs.
let awaySince = 0;
function sayHi(){
  if (calm.matches || !S.asked || noPlan() || $("#hi") || document.querySelector("dialog[open],#opening") || document.body.matches(".pv")) return;
  const e = document.createElement("div"), nav = innerWidth<860 ? $(".nav").offsetHeight : 0; e.id = "hi"; e.setAttribute("aria-hidden","true"); e.style.bottom = nav+"px";
  e.innerHTML = `<svg viewBox="0 0 150 130" style="--T:1900ms">${ART.at(75,92,ART.mv("hey","0 0",`<g transform="rotate(-10)"><circle r="110" fill="${ART.W}"/>${ART.ball+ART.band+ART.mv("blink","0 22px",ART.eyes())}</g>`),.66)}</svg>`;
  document.body.append(e); setTimeout(() => e.remove(),1950);
}
document.addEventListener("visibilitychange",() => { if (document.hidden) { awaySince = Date.now(); return; } if (awaySince && Date.now()-awaySince>=30*60000) setTimeout(sayHi,400); awaySince = 0; });
