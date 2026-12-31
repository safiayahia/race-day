/* ===================== gym =====================
   Tabs: the plan's own gym days (A, U, B, F), C = core workouts, M = my own workouts. */
const gymTabs = () => ["A","U","B","F"].filter(k => PLAN.some(d => d.gym && GYM[d.gym].tab===k)), allTabs = () => [...gymTabs(),"C","M"], tabName = k => ({A:"Lower A",U:"Upper",B:"Lower B",F:"Full body",C:"Core",M:"My own"})[k];
const gymDays = tab => PLAN.filter(d => d.gym && GYM[d.gym].tab===tab);
let gymOwn = null, lastTick = "";              // the own workout that's open, and the set that was just ticked
const histOpen = new Set();
function nextGym(){ const l = PLAN.filter(d => d.gym), t = today(); return l.find(d=>d.date>=t) || l[l.length-1]; }      // today's gym day, or the next one
function pickGym(tab){ const l = gymDays(tab), t = today(), mon = monday(t);
  return (l.find(d=>d.date===t) || l.find(d=>d.date>=mon && !isDone(d)) || l.filter(d=>d.date<=t).pop() || l[0]).date; }
/* The session on screen, from the plan or someone's own. log(x) reads one exercise's sets and weights, edit(x) makes them if needed. */
function session(){
  if (gymTab==="M") { const w = S.mine?.[gymOwn]; return w?.x ? {id:gymOwn,date:w.d,list:w.x,sets:e=>e.sets,log:x=>w.x[x],edit:x=>{ const e = w.x[x]; e.s ??= []; return e; }} : null; }
  const d = DAY[gymDate]; return d?.gym ? {id:"",date:d.date,list:dayList(d),sets:e=>exSets(e,d),log:x=>S.gym[d.date]?.[x]||{},edit:x=>{ const n = exPick(d,x), e = (S.gym[d.date] ??= {})[x] ??= {s:[],w:null}; if (n!==GYM[d.gym].list[x].n) e.n = n; else delete e.n; return e; }} : null;
}
/* Every weight logged for an exercise, oldest first, without the session that's open. */
function weightsOf(name,ses){
  const L = [];
  for (const d of PLAN) if (d.gym && (ses.id || d.date!==ses.date)) GYM[d.gym].list.forEach((b,i) => { const e = S.gym[d.date]?.[i]; if (e?.w!=null && (e.n||b.n)===name) L.push({d:d.date,w:e.w,p:e.p}); });
  for (const [id,w] of Object.entries(S.mine||{})) if (w?.x && id!==ses.id) for (const e of w.x) if (e.n===name && e.w!=null) L.push({d:w.d,w:e.w,p:e.p});
  return L.sort((a,b) => a.d<b.d ? -1 : a.d>b.d ? 1 : 0);
}
const topKg = e => { const a = e.p.map(r => r[0]).filter(v => v!=null); e.w = a.length ? Math.max(...a) : null; };
const kgText = e => { const a = (e.p||[]).map(r => r[0]).filter(v => v!=null); return (a.length && a.some(v => v!==a[0]) ? a.join(", ") : String(e.w))+" kg"; };
const isBest = (w,H) => w!=null && H.length>0 && w>Math.max(...H.map(h => h.w));
const allTicked = (ses,x) => { const s = ses.log(x).s||[]; return [...Array(ses.sets(ses.list[x]))].every((_,k) => s[k]); };
const sessionFull = ses => ses.list.every((e,x) => e.opt || allTicked(ses,x));
function setCount(ses){ let a = 0, b = 0; ses.list.forEach((e,x) => { if (e.opt) return; const n = ses.sets(e), s = ses.log(x).s||[]; b += n; for (let k=0; k<n; k++) if (s[k]) a++; }); return [a,b]; }
const setBar = ses => { const [a,b] = setCount(ses); return `<div class="gprog"><div class="bar" role="progressbar" aria-label="Sets done" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${a}"><i style="width:${b?a/b*100:0}%"></i></div><p><b>${a}</b> <span>of ${b} sets</span></p></div>`; };
const restPick = () => `<div class="restpick"><p class="flabel">Rest timer between sets</p><div class="seg4" role="group" aria-label="Rest timer between sets">${[[0,"Off"],[60,"1 min"],[90,"90 sec"],[120,"2 min"]].map(([v,n])=>`<button type="button" id="rt${v}" data-act="restset" data-v="${v}" aria-pressed="${restMode()===v}">${n}</button>`).join("")}${opt("rest")?`<button type="button" id="rtown" data-act="restset" data-v="-1" aria-pressed="${restMode()<0}">My own time</button>`:""}</div>${restMode()<0?`<div class="stepper ownrest"><button type="button" class="btn" id="rtm" data-act="restown" data-v="-15" aria-label="15 seconds less" ${ownRest()<=15?"disabled":""}>−</button><div><b class="big" id="rtv" dir="ltr">${mmss(ownRest())}</b><p>minutes of rest</p></div><button type="button" class="btn" id="rtp" data-act="restown" data-v="15" aria-label="15 seconds more" ${ownRest()>=600?"disabled":""}>+</button></div>`:""}</div>`;
function exCard(ses,e,x){
  const l = ses.log(x), n = ses.sets(e), H = e.kg===false ? [] : weightsOf(e.n,ses), last = H.filter(h => h.d<ses.date).pop(), each = !!l.p, tip = [e.tip,HOWTO[e.n]].filter(Boolean).join(". "), unit = /sec/.test(e.reps) ? "sec" : "reps";
  const set = k => `<button class="set ${lastTick===x+"-"+k?"hit":""}" id="s${x}-${k}" data-act="set" data-x="${x}" data-k="${k}" aria-pressed="${!!l.s?.[k]}" aria-label="${e.n}, set ${k+1}">${l.s?.[k]?"✓":k+1}</button>`;
  const cell = (k,j,name) => `<label><input type="number" inputmode="decimal" min="0" max="999" step="any" id="p${x}-${k}-${j}" data-f="p" data-x="${x}" data-k="${k}" data-j="${j}" value="${esc(l.p[k]?.[j])}" placeholder="${last?.p?.[k]?.[j]??(j?"":last?.w??"")}" aria-label="${e.n}, set ${k+1}, ${j?unit:"kg"}">${name}</label>`;
  return `<li class="card exc ${allTicked(ses,x)?"full":""}"><div><div class="nm"><h3>${e.n}</h3><span>${n} × ${e.reps}</span></div>${tip?`<p class="tip">${tip}</p>`:""}${ses.id||!opt("swap")?"":`<button type="button" class="linky swapx" id="sx${x}" data-act="exswap" data-x="${x}" aria-label="${e.n}, swap exercise">⇄ Swap exercise</button>`}</div>
    ${each ? `<div class="srows">${[...Array(n)].map((_,k)=>`<div class="srow">${set(k)}${cell(k,0,"kg")}${cell(k,1,unit)}</div>`).join("")}</div>`
      : `<div class="sets">${[...Array(n)].map((_,k)=>set(k)).join("")}<button type="button" class="allsets" id="sa${x}" data-act="setall" data-x="${x}" aria-label="${e.n}, all sets">${allTicked(ses,x)?"Clear":"All sets"}</button></div>`}
    ${e.kg===false ? "" : `${each ? "" : `<div class="wrow"><button type="button" class="btn" id="wm${x}" data-act="wstep" data-x="${x}" data-v="-2.5" aria-label="${e.n}, 2.5 kg less">−</button><label class="kg"><input type="number" inputmode="decimal" min="0" max="999" step="any" id="w${x}" data-f="w" data-x="${x}" value="${esc(l.w)}" placeholder="${last?.w??""}" aria-label="${e.n}, weight in kg">kg</label><button type="button" class="btn" id="wp${x}" data-act="wstep" data-x="${x}" data-v="2.5" aria-label="${e.n}, 2.5 kg more">+</button></div>`}
    <div class="wfoot"><span class="pb" id="pb${x}" ${isBest(l.w,H)?"":"hidden"}>New best!</span>${last?`<button type="button" class="linky" id="wl${x}" data-act="wlast" data-x="${x}">Last time: ${kgText(last)}</button>`:""}</div>
    <div class="seg2" role="group" aria-label="${e.n}, weight">${[["all","Same weight for all sets"],["each","A weight for each set"]].map(([v,t])=>`<button type="button" id="wo${x}${v}" data-act="wmode" data-x="${x}" data-v="${v}" aria-pressed="${each===(v==="each")}">${t}</button>`).join("")}</div>
    ${H.length>1?`<details class="hist" data-hist="${e.n}" ${histOpen.has(e.n)?"open":""}><summary>My weights so far</summary><ul class="ex">${H.slice(-6).reverse().map(h=>`<li><span>${nice(h.d)}</span><b>${kgText(h)}</b></li>`).join("")}</ul></details>`:""}`}</li>`;
}
V.gym = () => {
  const tabs = allTabs(); if (!tabs.includes(gymTab)) { const n = nextGym(); if (n) { gymTab = GYM[n.gym].tab; gymDate = n.date; } else gymTab = "C"; }
  const head = `<div class="head"><h1>Gym</h1><p class="lede">Warm up for 5 to 10 min: bike, leg swings, glute bridges.</p></div>
  <div class="tabs ${tabs.length>4?"many":""}" role="group" aria-label="Session type">${tabs.map(k=>`<button id="g${k}" data-act="gymtab" data-v="${k}" aria-pressed="${k===gymTab}">${tabName(k)}</button>`).join("")}</div>`;
  if (gymTab==="C") return head+coreView(); if (gymTab==="M") return head+(session()?ownView():ownList());
  const l = gymDays(gymTab); if (!l.some(d=>d.date===gymDate)) gymDate = pickGym(gymTab);
  const d = DAY[gymDate], i = l.indexOf(d), g = GYM[d.gym], isLower = g.tab==="B", ses = session();
  return `${head}
  <div class="stack ${g.cls}">
    <div class="card stack"><div class="stepper">
      <button class="btn" id="gprev" data-act="gymstep" data-v="-1" aria-label="Previous session" ${i?"":"disabled"}>←</button>
      <div><h2>${nice(d.date)}</h2><p style="color:var(--soft);font-size:14px;font-weight:600">${weekName(weekOf(d.date))}, session ${i+1} of ${l.length}${isDone(d)?" ✓":""}</p></div>
      <button class="btn" id="gnext" data-act="gymstep" data-v="1" aria-label="Next session" ${i<l.length-1?"":"disabled"}>→</button></div>
      <p class="msg">${MODES[d.mode].note} Stop each set with ${isLower?3:2} clean reps left.</p>${setBar(ses)}${restPick()}</div>
    <ul class="grid2">${ses.list.map((e,x)=>exCard(ses,e,x)).join("")}</ul>
    <button class="done" id="g-done" data-act="status" data-v="done" data-d="${d.date}" aria-pressed="${isDone(d)}">${isDone(d)?"Done ✓<small>Tap to undo</small>":"Session done!"}</button>${shareBtn(d.date,"g-share")}
    ${extrasPanel(d.date,"g")}<button class="btn" id="g-extra" data-act="ownnew" data-d="${d.date}" data-k="gym" data-as="ex">I did something extra</button>
    <section class="card"><h2>House rules</h2><ul class="stack" style="gap:8px;margin-top:12px">
      <li>Add 2.5 to 5% load only when every set is done with 2 reps in reserve.</li>
      <li>"2 reps in reserve" means you stop when you could still do 2 clean reps.</li>
      ${INFO.own?"<li>If your legs are very sore, go lighter. The runs come first.</li><li>Lighter weeks and the taper are there on purpose. Don't add extra sets.</li>":INFO.rules.map(r=>`<li>${r}</li>`).join("\n      ")}</ul></section>
  </div>`;
};
const coreView = () => `<p class="msg" style="margin-bottom:18px">Twice a week is plenty. Do it after an easy run or on a gym day.</p><div class="grid2">${CORE.map((c,i)=>`<section class="card set-card" aria-labelledby="co${i}-h"><h2 id="co${i}-h">${c.n}</h2><p><b>About ${c.min} min.</b> ${c.about}</p>
    <ul class="ex">${c.list.map(e=>`<li><span>${e.n}</span><b>${e.sets} × ${e.reps}</b></li>`).join("")}</ul>
    <details class="hist"><summary>How do I do these?</summary><ul class="how2">${c.list.map(e=>`<li><b>${e.n}</b><span>${HOWTO[e.n]}</span></li>`).join("")}</ul></details>
    <div class="row"><button class="btn lime" id="core${i}" data-act="corego" data-v="${i}">Do it today</button><button class="btn" id="cored${i}" data-act="corelater" data-v="${i}">Pick another day</button></div></section>`).join("")}</div>
  ${gymTabs().length?"":`<section class="card set-card" style="margin-top:18px"><h2>No gym in your plan</h2><p>You chose only running. If you change your mind, you can add gym days in Settings.</p><div class="row"><button class="btn" id="g-add" data-act="wizedit">Change my answers</button></div></section>`}`;
const cloneList = L => L.map(e => ({n:e.n,sets:e.sets,reps:e.reps,...(e.kg===false?{kg:false}:{}),s:[],w:null}));

/* ===================== my own workouts: lists and buttons ===================== */
const mineAll = () => Object.entries(S.mine||{}).filter(([,w]) => w).sort(([a,x],[b,y]) => x.d<y.d || (x.d===y.d && a<b) ? 1 : -1);
const takesDay = id => { const w = S.mine?.[id]; return !!w && !noPlan() && DAY[w.d]?.mine===id; };      // stands in for the planned day
const mineDone = id => takesDay(id) ? isDone(DAY[S.mine[id].d]) : !!S.mine[id].done;
const extrasOn = date => mineAll().filter(([id,w]) => w.d===date && !takesDay(id)).reverse();
const extraRuns = ok => sum(mineAll().filter(([id,w]) => w.k==="run" && w.done && ok(w.d) && !takesDay(id)),([,w]) => w.km);
const mineName = w => w.n || (w.k==="run" ? `My run ${r1(w.km)} km` : OWNK[w.k][2]);
const mineInfo = (id,w) => w.k==="run" ? [w.n?`${r1(w.km)} km`:"",w.t?hms(w.t):"",w.e?`Felt ${EFFORTS[w.e-1][1].toLowerCase()}`:""] : w.x ? [plural(w.x.length,"exercise")] : [w.m?`${w.m} min`:""];
const mineRow = ([id,w],p,date) => { const done = mineDone(id), n = mineName(w); return `<li class="xrow t-${OWNK[w.k][0]} ${done?"is-done":""}"><button type="button" class="xgo" id="${p}-xo${id}" data-act="ownopen" data-v="${id}"><i aria-hidden="true">${ic(OWNK[w.k][1])}</i><span><b>${n}</b><small>${[date?nice(w.d):"",...mineInfo(id,w)].filter(Boolean).map(t=>`<span>${t}</span>`).join(" · ")}</small></span></button>
  <button type="button" class="set" id="${p}-xd${id}" data-act="owndone" data-v="${id}" aria-pressed="${done}" aria-label="${n}, done">✓</button></li>`; };
const extrasPanel = (date,p) => { const L = extrasOn(date), last = L.filter(([id]) => shareOf(id)).pop(); return L.length ? `<section aria-label="Also on this day"><p class="flabel">Also on this day</p><ul class="xrows">${L.map(r=>mineRow(r,p)).join("")}</ul>${last?shareBtn(last[0],p+"-sharex","Share my extra workout"):""}</section>` : ""; };
const canReplace = (date,id) => { const d = DAY[date]; return !!d && !noPlan() && date!==RACE && (!d.mine || d.mine===id) && !(isDone(d) && isTraining(d) && !d.mine); };
function ownPanel(d,id,p){                     // on every day: change or add your own workout
  const w = d.mine && S.mine[d.mine], late = d.date<=today(), rest = !isTraining(d);
  return `${w?.x?`<div><ul class="ex">${w.x.map(e=>`<li><span>${e.n}</span><b>${e.sets} × ${e.reps}</b></li>`).join("")}</ul><button class="btn lime" style="width:100%;margin-top:14px" id="${id("ownopen")}" data-act="ownopen" data-v="${d.mine}">Open the checklist</button></div>`:""}
    ${w?`<div class="two"><button class="btn" id="${id("ownedit")}" data-act="ownedit" data-v="${d.mine}">Change my workout</button><button class="btn" id="${id("ownback")}" data-act="ownback" data-v="${d.mine}">${isTraining(d.plan0)?"Bring back the plan":"Remove it"}</button></div>`:""}
    ${extrasPanel(d.date,p)}<button class="btn ${rest?"pink":""}" id="${id("ownnew")}" data-act="ownnew" data-d="${d.date}" data-as="${rest?"in":"ex"}">${rest?(late?"I trained anyway, log it":"Add my own workout"):late?"I did something extra":"Add something extra"}</button>`;
}
function ownList(){
  const L = mineAll();
  return `<div class="stack"><section class="card set-card"><h2>My own workouts</h2><p>Did something that isn't in your plan? Write it down here, or make a workout for later.</p><button class="btn lime" id="own-new" data-act="ownnew">Make my own workout</button></section>
  ${L.length?`<ul class="xrows card">${L.map(r=>mineRow(r,"l",true)).join("")}</ul>`:""}</div>`;
}
function ownView(){
  const id = gymOwn, w = S.mine[id], ses = session(), done = mineDone(id);
  return `<div class="stack t-${OWNK[w.k][0]}"><div class="card stack"><button type="button" class="linky" id="own-all" data-act="gymtab" data-v="M">All my workouts</button><div><h2>${mineName(w)}</h2><p style="color:var(--soft);font-size:14px;font-weight:600">${nice(w.d)}</p></div>${setBar(ses)}${restPick()}</div>
    <ul class="grid2">${w.x.map((e,x)=>exCard(ses,e,x)).join("")}</ul>
    <button class="done" id="own-done" data-act="owndone" data-v="${id}" aria-pressed="${done}">${done?"Done ✓<small>Tap to undo</small>":"Session done!"}</button>${shareBtn(id,"own-share")}
    <div class="two"><button class="btn" id="own-edit" data-act="ownedit" data-v="${id}">Change my workout</button><button class="btn" id="own-again" data-act="ownagain" data-v="${id}">Do it again today</button></div></div>`;
}
function openMine(id){                         // the checklist for gym and core, the form for everything else
  if (!S.mine?.[id]?.x) return openOwn({id}); gymTab = "M"; gymOwn = id; if ($("#sheet").open) $("#sheet").close(); if (view==="gym") { render(); scrollTo(0,0); } else location.hash = "gym";
}
const newId = () => "m"+Date.now().toString(36)+Math.random().toString(36).slice(2,6).padEnd(4,"0");
function putMine(id,w){ S.mine = {...S.mine,[id]:w}; swapIn(); save(); buildPrint(); }
function freshDay(date){ const o = {}; if (log(date).notes) o.notes = log(date).notes; S.days[date] = o; if (S.runs?.[date]) S.runs = {...S.runs,[date]:0}; delete RF[date]; }      // the tick and run belonged to the other workout
function startList(name,k,list){               // today, on top of the plan, or in place of a rest day
  const t = today(), old = extrasOn(t).concat(DAY[t]?.mine?[[DAY[t].mine,S.mine[DAY[t].mine]]]:[]).find(([id,w]) => w.n===name && !mineDone(id)); if (old) return openMine(old[0]);
  const id = newId(), instead = canReplace(t) && !DAY[t].mine && !isTraining(DAY[t]); if (instead) freshDay(t); putMine(id,{d:t,k,n:name,...(instead?{in:1}:{}),x:cloneList(list)}); openMine(id); toast("It's on today. Off you go!");
}
function ownDone(id){
  const w = S.mine?.[id]; if (!w) return; if (takesDay(id)) return setStatus(w.d,"done");
  const lit = cardLevel(), on = !w.done, n = {...w}; if (on) n.done = 1; else delete n.done; putMine(id,n); render(); if (on) cheer(lit,id);
}
function cheer(lit,id){ stopRest(); if (cardLevel()>lit) return cardUp(cardLevel(),id); confetti(); toast("Logged! Extra credit for you."); }
function dropMine(id){ const w = S.mine?.[id]; if (!w) return; const back = takesDay(id) && isTraining(DAY[w.d].plan0); if (takesDay(id)) freshDay(w.d); if (gymOwn===id) gymOwn = null; putMine(id,0); render(); toast(back?"Your planned workout is back.":"Your workout is deleted."); }

/* ===================== my own workouts: the form ===================== */
let O = null;
const SPORTS = ["Walk","Bike","Swim","Yoga","Pilates","Padel","Football"];
const LIB = {core:Object.keys(HOWTO),gym:[...new Set(["A","U","B","dA","dU"].flatMap(k => GYM[k].list.map(e => e.n)))]};
/* ---- swap one exercise for another ---- */
let EX = null;
function openSwap(x){ const d = DAY[gymDate], i = +x, base = GYM[d.gym].list[i], now = exPick(d,i), log = S.gym[d.date]?.[i]; EX = {d:d.date,i};
  const row = (n,k) => { const e = exNamed(base,n); return `<button type="button" id="xo${k}" data-act="expick" data-v="${k}" aria-pressed="${n===now}"><b>${n}</b><small>${exSets(base,d)} × ${e.reps}</small></button>`; };
  EX.names = [base.n,...altsOf(d.gym,i)]; if (!EX.names.includes(now)) EX.names.push(now);
  $("#exbox").innerHTML = `<div class="ztop"><h2 id="ex-h" tabindex="-1">Swap exercise</h2><button type="button" class="x" id="ex-x" data-act="exclose" aria-label="Close">✕</button></div><p>Same muscles, different exercise. Your choice stays for the next weeks too.</p>${hasSets(log)?`<p class="msg">You've already logged sets here today. If you swap, they start again.</p>`:""}<div class="picks one">${EX.names.map(row).join("")}</div>`;
  $("#exbox").showModal(); $("#exbox").scrollTop = 0; $("#ex-h").focus(); }
function pickSwap(k){ const n = EX.names[k], d = DAY[EX.d], x = EX.i; $("#exbox").close(); if (n===exPick(d,x)) return; (S.gym[d.date] ??= {})[x] = {s:[],w:null,n}; save(); render(); $("#sx"+x)?.focus({preventScroll:true}); toast("Swapped. You can swap back any time."); }
const libItem = n => { for (const l of [...CORE,...Object.values(GYM)]) { const e = l.list.find(e => e.n===n); if (e) return {n,sets:e.sets,reps:e.reps,...(e.kg===false?{kg:false}:{})}; } return {n,sets:3,reps:"10"}; };
function openOwn(o={}){                        // {id} changes one, otherwise {d: date, k: kind, in: instead of the plan, n, x}
  const w = o.id && S.mine?.[o.id];
  if (w) { const r = takesDay(o.id) && runOf(w.d), km = r ? r.d : w.km, t = (r ? r.s : w.t)||0; O = {id:o.id,d:w.d,k:w.k,n:w.n,km:km??"",h:Math.floor(t/3600)||"",m:t?Math.floor(t/60)%60:"",s:t?t%60:"",min:w.m||"",e:(r?r.e:w.e)||0,x:(w.x||[]).map(e=>({...e})),in:!!w.in}; }
  else { const d = o.d||today(), day = DAY[d]; O = {id:null,d,k:o.k||(day?.gym?"gym":"run"),n:o.n||"",km:"",h:"",m:"",s:"",min:"",e:0,x:o.x||[],in:o.in ?? (!!day && !isTraining(day)),fixed:!!o.d}; }
  O.q = ""; O.err = ""; O.ask = false; drawOwn(true); if (!$("#ownbox").open) $("#ownbox").showModal();
}
const ownAs = () => { if (O.id || !canReplace(O.d)) return ""; const d = DAY[O.d]; if (!isTraining(d)) return "";
  return `<div class="picks">${[[1,`Instead of ${d.title}`],[0,`As well as ${d.title}`]].map(([v,n])=>`<button type="button" id="ow-in${v}" data-act="own" data-k="in" data-v="${v}" aria-pressed="${!!O.in===!!v}">${n}</button>`).join("")}</div>`; };
const ownGo = () => { const b = (id,k,n,c="") => `<button type="button" class="btn ${c}" id="${id}" data-act="own" data-k="${k}">${n}</button>`, t = today();
  return O.id ? b("ow-save","save","Save","lime")+(O.ask ? `<p class="msg">Delete this workout and what you logged in it?</p><div class="two">${b("ow-keep","keep","Keep it")}${b("ow-drop","drop","Yes, delete it","pink")}</div>` : b("ow-del","del","Delete this workout"))
    : O.d>t ? b("ow-plan","save","Save it for that day","lime") : b("ow-did","did","I did this","lime")+(O.d===t ? b("ow-plan","save","Save it for later today") : ""); };
const inAr = v => LANG==="ar" && arabic ? arabic.say(String(v)) : v;       // text inside a box isn't translated by itself
function drawOwn(moved){
  const f = document.activeElement?.id, box = (k,l,max,unit="") => `<label class="zin"><span>${l}</span><input type="number" inputmode="decimal" step="any" id="ow-${k}" data-oi="${k}" min="0" max="${max}" value="${esc(O[k])}">${unit?`<b>${unit}</b>`:""}</label>`, chips = (L,k) => `<div class="ochips">${L.map((n,i)=>`<button type="button" id="ow-${k}${i}" data-act="own" data-k="${k}" data-v="${n}">+ <span>${n}</span></button>`).join("")}</div>`;
  const lists = O.k==="gym" || O.k==="core", has = new Set(O.x.map(e => e.n));
  $("#ownbox").innerHTML = `<div class="ztop"><h2 id="ow-h" tabindex="-1">${O.id?"Change my workout":"My own workout"}</h2><button type="button" class="x" id="ow-x" data-act="ownclose" aria-label="Close">✕</button></div>
    ${O.id||O.fixed?`<p class="flabel">${niceLong(O.d)}</p>`:`<div><label class="f" for="ow-d">Which day?</label><input type="date" id="ow-d" data-oi="d" value="${O.d}"></div>`}
    ${O.id?"":`<div class="picks" role="group" aria-label="What kind of workout?">${[["run","Run"],["gym","Gym"],["core","Core"],["other","Something else"]].map(([v,n])=>`<button type="button" id="ow-k-${v}" data-act="own" data-k="k" data-v="${v}" aria-pressed="${O.k===v}">${n}</button>`).join("")}</div>`}
    <div id="ow-as">${ownAs()}</div>
    ${O.k==="run"?`${box("km","Distance",300,"km")}<div><p class="flabel">How long did it take? You can leave this empty.</p><div class="ztime">${box("h","Hours",23)}${box("m","Min",999)}${box("s","Sec",59)}</div></div>
      <div><p class="flabel">How did it feel?</p><div class="seg3" role="group" aria-label="How did it feel?">${EFFORTS.map(([i,n],x)=>`<button type="button" id="ow-e${x+1}" data-act="own" data-k="e" data-v="${x+1}" aria-pressed="${O.e===x+1}"><span class="fi" aria-hidden="true">${ic(i)}</span>${n}</button>`).join("")}</div></div>`:""}
    ${lists?`${O.k==="core"&&!O.x.length?`<div><p class="flabel">Start with a ready workout</p>${chips(CORE.map(c=>c.n),"ready")}</div>`:""}
      ${O.x.length?`<ul class="oexs">${O.x.map((e,i)=>`<li><b>${e.n}</b><button type="button" class="x" id="ow-rm${i}" data-act="own" data-k="rm" data-v="${i}" aria-label="Remove ${e.n}">✕</button><div><label>Sets<input type="number" inputmode="numeric" min="1" max="6" id="ow-sets${i}" data-oi="sets" data-i="${i}" value="${esc(e.sets)}"></label><label>Reps<input type="text" maxlength="20" id="ow-reps${i}" data-oi="reps" data-i="${i}" value="${esc(inAr(e.reps))}"></label>${e.kg===false||e.p?"":`<label>kg<input type="number" inputmode="decimal" min="0" max="999" step="any" id="ow-w${i}" data-oi="w" data-i="${i}" value="${esc(e.w)}"></label>`}</div></li>`).join("")}</ul>`:""}
      <div><label class="f" for="ow-q">Add an exercise</label><div class="oadd"><input type="text" id="ow-q" data-oi="q" maxlength="60" autocomplete="off" value="${esc(O.q)}"><button type="button" class="btn" id="ow-add" data-act="own" data-k="add">Add</button></div>${chips(LIB[O.k].filter(n=>!has.has(n)),"lib")}</div>`:""}
    ${O.k==="other"?`<div><label class="f" for="ow-n">What did you do?</label><input type="text" id="ow-n" data-oi="n" maxlength="40" autocomplete="off" value="${esc(inAr(O.n))}">${chips(SPORTS,"sport")}</div>${box("min","How long?",1440,"min")}`
      :`<div><label class="f" for="ow-n">Name it, if you like</label><input type="text" id="ow-n" data-oi="n" maxlength="40" autocomplete="off" value="${esc(inAr(O.n))}"></div>`}
    <p class="zerr" id="ow-err" role="alert">${O.err}</p><div class="stack" style="gap:12px" id="ow-go">${ownGo()}</div>`;
  if (moved) { $("#ownbox").scrollTop = 0; $("#ownbox").open && $("#ow-h").focus(); } else if (f) document.getElementById(f)?.focus({preventScroll:true});
}
function addEx(name){ const n = mineText(name,60); O.q = ""; if (n && O.x.length<14 && !O.x.some(e => e.n===n)) O.x.push({...libItem(n),s:[],w:null}); }
function ownClick(k,v){
  O.err = "";
  if (k==="k") O.k = v; else if (k==="in") O.in = v==="1"; else if (k==="e") O.e = O.e===+v ? 0 : +v; else if (k==="rm") O.x.splice(+v,1); else if (k==="lib") addEx(v); else if (k==="add") { addEx(O.q); drawOwn(); return $("#ow-q").focus(); }
  else if (k==="ready") { const c = CORE.find(c => c.n===v); O.x = cloneList(c.list); O.n = O.n || c.n; } else if (k==="sport") O.n = v;
  else if (k==="del") O.ask = true; else if (k==="keep") O.ask = false; else if (k==="drop") { const id = O.id; $("#ownbox").close(); return dropMine(id); }
  else if (k==="save" || k==="did") return saveOwn(k==="did");
  drawOwn();
}
function ownInput(t){
  const {oi,i} = t.dataset, v = t.value; if (oi==="d") { O.d = v; if (dayKey(v)) { O.in = !!DAY[v] && !isTraining(DAY[v]); $("#ow-as").innerHTML = ownAs(); $("#ow-go").innerHTML = ownGo(); } return; }
  if (i==null) O[oi] = v; else O.x[+i][oi] = v;
}
function saveOwn(did){
  const o = O, no = t => { o.err = t; drawOwn(); $("#ow-err").scrollIntoView({block:"center"}); }; if (o.q.trim()) addEx(o.q);
  if (!dayKey(o.d) || addDays(o.d,0)!==o.d) return no("Pick a day.");
  const old = o.id && S.mine[o.id], w = {d:o.d,k:o.k,n:mineText(o.n,40)}, id = o.id||newId(), instead = old ? takesDay(id) : !!o.in && canReplace(o.d);
  if (o.k==="run") { const km = zNum(o.km), t = Math.round(fNum(o.h)*3600+fNum(o.m)*60+fNum(o.s)); if (!okKm(km)) return no("Add how many km you ran."); if (t && !okPace(t/km)) return no(`That's ${mmss(t/km)} per km, which doesn't look right. Check the distance and the time.`); w.km = Math.round(km*100)/100; if (t) w.t = t; if (o.e) w.e = o.e; }
  else if (o.k==="other") { if (!w.n) return no("Write what you did, like bike or yoga."); const m = num(String(o.min).replace(",","."),1440); if (m) w.m = m; }
  else { if (!o.x.length) return no("Add at least one exercise."); w.x = o.x.map(e => { const sets = clamp(Math.round(+e.sets)||3,1,6); return {n:e.n,sets,reps:mineText(e.reps,20)||"10",...(e.kg===false?{kg:false}:{}),s:did?Array(sets).fill(1):(e.s||[]).slice(0,sets),w:num(e.w,999),...(e.p!==undefined?{p:e.p}:{})}; }); }
  if (old ? old.in : instead) w.in = 1; if (old?.done) w.done = 1;
  const lit = cardLevel(), ticked = old && instead && isDone(DAY[o.d]); if (instead && !old) freshDay(o.d);
  if (instead && o.k==="run" && (did || ticked)) { S.days[o.d] = {...log(o.d),km:w.km}; S.runs = {...S.runs,[o.d]:{d:w.km,...(w.t?{s:w.t}:{}),...(w.e?{e:w.e}:{})}}; delete RF[o.d]; }
  if (did && !instead) w.done = 1;
  putMine(id,w); $("#ownbox").close(); if (gymTab==="M" && view==="gym" && w.x && !did) gymOwn = id;
  if (did && instead) return setStatus(o.d,"done"); render(); did ? cheer(lit) : toast(old?"Saved.":"Added. It's in your calendar.");
}

/* ===================== the rest timer between sets ===================== */
let RT = null, rtTick;
const RESTKEY = KEY+"-rest", ownRest = () => { const v = readLS(RESTKEY+"-own"); return Number.isInteger(v) && v>=15 && v<=600 ? v : 150; }, restMode = () => { const v = readLS(RESTKEY); return [0,60,90,120].includes(v) || (v===-1 && opt("rest")) ? v : 90; }, restSecs = () => restMode()<0 ? ownRest() : restMode();
const setOwnRest = v => { try { localStorage.setItem(RESTKEY+"-own",v); } catch(e) {} };
function startRest(){
  const s = restSecs(); if (!s) return; try { tmAudio ??= new (window.AudioContext||window.webkitAudioContext)(); tmAudio.resume(); } catch(e) {}
  RT = {end:Date.now()+s*1000,all:s,go:false}; $("#restbar").innerHTML = `<i></i><span id="rt-t">Rest</span><b id="rt-n" dir="ltr"></b><button type="button" id="rt-more" data-act="restmore">+30 sec</button><button type="button" id="rt-stop" data-act="reststop">Skip</button>`; $("#restbar").hidden = false; clearInterval(rtTick); rtTick = setInterval(restStep,250); restStep();
}
function restStep(){
  if (!RT) return; const left = Math.ceil((RT.end-Date.now())/1000); $("#rt-n").textContent = left>0 ? mmss(left) : ""; $("#restbar i").style.width = clamp(left/RT.all*100,0,100)+"%";
  if (left>0) return; if (!RT.go) { RT.go = true; $("#rt-t").textContent = "Next set!"; $("#restbar").classList.add("go"); tmBeep("run"); } else if (left<-5) stopRest();
}
function stopRest(){ RT = null; clearInterval(rtTick); $("#restbar").hidden = true; $("#restbar").classList.remove("go"); }

function badges(){
  const runs = PLAN.filter(d=>d.km&&isDone(d)), tot = sum(PLAN,kmDone)+extraRuns(()=>true), gyms = PLAN.filter(d=>d.gym&&isDone(d)).length+mineAll().filter(([id,w])=>w.k==="gym"&&mineDone(id)).length, any = PLAN.some(d=>isTraining(d)&&isDone(d)), hit = doneSrc;
  const full = [...Array(WEEKS)].filter((_,i)=>weekFull(i+1)).length;
  if (INFO.own) { const I = INFO, nice5 = x => Math.max(5,Math.round(x/5)*5), all = sum(PLAN,d=>d.km), a = nice5(all*.33), b = nice5(all*.75), done = PLAN.filter(d=>isTraining(d)&&isDone(d)).length, tr = PLAN.filter(isTraining).length;
    return [["shoe","First step","Finish any workout",any],["party","Full week","Finish every workout in a week",full>=1],["run","Regular","Finish 10 runs",runs.length>=10],...(I.halfway?[["long",`${r1(I.halfKm)} km club`,"Finish your first big long run",hit(I.halfway)]]:[]),...(I.trial?[["trial","Time trialist","Finish the 5K time trial",hit(I.trial)]]:[]),
      ...(I.ram?[["moon","Moonlight runner","Finish a run in Ramadan",runs.some(d=>moon(d.date)==="ramadan")]]:[]),...(I.p.days.length>I.p.runs?[["up","Iron friend","Finish 10 gym sessions",gyms>=10]]:[]),["star",`${a} km total`,"Add up your runs",tot>=a],["tempo","Four-week fire","Finish 4 full weeks",full>=4],
      ["race","Halfway there","Finish half of all your workouts",done>=tr/2],...(I.peak?[["peak","Peak bagger",`Finish the ${r1(I.peakKm)} km run`,hit(I.peak)]]:[]),["rocket",`${b} km total`,"Nearly the whole plan",tot>=b],["medal",I.who,"Cross the finish line",hit(RACE)]]; }
  const rule = r => r==="any" ? any : r==="run10" ? runs.some(d=>d.type!=="race"&&kmDone(d)>=10) : r==="ram" ? runs.some(d=>moon(d.date)==="ramadan") : r==="gym10" ? gyms>=10 : /^weeks/.test(r) ? full>=+r.slice(5) : /^km/.test(r) ? tot>=+r.slice(2) : r.split("+").every(hit);
  return INFO.badges.map(([e,h,p,r]) => [e,h,p,rule(r)]);
}
V.stats = () => {
  const tot = r1(sum(PLAN,kmDone)+extraRuns(()=>true)), n = PLAN.filter(d=>isTraining(d)&&isDone(d)).length, all = PLAN.filter(isTraining).length, B = badges(), got = B.filter(b=>b[3]).length;
  const W = [...Array(WEEKS)].map((_,i)=>({w:i+1,p:planKm(i+1),r:realKm(i+1)})), max = Math.max(...W.map(x=>Math.max(x.p,x.r))), cw = weekOf(today());
  return `${BACKME}<div class="head"><h1>Stats</h1><p class="lede">${tot?"Look at all this evidence that you're a runner.":"Tick off your first workout and this page comes alive."}</p></div>
  <div class="stack"><div class="tiles">
    <div class="tile lead"><b>${tot}</b>km run</div><div class="tile"><b>${n}</b>of ${all} workouts done</div>
    <div class="tile"><b>${streak()}</b>in a row right now</div><div class="tile"><b>${got}</b>of ${B.length} badges</div></div>
  <section class="card"><h2>Km per week</h2><div class="key"><span><i style="background:var(--easy)"></i>Planned</span><span><i style="background:var(--btn)"></i>Run</span></div>
    <div class="chart ${WEEKS>14?"dense":""}" role="list" style="grid-template-columns:repeat(${WEEKS},minmax(0,1fr))">${W.map(x=>`<div class="col ${x.w===cw?"now":""}" role="listitem" aria-label="${weekName(x.w)}: ${Math.round(x.p)} km planned, ${x.r} km run" title="${weekName(x.w)}: ${Math.round(x.p)} km planned, ${x.r} km run"><span>${WEEKS<=14||x.w%3===1?Math.round(x.p):""}</span><span class="plot"><i class="pl" style="height:${x.p/max*100}%"></i><i class="ac" style="height:${x.r/max*100}%"></i></span><span>${x.w===WEEKS?ic("race"):WEEKS<=14||x.w%3===1?x.w:""}</span></div>`).join("")}</div>
    <p style="font-size:13px;color:var(--soft);margin-top:6px">Week number below, planned km on top.</p></section>
  <section><h2>Badges</h2><ul class="badges">${B.map(([e,h,p,g])=>`<li class="badge ${g?"got":""}"><div class="e" aria-hidden="true">${ic(e)}</div><h3>${h}</h3>${p}<span class="sr">${g?", earned":", not earned yet"}</span></li>`).join("")}</ul></section></div>`;
};

let mixOpen = false;
const sample = (set,k) => { const [w,h,b] = ICONS[set][k]; return `<svg class="ic" viewBox="0 0 ${w} ${h}" aria-hidden="true">${svgIds(b,"z"+ICON_SETS.indexOf(set)+k+"-")}</svg>`; };
function stylePanel(){
  const s = S.style, colour = (k,n) => `<label class="own"><input type="color" id="own-${k}" data-f="hue" data-k="${k}" value="${s[k]}">${n}</label>`;
  return `<section class="card set-card style-card" aria-labelledby="style-h"><h2 id="style-h">Your style</h2>
    <div><h3>Colours</h3><div class="picks">${PALETTES.map((p,i)=>`<button id="pal${i}" data-act="palette" data-v="${i}" aria-pressed="${s.p===p[0]}">${p[0]}<span class="sw" aria-hidden="true">${p.slice(1).map(c=>`<i style="background:${c}"></i>`).join("")}</span></button>`).join("")}</div>
      <details class="mixer" id="mixer" ${mixOpen?"open":""}><summary id="mix-s">Mix my own colours</summary>
      ${Object.entries(MIXES).map(([k,[n,l]])=>`<div class="mx" role="group" aria-label="${n}"><p class="flabel">${n}</p><div class="inks">${l.map((c,i)=>`<button id="hue-${k}${i}" data-act="hue" data-k="${k}" data-v="${c}" style="--d:${c}" aria-pressed="${s[k]===c}" aria-label="${n} ${c}"></button>`).join("")}${colour(k,"Any colour")}</div></div>`).join("")}
      <div class="mx"><p class="flabel">Workout colours</p><div class="row">${colour("e","Easy runs")}${colour("t","Tempo")}${colour("g","Gym")}</div></div></details></div>
    <div><h3>Fonts</h3><div class="picks">${FONTS.map((f,i)=>`<button id="font${i}" data-act="font" data-v="${i}" aria-pressed="${s.f===f[0]}"><span class="fd" style="font-family:'Try ${f[0]}','${f[0]}',var(--body);font-weight:${f[0]==="Baloo 2"?800:400};font-size:${f[2]/5}px">Long run</span>${f[0]===f[1]?f[0]:f[0]+" + "+f[1]}</button>`).join("")}</div></div>
    <div><h3>Icons</h3><div class="picks">${ICON_SETS.map((n,i)=>`<button id="icons${i}" data-act="icons" data-v="${i}" aria-pressed="${s.i===n}">${n}<span class="smp">${["run","tempo","gym","rest"].map(k=>sample(n,k)).join("")}</span></button>`).join("")}</div></div>
    <div class="row"><button class="btn" id="st-rnd" data-act="surprise">Surprise me</button><button class="btn" id="st-def" data-act="styledefault">Back to the original style</button></div>
    <p class="credits">Icons: Phosphor, <a href="https://www.figma.com/community/file/1166831539721848736">Solar by 480 Design</a> (CC BY 4.0), Material Symbols, Tabler, <a href="https://game-icons.net">Game-icons.net</a> (CC BY 3.0), Fluent Emoji, Noto Emoji, <a href="https://openmoji.org">OpenMoji</a> (CC BY-SA 4.0).</p></section>`;
}
function tryFonts(){                         // tiny previews of every heading font, only fetched when Settings opens
  if (loaded.try) return; loaded.try = 1;
  getText("https://fonts.googleapis.com/css2?"+FONTS.map(f=>"family="+f[0].replace(/ /g,"+")+(f[0]==="Baloo 2"?":wght@800":"")).join("&")+"&text=Long%20ru&display=swap")
    .then(c=>{ const e = document.createElement("style"); e.textContent = c.replace(/font-family: '/g,"font-family: 'Try "); document.head.append(e); }).catch(()=>{ loaded.try = 0; });
}
function setStyle(patch,redraw=true){ const old = S.style.i; S.style = {...S.style,...patch}; save(); applyStyle(S.style); if (S.style.i!==old) useIcons(S.style.i); if (redraw) render(); }
function setHue(k,v){                        // new main colours also blend new workout colours, unless you've set those yourself
  const s = {...S.style,p:"",[k]:v}; if ("etg".includes(k)) s.own = true;
  else if (!s.own) Object.assign(s,{e:mix(s.m,"#ffffff",.5),t:mix(s.a,"#ffffff",.3),g:mix(s.m,s.a,.3)});
  return s;
}
V.settings = () => `${BACKME}<div class="head"><h1>Settings</h1><p class="lede">Make it yours. <span id="set-where">${demo?"This is Sam's plan, so nothing here is saved. The colours you pick come along when you make your own.":WHERE()}</span></p></div><div class="grid2">
  <section class="card set-card langcard"><h2>Language</h2>${langButton("set-lang")}</section>
  ${accountPanel()}
  ${demo?"":planPanel()}
  ${remPanel()}
  ${stylePanel()}
  <section class="card set-card" ${demo?"hidden":""}><h2>Name</h2><label for="set-name" class="sr">Your name</label><input type="text" id="set-name" data-f="name" maxlength="24" autocomplete="given-name" value="${esc(S.name)}" placeholder="Your name"><p>Shown on your race bib, your runner's card and in greetings.</p></section>
  ${!RAMADAN?"":`<section class="card set-card"><h2>Moon sighting</h2><fieldset><legend class="sr">Shift Ramadan and Eid labels</legend><div class="seg">${[[-1,"1 day earlier"],[0,"As expected"],[1,"1 day later"]].map(([v,n])=>`<label><input type="radio" name="shift" id="shift${v}" data-f="shift" value="${v}" ${S.shift===v?"checked":""}>${n}</label>`).join("")}</div></fieldset>
    <p>Ramadan from ${nice(ramStart())}, Eid on ${nice(eidDate())}. This moves the labels only, your workouts stay put.</p></section>`}
  <section class="card set-card" id="bk-set"><h2>Backup</h2><p>${user?"Your account keeps your plan safe. You can still save a copy to keep yourself.":"Progress is saved only in this browser. Save a backup to keep it safe, or to move it to another device."}</p><div class="row"><button class="btn" id="exp" data-act="export">Save a backup</button><button class="btn" id="imp" data-act="import">Open a backup</button></div></section>
  <section class="card set-card" id="rs-set"><h2>Reset</h2>${askReset?`<p><b>This deletes every tick, note and weight${user?", on all your devices":" on this device"}.</b> Save a backup first if you're unsure.</p><div class="row"><button class="btn lime" id="rno" data-act="resetno">Keep my progress</button><button class="btn pink" id="ryes" data-act="resetyes">Delete everything</button></div>`
    :`<p>Clears your ticks, runs, notes, weights and own workouts. Your plan, name, style and runner's card stay.</p><div class="row"><button class="btn" id="rask" data-act="resetask">Reset progress</button></div>`}</section></div>`;
