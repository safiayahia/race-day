/* ===================== rendering ===================== */
const NAV = [["today","home","Today"],["calendar","cal","Plan"],["gym","gym","Gym"],["me","run","Me"]];
const PLANTABS = [["calendar","Calendar"],["road","Road"],["paces","Paces"]], TABOF = {road:"calendar",paces:"calendar",stats:"me",card:"me",shop:"me",settings:"me",help:"me",orders:"me",updates:"me"};      // which tab a page belongs to
const planHead = (v,lede) => `<div class="head"><h1>Plan</h1></div><nav class="plantabs" aria-label="Plan">${PLANTABS.map(([k,n]) => `<a href="#${k}" id="p-${k}" ${k===v?'aria-current="page"':""}>${n}</a>`).join("")}</nav><p class="lede planlede">${lede}</p>`;
const BACKME = `<a class="back" id="backme" href="#me"><span aria-hidden="true">←</span><span>Me</span></a>`;
V.me = () => { const k = S.card?.k || "track", row = ([v,i,n,x]) => `<li><a href="#${v}" id="me-${v}"><span class="mi" aria-hidden="true">${i}</span><b>${n}</b>${x?`<small>${x}</small>`:""}<i aria-hidden="true">›</i></a></li>`;
  return `<div class="head"><h1${S.name?' translate="no"':""}>${esc(S.name||"Me")}</h1></div><div class="mepage"><a class="mecard ${k==="steps"?"tall":""}" id="me-pic" href="#card" aria-label="Open my card">${cardSvg(myCard(k),0)}</a>
  <ul class="card melist">${[["card",ic("medal"),"My card"],["stats",ic("st"),"Stats and badges"],...(canOrder()?[["shop",ic("shop"),"Shop",SHOP_OPEN?"":"Coming soon"]]:[]),["updates",ic("star"),"Updates",upNew().length?"New":""],["settings",ic("set"),"Settings"],["help","?","Help"]].map(row).join("")}</ul></div>`; };
const UPKEY = KEY+"-updates", upNew = () => { const seen = readLS(UPKEY), l = Array.isArray(seen) ? seen : []; return demo ? [] : UPDATES.filter(u => !u.main && !l.includes(u.id)); };      // optional ones this device hasn't shown yet
let upFresh = [];
const upSeen = () => { upFresh = upNew().map(u => u.id); try { localStorage.setItem(UPKEY,JSON.stringify(UPDATES.map(u => u.id))); } catch(e) {} };
V.updates = () => { const L = m => UPDATES.filter(u => !!u.main===m), day = u => `<small>${nice(u.on)}</small>`;
  return `${BACKME}<div class="head"><h1>Updates</h1><p class="lede">Main updates reach everyone. The optional ones are yours to choose.</p></div><div class="grid2">
  <section class="card set-card" aria-labelledby="uo-h"><h2 id="uo-h">Optional</h2><p>${user?"Off until you turn them on. Your choice follows your account.":"Off until you turn them on. Your choice stays on this device until you sign in."}</p><ul class="ups">${L(false).map(u => `<li><button type="button" class="upsw" role="switch" id="up-${u.id}" data-act="upswitch" data-v="${u.id}" aria-checked="${opt(u.id)}" aria-labelledby="un-${u.id}" aria-describedby="ut-${u.id}"><span class="upt"><b id="un-${u.id}">${u.n}</b> ${upFresh.includes(u.id)?`<em>New</em>`:""}<span id="ut-${u.id}">${u.t}</span></span><i class="sw" aria-hidden="true"></i></button>${u.where&&opt(u.id)?`<a class="linky" id="ug-${u.id}" href="#${u.where}">Try it in Gym</a>`:""}</li>`).join("")}</ul></section>
  <section class="card set-card" aria-labelledby="um-h"><h2 id="um-h">For everyone</h2><p>These are already in your app.</p><ul class="ups">${L(true).map(u => `<li><b>${u.n}</b>${day(u)}<span>${u.t}</span></li>`).join("")}</ul></section></div>`; };
let view = "today", sheetDate = null;
const noPlanView = () => `<div class="head"><h1>Your plan isn't on this device yet</h1></div><section class="card set-card"><p>${user ? "I'm looking for it in your account. If it isn't here in a few seconds, open a backup or start a new plan. Your ticks and notes are safe." : "Sign in and it comes back from your account. Your ticks and notes are safe."}</p><div class="row">${user?"":`<button class="btn lime" id="np-in" data-act="signin">Sign in</button>`}<button class="btn" id="np-file" data-act="import">Open a backup</button><button class="btn" id="np-new" data-act="wiznew">Start a new plan</button></div></section>`;
function render(){
  document.documentElement.classList.toggle("new",!S.asked);
  const f = document.activeElement?.id;
  $("#main").className = "v-"+view; const none = noPlan(); document.documentElement.classList.toggle("noplan",none); $("#main").innerHTML = (none ? noPlanView : V[view])();
  $("#navlist").innerHTML = NAV.map(([k,e,n])=>`<li><a href="#${k}" id="nav-${k}" ${k===view?'aria-current="page"':k===TABOF[view]?'aria-current="true"':""}><span aria-hidden="true" class="${k==="me"&&S.asked&&upNew().length?"dot":""}">${ic(e)}</span><span>${n}</span></a></li>`).join("");
   if (!none && view==="road") drawRoad(); if (!none && view==="today") balanceToday(); if (!none && view==="settings") tryFonts(); if (!none && view==="card") showCards();
  drawNames();
  if ($("#sheet").open) drawSheet();
  setWheels();
  if (f && f!=="main") document.getElementById(f)?.focus({preventScroll:true});
}
function go(){ const h = location.hash.slice(1); if (h==="main") return; if (h!=="card") cardAt = null; if (h!=="orders") { OL = {}; delAsk = null; } const changed = view!==h; view = V[h]?h:"today"; askReset = false; if (view==="updates") { if (changed) upSeen(); } else upFresh = []; if ($("#sheet").open) $("#sheet").close(); printView(false); render(); if (changed) scrollTo(0,0); }
function drawSheet(){ const d = DAY[sheetDate]; $("#sheet").innerHTML = `<div class="bar2"><span>${niceLong(d.date)}</span><button class="x" data-act="close" id="s-x" aria-label="Close">✕</button></div>${hero(d,weekOf(d.date)<1?"Pre-plan":`${weekName(weekOf(d.date))}, ${d.mine?"My own workout":TYPES[d.type].name}${d.src!==d.date&&!d.mine?`, moved from ${WDL[wdi(d.src)]}`:""}`,"s",true)}`; }
function openDay(s){ sheetDate = s; drawSheet(); const e = $("#sheet"); if (!e.open) e.showModal(); e.scrollTop = 0; setWheels(); }

/* ===================== fireworks ===================== */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let toastT, raf;
function toast(m,ms=2800){ const t = $("#toast"); t.textContent = m; try { if (t.matches(":popover-open")) t.hidePopover(); t.showPopover(); } catch(e) {} clearTimeout(toastT); toastT = setTimeout(()=>{ try { t.hidePopover(); } catch(e) {} },ms); }
function confetti(n=130){
  if (calm.matches) return;
  const c = $("#confetti"), x = c.getContext("2d"), W = c.width = innerWidth, H = c.height = innerHeight;
  try { if (c.matches(":popover-open")) c.hidePopover(); c.showPopover(); } catch(e) { return; }
  const s = S.style, col = [s.m,s.a,s.e,s.t,s.g,mix(s.a,"#ffffff",.4)];
  const P = [...Array(n)].map((_,i)=>({x:i%2?0:W,y:H*.75,vx:(i%2?1:-1)*(3+Math.random()*(W>800?18:10)),vy:-(9+Math.random()*15),r:Math.random()*6,s:7+Math.random()*9,c:col[i%6],k:i%3}));
  let last = performance.now(), end = last+3600; cancelAnimationFrame(raf);
  (function tick(now){
    const dt = Math.min(3,Math.max(0,(now-last)/16.7)); last = now; x.clearRect(0,0,W,H);
    for (const p of P) { p.vy += .42*dt; p.vx *= Math.pow(.985,dt); p.x += p.vx*dt; p.y += p.vy*dt; p.r += .16*dt;
      x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle = p.c;
      if (p.k===0) x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); else if (p.k===1) { x.beginPath(); x.arc(0,0,p.s/2.6,0,7); x.fill(); } else { x.beginPath(); x.moveTo(0,-p.s/2); x.lineTo(p.s/2,p.s/2); x.lineTo(-p.s/2,p.s/2); x.fill(); }
      x.restore(); }
    if (now<end) raf = requestAnimationFrame(tick); else c.hidePopover();
  })(last);
}
function party(e,h,p,v){ $("#party").innerHTML = `<div class="huge" aria-hidden="true">${ic(e)}</div><h2 id="party-h">${h}</h2><p>${p}</p><button class="btn" data-act="partyoff" autofocus>Take a bow</button>${v?shareBtn(v,"party-share"):""}`; if (!$("#party").open) $("#party").showModal(); confetti(280); if (!calm.matches) setTimeout(()=>{ if ($("#party").open) confetti(220); },1300); }

function setStatus(date,v){ if (v==="done") stopRest();
  const d = DAY[date], w = weekOf(date), was = weekFull(w), on = log(date).status!==v, lit = cardLevel();
  setLog(date,{status:on?v:undefined}); render();
  if (!on || v!=="done") return;
  const who = S.name ? `, ${esc(S.name)}` : "";
  if (d.type==="race") party("medal",`${INFO.who}${who}!`,`${INFO.dist} km. ${plural(WEEKS,"week")}. One absolute legend. Go eat everything.${cardLevel()>lit?" Your runner's card just lit up too.":""}`);
  else if (cardLevel()>lit) cardUp(cardLevel(),date);
  else if (!was && weekFull(w)) party("party",`${weekName(w)} smashed${who}!`,`Every workout done, ${realKm(w)} km run. Your sofa has been informed and it's proud of you.`,date);
  else if (!isTraining(d)) toast("Rest day respected. Very professional.");
  else { confetti(d.type==="trial"?240:130); const c = CHEERS.filter(x => !INFO.own || !/April/.test(x)); toast(c[Math.floor(Math.random()*c.length)]); }
}
