/* ===================== the opening: a different short picture every time the app opens =====================
   Loads first thing in the body, so it covers the page before anything else shows. It waits for the app's code, plays for under 2 seconds, and a tap or a key skips it. */
const ART = (() => {
  const N = "#26336b", C = "#dc5539", P = "#b0b8dc", W = "#fffaf2", Y = "#f3c332", K = "#17183a";       // the colours of the app icon
  const mv = (n,origin,inside,ease="ease-in-out") => `<g class="mv" style="--n:mo-${n};--e:${ease};transform-origin:${origin}">${inside}</g>`;
  const at = (x,y,inside,k=1) => `<g transform="translate(${x} ${y}) scale(${k})">${inside}</g>`;
  const box = (x,y,w,h,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`, line = (d,c,w,more="") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
  const ball = `<circle r="100" fill="${C}"/>`, band = `<path d="M-93-38Q0-62 93-38L100-6Q0-30-100-6Z" fill="${W}"/><path d="M-96-28Q0-52 96-28L99-16Q0-40-99-16Z" fill="${N}"/>`;
  const eyes = (pupils = s => s) => [-32,32].map(x => `<circle cx="${x}" cy="22" r="25" fill="${W}"/>`).join("")+pupils([-26,38].map(x => `<circle cx="${x}" cy="14" r="12.5" fill="${K}"/>`).join(""));
  const sun = ball+band+eyes();
  const hurdle = (x,top,foot) => line(`M${x-24} ${foot}V${top}H${x+24}V${foot}`,N,9,'stroke-linejoin="round"')+line(`M${x-28} ${top}H${x+28}`,W,15)+line(`M${x-9} ${top}H${x+9}`,C,15);
  const watch = mv("press","0 0",`<rect x="-16" y="-162" width="32" height="40" rx="8" fill="${Y}"/>`)+`<circle r="126" fill="${C}"/><circle r="102" fill="${W}"/>${[...Array(12)].map((_,i) => line(`M0-88V-${i%3?78:70}`,N,7,`stroke-linecap="round" transform="rotate(${i*30})"`)).join("")}${mv("hand","0 0",line("M0 14V-60",C,11,'stroke-linecap="round"'),"cubic-bezier(.5,0,.4,1)")}<circle r="11" fill="${N}"/>`;
  const bib = (big,small) => `<rect x="-140" y="-100" width="280" height="200" rx="14" fill="${W}"/><path d="M-140-54V-86Q-140-100-126-100H126Q140-100 140-86V-54Z" fill="${C}"/>${[[-122,-84],[122,-84],[-122,84],[122,84]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${K}"/>`).join("")}<g style="font-family:var(--display)" text-anchor="middle" fill="${N}"><text y="-68" font-size="25" fill="${W}">Race Day</text><text y="46" font-size="96">${big}</text><text y="82" font-size="22">${small}</text></g>`;

  // [how long in ms, how far the last shape grows, the drawing]. w and h are the size of the drawing, at least 390 x 760.
  const OPENINGS = [
    (w,h,full) => [1900,1,mv("drop","0 0",full(P))+at(w/2,h-70,mv("peek","0 0",ball+band+mv("blink","0 22px",eyes(s => mv("look","0 0",s)))),1.75)],                                     // the peek
    (w,h) => { const y = h/2, e = "cubic-bezier(.5,0,.6,1)"; return [1500,1,mv("pull","0 0",box(0,-2,w+900,h+4,N)+line(`M0 ${y+74}H${w+900}M0 ${y+96}H${w+900}`,P,4),e)+mv("pull","0 0",at(44,y,mv("spin","0 0",sun,e),.7),e)]; },      // the roll
    (w,h) => { const y = h*.47, tape = (a,b) => line(`M${a} ${y}H${b}`,W,26)+line(`M${a} ${y}H${b}`,N,8);                                                                                       // the finish tape
      return [1500,1,mv("left","0 0",box(-2,-2,w/2+4,h+4,Y))+mv("right","0 0",box(w/2,-2,w/2+2,h+4,Y))+mv("out","0 0",mv("tl",`0 ${y}px`,tape(-2,w/2+1))+mv("tr",`${w}px ${y}px`,tape(w/2-1,w+2)))+at(w/2,y+60,mv("dash","0 0",sun,"linear"),.8)]; },
    (w,h,full) => [1700,(Math.hypot(w/2+100,h/2)/40+1).toFixed(1),mv("late","0 0",full(C)+[-100,0,100].map(x => `<circle cx="${w/2+x}" cy="${h/2}" r="38" fill="#a33a24"/>`).join("")+[1,2].map(i => at(w/2+(i-2)*100,h/2,mv("l"+i,"0 0",`<circle r="38" fill="${W}"/>`))).join("")+at(w/2+100,h/2,mv("l3","0 0",`<circle r="40" fill="${Y}"/>`)))],      // ready, set, go
    (w,h) => [1700,(Math.hypot(w,h)/20+2).toFixed(1),at(w/2,h/2,mv("hole","0 0",`<path fill-rule="evenodd" fill="${N}" d="M-9000-9000H9000V9000H-9000ZM10 0A10 10 0 1 0-10 0A10 10 0 1 0 10 0Z"/>`,"cubic-bezier(.6,0,.8,.5)")+mv("shut","0 0",watch))],      // the stopwatch
    (w,h,full,days) => [1900,1,mv("lift","0 0",full(P))+at(w/2,h*.49,mv("bib","0 -100px",bib(...days)),1.12)],                                                                                     // the race bib
    (w,h,full) => [1900,1,mv("late","0 0",full(W)+at(w/2,h*.52,mv("squash","0 60px",ball+mv("wide","0 22px",eyes())+mv("grin","0 62px",`<path d="M-22 58Q0 88 22 58Z" fill="${K}" stroke="${K}" stroke-width="6" stroke-linejoin="round"/>`)+mv("band","0 0",band)),1.15))],      // the headband
    (w,h,full) => { const y = h*.62; return [1700,1,mv("lift","0 0",full(Y)+box(-2,y,w+4,h-y+2,C)+line(`M0 ${y+70}H${w}M0 ${y+150}H${w}`,W,5)+[1,3,5].map(i => hurdle(4+w*i/6,y-56,y)).join(""))+mv("hopx","0 0",at(0,y-42,mv("hopy","0 0",sun,"linear"),.42),"linear")]; }      // the hurdles
  ];
  const BIB = 5;
  // the strip that shows above the page while it's pulled down: [colour, drawing]. w is the screen's width, and it's 160 high.
  const PULLS = [
    w => [P,at(w/2,172,mv("rays","0 0",[-68,-45,-22,0,22,45,68].map(d => line("M0-122V-142",Y,11,`stroke-linecap="round" transform="rotate(${d})"`)).join(""))+mv("rise","0 0",ball+band+eyes(s => mv("rlook","0 0",s))),.9)],
    w => [C,[[W,30,""],[N,24,""],[P,2,'stroke-dasharray="9 9"']].map(([c,k,m]) => `<ellipse cx="${w/2}" cy="82" rx="112" ry="38" fill="none" stroke="${c}" stroke-width="${k}" ${m}/>`).join("")+at(w/2,82,mv("lapx","0 0",mv("lapy","0 0",at(0,0,`<circle r="114" fill="${W}"/>`+sun,.27),"linear")))],
    w => [W,at(w/2,112,mv("snapsq","0 80px",ball+eyes()+mv("snap","0 0",band)),.62)],
    w => [Y,box(0,142,w,18,C)+mv("past","0 0",[75,200,325].map(x => hurdle(w/2+x,100,142)).join(""),"linear")+at(w/2,110,mv("hop3","0 0",sun,"linear"),.32)]
  ];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  function next(key,n,not=-1){                  // goes through all of them in a mixed order before any comes back
    let b = [], last = -1; try { const o = JSON.parse(localStorage.getItem(key)); if (Array.isArray(o?.b)) { b = o.b.filter(i => Number.isInteger(i) && i>=0 && i<n); last = o.l; } } catch(e) {}
    if (!b.some(i => i!==not)) b = [...Array(n).keys()];
    let can = b.filter(i => i!==not); if (can.length>1) can = can.filter(i => i!==last);
    const i = can[Math.floor(Math.random()*can.length)];
    try { localStorage.setItem(key,JSON.stringify({b:b.filter(x => x!==i),l:i})); } catch(e) {}
    return i;
  }
  return {OPENINGS,PULLS,BIB,sun,ball,band,eyes,mv,at,W,calm,next,bg:[P,N,Y,C,N,P,W,Y]};
})();
(() => {
  if (ART.calm.matches || document.hidden) return;
  let plan = false; try { const s = JSON.parse(localStorage.getItem("road-to-21-1")); plan = !!(s?.asked && (s.profile || s.plan)); } catch(e) {}
  const i = ART.next("race-day-openings",ART.OPENINGS.length,plan ? -1 : ART.BIB), e = document.createElement("div"); let t, done = false;
  e.id = "opening"; e.setAttribute("aria-hidden","true"); e.style.background = ART.bg[i]; document.body.prepend(e);
  const end = () => { if (done) return; done = true; clearTimeout(t); e.remove(); removeEventListener("keydown",end,true); };
  const words = () => {                         // what the race bib says
    const ar = LANG==="ar"; let n = NaN; try { n = daysBetween(today(),INFO.race); } catch(x) {}
    if (n===0) return [ar ? "اليوم" : "GO!",ar ? "يومك الكبير" : "it's your big day"];
    if (!(n>0)) return ["GO!",ar ? "هيا نجري" : "let's run"];
    const days = {one:"يوم",two:"يومان",few:"أيام",many:"يومًا"};
    return ar ? [n,`${days[new Intl.PluralRules("ar").select(n)] || "يوم"} على يومك الكبير`] : [n,n===1 ? "day to go" : "days to go"];
  };
  const play = () => {
    if (done || e.firstChild) return; clearTimeout(t); if (document.hidden) return end();
    const k = Math.min(innerWidth/390,innerHeight/760), w = Math.round(innerWidth/k), h = Math.round(innerHeight/k), full = c => `<rect x="-2" y="-2" width="${w+4}" height="${h+4}" fill="${c}"/>`;
    const [ms,far,art] = ART.OPENINGS[i](w,h,full,i===ART.BIB ? words() : []);
    e.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" style="--T:${ms}ms;--w:${w};--h:${h};--far:${far}">${art}</svg>`; e.style.background = "none";
    t = setTimeout(end,ms);
  };
  e.onclick = end; addEventListener("keydown",end,true);
  addEventListener("DOMContentLoaded",() => requestAnimationFrame(() => requestAnimationFrame(play))); t = setTimeout(play,2500);      // never stays longer than this, whatever happens to the rest
})();
