/* ===================== reminders =====================
   Optional notifications, sent by OneSignal. Nothing from OneSignal is loaded until someone turns reminders on, on that phone.
   This device keeps the next 5 reminders in OneSignal's tags: a1 to a5 are the times in UTC (2027012003), w holds the texts (2027012003=text;…).
   .github/workflows/reminders.yml sends them. So reminders stop by themselves 5 workouts after the app was last opened. */
const PUSH_ID = "3b514efb-8529-4330-bc68-27ea12d7236f";                           // OneSignal App ID. It isn't secret. Empty = the reminders card stays hidden
const REMKEY = KEY+"-remind", REMHOURS = [4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20];
let osP = null, remBusy = false, remT, remErr = "";
const remGet = () => { const r = readLS(REMKEY); return isObj(r) ? r : {}; };                      // {on:1, h: hour, sent: last tags} or {off:1} when turning off still has to reach OneSignal
const remPut = r => { try { r ? localStorage.setItem(REMKEY,JSON.stringify(r)) : localStorage.removeItem(REMKEY); } catch(e) {} };
const remHour = h => `${h%12||12}:00 ${h<12?"AM":"PM"}`;
const canPush = () => "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
const onApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
const remWord = (s,n) => String(s).replace(/[;={}<>"%\u2066-\u2069]/g," ").replace(/\s+/g," ").trim().slice(0,n);
function remText(s){                           // what the reminder for this day says, or "" for no reminder
  const own = w => w.k==="run" ? `My run ${r1(w.km)} km` : OWNK[w.k][2], d = DAY[s], ar = LANG==="ar", say = x => arabic?.tr(x) ?? x, name = remWord(S.name,24); let what = "", maybe = false;
  if (d && isTraining(d) && (d.mine || moon(s)!=="eid")) { if (!log(s).status) { if (d.type==="race") return (name?name+(ar?"، ":", "):"")+(ar?"اليوم يومك الكبير! بالتوفيق!":name?"it's your big day! Good luck!":"It's your big day! Good luck!"); what = d.mine ? own(S.mine[d.mine]) : titleOf(d); maybe = d.optional && !d.mine; } }
  if (!what) { const e = extrasOn(s).find(([,w]) => !w.done); if (e) what = own(e[1]); }
  if (!what) return "";
  what = remWord(say(what),70)+(maybe?(ar?" (اختياري)":" (optional)"):""); return ar ? `${name?name+"، ":""}تمرين اليوم: ${what}` : `${name?name+", today":"Today"}: ${what}`;
}
function remList(h){
  const out = []; if (demo || !S.asked || noPlan()) return out; const t = today(), now = Date.now();
  for (let i=0; i<=60 && out.length<5; i++) { const s = addDays(t,i), [y,m,d] = s.split("-").map(Number), at = new Date(y,m-1,d,h); if (at<=now) continue; const x = remText(s); if (x) out.push([at.toISOString().slice(0,13).replace(/\D/g,""),x,s]); }
  return out;
}
function remTags(h){ const l = remList(h), o = {w:l.map(x => x[0]+"="+x[1]).join(";")}; for (let i=0;i<5;i++) o["a"+(i+1)] = l[i]?.[0]||""; return o; }      // an empty tag is removed
const osLoad = () => osP ??= new Promise((ok,no) => {
  const dir = new URL("push/",PAGEDIR).pathname, s = document.createElement("script");
  (window.OneSignalDeferred = window.OneSignalDeferred||[]).push(async O => { try {
    await O.init({appId:PUSH_ID,serviceWorkerPath:dir.slice(1)+"OneSignalSDKWorker.js",serviceWorkerParam:{scope:dir},...(location.hostname==="localhost"?{allowLocalhostAsSecureOrigin:true}:{}),
      welcomeNotification:{title:"Race Day",message:LANG==="ar"?"التذكيرات تعمل الآن.":"Reminders are on."}}); ok(O); } catch(e) { no(e); } });
  s.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js"; s.onerror = () => { s.remove(); no(Error("load")); }; document.head.append(s); setTimeout(() => no(Error("slow")),20000);
}).catch(e => { osP = null; throw e; });
const PAGEDIR = new URL("./",location.href.split(/[?#]/)[0]).href;
async function remSend(){                      // brings OneSignal up to date after any change to the plan
  const r = remGet(); if (!PUSH_ID || demo || !r.on || remBusy) return; const tags = remTags(r.h), key = JSON.stringify(tags); if (r.sent===key) return;
  try { const O = await osLoad(); if (!remGet().on) return; await O.User.addTags(tags); remPut({...remGet(),sent:key}); } catch(e) {}
}
function remindSoon(){ if (!PUSH_ID || !remGet().on) return; clearTimeout(remT); remT = setTimeout(remSend,2000); }
async function remOn(){
  if (remBusy) return; const h = +($("#rem-h")?.value ?? 5); remErr = ""; remBusy = true;
  try { const p = await Notification.requestPermission(); if (p!=="granted") { remErr = p==="denied" ? "blocked" : ""; return; }
    remDraw(); const O = await osLoad(); await O.User.PushSubscription.optIn(); 
    for (let i=0; i<40 && !O.User.PushSubscription.id; i++) await new Promise(r => setTimeout(r,250));
    if (!O.User.PushSubscription.id || !O.User.PushSubscription.optedIn) throw Error("no subscription");
    const tags = remTags(h); await O.User.addTags(tags); remPut({on:1,h,sent:JSON.stringify(tags)}); toast("Reminders are on.");
  } catch(e) { remErr = "failed"; }
  finally { remBusy = false; remDraw(); }
}
async function remOff(){                       // also when signing out. If OneSignal can't be reached now, it's finished next time
  if (!PUSH_ID || !(remGet().on || remGet().off)) return; clearTimeout(remT); remPut({off:1}); remDraw();
  const work = (async () => { const O = await osLoad(); await O.User.removeTags(["a1","a2","a3","a4","a5","w"]); await O.User.PushSubscription.optOut(); if (remGet().off) remPut(null); })().catch(() => {});
  await Promise.race([work,new Promise(r => setTimeout(r,5000))]);
}
function remPanel(){ return !PUSH_ID || demo || noPlan() ? "" : `<section class="card set-card" id="remind">${remInner()}</section>`; }
function remInner(){
  const r = remGet(), blocked = canPush() && (Notification.permission==="denied" || remErr==="blocked"), next = r.on ? remList(r.h)[0] : null;
  const hours = `<label class="f" for="rem-h">Remind me at about</label><select id="rem-h" data-f="remhour">${REMHOURS.map(h => `<option value="${h}" ${h===(r.h??5)?"selected":""}>${remHour(h)}</option>`).join("")}</select>`;
  return `<h2>Reminders</h2>`+(!canPush() ? (onApple() ? `<p>On iPhone, reminders only work from your Home Screen:</p><ol class="steps"><li>Tap the Share button, then "Add to Home Screen".</li><li>Open Race Day from the new icon and sign in.</li><li>Come back to Settings and turn reminders on.</li></ol><p>You need iOS 16.4 or newer.</p>` : `<p>This browser can't show reminders. Open the website in Chrome and try again.</p>`)
    : blocked ? `<p>Notifications are blocked for this website. Allow them in your phone or browser settings, then open this page again.</p>`
    : r.on ? `<p>On. You get a message on the days you have a workout, and none on rest days.</p>${next?`<p class="flabel">Next message: ${niceLong(next[2])}</p><p translate="no" dir="auto"><b>${esc(next[1])}</b></p>`:""}${hours}<div class="row"><button class="btn" id="rem-off" data-act="remoff">Turn off reminders</button></div><p>I plan 5 workouts ahead, so open the app at least once a week.</p>`
    : `<p>Get a message on this phone on the days you have a workout, like "Today: Easy 5 km". None on rest days.</p>${hours}<div class="row"><button class="btn" id="rem-on" data-act="remon" ${remBusy?"disabled":""}>${remBusy?"Turning on…":"Turn on reminders"}</button></div>${remErr==="failed"?`<p role="alert">That didn't work. Check your internet, turn off any ad blocker, then try again.</p>`:""}
      <p>If you turn this on, the name you typed, your next 5 workouts and basic details about your phone (like its language, time zone and country) go to OneSignal, the service that sends the messages. Nothing goes there while reminders are off.</p>`);
}
function remDraw(){ const e = $("#remind"); if (!e) return; const f = document.activeElement?.id; e.innerHTML = remInner(); if (f?.startsWith("rem-")) (document.getElementById(f) || $("#rem-on") || $("#rem-off"))?.focus({preventScroll:true}); }
function remStart(){ const r = remGet(); if (!PUSH_ID) return; if (r.off) remOff(); else if (r.on) { if (canPush() && Notification.permission==="granted") { osLoad().catch(() => {}); remindSoon(); } else remPut({...r,sent:""}); } }
