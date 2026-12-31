/* ===================== screens ===================== */
let calMonth = null, gymTab = null, gymDate = null, askReset = false;
const V = {};
V.help = () => `${BACKME}<div class="head"><h1>Help</h1><p class="lede">Quick answers to common questions.</p></div><div class="faq">${HELP.map(([q,a],i)=>`<details class="card" id="hq${i}"><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>`;

V.today = () => {
  const t = today(), {d,now} = displayDay(), h = new Date().getHours();
  const hi = h<5?"Still up":h<12?"Good morning":h<18?"Good afternoon":"Good evening";
  const left = daysBetween(t,RACE), ref = d?d.date:LAST, lines = INFO.own ? LINES.filter(l => !/April|half marathon/.test(l)) : LINES, w = weekOf(ref), st = streak();
  const line = lines[((daysBetween("2027-01-01",t)%lines.length)+lines.length)%lines.length];
  const pk = planKm(w), rk = realKm(w);
  const wait = d ? daysBetween(t,d.date) : 0;
  return `<div class="head"><h1>${hi}${S.name?`, ${esc(S.name)}`:""}!</h1><p class="lede">${line}</p>
    ${PREVIEW?`<p class="lede"><b>Preview mode: ${niceLong(t)}.</b></p>`:""}</div>
  <div class="today">
    <section class="a-top" aria-label="Countdown and phase">
      <div class="bib"><div class="who"${S.name?' translate="no"':""}>${esc(S.name||"Runner")}</div><div class="num">${left>0?left:left===0?"GO!":ic("medal")}</div>
        <div class="cap">${left>0?`${left===1?"day":"days"} to ${INFO.event}`:left===0?`It's ${INFO.event}!`:INFO.event==="race day"?"Race complete":"You did it"}<br>${nice(RACE)} ${RACE.slice(0,4)}</div></div>
      <div class="side">${phase(t)[0]==="ramadan"?"":phaseBadge(t)}${moonBadge(t)}
        <p class="streak"><b>${st}</b>${st?`${ic("tempo")}<br>${st===1?"workout":"workouts"} in a row`:"<br>Your streak starts with one"}</p></div>
    </section>
    <div class="a-main"><section aria-label="${now?"Today's workout":"Next workout"}">${demo?"":suggestCard()}${
      d ? (now ? hero(d,`Today's workout, ${nice(d.date)}${d.src!==d.date&&!d.mine?` (moved from ${WD[wdi(d.src)]})`:""}`,"t",true)
        : hero(d,`Up next, ${niceLong(d.date)} (${wait===1?"tomorrow":`in ${wait} days`})`,"t",false)+`<button class="btn lime" id="t-open" style="width:100%;margin-top:20px" data-act="day" data-d="${d.date}">See the details</button>`)
        : `<div class="hero t-race flashy"><div class="top"><p class="kick">That's the whole plan</p><h2>You did it!</h2><div class="ico" aria-hidden="true">${ic("medal")}</div><p class="det">${plural(WEEKS,"week")}, one big finish line. Take a look at your stats, then have a very long nap.</p></div></div>`}${now?"":`<div class="stack" style="margin-top:20px">${extrasPanel(t,"t")}<button class="btn" id="t-own" data-act="ownnew" data-d="${t}">Log a workout I did today</button></div>`}
    </section><div class="a-more"></div></div>
    <div class="a-week stack"><section class="card" aria-labelledby="wk-h"><h2 id="wk-h">${now?"This week":weekName(w)}</h2>
      <p style="margin-top:8px"><span class="big">${rk}</span> of ${Math.round(pk)} km run</p>
      <div class="bar" role="progressbar" aria-label="Kilometres this week" aria-valuemin="0" aria-valuemax="${Math.round(pk)}" aria-valuenow="${Math.min(rk,Math.round(pk))}"><i style="width:${pk?Math.min(100,rk/pk*100):0}%"></i></div>
      <div class="dots">${WD.map((n,i)=>{ const x = DAY[addDays(monday(ref),i)]; if (!x) return `<span class="off"><i></i>${n}</span>`;
        const s = log(x.date).status; return `<button class="t-${x.type} ${s==="done"?"is-done":""} ${x.date===t?"now":""}" data-act="day" data-d="${x.date}" id="dot${i}" aria-label="${niceLong(x.date)}: ${esc(titleOf(x))}${s?`, ${s}`:""}"><i>${s==="done"?"✓":s==="sick"?ic("sick"):s==="skip"?"–":ic(iconOf(x))}</i>${n}</button>`; }).join("")}</div>
    </section>${predictionCard()}${cardTeaser()}</div>
  </div>`;
};

function monthRows(m){                       // rows of 7 dates, Mon to Sun, for month m ("2027-01")
  const from = m+"-01", end = addDays(addDays(from,32).slice(0,7)+"-01",-1), first = from<FIRST ? FIRST : from, last = m===MONTHS[MONTHS.length-1] || end>LAST ? LAST : end, rows = [];
  for (let s = monday(first); s<=last; s = addDays(s,7)) rows.push([...Array(7)].map((_,i)=>addDays(s,i)));
  return rows;
}
V.calendar = () => {
  const t = today(); if (!MONTHS.includes(calMonth)) calMonth = MONTHS.includes(t.slice(0,7)) ? t.slice(0,7) : t<FIRST ? MONTHS[0] : MONTHS[MONTHS.length-1];
  return `${planHead("calendar","Tap any day for the full workout.")}
  <div class="tabs ${MONTHS.length>5?"many":""}" role="group" aria-label="Month">${MONTHS.map(m=>`<button id="m${m}" data-act="month" data-v="${m}" aria-pressed="${m===calMonth}" aria-label="${monthName(m)}">${MO[+m.slice(5)-1]}</button>`).join("")}</div>
  <table class="cal"><caption class="sr">${monthName(calMonth)} ${calMonth.slice(0,4)}</caption>
   <thead><tr>${WD.map((d,i)=>`<th scope="col" abbr="${WDL[i]}">${d}</th>`).join("")}<th scope="col" class="wk">Km</th></tr></thead><tbody>
   ${monthRows(calMonth).map(r=>{ const w = weekOf(r[0]);
     return `<tr>${r.map(s=>{ const d = DAY[s]; if (!d) return "<td></td>"; const st = log(s).status, m = moon(s), plus = extrasOn(s).length;
       return `<td><button class="day t-${d.type} ${m?"moon-"+m:""} ${s.slice(0,7)!==calMonth?"out":""} ${s===t?"now":""} ${st?"is-"+st:""}" id="c${s}" data-act="day" data-d="${s}" aria-label="${niceLong(s)}: ${esc(titleOf(d))}${m?`, ${m==="eid"?"Eid":"Ramadan"}`:""}${st?`, ${st}`:""}${d.src!==s?", swapped":""}${plus?", plus my own workout":""}"${s===t?' aria-current="date"':""}>
        <span class="n">${dnum(s)}${m?" <small>"+ic("moon")+"</small>":""}</span>${st?`<span class="st">${{done:"✓",skip:"–",sick:ic("sick")}[st]}</span>`:""}${d.src!==s?`<span class="mv" aria-hidden="true">⇄</span>`:""}${plus?`<span class="px" aria-hidden="true">+</span>`:""}<span class="i">${ic(iconOf(d))}</span><span class="l">${shortOf(d)}</span></button></td>`; }).join("")}
      <td><div class="wkm">${w<1?"":weekName(w).replace("Week ","Wk ").replace("Race week","Race").replace("Final week","Final")}<b>${Math.round(planKm(w))}</b>km${realKm(w)?`<span style="color:var(--hi)">✓ ${realKm(w)}</span>`:""}</div></td></tr>`; }).join("")}
  </tbody></table>
  <div class="legend" aria-label="Legend">${legend()}</div>
  <div class="row" style="margin-top:22px"><button class="btn pink" data-act="pv">Print calendar</button>${S.profile&&!demo?`<button class="btn pink" id="cal-edit" data-act="wizedit">Change my goal or date</button>`:""}</div>`;
};

const milestones = () => { if (INFO.own) return ownMilestones(); const t = today(), on = {start:PLAN_START,taper:TAPER,ram:RAMADAN&&ramStart(),eid:EID&&eidDate()};
  return INFO.road.map(([k,e,h,p,c]) => { const d = on[k] || bySrc(k).date; return {date:d,e,h,p,c,lit:on[k] ? t>=d : doneSrc(k)}; }); };
function ownMilestones(){
  const t = today(), hit = doneSrc, on = s => bySrc(s).date, I = INFO, at = (s,e,h,p,c) => s ? {date:on(s),e,h,p,lit:hit(s),c} : null, day = (date,e,h,p,c) => ({date,e,h,p,lit:t>=date,c});
  return [day(PLAN_START,"shoe","Start line","Week 1 kicks off","easy"), at(I.halfway,"long",`First ${r1(I.halfKm)} km long run`,"The long runs are growing","main"), at(I.trial,"trial","5K time trial","See how far you've come","btn"),
    ...(I.ram&&ramStart()>=PLAN_START?[day(ramStart(),"moon","Ramadan","Lighter weeks","tempo")]:[]), ...(I.eid&&eidDate()<RACE?[day(eidDate(),"star","Eid","Celebrate!","tempo")]:[]),
    at(I.peak,"peak","Peak long run",`${r1(I.peakKm)} km, the big one`,"main"), day(TAPER,"feather","Taper","Do less, get fresher","easy"), {date:RACE,e:"medal",h:I.event==="race day"?"Race day":"Your big day",p:`${I.dist} km. Your finish line.`,lit:hit(RACE),c:"btn"}]
    .filter(Boolean).filter((m,i,a) => !(m.e==="long" && m.date>=(I.peak||RACE))).sort((a,b) => a.date<b.date?-1:a.date>b.date?1:0);
}
V.road = () => {
  const ms = milestones(), n = ms.filter(m=>m.lit).length;
  return `${planHead("road",`${n?`${n} of ${ms.length} milestones lit up.`:`${ms.length} milestones, all waiting to light up.`} The runner moves with the calendar.`)}<h2 class="roadto">Road to ${INFO.own?`${dnum(RACE)} ${MOL[mnum(RACE)-1]}`:INFO.title}</h2>
  <div class="road" id="road"></div>`;
};
function drawRoad(){
  const el = $("#road"); if (!el) return;
  const ms = milestones(), W = el.clientWidth, gap = 158, H = gap*(ms.length-1)+130, x = i => i%2 ? W-46 : 46, y = i => 64+i*gap, t = today();
  let full = `M${x(0)} ${y(0)}`; const segs = [];
  for (let i=1;i<ms.length;i++){ const c = `C${x(i-1)} ${y(i-1)+gap*.62} ${x(i)} ${y(i)-gap*.62} ${x(i)} ${y(i)}`; segs.push(`M${x(i-1)} ${y(i-1)}${c}`); full += c; }
  let i = 0; while (i<ms.length-1 && t>=ms[i+1].date) i++;
  const frac = t<ms[0].date||i===ms.length-1 ? 0 : daysBetween(ms[i].date,t)/daysBetween(ms[i].date,ms[i+1].date);
  const mk = d => { const p = document.createElementNS("http://www.w3.org/2000/svg","path"); p.setAttribute("d",d); return p; };
  const lens = segs.map(s=>mk(s).getTotalLength()), dist = lens.slice(0,i).reduce((a,b)=>a+b,0)+(lens[i]||0)*frac;
  const me = mk(full).getPointAtLength(dist);
  el.style.height = H+"px";
  el.innerHTML = `<svg aria-hidden="true"><path d="${full}" fill="none" style="stroke:var(--shade)" stroke-width="34" stroke-linecap="round"/>
    <path d="${full}" fill="none" style="stroke:var(--line)" stroke-width="26" stroke-linecap="round"/>
    ${dist?`<path d="${full}" fill="none" style="stroke:var(--btn)" stroke-width="26" stroke-linecap="round" stroke-dasharray="${dist} 99999"/>`:""}
    <path d="${full}" fill="none" style="stroke:var(--panel)" stroke-width="3" stroke-dasharray="12 14" opacity=".8"/></svg>
    <ol>${ms.map((m,i)=>`<li style="--mc:var(--${m.c});--mo:var(--on-${m.c});list-style:none"><div class="node ${m.lit?"lit":""}" style="left:${x(i)}px;top:${y(i)}px" aria-hidden="true"><span>${ic(m.e)}</span></div>
      <div class="ms ${m.lit?"lit":""}" style="top:${y(i)}px;${i%2?"right":"left"}:92px;width:min(${W-92-8}px,${W>560?380:236}px)"><h3>${m.h}</h3><p><b>${nice(m.date)}</b><br>${m.p}${m.lit?'<span class="sr"> (reached)</span>':""}</p></div></li>`).join("")}</ol>
    <div class="me" style="left:${me.x}px;top:${me.y - (frac?0:46)}px" role="img" aria-label="You are here">${ic("run")}</div>`;
}

V.paces = () => {
  const I = INFO, q = I.pc, gp = I.own && goalPace(I.p,I.g,q), P = I.own ? (q ? {e:span(...q.easy),l:span(...q.long),t:span(...q.tempo),i:mmss(r5(q.int)),x:span(...q.trial)} : {e:"Easy",l:"Very easy",t:"Strong",i:"Hard",x:"Hard"}) : null;
  const rows = I.own ? [["easy","Easy run",P.e,"Full sentences. Slower is fine."],["long","Long run",P.l,"Relaxed. Even slower for the first third."],["race",LANG==="ar"?`Race pace (${I.g.name==="Get fitter"?I.dist+"K":I.g.name})`:I.g.name==="Get fitter"?`${I.dist}K day`:I.g.name,gp?span(...gp):"By feel",I.p.target&&!tooFast(I.p,q)?"Your goal pace. Start at the slower end.":q?"What you could run today. Start at the slower end.":"Start slower than feels natural."],
    ...(PLAN.some(d=>d.type==="tempo")?[["tempo","Tempo",P.t,"Comfortably hard. Short phrases only."]]:[]),...(PLAN.some(d=>d.type==="intervals")?[["intervals","Intervals",P.i,"Hard but even, with easy jogs between."]]:[]),...(I.trial?[["trial","5K time trial",P.x,"Hard but even from start to finish."]]:[])] : I.rows;
  const say = [...(I.own && isNew(I.p) ? [["easy","Run/walk","Run for a minute or two, walk for a minute or two, and repeat. It's how most runners start, and it still counts as running. The running parts get longer every week or two."]] : []),["easy","Strides","4 short pick-ups of 20 seconds each, after an easy run. Quick and relaxed, not a sprint. Walk for 60 seconds between them. They teach your legs to turn over quickly without tiring you out."],
    ["tempo","Tempo","A steady effort you'd call comfortably hard. You can say a few words, but you wouldn't want to tell a story. It trains you to hold a stronger pace for longer."],
    ["intervals","Intervals","Fast repeats of the same distance, with easy jogging between. Aim for the same time on every repeat. If the last one is much slower, you started too fast."],
    ["long","Long runs","The most important run of the week. Go slowly on purpose, and even slower for the first third. The goal is time on your feet, not speed. Take walk breaks if you need them."]].filter(([c,h]) => !I.own || h==="Run/walk" || c==="long" || (c==="easy" ? PLAN.some(d=>/strides/.test(d.details)) : PLAN.some(d=>d.type===c)));
  return `${planHead("paces",I.own&&!q?"You're running by feel for now. Log 3 runs with a time and I'll suggest your own paces.":"All paces are minutes per kilometre. On hot, hilly or tired days, go by feel instead.")}
  <div class="grid2"><div>
    <table class="ptable"><thead><tr><th scope="col">Run</th><th scope="col">${I.own&&!q?"Effort":"Per km"}</th></tr></thead><tbody>${rows.map(([c,n,p,f])=>`<tr class="t-${c}"><th scope="row"><b>${n}</b>${f}</th><td>${p}</td></tr>`).join("")}</tbody></table>
  </div><div class="stack" style="align-content:start">
    ${predictionCard()}
    ${!I.own||rows.some(r=>r[0]==="tempo"||r[0]==="intervals")?`<section class="card"><h2>Every quality session</h2><p style="margin-top:10px"><b style="color:var(--hi)">15 min</b> easy warm-up, then the <b style="color:var(--hi)">main set</b>, then <b style="color:var(--hi)">10 min</b> easy cool-down.</p></section>`:""}
    ${!I.own||gp?`<section class="card"><h2>Finish times</h2><ul class="ex" style="margin-top:12px">${(I.own?[...(I.p.target?[["My goal",hms(I.p.target),mmss(I.p.target/I.dist)]]:[]),...(q?[["At these paces, fast end",hms(q.finish[0]),mmss(q.finish[0]/I.dist)],["At these paces, steady end",hms(q.finish[1]),mmss(q.finish[1]/I.dist)]]:[])]:I.times).map(r=>`<li><span>${r[0]}: ${r[1]}</span><b>${r[2]} /km</b></li>`).join("")}</ul></section>`:""}
  </div></div>
  <h2 style="margin:30px 0 16px">What do they all mean?</h2>
  <div class="grid2">${say.map(([c,h,p])=>`<section class="card say t-${c}"><h3>${h}</h3><p>${p}</p></section>`).join("")}</div>`;
};
