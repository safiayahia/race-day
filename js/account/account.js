/* ===================== accounts (required once a plan is made) =====================
   This device always has its own full copy, so the app works offline. When someone signs in,
   changes from this device and from the account are merged, field by field, against the last version both agreed on. */
const CLOUD = {"apiKey":"AIzaSyBNghnMOtb9G_ttC9ppSKGmYdGmHRJo4Lc","authDomain":"half-marathon-211e9.firebaseapp.com","projectId":"half-marathon-211e9","appId":"1:1048038071037:web:9a05c91c1d04b847367c94","messagingSenderId":"1048038071037"};                           // Firebase config. It isn't secret: the database rules protect the data
const GOOGLE = true;                          // the "Continue with Google" button. It also needs Google switched on in the Firebase Console
const SDK = "https://www.gstatic.com/firebasejs/13.5.1/", SYNC = KEY+"-sync";
let fb = null, fbLoad = null, user = null, authKnown = false, syncing = false, again = false, leaving = false, syncT, lastSync = 0, cloudMsg = "", askDel = false;
let gateT, netFail = false, toldOnce = false;
/* Everyone needs an account to use the app. Without internet, or if the sign-in service is down, nobody gets locked out. */
const needAcct = () => !!CLOUD && !demo && S.asked && authKnown && !user && !fb?.auth.currentUser && !leaving && !netFail && navigator.onLine!==false;
function gateSoon(ms=0){ clearTimeout(gateT); gateT = setTimeout(gate,ms); }
function gate(){ if (leaving || document.querySelector("dialog[open]")) return gateSoon(1000); if (needAcct()) openAcct(meta()||noPlan()?"in":"up"); }
let A = {mode:"in",err:"",info:"",busy:false,email:""}, choose = null;
const readLS = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e) { return null; } };
const canon = x => JSON.stringify(x,(k,v) => v && typeof v==="object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q,v[q]])) : v);
const same = (a,b) => canon(a)===canon(b);
function pick3(b,l,r,deep){                    // whoever changed it wins; if both did, this device wins
  if (same(l,b)) return r; if (same(r,b) || !deep) return l;
  if (!isObj(l) || !isObj(r)) return l;
  const o = {}; b = isObj(b) ? b : {};
  for (const k of new Set([...Object.keys(l),...Object.keys(r)])) { const v = pick3(b[k],l[k],r[k],deep-1); if (v!==undefined) o[k] = v; }
  return o;
}
function merge(b,l,r){
  b = b||{}; const o = {app:KEY,version:1,asked:true};
  l = {...l}; r = {...r};
  for (const k of ["name","shift","style"]) o[k] = pick3(b[k],l[k],r[k],0);
  const pair = x => ({profile:x?.profile||null,plan:x?.plan||null}), any = x => x.profile || x.plan;       // answers and personal plan move together
  let P = pick3(pair(b),pair(l),pair(r),0); if (!any(P)) P = [pair(l),pair(r),pair(b)].find(any) || P;      // a plan is only ever replaced, never lost
  Object.assign(o,P);
  o.swap = same(pair(l),pair(r)) || !any(pair(l)) || !any(pair(r)) ? pick3(b.swap,l.swap,r.swap,0) : same(P,pair(l)) ? l.swap : r.swap;      // swaps belong to their plan
  // Older versions of the app drop runs, own workouts and coach when they save. Runs and own workouts are therefore only ever added or wiped with a 0, and a missing coach means "no change".
  for (const f of ["runs","mine"]) if (b[f]||l[f]||r[f]) { o[f] = {}; for (const k of new Set([b,l,r].flatMap(x => Object.keys(x[f]||{})))) { const v = [b,l,r].map(x => x[f]?.[k]), [B,Lr,R] = v; o[f][k] = Lr===undefined ? R??B : R===undefined ? Lr : pick3(B,Lr,R,0); } }
  const co = x => x.coach ?? (same(pair(x),pair(b)) ? b.coach : undefined), C = same(pair(l),pair(r)) ? pick3(b.coach,co(l),co(r),0) : same(P,pair(l)) ? co(l) : co(r); if (C) o.coach = C;
  const card = mergeCard(l.card,r.card,b.card); if (card) o.card = card;
  const op = mergeOpt(l.opt,r.opt,b.opt); if (op) o.opt = op;
  o.days = pick3(b.days,l.days,r.days,2); o.gym = pick3(b.gym,l.gym,r.gym,1);
  for (const [k,g] of Object.entries(o.gym||{})) for (const [i,e] of Object.entries(g||{})) if (e && e.p===undefined) {       // an older version dropped the weights per set: put them back if nothing else changed
    const q = [l,r].map(x => x.gym?.[k]?.[i]).find(q => q?.p && q.w===e.w && same(q.s,e.s)); if (q) o.gym = {...o.gym,[k]:{...o.gym[k],[i]:{...e,p:q.p}}}; }
  for (const [k,g] of Object.entries(o.gym||{})) for (const [i,e] of Object.entries(g||{})) if (e && !e.n) { const q = [l,r].map(x => x.gym?.[k]?.[i]).find(q => q?.n && q.w===e.w && same(q.s,e.s)); if (q) o.gym = {...o.gym,[k]:{...o.gym[k],[i]:{...e,n:q.n}}}; }
  return o;
}
const meta = () => { const m = readLS(SYNC); return m?.uid ? m : null; };
const localNow = () => readLS(KEY) || (demo ? fresh() : S), oldNow = () => localStorage.getItem(BACKUP) || "";
function loadCloud(){
  return fbLoad ??= Promise.all(["app","auth","firestore-lite"].map(m => import(SDK+"firebase-"+m+".js"))).then(([a,u,f]) => {
    const app = a.initializeApp(CLOUD); fb = {...u,...f,auth:u.getAuth(app),db:f.getFirestore(app)};
    fb.auth.useDeviceLanguage?.();
    fb.onAuthStateChanged(fb.auth,x => { user = x; authKnown = true; if (user && demo) lookDone(); if (user && !leaving) sync(); else { refreshAccount(); if (!user) gateSoon(1500); } });
  }).catch(e => { fbLoad = null; throw e; });
}
const docRef = () => fb.doc(fb.db,"users",user.uid);
const packed = s => { const t = JSON.stringify(s); if (t.length>600000) throw {code:"too-big"}; return t; };
const parseDoc = d => { let s; try { s = JSON.parse(d.data); } catch(e) {} return isObj(s) && s.app===KEY ? s : null; };
const put = (s,before) => ({data:packed(s),before:before.length>300000?"":before,v:1,at:fb.serverTimestamp()});
function applyCloud(s,before){                 // replaces what's on this device
  if (before) localStorage.setItem(BACKUP,before); else localStorage.removeItem(BACKUP);
  useState(s); if ($("#wiz").open) $("#wiz").close();
}
const editing = () => $("#sheet").open || $("#ownbox").open || $("#exbox").open || $("#coach").open || ($("#main").contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) || ($("#wiz").open && S.asked);
function cloudSoon(ms=2500){ if (!CLOUD || !user || leaving) return; clearTimeout(syncT); syncT = setTimeout(sync,ms); }
async function sync(){
  if (!user || leaving) return false; if (syncing) { again = true; return false; }
  syncing = true; again = false; cloudMsg = "Saving…"; refreshAccount(); let okay = false;
  try {
    const m = meta(), who = user.uid; let base = null, bOld = "";
    if (m?.uid===who) { base = m.base; bOld = m.before||""; } else if (!await firstSync(m)) return false;
    if (base) {
      const loc = localNow(), old = oldNow(), ref = docRef(); let out, oldOut;
      await fb.runTransaction(fb.db,async tx => { const d = await tx.get(ref); if (!d.exists()) throw {code:"gone"};
        const raw = d.data(), rem = parseDoc(raw); if (!rem) throw {code:"unreadable"};
        out = merge(base,loc,rem); oldOut = pick3(bOld,old,raw.before||"",0);
        if (!same(out,rem) || oldOut!==(raw.before||"")) tx.set(ref,put(out,oldOut)); });
      if (user?.uid!==who || leaving) return false;
      const now = localNow(), fin = merge(loc,now,out), oldFin = pick3(old,oldNow(),oldOut,0), changed = !same({...fin,asked:0},{...now,asked:0}) || oldFin!==oldNow();
      if (changed && editing()) { again = true; }         // don't redraw under someone's fingers, try again shortly
      else { localStorage.setItem(SYNC,JSON.stringify({uid:who,base:out,before:oldOut})); if (changed) applyCloud(fin,oldFin); }
    }
    lastSync = Date.now(); cloudMsg = `Saved to your account at ${new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}.`; okay = true;
  } catch(e) {
    if (e?.code==="gone") { localStorage.removeItem(SYNC); cloudMsg = ""; await fb.signOut(fb.auth); toast("This account's data was deleted, so I signed you out. Everything on this device is still here."); }
    else cloudMsg = e?.code==="too-big" ? "Your notes are too long to save online. They're safe on this device." : e?.code==="unreadable" ? "Your account's saved data couldn't be read, so I left it alone. Nothing on this device changed." : navigator.onLine===false || /unavailable|network|fetch/i.test((e?.code||"")+(e?.message||"")) ? "You're offline. Your changes are safe here and will be saved online later." : "Couldn't save online just now. Your changes are safe on this device.";
  } finally { syncing = false; if (!okay && user && !leaving && !meta() && localNow().asked && cloudMsg && cloudMsg!=="Saving…") { if (!toldOnce) { toldOnce = true; toast(cloudMsg,6000); } cloudSoon(15000); } if (user) refreshAccount(); if (again) cloudSoon(5000); }
  if (okay && meta() && !same({...localNow(),asked:0},{...meta().base,asked:0})) cloudSoon();
  return okay;
}
function startClean(){                         // someone new on a shared device: clear it and ask the questions
  remOff(); for (const k of [KEY,BACKUP,SYNC]) localStorage.removeItem(k);
  S = fresh(); swapIn(); calMonth = null; gymTab = null; gymDate = null; applyStyle(S.style); useIcons(S.style.i); buildPrint(); render(); cloudMsg = "";
  if ($("#acct").open) $("#acct").close(); if (!$("#wiz").open) openWizard(false); toast("All clear. Answer the questions and your plan is saved to your account.");
}
async function firstSync(m){                   // first time this account is used on this device
  const who = user.uid, d = await fb.getDoc(docRef()), raw = d.exists() ? d.data() : null, rem = raw && parseDoc(raw); if (raw && !rem) throw {code:"unreadable"};
  const loc = localNow(), bare = !!loc.asked && noPlan(loc), has = !!loc.asked && !bare, stranger = m && m.uid!==who; let s, before;
  if (rem && bare && !stranger) { s = merge({},loc,rem); before = raw.before||""; }
  else if (rem && !has) { s = rem; before = raw.before||""; }
  else if (rem && same({...rem,asked:0},{...loc,asked:0})) { s = rem; before = raw.before||oldNow(); }
  else if (rem || stranger && has) {
    const c = await askChoice(!!rem); if (user?.uid!==who) return false;
    if (!c) { await fb.signOut(fb.auth); return false; }
    if (c==="account" && !rem) { startClean(); return false; }
    if (c==="account") { s = rem; before = JSON.stringify(localNow()); }
    else { s = localNow(); before = rem ? raw.data : oldNow(); }
  } else if (has) { s = loc; before = oldNow(); }
  else { cloudMsg = ""; toast("You're signed in. Answer the questions and your plan is saved to your account."); return false; }
  s = {...s,asked:true};
  await fb.runTransaction(fb.db,async tx => { await tx.get(docRef()); tx.set(docRef(),put(s,before)); });
  if (user?.uid!==who) return false;
  const now = localNow(); localStorage.setItem(SYNC,JSON.stringify({uid:who,base:s,before}));
  if (!same({...now,asked:0},{...s,asked:0}) || before!==oldNow()) { applyCloud(s,before); }
  if (rem) hello(); else { if ($("#acct").open) $("#acct").close(); toast("Done! Your plan is saved to your account."); }
  return true;
}
function askChoice(rem){ return new Promise(done => { choose = {rem,done}; A = {...A,mode:"choose",err:"",info:"",busy:false}; if ($("#wiz").open) $("#wiz").close(); drawAcct(true); if (!$("#acct").open) $("#acct").showModal(); }); }
function answer(v){ const c = choose; choose = null; if (c) { $("#acct").close(); c.done(v); } }

/* ---- the sign-in window ---- */
function openAcct(mode="in",info=""){ A = {mode,err:"",info,busy:false,email:A.email}; drawAcct(true); if (!$("#acct").open) $("#acct").showModal();
  if (!fb) loadCloud().then(()=>{ if ($("#acct").open) drawAcct(); }).catch(()=>{ A.err = "The sign-in service didn't load. Check your internet, then try again."; drawAcct(); }); }
const PRIVACY = `<details class="priv"><summary>What gets saved, and who can see it</summary><ul><li>Saved: your email, your name, your plan answers (including male or female, your age and the Ramadan choice), workouts, run times and how they felt, sick days, notes, weights, colours and your runner's card. Leave out of your notes anything you'd rather keep private.</li>${canOrder()&&SHOP_OPEN?"<li>If you order a printed card: your name, phone number, address and note are saved too, only to deliver it. Saf can open them, other people can't.</li>":""}<li>Never saved: your answer to the health question.</li><li>It's stored with Google's Firebase. Other people using this app can't open it. The person who runs this app can see your email, when you joined and when you last signed in. They could technically open the rest in the database too.</li><li>Your password goes straight to Firebase. Nobody here can read it.</li><li>No ads and no tracking added by this app. You can delete your account and its data any time in Settings.</li><li>Under 16? Ask a parent before you make an account.</li><li><a href="privacy.html">Read the full privacy note</a></li></ul></details>`;
const G_LOGO = `<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
/* The sun at the top of the window. Its headband slides over its eyes while a password is being typed (sign-in.css). */
const SIGN_ART = `<svg class="aart" viewBox="0 0 420 132" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#b0b8dc" d="M-400 0H820V132H-400z"/><g transform="translate(210 96)"><g fill="#f3c332">${[-72,-48,-24,0,24,48,72].map(d => `<rect x="-6" y="-95" width="11" height="20" rx="6" transform="rotate(${d})"/>`).join("")}</g><g transform="scale(.68)">${ART.ball}${ART.eyes()}<g class="aband">${ART.band}</g></g></g></svg>`;
function drawAcct(moved){
  const m = A.mode, locked = m!=="choose" && needAcct(), off = A.busy || !fb ? "disabled" : "", head = {in:"Welcome back",up:"Save your plan",reset:"Reset your password",choose:choose?.rem?"Which one should we keep?":"Is this progress yours?",del:"Delete my account"}[m];
  const email = `<div class="afield"><label class="f" for="a-email">Email</label><input type="email" id="a-email" maxlength="120" autocomplete="email" required value="${esc(A.email)}"></div>`, pw = (id,l,ac,eye,more="") => `<div class="afield"><label class="f" for="${id}">${l}</label><div class="pwbox"><input type="${A.show?"text":"password"}" id="${id}" maxlength="100" autocomplete="${ac}" autocapitalize="none" autocorrect="off" spellcheck="false" required>${eye?`<button type="button" class="linky" id="a-show" data-act="pwshow" aria-label="${A.show?"Hide":"Show"} password">${A.show?"Hide":"Show"}</button>`:""}</div>${more}</div>`, pass = (l,ac,more) => pw("a-pass",l,ac,true,more), fields = (...f) => `<div class="afields">${f.join("")}</div>`;
  const google = !GOOGLE ? "" : `<button type="button" class="btn" id="a-google" data-act="agoogle" ${off}>${G_LOGO}<span>Continue with Google</span></button><p class="or">or use your email</p>`, viaGoogle = user?.providerData?.some(p => p.providerId==="google.com") && !user.providerData.some(p => p.providerId==="password");
  const err = `<p class="zerr" id="a-err" role="alert">${esc(A.err)}</p>`, go = t => `${err}<button type="submit" class="btn lime" id="a-go" ${off}>${A.busy?waitSun():t}</button>`, link = (to,t) => `<button type="button" class="linky" id="a-to-${to}" data-act="amode" data-v="${to}">${t}</button>`;
  const body = {
    in:()=>`${google}${fields(email,pass("Password","current-password",link("reset","Forgot password?")))}${go("Sign in")}<div class="alinks"><p><span>New here?</span> ${link("up","Make an account")}</p><a href="privacy.html">Privacy</a></div>`,
    up:()=>`<p>Make a free account to use your plan. It keeps everything safe, even if you lose your phone, and opens on any device.</p>${google}${fields(email,pass("Password, at least 8 characters","new-password"),pw("a-pass2","Type your password again","new-password"))}<p class="anote">The person who runs this app can see your email and when you last signed in, so they know who uses it.</p>${go("Make my account")}<div class="alinks"><p><span>Already have an account?</span> ${link("in","Sign in")}</p></div>${PRIVACY}`,
    reset:()=>`<p>I'll send you an email with a link to pick a new password.</p>${fields(email)}${go("Send the email")}<div class="alinks">${link("in","Back to sign in")}</div>`,
    choose:()=>choose?.rem ? `<p>Your account already has a saved plan, and this device has one too. The other one is kept under "Bring back my previous plan" in Settings.</p><button type="button" class="btn lime" id="a-ca" data-act="achoose" data-v="account">Use the one in my account</button><button type="button" class="btn" id="a-cd" data-act="achoose" data-v="device">Use the one on this device</button>${err}`
      : `<p>Someone else was signed in on this device before you. If the plan here isn't yours, start fresh.</p><button type="button" class="btn lime" id="a-ca" data-act="achoose" data-v="account">Start fresh</button><button type="button" class="btn" id="a-cd" data-act="achoose" data-v="device">It's mine, save it to my account</button>${err}`,
    del:()=>`<p class="msg">This deletes your login and everything saved online. It can't be undone. The copy on this device stays, but you'll need a new account to use the app again.${canOrder()?" A card order that's already paid or printed stays with Saf until it's delivered.":""}</p>${viaGoogle?`<p>Google will ask you to confirm it's you.</p>`:fields(pass("Your password","current-password"))}${err}<button type="submit" class="btn pink" id="a-go" ${off}>${A.busy?waitSun():"Delete my account forever"}</button><button type="button" class="btn" id="a-keep" data-act="aclose">Keep my account</button>`
  }[m]();
  const typed = $("#a-pass")?.value, typed2 = $("#a-pass2")?.value, f = document.activeElement?.id;
  $("#acct").innerHTML = `<form id="a-form" novalidate>${SIGN_ART}<div class="atop"><h2 id="a-h" tabindex="-1">${head}</h2>${locked?"":`<button type="button" class="x" id="a-x" data-act="aclose" aria-label="Close">✕</button>`}</div>${A.info?`<p class="msg">${A.info}</p>`:""}${body}</form>`;
  if (typed && $("#a-pass") && !moved) $("#a-pass").value = typed; if (typed2 && $("#a-pass2") && !moved) $("#a-pass2").value = typed2;
  if (moved) $("#a-h").focus(); else if (f) document.getElementById(f)?.focus({preventScroll:true});
}
const AERR = {"auth/operation-not-allowed":"Google sign-in isn't switched on yet. Use your email for now.","auth/unauthorized-domain":"Google sign-in isn't switched on yet. Use your email for now.","auth/invalid-credential":"That email and password don't match. Try again, or reset your password.","auth/wrong-password":"That password isn't right.","auth/user-not-found":"That email and password don't match. Try again, or reset your password.","auth/email-already-in-use":"There's already an account with that email. Sign in instead.","auth/invalid-email":"That email doesn't look right.","auth/weak-password":"Pick a longer password, at least 8 characters.","auth/password-does-not-meet-requirements":"Pick a longer password, at least 8 characters.","auth/too-many-requests":"Too many tries. Wait a few minutes, then try again.","auth/network-request-failed":"No internet right now. Try again when you're online.","auth/popup-blocked":"Your browser blocked the Google window. Allow pop-ups for this page, or use your email.","auth/popup-closed-by-user":"The Google window was closed before you finished.","auth/cancelled-popup-request":"","auth/user-mismatch":"That's a different account. Use the one you're signed in with.","auth/user-disabled":"This account has been turned off.","auth/quota-exceeded":"Too many emails were sent today. Try again tomorrow.","auth/operation-not-supported-in-this-environment":"Google sign-in doesn't work in this window. Open the website in your normal browser, or use your email."};
function pwShow(){ A.show = !A.show; for (const i of ["#a-pass","#a-pass2"]) if ($(i)) $(i).type = A.show ? "text" : "password"; const b = $("#a-show"), t = A.show ? "Hide" : "Show"; b.textContent = t; b.setAttribute("aria-label",t+" password"); }
async function authTry(fn){ if (A.busy || !fb) return; A.busy = true; A.err = ""; drawAcct(); try { await fn(); } catch(e) { A.err = AERR[e?.code] ?? "That didn't work. Please try again."; if (e?.code==="auth/network-request-failed") netFail = true; } A.busy = false; if ($("#acct").open && A.mode!=="choose") drawAcct(); }
/* Signing in to an account that has a plan: the sunrise covers the sign-in window and leaves the plan. */
function hello(){
  const n = daysBetween(today(),RACE), name = (S.name||"").trim();
  sunrise(true,name?`Welcome back, ${esc(name)}!`:"Welcome back!",n>0?`${plural(n,"day")} to ${INFO.event}`:"Your plan is here.",sun => { if ($("#acct").open) $("#acct").close(); if (!sun) toast("Welcome back! Your plan is here."); });
}
async function signedIn(){                     // the window stays until the account's plan has arrived, for 5 seconds at most
  if (A.mode==="in") for (let i=0; i<50 && (!user || syncing && !meta()) && A.mode!=="choose"; i++) await new Promise(r => setTimeout(r,100));
  if (!$("#acct").open || $("#dawn").open || A.mode==="choose") return;
  if (A.mode==="in" && user && meta()?.uid===user.uid && !noPlan()) hello(); else $("#acct").close();
}
function acctSubmit(){
  const email = $("#a-email")?.value.trim(), pass = $("#a-pass")?.value; if (email!=null) A.email = email; const m = A.mode, no = t => { A.err = t; drawAcct(); };
  if (m!=="del" && !/^\S+@\S+\.\S+$/.test(email||"")) return no("Add your email address."); if ($("#a-pass") && !pass) return no("Add your password."); if (m==="up" && pass.length<8) return no("Pick a longer password, at least 8 characters.");
  if (m==="up" && !$("#a-pass2").value) return no("Type your password again in the second box."); if (m==="up" && $("#a-pass2").value!==pass) return no("The two passwords don't match. Tap Show to check them.");
  if (m==="in") authTry(async()=>{ await fb.signInWithEmailAndPassword(fb.auth,email,pass); await signedIn(); });
  if (m==="up") authTry(async()=>{ const c = await fb.createUserWithEmailAndPassword(fb.auth,email,pass); fb.sendEmailVerification(c.user).catch(()=>{}); signedIn(); });
  if (m==="reset") authTry(async()=>{ try { await fb.sendPasswordResetEmail(fb.auth,email); } catch(e) { if (e?.code!=="auth/user-not-found") throw e; } A.mode = "in"; A.info = "If that email has an account, a reset link is on its way. Check your spam folder too."; });
  if (m==="del") authTry(async()=>{ await deleteAccount(pass); });
}
async function deleteAccount(pass){
  if (pass) await fb.reauthenticateWithCredential(user,fb.EmailAuthProvider.credential(user.email,pass)); else await fb.reauthenticateWithPopup(user,new fb.GoogleAuthProvider());
  leaving = true; clearTimeout(syncT);
  try { while (syncing) await new Promise(r=>setTimeout(r,100)); await dropMyOrder(); await remOff(); await fb.deleteDoc(docRef()); await fb.deleteUser(user); localStorage.removeItem(SYNC); cloudMsg = ""; $("#acct").close(); toast("Your account and online data are deleted."); }
  finally { leaving = false; refreshAccount(); }
}
async function signOutHere(){
  if (syncing) await new Promise(r=>setTimeout(r,1500));
  if (!await sync() || !meta() || !same({...localNow(),asked:0},{...meta().base,asked:0})) return toast("I couldn't save your latest changes online, so I kept you signed in. Try again when you're online.");
  leaving = true; await remOff(); await fb.signOut(fb.auth); for (const k of [KEY,BACKUP,SYNC]) localStorage.removeItem(k); location.hash = ""; location.reload();
}
function accountPanel(){
  if (!CLOUD) return "";
  const m = meta();
  return `<section class="card set-card" id="account"><h2>Your account</h2>${accountInner(m)}</section>`;
}
const accountInner = m => demo ? `<p>You're looking around with Sam's plan. Make your own and it's kept in your free account.</p><div class="row"><button class="btn lime" id="ac-mine" data-act="wiznew">Make my plan</button><button class="btn" id="ac-in" data-act="signin">I already have an account</button></div>` : user ? `<p>Signed in as <b>${esc(user.email||"your Google account")}</b>.</p><p role="status">${cloudMsg||"Your plan is saved to your account."}</p><div class="row"><button class="btn lime" id="ac-sync" data-act="syncnow">Save now</button><button class="btn" id="ac-out" data-act="signout">Sign out</button></div>${isOwner()?`<a class="btn" id="ac-orders" href="#orders">Card orders</a>`:""}<p>Signing out also clears your plan from this device. It stays in your account.</p>${PRIVACY}<button type="button" class="linky" id="ac-del" data-act="delacct">Delete my account</button>`
  : m && !authKnown ? `<p role="status">${navigator.onLine===false?"You're offline. Your changes are safe here and will be saved online later.":"Connecting to your account…"}</p>`
  : `<p>${m?"You've been signed out, so new changes are only saved on this device. Sign in again to save them online.":"Your plan is only on this device for now. Make your free account when you're online."}</p><div class="row"><button class="btn lime" id="ac-up" data-act="${m?"signin":"signup"}">${m?"Sign in again":"Make a free account"}</button>${m?"":`<button class="btn" id="ac-in" data-act="signin">Sign in</button>`}</div>`;
let wasOwner = false; const WHERE = () => user ? "Your plan is saved here and in your account." : "Everything here is saved on this device only.";
function refreshAccount(){ if (!demo && $("#set-where")) $("#set-where").textContent = WHERE(); if (wasOwner!==isOwner()) { wasOwner = isOwner(); if (view==="orders") render(); } const el = $("#account"); if (!el) return; const f = document.activeElement?.id, open = el.querySelector("details")?.open; el.innerHTML = `<h2>Your account</h2>${accountInner(meta())}`; if (open && el.querySelector("details")) el.querySelector("details").open = true; if (f && el.querySelector("#"+f)) $("#"+f).focus({preventScroll:true}); }
function startCloud(){
  if (!CLOUD) return;
  loadCloud().catch(()=>{});
  addEventListener("online",()=>{ netFail = false; if (user) cloudSoon(500); else loadCloud().then(()=>gateSoon(300)).catch(()=>{}); });
  addEventListener("offline",()=>{ if ($("#acct").open && A.mode!=="choose") drawAcct(); });
  document.addEventListener("visibilitychange",()=>{ if (!user) return; if (document.hidden) { if (meta() && !same({...localNow(),asked:0},{...meta().base,asked:0})) sync(); } else if (Date.now()-lastSync>30000) cloudSoon(300); });
}
