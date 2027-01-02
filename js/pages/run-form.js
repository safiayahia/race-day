/* ===================== the run form ===================== */
let RF = {};                                   // what's being typed, per day, so a redraw never wipes it
const formDist = d => d.type==="trial" ? 5 : d.type==="race" ? INFO.dist : log(d.date).km ?? d.km;
function formOf(d){
  if (RF[d.date]) return RF[d.date];
  const r = runOf(d.date), s = r?.s, p = s ? Math.round(s/r.d) : 0;
  return RF[d.date] = {km:r?.d ?? formDist(d),by:"time",h:s?Math.floor(s/3600)||"":"",m:s?Math.floor(s/60)%60:"",s:s?s%60:"",pm:p?Math.floor(p/60):"",ps:p?pad(p%60):"",e:r?.e||0,open:!r,err:"",set:{km:!!r,time:!!s},auto:s?"pace":""};
}
const fNum = v => { const n = zNum(v); return Number.isFinite(n)&&n>=0 ? n : 0; };
function formTime(f){ const km = zNum(f.km), s = f.by==="time" ? fNum(f.h)*3600+fNum(f.m)*60+fNum(f.s) : (fNum(f.pm)*60+fNum(f.ps))*(km>0?km:0); return {km,s:Math.round(s)}; }
function formHint(f){ const {km,s} = formTime(f); if (!(km>0) || !s) return f.by==="time" ? "I'll work out your pace." : "I'll work out your time."; return f.auto==="km" && !runTyping ? `That's ${km} km in total.` : f.by==="time" ? `That's ${mmss(s/km)} per km.` : `That's ${hms(s)} in total.`; }
function runPanel(d,id){
  const f = formOf(d), r = runOf(d.date), a = `data-d="${d.date}"`, box = (k,l,max,ph="") => `<label class="zin"><span>${l}</span><input type="number" inputmode="decimal" id="${id("r"+k)}" data-rf="${k}" ${a} min="0" ${max?`max="${max}"`:""} placeholder="${ph}" value="${esc(f[k])}"></label>`;
  if (!f.open && r) return `<section class="runsum" aria-label="Your run"><div class="chips"><span class="chip">${r1(r.d)} km</span>${d.type!=="trial"&&d.type!=="race"&&Math.abs(r.d-d.km)>=.1?`<span class="chip">Planned: ${r1(d.km)} km</span>`:""}${r.s?`<span class="chip">${hms(r.s)}</span><span class="chip">${mmss(r.s/r.d)} /km</span>`:""}${r.e?`<span class="chip">Felt ${EFFORTS[r.e-1][1].toLowerCase()}</span>`:""}</div>
    ${shareBtn(d.date,id("share"),"Share this run")}<p class="msg"><b>Tip:</b> ${tipFor(d)}</p>${d.date<=today()&&suggestion()&&!suggestion().restart?`<button class="btn lime" id="${id("cosee")}" data-act="cosee">I have a suggestion for your plan</button>`:""}<button class="btn" id="${id("redit")}" data-act="runedit" ${a}>Change this run</button></section>`;
  return `<section class="runform" aria-label="Log your run"><h3>How did your run go?</h3>${d.type==="trial"?`<p>Only the timed 5 km, without the warm-up and cool-down.</p>`:isQ(d)?`<p>The whole session, warm-up and cool-down included.</p>`:""}
    ${runTyping ? `<label class="zin wide"><span>Distance</span><input type="number" inputmode="decimal" step="any" id="${id("rkm")}" data-rf="km" ${a} min="0" max="300" value="${esc(f.km)}"><b>km</b></label>
    <div class="seg two2" role="group" aria-label="Time or pace">${[["time","Total time"],["pace","Average pace"]].map(([v,n])=>`<button type="button" id="${id("rby"+v)}" data-act="runby" data-v="${v}" ${a} aria-pressed="${f.by===v}">${n}</button>`).join("")}</div>
    ${f.by==="time"?`<div class="ztime">${box("h","Hours",23,"0")}${box("m","Min",0)}${box("s","Sec",59)}</div>`:`<div class="ztime t2">${box("pm","Min per km",25)}${box("ps","Sec",59)}</div>`}` : wheelsHtml(d,f,id)}
    <p class="rhint" id="${id("rhint")}" role="status">${formHint(f)}</p><button type="button" class="linky rtype" id="${id("rtype")}" data-act="runtype" ${a}>${runTyping?"Use the wheels":"Type the numbers"}</button>
    <div><p class="flabel">How did it feel?</p><div class="seg" role="group" aria-label="How did it feel?">${EFFORTS.map(([i,n],x)=>`<button type="button" id="${id("reff"+(x+1))}" data-act="runeff" data-v="${x+1}" ${a} aria-pressed="${f.e===x+1}"><span class="fi" aria-hidden="true">${ic(i)}</span>${n}</button>`).join("")}</div></div>
    ${f.err?`<p class="zerr" role="alert">${f.err}</p>`:""}<button class="btn lime" id="${id("rsave")}" data-act="runsave" ${a}>Save my run</button></section>`;
}
function saveRun(date){
  const d = DAY[date], f = formOf(d), {km,s} = formTime(f), typed = f.by==="time" ? [f.h,f.m,f.s] : [f.pm,f.ps]; f.err = "";
  if (!okKm(km)) f.err = "Add how many km you ran."; else if (typed.some(v=>v!=="") && !okPace(s/km)) f.err = s ? `That's ${mmss(s/km)} per km, which doesn't look right. Check the distance and the ${f.by}.` : `Check the ${f.by}, or leave it empty.`; else if (!f.e) f.err = "Pick how it felt: easy, okay or hard.";
  if (f.err) return render();
  const before = fitness(), lit = cardLevel(), k = Math.round(km*100)/100;
  S.runs = {...S.runs,[date]:{d:k,...(s?{s}:{}),e:f.e}}; S.days[date] = {...log(date),km:d.type==="trial"?Math.max(d.km,k):k}; save(); delete RF[date]; formOf(d).open = false; render();
  if (cardLevel()>lit) return cardUp(cardLevel(),date);
  const after = fitness(), a = after.p5 && finishRange(after.p5), b = before.p5 && finishRange(before.p5), counts = s && !["tempo","intervals"].includes(d.type) && k>=2;
  toast(!counts || !a ? "Run saved." : !b ? `Run saved. Predicted finish: ${rangeText(a)}.` : Math.abs(a[0]-b[0])<10 ? "Run saved. Your prediction is holding steady." : `Run saved. Predicted finish is now ${rangeText(a)}.`,4200);
}
