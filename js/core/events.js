/* ===================== events ===================== */
const ACT = {
  ...CARDACT,
  status:b=>setStatus(b.dataset.d,b.dataset.v), day:b=>openDay(b.dataset.d), close:()=>$("#sheet").close(), partyoff:()=>$("#party").close(),
  swap:b=>{ const a = b.dataset.d, c = b.dataset.to, m = {...S.swap,[a]:DAY[c].src,[c]:DAY[a].src}; for (const [id,w] of mineAll()) if (w.in && (w.d===a || w.d===c)) S.mine = {...S.mine,[id]:{...w,d:w.d===a?c:a}}; applySwap(m,weekOf(a),`Swapped! ${WDL[wdi(a)]} is now ${DAY[c].title}.`); },
  unswap:b=>{ const w = weekOf(b.dataset.d); applySwap(Object.fromEntries(Object.entries(S.swap).filter(([k])=>weekOf(k)!==w)),w,"Back to the original week."); },
  month:b=>{ calMonth = b.dataset.v; render(); },
  gymtab:b=>{ gymTab = b.dataset.v; gymDate = null; gymOwn = null; render(); },
  gymstep:b=>{ const l = gymDays(gymTab), n = l[l.findIndex(d=>d.date===gymDate)+ +b.dataset.v]; if (n) { gymDate = n.date; render(); } },
  opengym:b=>{ const d = DAY[b.dataset.d]; gymTab = GYM[d.gym].tab; gymDate = d.date; $("#sheet").close(); location.hash = "gym"; },
  set:b=>{ const {x,k} = b.dataset, ses = session(), e = ses.edit(x); e.s = [...Array(6)].map((_,i)=>e.s[i]?1:0); e.s[k] = e.s[k]?0:1; save(); lastTick = e.s[k] ? x+"-"+k : ""; render(); lastTick = "";
    const full = sessionFull(ses); if (!e.s[k]) return; if (full) { stopRest(); if (!(ses.id ? mineDone(ses.id) : isDone(DAY[gymDate]))) toast("Every set ticked! Now hit the big button."); } else startRest(); },
  setall:b=>{ const x = b.dataset.x, ses = session(), on = !allTicked(ses,x), n = ses.sets(ses.list[x]); ses.edit(x).s = [...Array(6)].map((_,i)=>on&&i<n?1:0); save(); render(); if (on && sessionFull(ses)) toast("Every set ticked! Now hit the big button."); },
  wstep:b=>{ const x = b.dataset.x, ses = session(), e = ses.edit(x), last = weightsOf(ses.list[x].n,ses).filter(h => h.d<ses.date).pop(); e.w = clamp(Math.round(((e.w ?? last?.w ?? 0)+ +b.dataset.v)*100)/100,0,999); save(); render(); },
  wlast:b=>{ const x = b.dataset.x, ses = session(), e = ses.edit(x), last = weightsOf(ses.list[x].n,ses).filter(h => h.d<ses.date).pop(), n = ses.sets(ses.list[x]); if (!last) return; if (e.p) { e.p = [...Array(n)].map((_,k)=>[last.p?.[k]?.[0]??last.w,e.p[k]?.[1]??null]); topKg(e); } else if (last.p) { e.p = [...Array(n)].map((_,k)=>[last.p[k]?.[0]??last.w,null]); topKg(e); } else e.w = last.w; save(); render(); },
  wmode:b=>{ const x = b.dataset.x, ses = session(), e = ses.edit(x), n = ses.sets(ses.list[x]); if (b.dataset.v==="each") { if (!e.p) e.p = [...Array(n)].map(()=>[e.w??null,null]); } else if (e.p) e.p = 0; save(); render(); },
  exswap:b=>openSwap(b.dataset.x), exclose:()=>$("#exbox").close(), expick:b=>pickSwap(+b.dataset.v),
  restown:b=>{ setOwnRest(clamp(ownRest()+ +b.dataset.v,15,600)); render(); },
  upswitch:b=>{ const id = b.dataset.v, on = !opt(id); S.opt = {...S.opt,[id]:[on?1:0,Date.now()]}; save(); render(); toast(on ? "It's on." : "It's off. Nothing you logged is lost."); },
  restset:b=>{ try { localStorage.setItem(RESTKEY,b.dataset.v); } catch(e) {} if (b.dataset.v==="0") stopRest(); render(); }, reststop:()=>stopRest(), restmore:()=>{ if (RT) { RT.end += 30000; RT.all += 30; restStep(); } },
  corego:b=>{ const c = CORE[b.dataset.v]; startList(c.n,"core",c.list); }, corelater:b=>{ const c = CORE[b.dataset.v]; openOwn({k:"core",n:c.n,x:cloneList(c.list)}); },
  ownnew:b=>{ const {d,k,as} = b.dataset; openOwn({d,k,...(as?{in:as==="in"}:{})}); }, ownopen:b=>openMine(b.dataset.v), ownedit:b=>openOwn({id:b.dataset.v}), owndone:b=>ownDone(b.dataset.v), ownclose:()=>$("#ownbox").close(), own:b=>ownClick(b.dataset.k,b.dataset.v),
  ownback:b=>{ const w = S.mine[b.dataset.v]; if (isDone(DAY[w.d]) || w.x?.some(e => e.w!=null || e.s?.some(Boolean))) { openOwn({id:b.dataset.v}); O.ask = true; drawOwn(); $("#ow-keep").scrollIntoView({block:"center"}); } else dropMine(b.dataset.v); }, ownagain:b=>{ const w = S.mine[b.dataset.v]; startList(w.n,w.k,w.x); },
  ranother:b=>{ const {d,p} = b.dataset; setStatus(d,"done"); const i = document.getElementById(p+"-rkm"); if (i) { i.scrollIntoView({block:"center"}); i.focus(); i.select(); } },
  export:()=>{ const a = document.createElement("a"), u = URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:"application/json"})); a.href = u; a.download = `race-day-backup-${today()}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),5000); toast("Backup file created."); },
  import:()=>$("#file").click(),
  resetask:()=>{ askReset = true; render(); $("#rno").focus(); }, resetno:()=>{ askReset = false; render(); $("#rask").focus(); },
  resetyes:()=>{ S = {...fresh(),name:S.name,asked:true,shift:S.shift,style:S.style,profile:S.profile,plan:S.plan,runs:wipedRuns(),mine:wipedMine(),coach:{adj:{}},...keptCard()}; RF = {}; loadPlan(S.profile,S.plan,S.coach); swapIn(); askReset = false; save(); buildPrint(); render(); toast("All clear. Fresh start!"); },
  palette:b=>{ const p = PALETTES[b.dataset.v]; setStyle({p:p[0],own:false,...paint(p)}); }, font:b=>setStyle({f:FONTS[b.dataset.v][0]}), icons:b=>setStyle({i:ICON_SETS[b.dataset.v]}),
  hue:b=>setStyle(setHue(b.dataset.k,b.dataset.v)), styledefault:()=>setStyle(cleanStyle()),
  surprise:()=>{ const r = a => a[Math.floor(Math.random()*a.length)], p = r(PALETTES.filter(p=>p[0]!==S.style.p)); setStyle({p:p[0],own:false,...paint(p),f:r(FONTS)[0],i:r(ICON_SETS)}); },
  wizedit:b=>S.profile?openWizard(true,b?.dataset?.v):openWizard(false), wiznew:()=>openWizard(false), wizclose:()=>$("#wiz").close(),
  oldplan:()=>{ let o; try { o = JSON.parse(localStorage.getItem(BACKUP)); } catch(e) {} if (o?.app!==KEY) return; localStorage.setItem(BACKUP,JSON.stringify(S)); useState({...o,...keptCard()}); toast("Your previous plan is back."); },
  runtile:b=>{ formOf(DAY[b.dataset.d]).at = b.dataset.v; render(); }, runtype:b=>{ runType(b.dataset.d); render(); },
  runby:b=>{ const f = formOf(DAY[b.dataset.d]), {km,s} = formTime(f); if (f.by!==b.dataset.v) { if (s && km>0) { if (b.dataset.v==="pace") { const q = Math.round(s/km); f.pm = Math.floor(q/60); f.ps = pad(q%60); } else { f.h = Math.floor(s/3600)||""; f.m = Math.floor(s/60)%60; f.s = pad(s%60); } } f.by = b.dataset.v; } render(); },
  runeff:b=>{ formOf(DAY[b.dataset.d]).e = +b.dataset.v; render(); }, runsave:b=>saveRun(b.dataset.d), runedit:b=>{ formOf(DAY[b.dataset.d]).open = true; render(); },
  cosee:()=>{ if ($("#sheet").open) $("#sheet").close(); openCoach(); }, coclose:()=>$("#coach").close(), coyes:()=>answerCoach(true), cono:()=>answerCoach(false), coundo:()=>undoCoach(),
  remon:()=>remOn(), remoff:()=>remOff().then(remDraw),
  lang:()=>setLang(LANG==="ar"?"en":"ar"),
  maker:()=>showMaker(), makerclose:()=>$("#maker").close(),
  pwshow:()=>pwShow(), signin:()=>openAcct("in"), signup:()=>openAcct("up"), delacct:()=>openAcct("del"), amode:b=>{ A.email = $("#a-email")?.value.trim()||A.email; openAcct(b.dataset.v); }, aclose:()=>choose?answer(null):$("#acct").close(),
  agoogle:()=>authTry(async()=>{ await fb.signInWithPopup(fb.auth,new fb.GoogleAuthProvider()); await signedIn(); }), achoose:b=>answer(b.dataset.v), syncnow:()=>sync(), signout:()=>signOutHere(),
  timer:b=>openTimer(b.dataset.d), tmpause:()=>tmPause(), tmfinish:()=>tmAsk(true), tmback:()=>tmAsk(false), tmsound:()=>{ TM.mute = !TM.mute; tmDraw("tm-snd"); if (!TM.mute) tmBeep("tick"); }, tmsave:()=>tmSave(), tmdrop:()=>tmClose(true), tmlater:()=>tmClose(),
  pv:()=>printView(true), pvoff:()=>printView(false), print:()=>window.print(),
  look:()=>lookAround(), lookoff:()=>lookDone(),
  skipto:(b,e)=>{ e.preventDefault(); $("#main").focus(); }
};
document.addEventListener("click",e=>{ if (e.target.id==="sheet"||e.target.id==="maker"||e.target.id==="cardbox") return e.target.close(); const z = e.target.closest("[data-z]"); if (z) return zClick(z.dataset.z,z.dataset.v); const b = e.target.closest("[data-act]"); if (b) ACT[b.dataset.act](b,e); });
document.addEventListener("input",e=>{ const {f,d,x,zi,rf,oi} = e.target.dataset, v = e.target.value; if (oi) return ownInput(e.target); if (rf) { const o = formOf(DAY[d]); o[rf] = v; const h = e.target.closest(".runform").querySelector(".rhint"); h.textContent = formHint(o); return; } if (zi) { Z[zi] = zi==="ack" ? e.target.checked : v; if (["race","cur","longest","usual","age"].includes(zi)) Z.own = false; const q = $("#z-km"), w = $("#z-fast"); if (q) q.textContent = zKmLine(); if (w && zi==="longest") w.innerHTML = zFast(); return; } if (!f) return;
  if (f==="hue") setStyle(setHue(e.target.dataset.k,v),false);
  if (f==="notes") setLog(d,{notes:v});
  if (f==="feel") setLog(d,{feel:+v});
  if (f==="name") { S.name = v.trim().slice(0,24); save(); }
  if (f==="w" || f==="p") { const ses = session(), e2 = ses.edit(x), n = num(v,999); if (f==="w") e2.w = n; else { const {k,j} = e.target.dataset; e2.p = [...Array(Math.max(e2.p.length,+k+1))].map((_,i)=>[...(e2.p[i]||[null,null])]); e2.p[k][j] = n; topKg(e2); } save(); const pb = $("#pb"+x); if (pb) pb.hidden = !isBest(e2.w,weightsOf(ses.list[x].n,ses)); }
  if (f==="shift") { S.shift = +v; save(); buildPrint(); render(); } });
document.addEventListener("change",async e=>{
  if (e.target.dataset.f==="hue") render();
  if (e.target.dataset.f==="remhour" && remGet().on) { remPut({...remGet(),h:+e.target.value}); remDraw(); remindSoon(); }
  if (e.target.id==="file" && e.target.files[0]) { try { const j = JSON.parse(await e.target.files[0].text()); if (j?.app!==KEY) throw 0; if (j.kind==="plan" && !cleanPlan(j.plan)) throw 0; if (demo) lookDone(); if (j.kind==="plan") { const plan = cleanPlan(j.plan); if (!plan) throw 0; keepOld(); useState({...S,...(S.profile?{swap:{},days:{},gym:{},runs:wipedRuns(),mine:wipedMine()}:{}),coach:{adj:{}},...keptCard(),profile:null,plan}); if ($("#wiz").open) $("#wiz").close(); toast("Your plan is here. Let's go!"); $("#file").value = ""; return; }
    keepOld(); useState(j); if ($("#wiz").open) $("#wiz").close(); toast("Progress imported. Welcome back!"); } catch(_) { toast("That file isn't a backup from this app. Nothing was changed."); } $("#file") && ($("#file").value = ""); } });
document.addEventListener("toggle",e=>{ if (e.target.id==="mixer") mixOpen = e.target.open; const h = e.target.dataset?.hist; if (h) e.target.open ? histOpen.add(h) : histOpen.delete(h); },true);
document.addEventListener("keydown",e=>{ if (e.key==="Enter" && e.target.id==="ow-q") { e.preventDefault(); ownClick("add"); } });
$("#sheet").addEventListener("close",()=>{ render(); });
$("#acct").addEventListener("submit",e=>{ e.preventDefault(); acctSubmit(); });
$("#acct").addEventListener("cancel",e=>{ if (choose) { e.preventDefault(); answer(null); } else if (needAcct()) e.preventDefault(); });
$("#acct").addEventListener("close",()=>{ if (choose && !$("#acct").open) answer(null); gateSoon(); if (!S.asked && (user||fb?.auth.currentUser) && !$("#wiz").open) openWizard(false); });
$("#wiz").addEventListener("submit",e=>{ e.preventDefault(); zNext(); });
document.addEventListener("keydown",e=>{ if (e.key==="Escape" && $("#acct").open && !choose && needAcct()) e.preventDefault(); },true);
$("#wiz").addEventListener("close",()=>{ if (S.asked) render(); });
addEventListener("hashchange",go);
let rs; addEventListener("resize",()=>{ clearTimeout(rs); rs = setTimeout(()=>{ if (!noPlan()) { if (view==="road") drawRoad(); if (view==="today") balanceToday(); if (view==="card") cardTo(cardAt); } fitPrint(); },120); });
addEventListener("storage",e=>{ if (e.key===KEY && !e.newValue) return location.reload(); if (e.key===KEY) { if (demo) setDemo(false); try { S = clean(JSON.parse(e.newValue)); } catch(_) {} swapIn(); applyStyle(S.style); useIcons(S.style.i); buildPrint(); render(); } });
let shownDay = today(); document.addEventListener("visibilitychange",()=>{ if (!document.hidden && today()!==shownDay) { shownDay = today(); gymTab = null; gymDate = null; render(); } });

useIcons(S.style.i); buildPrint(); go();
document.fonts?.ready.then(() => { if (view==="today" && !noPlan()) balanceToday(); });
if (!S.asked) { if (S.name || Object.keys(S.days).length) { S.asked = true; save(); render(); } }
$("#hcard").innerHTML = cardSvg({...myCard("track"),name:"Your name",n:2},0);
try { if (sessionStorage.getItem("race-day-look")) { sessionStorage.removeItem("race-day-look"); if (!S.asked) { lookAround(); location.hash = "settings"; } } } catch(e) {}      // changing the language while looking around
if (LANG==="ar") $("#h-lang").outerHTML = langButton("h-lang");
startCloud(); remStart();
if ("serviceWorker" in navigator && /^http/.test(location.protocol)) addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));      // opens without internet
