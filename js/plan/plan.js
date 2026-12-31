/* ===================== plan maths ===================== */
const ramStart = () => addDays(RAMADAN,S.shift), eidDate = () => addDays(EID,S.shift);
const moon = s => !RAMADAN ? "" : s===eidDate() ? "eid" : s>=ramStart() && s<eidDate() ? "ramadan" : "";
function phase(s){
  if (s<PLAN_START) return ["pre","PRE-PLAN"];
  if (INFO.own || !RAMADAN) return s>RACE ? ["end","FINISHED"] : s>=TAPER ? ["taper","TAPER"] : moon(s)==="ramadan" ? ["ramadan","RAMADAN"] : s<INFO.mid ? ["rebuild","BASE"] : ["final","BUILD UP"];
  if (s<ramStart()) return ["rebuild","REBUILD"];
  if (s<eidDate()) return ["ramadan","RAMADAN"]; if (s<TAPER) return ["final","FINAL PUSH"];
  return s<=RACE ? ["taper","TAPER"] : ["end","FINISHED"];
}
const eidRest = d => moon(d.date)==="eid" && d.type==="rest";
const titleOf = d => eidRest(d) ? "Eid Mubarak!" : d.title;
const detailsOf = d => eidRest(d) ? "It's Eid! Rest and celebrate, or take an easy 20 to 30 min walk." : d.details + (moon(d.date)==="eid" ? " It's Eid, so feel free to skip this one and celebrate." : "");
const iconOf = d => eidRest(d) ? "moon" : d.icon||TYPES[d.type].icon;
function shortOf(d){
  if (eidRest(d)) return "Eid"; if (d.short) return d.short;
  return {easy:`${d.km} km`,long:`Long ${d.km}&nbsp;km`,rest:"Rest",upper:"Upper",lowerA:"Lower A",lowerB:"Lower B",tempo:"Tempo",full:"Full body"}[d.type] || TYPES[d.type].name;
}
const isDone = d => log(d.date).status==="done";
const doneSrc = s => { const d = bySrc(s); return isDone(d) && (!d.mine || d.plan0.type==="long" && kmDone(d)>=d.plan0.km); };      // your own workout only counts as the planned one if you ran at least as far
const kmDone = d => isDone(d) && d.km ? (log(d.date).km ?? d.km) : 0;
const sum = (a,f) => a.reduce((t,x) => t+f(x),0);
const planKm = w => sum(weekDays(w),d=>d.km), realKm = w => r1(sum(weekDays(w),kmDone)+extraRuns(s => weekOf(s)===w));
// a week is full when every non-optional workout is done (rest, optional and Eid sessions don't count against you)
const needed = d => isTraining(d) && !d.optional && moon(d.date)!=="eid";
const weekFull = w => w>=1 && weekDays(w).filter(needed).every(isDone);
function streak(){
  let n = 0; const t = today();
  for (const d of PLAN.filter(d => d.date<=t).reverse()) {
    const st = log(d.date).status;
    if (st==="done" && isTraining(d)) n++;
    else if (!needed(d) || st==="sick" || (d.date===t && !st)) continue;
    else break;
  }
  return n;
}
function displayDay(){ const t = today(); if (DAY[t]) return {d:DAY[t],now:true}; return {d:PLAN.find(d=>d.date>t)||null,now:false}; }

/* ===================== shared pieces ===================== */
const moonBadge = s => { const m = moon(s); return m ? `<span class="sticker moon r">${ic("moon")} ${m==="eid"?"Eid":"Ramadan"}</span>` : ""; };
const phaseBadge = s => { const [k,n] = phase(s); return `<span class="sticker p-${k}">${n}</span>`; };

function hero(d,kick,p,withLog){
  const flashy = d.type==="race"||d.type==="trial";
  const chips = [d.km ? `${d.type==="tempo"||d.type==="intervals"||d.type==="trial"?"About ":""}${d.kmText||r1(d.km)} km` : "", d.mine ? "" : TYPES[d.type].pace, d.min ? `${d.min} min` : "", d.gym ? "45–60 min".replace("45–60",d.gym==="C"?"30":"45–60") : ""].filter(Boolean);
  return `<article class="hero t-${d.type} ${flashy?"flashy":""}">
    <div class="top on-color"><p class="kick">${kick}</p><h2>${esc(titleOf(d))}</h2><div class="ico" aria-hidden="true">${ic(iconOf(d))}</div>
      <p class="det">${esc(detailsOf(d))}</p>
      <div class="chips">${chips.map(c=>`<span class="chip">${c}</span>`).join("")}</div>
      ${moon(d.date)?`<div style="margin-top:14px">${moonBadge(d.date)}</div>`:""}
    </div>${withLog?logPanel(d,p):""}</article>`;
}
function logPanel(d,p){
  const l = log(d.date), rest = !isTraining(d), done = l.status==="done", id = k => `${p}-${k}`;
  return `<div class="log">
    ${!done&&rwOf(d)?`<button class="btn pink" id="${id("timer")}" data-act="timer" data-d="${d.date}">${ic("trial")} ${tmSaved(d.date)?"Continue run/walk timer":"Start run/walk timer"}</button>`:""}
    <button class="done" id="${id("done")}" data-act="status" data-v="done" data-d="${d.date}" aria-pressed="${done}">${done?(rest?"Rested ✓":"Done ✓")+"<small>Tap to undo</small>":rest?"I rested":"Done!"}</button>
    ${!done&&d.km&&!d.mine&&d.date<=today()&&!["race","trial"].includes(d.type)?`<button class="btn" id="${id("other")}" data-act="ranother" data-d="${d.date}" data-p="${p}">I ran a different distance</button>`:""}
    ${done&&d.km?runPanel(d,id):shareBtn(d.date,id("share"))}
    ${rest||(done&&d.km)?"":`<div class="two">
      <button class="btn" id="${id("skip")}" data-act="status" data-v="skip" data-d="${d.date}" aria-pressed="${l.status==="skip"}">Skip it</button>
      <button class="btn" id="${id("sick")}" data-act="status" data-v="sick" data-d="${d.date}" aria-pressed="${l.status==="sick"}">I'm sick</button></div>`}
    ${l.status==="skip"?`<p class="msg">No drama. One missed session changes nothing. See you at the next one!</p>`:""}
    ${l.status==="sick"?`<p class="msg">Rest up. Your streak is frozen, not broken. Come back when you feel normal, and don't try to make up missed sessions.</p>`:""}
    ${swapPanel(d,id)}
    ${ownPanel(d,id,p)}
    ${d.gym?gymPreview(d,id):""}
    ${d.type==="race"?raceLists():""}
    ${!d.km||(l.feel&&!runOf(d.date))?`<fieldset><legend class="flabel">How did it feel?</legend><div class="feel">${FEELS.map(([e,n],i)=>
      `<label><input type="radio" name="${p}-feel" id="${id("feel"+(i+1))}" data-f="feel" data-d="${d.date}" value="${i+1}" ${l.feel===i+1?"checked":""}><span aria-hidden="true">${ic(e)}</span>${n}</label>`).join("")}</div></fieldset>`:""}
    <div><label class="f" for="${id("notes")}">Notes</label><textarea id="${id("notes")}" data-f="notes" data-d="${d.date}" maxlength="4000" placeholder="Weather, legs, playlist, gossip…">${esc(l.notes)}</textarea></div>
  </div>`;
}
function swapPanel(d,id){
  if (d.date===RACE) return "";
  const w = weekOf(d.date), others = weekDays(w).filter(o => o.date!==d.date && o.date!==RACE && !log(o.date).status && o.src!==d.src), moved = weekDays(w).some(o => o.src!==o.date);
  const free = !log(d.date).status;
  return `<details class="swap" id="${id("swapbox")}"><summary class="btn" id="${id("swap")}">⇄ Swap or change this day</summary>
    ${isTraining(d)&&!d.mine&&canReplace(d.date)?`<button class="btn lime" style="width:100%;margin-bottom:14px" id="${id("ownin")}" data-act="ownnew" data-d="${d.date}" data-k="${d.gym?"gym":"run"}" data-as="in">Make my own workout instead</button><p class="flabel">Or swap with another day</p>`:""}
    ${free ? `<div class="swaps">${others.map(o=>`<button class="t-${o.type}" data-act="swap" data-d="${d.date}" data-to="${o.date}"><b>${WD[wdi(o.date)]}</b><span>${esc(titleOf(o))}</span></button>`).join("")||`<p class="msg">Every other day this week is already ticked.</p>`}</div>`
      : `<p class="msg">This day is already ticked. Undo that first, then swap.</p>`}
    ${moved&&weekDays(w).filter(o=>o.src!==o.date).every(o=>!log(o.date).status)?`<button class="btn" style="width:100%;margin-top:12px" data-act="unswap" data-d="${d.date}">Put this week back to the original</button>`:""}</details>`;
}
// Friendly heads-up when a swap puts two hard days together
function swapTip(w){
  const hard = d => d && (["long","tempo","intervals","trial","race"].includes(d.type) || (d.type==="lowerA" && d.mode!=="taper")), key = d => d && ["long","trial"].includes(d.type);
  for (const d of weekDays(w)) { const n = DAY[addDays(d.date,1)], p = DAY[addDays(d.date,-1)];
    if (hard(d)&&hard(n)) return `Heads-up: ${WDL[wdi(d.date)]} and ${WDL[wdi(n.date)]} are now two hard days in a row. Take the second one gently.`;
    if (hard(d)&&hard(p)) return `Heads-up: ${WDL[wdi(p.date)]} and ${WDL[wdi(d.date)]} are now two hard days in a row. Take the second one gently.`;
    if (key(n)&&d.type==="lowerB"&&weekOf(n.date)===w) return `Keep ${WDL[wdi(d.date)]}'s Lower B very light, the big run is the day after.`; }
  return "";
}
function applySwap(map,w,msg){
  const g = {}; for (const d of PLAN) if (S.gym[d.date]) g[d.src] = S.gym[d.date];      // ticked sets travel with their workout
  S.swap = Object.fromEntries(Object.entries(map).filter(([a,b]) => a!==b)); swapIn();
  S.gym = {}; for (const d of PLAN) if (g[d.src]) S.gym[d.date] = g[d.src];
  save(); buildPrint(); render(); const tip = swapTip(w); toast(msg+(tip?" "+tip:""),tip?6500:2800);
}
const exSets = (e,d) => MODES[d.mode].sets(e.sets);
function gymPreview(d,id){
  return `<div><p class="msg" style="margin-bottom:12px">${MODES[d.mode].note}</p><ul class="ex">${dayList(d).map(e=>`<li><span>${e.n}</span><b>${exSets(e,d)} × ${e.reps}</b></li>`).join("")}</ul>
  <button class="btn" style="width:100%;margin-top:14px" id="${id("gym")}" data-act="opengym" data-d="${d.date}">Open the gym checklist</button></div>`;
}
const raceListData = () => INFO.own ? [...RACE_LISTS,["Pacing plan",pacingList(INFO.p,INFO.g,INFO.pc)]] : [...RACE_LISTS,["Pacing plan",INFO.pacing]];
const raceLists = () => raceListData().map(([h,l])=>`<div><h3 style="margin-bottom:8px">${h}</h3><ul class="ex">${l.map(x=>`<li>${x}</li>`).join("")}</ul></div>`).join("");
const legend = () => typesUsed().map(([k,t])=>`<span class="t-${k}"><i>${ic(t.icon)}</i>${t.name}</span>`).join("")+(RAMADAN?`<span class="t-long"><i>${ic("moon")}</i>Ramadan or Eid</span>`:"");

const wipedMine = () => Object.fromEntries(Object.keys(S.mine||{}).map(k => [k,0]));
const wipedRuns = () => Object.fromEntries(Object.keys(S.runs||{}).map(k => [k,0]));
const runOf = date => S.runs?.[date] || null;
const coach = () => S.coach || {adj:{}};
