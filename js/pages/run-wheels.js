/* ===================== the scrolling wheels in the run form =====================
   Distance, time and pace are linked: change two and the third is worked out. The numbers live in the same place as the typed ones (RF),
   so saving and every check stay the same. */
const WH = {km:[["kw",301,"Km"],["kf",100,"Part of a km"]],time:[["h",48,"Hours"],["m",60,"Min"],["s",60,"Sec"]],pace:[["pm",26,"Min per km"],["ps",60,"Sec"]]}, ROW = 44;      // wheel, how many numbers, name
let runTyping = false;                         // true when someone would rather type
const cents = f => { const v = Math.round(zNum(f.km)*100); return v>0 ? v : 0; }, secs = (f,g) => g==="time" ? fNum(f.h)*3600+fNum(f.m)*60+fNum(f.s) : fNum(f.pm)*60+fNum(f.ps);
const wheelAt = (f,k,n) => Math.min(n-1,k==="kw" ? Math.floor(cents(f)/100) : k==="kf" ? cents(f)%100 : Math.round(fNum(f[k])));
function putTime(f,s){ s = Math.round(s); [f.h,f.m,f.s] = s>0 ? [Math.floor(s/3600)||"",Math.floor(s/60)%60,pad(s%60)] : ["","",""]; }
function putPace(f,s){ s = Math.round(s); [f.pm,f.ps] = s>0 ? [Math.floor(s/60),pad(s%60)] : ["",""]; }
/* f.set remembers which ones the person chose. The distance starts as the planned one, so it's only worked out when they chose both the time and the pace but no distance. */
function linkRun(f,g){
  const T = secs(f,"time"), P = secs(f,"pace"), km = cents(f)/100; f.set = {...f.set,[g]:g==="km" || (g==="time" ? T : P)>0}; f.auto = "";
  if (f.set.time && f.set.pace && !f.set.km) { f.by = "time"; f.km = Math.round(T/P*100)/100; f.auto = "km"; return; }
  if (g!=="km") f.by = g; if (f.by==="time" && !T && f.set.pace) f.by = "pace"; else if (f.by==="pace" && !P && f.set.time) f.by = "time";
  if (f.by==="time") { putPace(f,km?T/km:0); f.auto = T&&km ? "pace" : ""; } else { putTime(f,P*km); f.auto = P&&km ? "time" : ""; }
}
function turnWheel(f,g,k,v){
  if (g==="km") { const c = cents(f); f.km = (k==="kw" ? v*100+c%100 : Math.floor(c/100)*100+v)/100; }
  else { f[k] = v; if (!secs(f,g)) for (const [q] of WH[g]) f[q] = ""; else if (k==="s" || k==="ps") f[k] = pad(v); }
  linkRun(f,g);
}
const tileText = (f,g) => { if (g==="km") return String(cents(f)/100); const s = formTime(f).s, km = cents(f)/100, t = g==="time" ? s : f.by==="pace" ? secs(f,"pace") : km ? s/km : 0; return t>0 ? (g==="time"?hms:mmss)(t) : "–"; };
function wheelsHtml(d,f,id){
  const a = `data-d="${d.date}"`, at = f.at || "km";
  const drum = ([k,n,l]) => { const v = wheelAt(f,k,n), two = k!=="kw" && k!=="h" && k!=="pm"; return `<div class="drum"><span aria-hidden="true">${l}</span><div class="wheel" id="${id("w"+k)}" role="spinbutton" tabindex="0" aria-label="${l}" aria-valuemin="0" aria-valuemax="${n-1}" aria-valuenow="${v}" translate="no" data-wh="${k}" ${a}>${Array.from({length:n},(_,i) => `<i${i===v?' class="on"':""}>${two?pad(i):i}</i>`).join("")}</div></div>`; };
  return `<div class="rtiles" role="group" aria-label="Distance, time and pace">${[["km","Distance","km"],["time","Time",""],["pace","Pace","/km"]].map(([g,n,u]) => `<button type="button" id="${id("rt"+g)}" data-act="runtile" data-v="${g}" ${a} aria-pressed="${g===at}" class="${f.auto===g?"auto":""}"><span>${n}</span><b translate="no">${tileText(f,g)}</b><small>${u||"&nbsp;"}</small></button>`).join("")}</div>
    <div class="drums d-${at}">${WH[at].map(drum).join(`<b class="dsep" aria-hidden="true">${at==="km"?".":":"}</b>`)}</div>`;
}
function setWheels(){ for (const w of document.querySelectorAll(".wheel")) if (w.clientHeight) { w.scrollTop = w.getAttribute("aria-valuenow")*ROW; w.ready = true; } }      // after every redraw
function wheelMoved(w,v){                      // the page isn't redrawn here, so the finger keeps its wheel
  const d = DAY[w.dataset.d], f = formOf(d), box = w.closest(".runform"); w.children[w.getAttribute("aria-valuenow")].className = ""; w.children[v].className = "on"; w.setAttribute("aria-valuenow",v);
  turnWheel(f,f.at||"km",w.dataset.wh,v);
  for (const b of box.querySelectorAll(".rtiles button")) { b.className = f.auto===b.dataset.v ? "auto" : ""; b.querySelector("b").textContent = tileText(f,b.dataset.v); }
  box.querySelector(".rhint").textContent = formHint(f);
}
function turnTo(w,v){ v = Math.max(0,Math.min(w.children.length-1,v)); if (v!==+w.getAttribute("aria-valuenow")) wheelMoved(w,v); w.scrollTop = v*ROW; }
document.addEventListener("scroll",e => { const w = e.target; if (!w.ready || !w.clientHeight) return; const v = Math.max(0,Math.min(w.children.length-1,Math.round(w.scrollTop/ROW))); if (v!==+w.getAttribute("aria-valuenow")) wheelMoved(w,v); },{capture:true,passive:true});
document.addEventListener("click",e => { const i = e.target.closest(".wheel i"); if (i) turnTo(i.parentNode,[...i.parentNode.children].indexOf(i)); });
let wheelTyped = "", wheelTypedAt = 0;
document.addEventListener("keydown",e => {
  const w = e.target.closest?.(".wheel"); if (!w || e.ctrlKey || e.metaKey || e.altKey) return; const v = +w.getAttribute("aria-valuenow"), n = w.children.length-1;
  let to = {ArrowUp:v+1,ArrowDown:v-1,PageUp:v+10,PageDown:v-10,Home:0,End:n}[e.key];
  if (/^\d$/.test(e.key)) { wheelTyped = Date.now()-wheelTypedAt<1200 ? wheelTyped+e.key : e.key; if (+wheelTyped>n) wheelTyped = e.key; wheelTypedAt = Date.now(); to = +wheelTyped; }
  if (to==null) return; e.preventDefault(); turnTo(w,to);
});
function runType(date){ const f = formOf(DAY[date]); runTyping = !runTyping; if (runTyping) return; if (f.by==="time") putTime(f,secs(f,"time")); else putPace(f,secs(f,"pace")); f.set = {km:true,[f.by]:secs(f,f.by)>0}; linkRun(f,"km"); }
