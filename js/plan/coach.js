/* ===================== race prediction =====================
   Every timed run is turned into "what could this person race 5 km in today?" using how hard it felt. Recent runs count more, a time trial counts most.
   Speed sessions are left out, because warm-ups and rests blur their average pace. */
function paceRatio(p5,e,km){
  const k = clamp((p5-240)/150,0,1), at = (a,b) => a+(b-a)*k, far = km>=12 ? .03 : 0;
  return e===3 ? 1.04*Math.pow(Math.max(km,3)/5,.07) : e===2 ? at(1.21,1.17)+far : at(1.33,1.25)+far;
}
function toP5(r,test){
  const pace = r.s/r.d; if (test) return pace/Math.pow(r.d/5,.06);
  let p5 = pace/1.25; for (let i=0; i<6; i++) p5 = pace/paceRatio(p5,r.e||1,r.d); return p5;
}
function fitness(upto=today()){
  const base = INFO.own && INFO.p.rt ? pacesFor(INFO.p).p5 : null; let L = [];
  for (const d of PLAN) { const r = runOf(d.date), age = daysBetween(d.date,upto); if (!r?.s || !isDone(d) || age<0 || age>42 || r.d<2 || d.type==="tempo" || d.type==="intervals") continue;
    const test = d.type==="trial"||d.type==="race", p5 = toP5(r,test); let w = test ? 6 : r.e===3 ? 2 : r.e===2 ? 1 : r.e ? .8 : .4;
    if (!test && (r.e||1)===1 && base && p5>base) w *= .25;            // slow easy runs are good training, not lost fitness
    L.push({p5,w:w*Math.pow(.5,age/14),test,e:r.e}); }
  if (!L.length || (!base && L.length<3 && !L.some(x=>x.test))) return {n:L.length,base,p5:base};
  if (L.length>3) { const m = L.map(x=>x.p5).sort((a,b)=>a-b)[L.length>>1], keep = L.filter(x => x.test || Math.abs(x.p5/m-1)<.15); if (keep.length) L = keep; }
  const wb = base ? 3*Math.pow(.5,Math.max(0,daysBetween(PLAN_START,upto))/56) : 0, W = sum(L,x=>x.w)+wb;
  return {n:L.length,base,p5:(sum(L,x=>x.p5*x.w)+(base||0)*wb)/W,push:L.filter(x=>x.test||x.e>1).length};
}
function finishRange(p5,upto=today()){         // same distance formula as the plan's own paces
  const t = upto, km = sum(PLAN.filter(d => d.date<=t && d.date>addDays(t,-28)),kmDone)/4, cur = Math.max(INFO.own?INFO.p.cur:0,km), D = INFO.dist;
  const ex = (cur>=40 ? 1.06 : cur>=20 ? 1.08 : 1.1)+(D>30?.02:0), at = e => 5*p5*Math.pow(D/5,e); let lo = at(ex), hi = at(ex+.03);
  if (hi/lo<1.03) { lo *= .985; hi = lo*1.035; } return [lo,hi];
}
const rTime = s => hms(s>=3600 ? Math.round(s/60)*60 : r5(s)).replace(/^(\d+:\d\d):00$/,"$1 h"), rangeText = r => `${rTime(r[0])} to ${rTime(r[1])}`;
const raceName = () => INFO.own ? (INFO.g.name==="Get fitter" ? `${INFO.dist}K` : INFO.g.name.toLowerCase()) : INFO.dist===21.1 ? "half marathon" : INFO.dist===42.2 ? "marathon" : `${INFO.dist} km`;
function predictionCard(){
  if (today()>RACE) return "";
  const f = fitness(); if (!f.p5) return `<section class="card" aria-labelledby="pr-h"><h2 id="pr-h">Predicted finish</h2><p style="margin-top:8px">${f.n?`${plural(3-f.n,"more timed run")} and I can predict your ${raceName()} time.`:`Log 3 runs with a time or pace, and I'll predict your ${raceName()} time.`} Speed sessions don't count here.</p></section>`;
  const now = finishRange(f.p5), was = f.base && f.n ? finishRange(f.base) : null, gap = was ? was[0]-now[0] : 0, g = INFO.own && INFO.p.target;
  return `<section class="card" aria-labelledby="pr-h"><h2 id="pr-h">Predicted finish</h2><p class="big" style="margin:10px 0 6px;font-size:26px">${rangeText(now)}</p>
    <p>${f.n ? `For your ${raceName()}, from ${plural(f.n,"recent run")}.` : `For your ${raceName()}, from the race time in your answers. Log your runs and it updates.`}${was && Math.abs(gap)>=20 ? ` That's about ${gap>=90||gap<=-90?plural(Math.round(Math.abs(gap)/60),"minute"):Math.round(Math.abs(gap)/5)*5+" seconds"} ${gap>0?"faster":"slower"} than when you started.`:""}${g?` Your goal is ${hms(g)}.`:""}</p>
    <p style="font-size:13px;color:var(--soft);margin-top:6px">An estimate, assuming you finish your long runs. <a href="#help">How it works</a></p></section>`;
}

/* ===================== plan suggestions =====================
   Nothing changes until the person says yes. Missed runs are never added back. */
const isQ = d => ["tempo","intervals","trial"].includes(d.type), orig = d => d.was || d;
const growLong = L => L+(L<4?.5:L<10?1:L<18?1.5:2);
/* Days since the last run before "at", with the planned runs missed in between. */
function gapBefore(at){
  const L = PLAN.filter(d => d.date<at && d.date>=PLAN_START && d.km && (!d.optional || isDone(d)) && d.type!=="race").reverse(), miss = [];
  for (const d of L) { if (isDone(d)) break; miss.push(d); }
  const last = L[miss.length]?.date || addDays(PLAN_START,-1), first = miss[miss.length-1]?.date;
  return {miss:miss.length,sick:miss.filter(d=>log(d.date).status==="sick").length,first,last,off:daysBetween(last,at)-1,open:miss.filter(d=>!log(d.date).status)};
}
function build(t0,fn){                         // collects the days that would really change
  const adj = {}, list = [];
  for (const d of PLAN) { if (d.date<t0 || d.date>=RACE || d.mine || log(d.date).status) continue; const o = orig(d), a = fn(o,daysBetween(t0,d.date),d); if (!a) continue;
    const n = changedDay(o,a,TYPES.easy.pace); if (n===o || (n.km===d.km && n.type===d.type && n.mode===d.mode)) continue; adj[d.src] = a; list.push([d.date,d,n]); }
  return {adj,list};
}
const cutRun = (o,f,easy) => { const e = easy && isQ(o); return {k:Math.max(Math.min(2,o.km),half(o.km*f)),...(e?{e:1}:{})}; };
function missedPlan(t0,tier){
  const recent = Math.max(INFO.own?INFO.p.longest:PLAN.find(d=>d.type==="long")?.km||0,...PLAN.filter(d=>d.date>=addDays(t0,-42)&&d.date<t0).map(kmDone)), days = tier===1?4:tier===2?7:14, seven = tier===2?.7:.5; let cap = Math.max(recent,3), wk = -1;
  return build(t0,(o,i,d) => { const inTaper = d.date>=TAPER;
    if (o.gym) return tier>1 && i<days ? {g:1} : null; if (!o.km) return null;
    if (i<days) { const f = inTaper || tier===1 ? 1 : i<7 ? seven : .75, a = cutRun(o,f,true); if (o.type==="long" && tier>1) a.k = Math.min(a.k,half(cap)); return tier===1 && !a.e ? null : a; }
    if (tier>1 && o.type==="long" && !inTaper) { const w = Math.floor(i/7); if (w!==wk) { cap = growLong(cap); wk = w; } const k = Math.min(o.km,half(cap)); if (k>=o.km) cap = 999; return k<o.km ? {k} : {k:o.km}; }
    return null; });
}
function suggestion(){
  const t = today(), c = coach(); if (noPlan() || t<PLAN_START || t>=RACE || log(t).status==="sick") return null;
  const t0 = log(t).status ? addDays(t,1) : t, left = daysBetween(t,RACE);
  // 1. days off: today, or just before a run in the last few days
  const back = PLAN.filter(d=>d.km&&isDone(d)&&d.date<=t&&d.date>addDays(t,-4)).map(d=>d.date), rank = g => g.miss<(g.sick?1:2) ? 0 : g.off>=28 ? 4 : g.off>=13 ? 3 : g.off>=7 ? 2 : g.off>=4||g.sick ? 1 : 0;
  const G = [t,...back].map(gapBefore).map(g => ({...g,tier:rank(g)})).sort((a,b)=>b.tier-a.tier)[0];
  if (G.tier) { const key = `m${G.first}-${G.tier}`, seenBetter = c.no?.startsWith(`m${G.first}-`) && +c.no.split("-").pop()>=G.tier;
    if (!seenBetter) { const b = missedPlan(t0,Math.min(3,G.tier)), why = G.sick ? "You've been sick" : `${plural(G.miss,"run")} ${G.miss===1?"isn't":"aren't"} ticked`, open = G.open.length ? G.open[G.open.length-1].date : null;
      const say = ["","I'd keep your distances and make the hard sessions easy for a few days.","I'd do about 70% of your distances for a week, with no hard sessions, then let the long runs grow back step by step.","I'd start at about half for a week, then three quarters, with no hard sessions, and let the long runs grow back step by step.","After this long, starting a new plan from where you are now is safer than jumping back in. Your old plan is kept, so you can switch back."][G.tier];
      if (b.list.length || G.tier===4) return {key,open,restart:G.tier===4,h:"Let's ease back in",text:`${why}, and about ${plural(G.off,"day")} without running. ${say}${G.tier<4?" Don't try to make up the missed runs.":""}${left<21?" With race day this close, being rested matters more than extra km.":""}`,...b}; } }
  // 2. easy days that feel hard
  const R = PLAN.filter(d => d.km && !d.mine && isDone(d) && d.date<=t && d.date>(c.seen||"") && d.date>addDays(t,-21) && runOf(d.date)?.e), E = R.filter(d=>!isQ(d)&&d.type!=="race").slice(-3), last = R[R.length-1]?.date;
  if (E.length>=2 && E.filter(d=>runOf(d.date).e===3).length>=2) { const b = build(t0,(o,i,d) => i>=7 ? null : o.gym ? {g:1} : o.km ? cutRun(o,d.date>=TAPER?1:.8,true) : null);
    if (b.list.length) return {seen:last,h:"Your easy runs feel hard",text:`${E.filter(d=>runOf(d.date).e===3).length} of your last ${E.length} easy or long runs felt hard. That usually means you need a lighter week. I'd cut your distances by about a fifth for 7 days and skip the hard sessions.`,...b}; }
  // 3. paces that no longer fit
  if (INFO.own && left>7) { const f = fitness(), cur = INFO.pc?.p5, far = (a,b) => Math.abs(a/b-1)>=.03;
    if (f.p5 && f.n>=(cur?4:3) && f.p5*5>=600 && f.p5*5<=5400 && (!cur || far(f.p5,cur)) && (!cur || f.p5<cur || f.push>=2) && (!c.pno || far(f.p5,c.pno))) {
      const n = pacesFor({...INFO.p,rt:{d:5,s:f.p5*5}}), q = INFO.pc, row = (l,k) => [l,q?span(...q[k]):"By feel",span(...n[k])+" /km"], rows = [row("Easy runs","easy"),row("Long runs","long"),...(PLAN.some(d=>d.type==="tempo")?[row("Tempo","tempo")]:[])];
      return {fit:{s:Math.round(f.p5*5),from:t0},pno:f.p5,rows,h:!q?"I know your paces now":f.p5<cur?"You're getting faster":"Let's slow your paces a little",text:!q?`You've logged ${f.n} timed runs, so I can give you your own paces instead of running by feel.`:f.p5<cur?"Your runs show you're fitter than the paces in your plan. I'd update them. Distances stay the same.":"Your runs feel harder than these paces should. Slower paces keep easy days easy, and that's what makes you fitter. Distances stay the same."}; } }
  // 4. everything feels too easy: a little more easy running, never a longer long run
  const Q = R.filter(isQ).slice(-2), easyQ = Q.length===2 && Q.every(d=>runOf(d.date).e===1), allEasy = R.length>=8 && R.slice(-8).every(d=>runOf(d.date).e===1);
  if ((easyQ||allEasy) && left>28 && !gapBefore(t).miss && (!c.more || daysBetween(c.more,t)>=28)) {
    const b = build(t0,(o,i,d) => { const w = weekOf(d.date); return i<14 && o.type==="easy" && !moon(d.date) && d.date<TAPER && w>1 && planKm(w)>=planKm(w-1)*.95 ? {k:Math.max(o.km+.5,half(o.km*1.1))} : null; });
    if (b.list.length) return {seen:last,more:t,h:"Ready for a bit more?",text:`${easyQ?"Your last two speed sessions felt easy":"Your last 8 runs all felt easy"}. If you'd like, I can make your easy runs a little longer for two weeks. Long runs stay as they are, because those need to grow slowly.`,...b}; }
  return null;
}
function suggestCard(){
  const s = suggestion(); if (!s) return "";
  return `<section class="card set-card coach" aria-labelledby="co-h"><h2 id="co-h">${s.h}</h2><p>${s.text}</p><div class="row">${s.restart?`<button class="btn lime" id="co-new" data-act="wiznew">Start a new plan</button>`:`<button class="btn lime" id="co-see" data-act="cosee">See the changes</button>`}${s.open?`<button class="btn" id="co-open" data-act="day" data-d="${s.open}">I did run, let me log it</button>`:""}<button class="btn" id="co-no" data-act="cono">Keep my plan</button></div></section>`;
}
function openCoach(){
  const s = suggestion(); if (!s) return;
  const name = d => d.km ? `${esc(TYPES[d.type].name)} ${r1(d.km)} km` : esc(d.title), rows = s.rows ? s.rows.map(([l,a,b])=>`<li><span>${l}<br><small>${a}</small></span><b>${b}</b></li>`) : s.list.map(([date,a,b])=>`<li><span>${nice(date)}<br><small>${name(a)}</small></span><b>${b.km&&b.type===a.type?r1(b.km)+" km":name(b)}</b></li>`);
  $("#coach").innerHTML = `<div class="ztop"><h2 id="coach-h" tabindex="-1">${s.h}</h2><button class="x" id="co-x" data-act="coclose" aria-label="Close">✕</button></div><p>${s.rows?"Your paces now, and the new ones:":"What's in your plan now, and what it would become:"}</p><ul class="ex">${rows.join("")}</ul>
    <button class="btn lime" id="co-yes" data-act="coyes">Yes, change my plan</button><button class="btn" id="co-no2" data-act="cono">Keep my plan as it is</button><p style="font-size:13px;color:var(--soft)">You can undo this in Settings.</p>`;
  if (!$("#coach").open) $("#coach").showModal(); $("#coach").scrollTop = 0; $("#coach-h").focus();
}
function reloadPlan(){ loadPlan(S.profile,S.plan,S.coach); swapIn(); save(); buildPrint(); render(); }
function answerCoach(yes){
  const s = suggestion(), c = {...coach()}; $("#coach").close(); if (!s) return;
  if (s.key) c.no = s.key; if (s.seen) c.seen = s.seen; if (s.more) c.more = s.more; if (s.pno) c.pno = s.pno;
  if (yes) { if (s.adj) c.adj = {...c.adj,...s.adj}; if (s.fit) c.fit = s.fit; }
  S.coach = c; reloadPlan(); toast(yes ? "Done, your plan is updated." : "Okay, your plan stays as it is.");
}
const changedDays = () => PLAN.filter(d => d.was && d.date>=today()).length;
function undoCoach(){ const c = {...coach()}, t = today(); c.adj = Object.fromEntries(Object.entries(c.adj).filter(([k]) => k<t)); delete c.fit; S.coach = c; reloadPlan(); toast("Your original plan is back, from today on."); }
