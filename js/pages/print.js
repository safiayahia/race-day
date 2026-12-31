/* ===================== printable pages ===================== */
function buildPrint(){
  const phases = m => { const a = m+"-01"<FIRST ? FIRST : m+"-01", e = addDays(addDays(m+"-01",32).slice(0,7)+"-01",-1), b = e<RACE ? e : RACE, out = []; for (let s=a; s<=b; s=addDays(s,1)) { const [k,n] = phase(s); if (k!=="pre" && !out.includes(n)) out.push(n); } return out.join(" → "); };
  const cell = (s,m) => { const d = DAY[s]; if (!d) return `<div class="pc none"></div>`; const out = s.slice(0,7)!==m, mo = moon(s);
    return `<div class="pc ${out?"out":""} ${d.type==="race"?"big1":d.type==="trial"||d.key?"key1":""}"><div class="d">${dnum(s)}${out?" "+MO[mnum(s)-1]:""}<span>${eidRest(d)?"":ic(iconOf(d))}${mo?ic("moon"):""}</span></div>${out?"":`<i class="bx"></i>`}<div class="w1">${eidRest(d)?"Eid Mubarak!":d.title.length>16?d.title.replace("Long run","Long").replace(/×(\d+) m/,"×$1"):d.title}</div><div class="w2">${eidRest(d)?"Rest or easy walk":mo==="eid"?"Eid! Optional":d.line2}</div></div>`; };
  const easyP = TYPES.easy.pace.replace(" /km",""), last = MONTHS[MONTHS.length-1], q = INFO.pc, gp = INFO.own && goalPace(INFO.p,INFO.g,q), check = `<div class="pcheck">${raceListData().map(([h,l])=>`<section><h3>${h}</h3><ul>${l.map(x=>`<li><span>${x}</span></li>`).join("")}</ul></section>`).join("")}</div>`;
  const strip = !INFO.own ? INFO.strip.map(([a,b]) => `<span><b>${a}</b> ${b}</span>`).join("")
    : q ? `<span><b>Easy</b> ${easyP}</span><span><b>Long</b> ${span(...q.long)}</span>${PLAN.some(d=>d.type==="tempo")?`<span><b>Tempo</b> ${span(...q.tempo)}</span><span><b>Intervals</b> ${mmss(r5(q.int))}</span>`:""}<span><b>${INFO.dist} km</b> ${span(...gp)}</span>` : `<span><b>Easy</b> talk in full sentences</span><span><b>Long</b> even easier</span><span><b>Tempo</b> a few words at a time</span><span><b>Big day</b> start slowly</span>`;
  const page = m => { const first = m+"-01"<FIRST&&INFO.own ? FIRST : m+"-01", rows = monthRows(m), one = rows.length===1, togo = daysBetween(first,RACE);
    return `<article class="pg"><header><h2>${monthName(m)} ${m.slice(0,4)}</h2><span class="ph">${phases(m)}</span><p class="dt"><b>${togo}</b> ${togo===1?"day":"days"} to ${INFO.event}<br>counted from ${dnum(first)} ${monthName(m)}</p></header>
    <div class="pcal ${one?"one":""}">${WD.map(d=>`<div class="h">${d}</div>`).join("")}<div class="h">Week</div>${rows.map(r=>r.map(s=>cell(s,m)).join("")+`<div class="pw">${weekName(weekOf(r[0]))}<b>${Math.round(planKm(weekOf(r[0])))}</b>km</div>`).join("")}</div>
    ${one&&m===last?check:""}
    <div class="pnote">Notes:</div>
    <footer><div class="pstrip"><b>${INFO.own&&!q?"Effort":"Paces per km"}</b>${strip}</div>
    <div>${typesUsed().map(([,t])=>`<span>${ic(t.icon)} ${t.name}</span>`).join("")}${RAMADAN?`<span>${ic("moon")} Ramadan/Eid</span>`:""}</div></footer></article>`; };
  $("#print").innerHTML = `<div class="pbar"><button class="btn lime" id="pgo" data-act="print">Print now</button><button class="btn" data-act="pvoff">Back to the app</button><p>Choose A4, landscape, no margins or default, scale 100%.</p></div><div class="sheets">${MONTHS.map(page).join("")}${monthRows(MONTHS[MONTHS.length-1]).length>1?`<article class="pg"><header><h2>${INFO.event==="race day"?"Race day":"Your big day"}</h2><span class="ph">${nice(RACE)} ${RACE.slice(0,4)}</span></header>${check}<div class="pnote">Notes:</div></article>`:""}</div>`;
  fitPrint();
}
function fitPrint(){ const s = $(".sheets"); if (s) s.style.zoom = Math.min(1,(document.documentElement.clientWidth-20)/1123); }
function printView(on){ document.body.classList.toggle("pv",on); scrollTo(0,0); if (on) { fitPrint(); $("#pgo").focus(); } }
