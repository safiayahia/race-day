/* ===================== the plan maker =====================
   Turns someone's answers (a "profile") into a day-by-day plan. Same answers, same plan, every time.
   Rules: grow slowly, lighter week every 4th week, one harder run a week at most, taper before the race.
   Plans are rebuilt from the answers each time the app opens, so new rules only apply to profiles with v:2. Plans made before (v:1) must never change. */
const GOALS = {
  "5k":{d:5,name:"5K",who:"5K finisher",peak:7,min:4,tap:1,cap:32,tempo:20},
  "10k":{d:10,name:"10K",who:"10K finisher",peak:13,min:8,tap:1,cap:42,tempo:25},
  half:{d:21.1,name:"Half marathon",who:"Half marathoner",peak:18,min:15,tap:2,cap:50,tempo:30},
  full:{d:42.2,name:"Marathon",who:"Marathoner",peak:32,min:26,tap:3,cap:65,tempo:40},
  fit:{d:5,name:"Get fitter",who:"Certified runner",peak:7,min:4,tap:1,cap:35,tempo:0}
};
const MOONS = [["2027-02-08","2027-03-10"],["2028-01-28","2028-02-27"],["2029-01-16","2029-02-15"]];     // expected Ramadan start and Eid
const MAXWEEKS = 24, half = x => Math.round(x*2)/2, clamp = (x,a,b) => Math.min(b,Math.max(a,x));
const mmss = s => { s = Math.round(s); return `${Math.floor(s/60)}:${pad(s%60)}`; };
const hms = s => { s = Math.round(s); return s>=3600 ? `${Math.floor(s/3600)}:${pad(Math.floor(s/60)%60)}:${pad(s%60)}` : mmss(s); };
const r5 = s => Math.round(s/5)*5, span = (a,b) => mmss(r5(a))+"–"+mmss(r5(b));
const goalOf = p => p.goal==="fit" && p.cur>=20 ? {...GOALS.fit,d:10,peak:12,min:8} : GOALS[p.goal];
const isNew = p => p.cur<8 || p.longest<3, maxRuns = p => isNew(p) ? 4 : p.cur<20 ? 5 : 6;

/* Paces in seconds per km, worked out from a recent race. No race time = null, and the plan uses effort words instead. */
function pacesFor(p){
  if (!p.rt) return null;
  const ex = p.cur>=40 ? 1.06 : p.cur>=20 ? 1.08 : 1.1, p5 = p.rt.s*Math.pow(5/p.rt.d,p.rt.d>5?ex:1.06)/5, k = clamp((p5-240)/150,0,1), at = (a,b) => p5*(a+(b-a)*k);
  const g = goalOf(p), pred = e => 5*p5*Math.pow(g.d/5,e), up = g.d>30 ? .02 : 0;
  return {p5,easy:[at(1.27,1.2),at(1.38,1.28)],long:[at(1.3,1.24),at(1.42,1.32)],tempo:[at(1.07,1.1),at(1.09,1.13)],int:p5*.97,trial:[p5*.99,p5*1.01],finish:[pred(ex+up),pred(ex+up+.03)]};
}
const minPerKm = p => { const q = pacesFor(p); return q ? (q.easy[0]+q.easy[1])/120 : 8; };

/* Weekly distance and long run for each week. */
const startKm = p => Math.max(p.cur,p.v===2 ? Math.min(p.longest,Math.max(p.cur*1.25,p.cur+5)) : p.longest,5);      // one very long run doesn't make every week that long
function volumes(p,N,ramWeek=()=>false){
  const g = goalOf(p), share = {2:.65,3:g.d>20?.6:.55,4:.5,5:.42,6:.38}[p.runs], capL = (g.d>30?210:150)/minPerKm(p), peakL = Math.min(Math.max(g.peak,Math.min(p.longest,g.peak*1.3)),capL);
  const capV = Math.max(g.cap*({2:.6,3:.75,4:.9}[p.runs]||1),p.cur*1.1), ease = p.gentle ? .8 : 1;
  let v = startKm(p)*ease, L = clamp(Math.max(p.longest,p.cur/7,2)*ease,2,Math.min(peakL,Math.max(2,v*share))); let big = false; const out = [];
  for (let w=1; w<=N; w++) {
    const left = N-w; let kind = "build", V, l;
    if (left<g.tap) { kind = left ? "taper" : "race"; const f = left===2 ? [.75,.65] : left===1 ? (g.tap===3?[.55,.4]:[.65,.55]) : [.4,.3]; V = v*f[0]; l = L*f[1]; }
    else if (ramWeek(w) && !(p.v===2 && w%4===0 && left>g.tap)) { kind = "ram"; l = w===1 ? L : Math.min(peakL,L+.5); V = Math.max(v*.92,Math.min(l/share,v*1.03)); l = Math.max(L,Math.min(l,V*share)); L = l; v = Math.max(v,V); }
    else if (w%4===0 && left>g.tap) { kind = "cut"; V = v*.78; l = L*.75; }
    else if (w===1) { V = v; l = L; }
    else if (big && left>g.tap) { V = v; l = L*.72; big = false; }                       // never two very long runs back to back
    else {
      l = Math.min(peakL,L+(L<4?.5:L<10?1:L<18?1.5:2)); V = Math.min(capV,Math.max(v*1.07,v+1));
      if (l/share>V) V = Math.min(l/share,Math.max(v*1.12,v+1.5));
      V = Math.max(V,v); l = Math.max(L,Math.min(l,V*share)); v = V; L = l; big = l>=26;
    }
    out.push({kind,V,L:l});
  }
  return {weeks:out,peak:L,need:Math.min(g.min,capL*.9)};
}

/* Is there enough time? "ok", "tight" (finishable with walk breaks) or "no" (not safe). */
function checkTime(p){
  const N = weeksTo(p), a = volumes(p,N,ramWeeks(p)), level = a.peak>=a.need-.3 ? "ok" : a.peak>=a.need*.65 ? "tight" : "no"; let enough = N;
  if (level!=="ok") do enough++; while (enough<60 && volumes(p,enough,ramWeeks({...p,race:addDays(p.start,7*enough-1)})).peak<a.need-.3);
  return {level,weeks:N,enough,peak:half(a.peak)};
}
const weeksTo = p => Math.floor(daysBetween(p.start,p.race)/7)+1;
const moonsFor = p => p.ram ? MOONS.find(([a,b]) => b>=p.start && a<=p.race) || null : null;
const ramWeeks = p => { const m = moonsFor(p); return w => !!m && addDays(p.start,7*w-4)>=m[0] && addDays(p.start,7*w-4)<m[1]; };

/* Which weekday does what: try every order and keep the one with the best spacing. */
function layout(p){
  const g = p.days.length-p.runs, q = p.runs>=3, gym = [[],["F"],["A","U"],["A","U","B"],["A","U","B","U"]][g], roles = [...(q?["Q"]:[]),...Array(p.runs-1-(q?1:0)).fill("E"),...gym], free = p.days.filter(d => d!==p.long);
  const hard = {L:1,Q:1,A:1,F:1}, run = {L:1,Q:1,E:1}, legs = {A:1,F:1,B:1}; let best = null, bs = -1e9;
  (function go(i,left,map){
    if (!left.length) { let s = 0; for (let d=0; d<7; d++) { const a = map[d], b = map[(d+1)%7], c = map[(d+2)%7];
        if (hard[a]&&hard[b]) s -= run[a]&&run[b] ? 24 : b==="L" ? 10 : a==="L" ? 6 : 8; if (legs[a]&&b==="L") s -= a==="B"?5:8; if (legs[a]&&b==="Q") s -= 4;
        if (run[a]&&run[b]) s -= 2; if (run[a]&&run[b]&&run[c]) s -= 3; if (legs[a]&&legs[b]) s -= 6; if (a==="U"&&b==="U") s -= 5; if ((a==="L"&&c==="Q")||(a==="Q"&&c==="L")) s -= 1; }
      if (s>bs) { bs = s; best = {...map}; } return; }
    const seen = {}; left.forEach((r,j) => { if (seen[r]) return; seen[r] = 1; go(i+1,left.filter((_,x)=>x!==j),{...map,[free[i]]:r}); });
  })(0,roles,{[p.long]:"L"});
  return best;
}
const RUNWALK = [[1,2],[1,1],[2,1],[3,1],[5,1],[8,1]];

function generate(p,fit){                      // fit = paces from logged runs. Distances always come from the answers, so they never shift
  const g = goalOf(p), N = weeksTo(p), kp = pacesFor(p), pc = fit || kp, mk = minPerKm(p), beginner = isNew(p), moonDates = moonsFor(p), inRam = ramWeeks(p), fasting = d => !!moonDates && d>=moonDates[0] && d<moonDates[1], dayOf = (w,r) => addDays(p.start,(w-1)*7+[0,1,2,3,4,5,6].find(i => map[i]===r)), vol = volumes(p,N,inRam), map = layout(p), K = p.kit, days = [];
  const easyTxt = pc ? span(...pc.easy)+" /km" : "Chatty pace", longTxt = pc ? span(...pc.long)+" /km" : "Slow and chatty";
  const talk = "You should be able to talk in full sentences.", w5 = r1(5+25/mk);
  const v2 = p.v===2, mayTrial = !beginner && p.runs>=3 && g.d>=10 && p.goal!=="fit", T = !v2 && mayTrial ? vol.weeks.findIndex((x,i) => x.kind==="cut" && N-i-1>=4 && x.L>=5 && !fasting(dayOf(i+1,"L")))+1 : 0;
  let act = v2 ? startKm(p) : Math.max(p.cur,p.longest,5), qn = 0, peakSrc = null, peakKm = 0, prevKm = 0, topL = 0, tried = false;
  for (let w=1; w<=N; w++) {
    const {kind,L} = vol.weeks[w-1], V = Math.min(vol.weeks[w-1].V,Math.max(act*1.18,act+2)), ram = kind==="ram", stage = beginner ? Math.min(6,Math.floor((w-1)*(N>10?.7:.9))+(p.longest>=2?2:0)) : 6, walk = RUNWALK[stage];
    const rw = walk ? ` Run ${walk[0]} min, walk ${walk[1]} min, and repeat.` : "";
    let Q = null;
    if (p.runs>=3 && !beginner && p.goal!=="fit" && kind==="build" && w>(p.cur>=25?1:2)+(p.gentle?2:p.push?-1:0) && !fasting(dayOf(w,"Q"))) {
      const n = Math.floor(qn/2), wu = "15 min easy warm-up", cd = "10 min easy cool-down";
      if (qn%2===0) { const m = Math.min(g.tempo,(p.cur<25?10:15)+n*3), km = half(25/mk+m/(kp?(kp.tempo[0]+kp.tempo[1])/120:mk*.88)), at = pc ? `at ${span(...pc.tempo)} per km` : "at a comfortably hard effort, where you can only say a few words";
        Q = {type:"tempo",title:`Tempo ${m} min`,line2:pc?span(...pc.tempo)+" /km":"Comfortably hard",details:`${wu}, ${m} min ${at}, ${cd}. About ${km} km in total.`,km}; }
      else { const [m,rest,reps] = p.cur<25 ? [400,"90 s",Math.min(8,4+n)] : g.d<=10 ? [800,"2 min",Math.min(6,3+n)] : [1000,"2 min",Math.min(5,3+n)], km = half(25/mk+reps*(m/1000+(m===400?.17:.23))), t = pc ? mmss(r5(pc.int*m/1000)) : null;
        Q = {type:"intervals",title:`Intervals ${reps}×${m} m`,line2:t?`${t} each, ${rest} jog`:`Hard, ${rest} jog`,details:`${wu}. ${reps} × ${m} m ${t?`in about ${t} each`:"at a hard but even effort"}, with a ${rest==="90 s"?"90 second":"2 minute"} easy jog between. ${cd[0].toUpperCase()+cd.slice(1)}. About ${km} km in total.`,km,short:`${reps}×${m}`}; }
      if (Q.km>V*.45 || Q.km>L+1.5 || Q.km+L+(p.runs-2)*3>V*1.1) Q = null; else qn++;
    }
    let nE = p.runs-1-(Q?1:0), low = beginner||V/p.runs<4?2:3, eKm = nE ? half(clamp((V-L-(Q?Q.km:0))/nE,Math.min(low,Math.max(2,L)),Math.max(2,Math.min(14,L*.85)))) : 0, lKm = Math.max(2,half(L)); let first = true;
    while (nE && eKm>2 && lKm+nE*eKm+(Q?Q.km:0)>Math.max(act*1.2,act+3)) eKm -= .5;      // rounding up short runs must not make a week jump
    let trial = T===w ? {km:half(w5),wu:15,cd:10} : null;
    if (v2 && kind==="cut") {                    // the easier week really is easier, also with a 5K trial in it. No room for the trial? Then a later easier week gets it
      const room = prevKm*.9;
      if (mayTrial && !tried && N-w>=4 && L>=5 && !fasting(dayOf(w,"L"))) trial = [[15,10],[10,5]].map(([wu,cd]) => ({km:half(5+(wu+cd)/mk),wu,cd})).find(x => x.km<=topL+1.5 && x.km+nE*Math.min(2,eKm)<=room) || null;
      if (trial) { tried = true; lKm = trial.km; }
      while (nE && eKm>2 && lKm+nE*eKm>room) eKm -= .5;
      while (!trial && lKm>Math.max(2,topL*.6) && lKm+nE*eKm>room) lKm -= .5;
    }
    if (kind!=="race") act = Math.max(act,lKm+nE*eKm+(Q?Q.km:0));
    prevKm = lKm+nE*eKm+(Q?Q.km:0); topL = Math.max(topL,lKm);
    for (let i=0; i<7; i++) {
      const date = addDays(p.start,(w-1)*7+i), to = daysBetween(date,p.race), fast = fasting(date), light = ram||fast, l2 = fast ? "After iftar" : null; let role = map[i], d;
      const rest = (line2,details) => ({type:"rest",title:"Rest",line2,details,km:0,gym:null});
      const easy = (km,strides) => ({type:"easy",title:`${walk?"Run/walk":"Easy"} ${km} km`,line2:l2||(walk?`${walk[0]} min on, ${walk[1]} off`:strides?"+ 4 strides":easyTxt),km,gym:null,
        details:`${walk?"Easy":"Easy run,"} ${km} km${fast?" after iftar":""}.${rw}${strides?" Then 4 strides: 20 seconds quick and relaxed, 60 seconds walking between.":walk?" Walk whenever you need to.":" "+talk}`});
      if (to<0) d = rest("Walk, eat well","Rest, walk and eat well. You did it!");
      else if (to===0) d = null;
      else if (!role) d = rest(to===1?"Hydrate, prep gear":w===N?"Save your energy":"Recharge",to===1?"Rest, hydrate and lay out your gear.":"Rest day. An easy walk is fine.");
      else if (to===1) d = rest("Hydrate, prep gear","Rest, hydrate and lay out your gear.");
      else if (role==="L"||role==="Q"||role==="E") {
        if (role==="L" && trial && to>5) d = {type:"trial",title:"5K time trial",line2:pc?`Around ${hms(r5(pc.p5*5))}`:"Hard but even",km:trial.km,gym:null,short:"5K trial",details:`${trial.wu} min easy warm-up, 5 km hard but even, ${trial.cd} min easy cool-down.${pc?` Aim for around ${hms(r5(pc.p5*5))}.`:""} Then log your 5 km time, and your prediction updates. About ${trial.km} km in total.`};
        else if (role==="L" && to>5) { d = {type:"long",title:`Long run ${lKm} km`,line2:l2||(walk?`${walk[0]} min on, ${walk[1]} off`:longTxt),km:lKm,gym:null,details:`Relaxed ${lKm} km${fast?" after iftar":""}.${rw} Go even slower for the first third.`}; if (lKm>=peakKm && kind!=="taper") { peakKm = lKm; peakSrc = date; } }
        else if (role==="Q" && Q && to>6) d = {gym:null,...Q};
        else if (to<=6) d = easy(clamp(Math.min(half(L*.8),eKm||3),2,5),false);
        else { d = easy(eKm,first && !beginner && !light && !Q && kind!=="taper" && w>1); first = false; }
      } else {
        const legs = role!=="U", key = K+(light && role==="A" ? "B" : role), mode = kind==="taper"||kind==="race" ? "taper" : light ? (legs?"two":"light") : kind==="cut" ? "light" : (w<=2&&!p.push||p.gentle&&w<=4) ? "w70" : "full";
        if (to<=(legs?5:3)) d = rest("Fresh legs","Rest. Keep your legs fresh for the big day.");
        else { const n = {A:["lowerA","Lower A"],U:["upper","Upper"],B:["lowerB","Lower B"],F:["full","Full body"]}[light&&role==="A"?"B":role];
          d = {type:n[0],title:n[1]+(mode==="taper"||mode==="light"||mode==="two"?", light":""),km:0,gym:key,mode,line2:{taper:"Half the sets",light:"Keep it easy",two:"2 sets each",w70:"About 70% load",full:legs?"2 reps in reserve":"30 to 60 min"}[mode],
            details:`${n[1]==="Upper"?"Upper body":n[1]==="Full body"?"Full body":"Lower body"} strength. ${{taper:"Half the sets, nothing heavy.",light:"A lighter session. Leave feeling fresh.",two:"Just 2 sets per exercise, nothing heavy.",w70:"Start at about 70% of what you could lift.",full:"Stop each set with 2 clean reps left."}[mode]}`}; }
      }
      if (!d) d = {type:"race",title:p.booked?"Race day!":`${g.d}K day!`,line2:p.booked?g.name.replace("Get fitter","Your big day"):"Your big day",km:g.d,gym:null,short:p.booked?"RACE!":"BIG DAY",details:raceText(p,g,pc)};
      days.push({date,...d});
    }
  }
  if (v2) {                                    // the last 7 days are lighter, whichever weekday the race is on
    const ri = days.findIndex(d => d.date===p.race), kms = a => a.reduce((s,d) => s+d.km,0), last = days.slice(Math.max(0,ri-7),ri), runs = last.filter(d => d.type==="easy"||d.type==="long");
    const top = Math.max(N>3 ? 0 : startKm(p),...Array.from({length:N-1},(_,i) => kms(days.slice(i*7,i*7+7).filter(d => d.type!=="race" && !last.includes(d)))));      // the biggest week before them
    while (kms(last)>top*.7) { const d = runs.filter(d => d.km>2).sort((a,b) => b.km-a.km || (a.type==="long")-(b.type==="long"))[0]; if (!d) break;
      const km = d.km-.5; d.title = d.title.replace(`${d.km} km`,`${km} km`); d.details = d.details.replace(`${d.km} km`,`${km} km`); d.km = km; }
    for (const d of runs.filter(d => d.type==="easy").reverse()) if (kms(last)>top*.75) Object.assign(d,{type:"rest",title:"Rest",line2:"Save your energy",details:"Rest day. An easy walk is fine.",km:0});
    const longs = days.filter(d => d.type==="long"); peakKm = Math.max(0,...longs.map(d => d.km)); peakSrc = longs.filter(d => d.km===peakKm).pop()?.date || null;
  }
  const pk = days.find(d => d.date===peakSrc); if (pk) { pk.key = true; if (!l2ram(pk)) pk.line2 = "Your longest run"; pk.details += " This is the longest run of your plan."; }
  const mid = days.find(d => d.type==="long" && d.km>=peakKm/2 && d.date>addDays(p.start,6) && d!==pk);
  return {own:true,days,race:p.race,start:p.start,taper:addDays(p.start,(N-g.tap)*7),weeks:N,ram:moonDates&&moonDates[0],eid:moonDates&&moonDates[1],mid:addDays(p.start,Math.max(1,Math.round((N-g.tap)*.45))*7),
    p,g,pc,dist:g.d,who:g.who,event:p.booked?"race day":"your big day",trial:days.find(d=>d.type==="trial")?.date||null,peak:peakSrc,peakKm,halfway:mid?mid.date:null,halfKm:mid?mid.km:0};
}
const l2ram = d => d.line2==="After iftar";
/* A dream time well beyond today's fitness is never used as a race pace. */
const tooFast = (p,pc) => !!(p.target && pc && p.target<pc.finish[0]*.96);
const goalPace = (p,g,pc) => p.target && !tooFast(p,pc) ? [p.target/g.d,p.target/g.d*1.03] : pc ? pc.finish.map(x => x/g.d) : null;
function raceText(p,g,pc){
  const gp = goalPace(p,g,pc), two = g.d>30 ? 30 : g.d>20 ? 15 : g.d>5 ? 7 : 3;
  return `${p.booked?"The big one":"Your big day. Run it solo, with friends, or at a local event"}: ${g.d} km. ${gp?`Start at ${mmss(r5(gp[1]))} per km or slower.`:"Start slower than feels natural."} Speed up only after ${two} km, and only if you feel good. Walk breaks are always allowed.`;
}
function pacingList(p,g,pc){
  const gp = goalPace(p,g,pc), two = g.d>30 ? 30 : g.d>20 ? 15 : g.d>5 ? 7 : 3, a = [gp?`Start at ${mmss(r5(gp[1]))} per km or slower`:"Start slower than feels natural",`0 to ${two} km: hold it steady, let people pass`,`After ${two} km: speed up only if I feel good`];
  if (gp) { const s = r5(gp[1]); a.push(`At ${mmss(s)} pace: ${[5,10,15,30].filter(k=>k<g.d).map(k=>`${k} km in ${hms(s*k)}`).concat(`finish in ${hms(s*g.d)}`).join(", ")}`); }
  return [...a,...(g.d>20?["Drink early, and walk through the water stops"]:[]),"Last km: arms up for the photo"];
}

/* Checks saved or imported answers. Anything odd = no profile. */
function cleanProfile(x){
  if (!x || typeof x!=="object") return null;
  const day = s => typeof s==="string" && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(toUTC(s)) && addDays(s,0)===s, n = (v,a,b) => typeof v==="number" && Number.isFinite(v) && v>=a && v<=b;
  if (!GOALS[x.goal] || !day(x.race) || !day(x.start) || wdi(x.start)!==0 || !n(x.cur,0,200) || !n(x.longest,0,60)) return null;
  const days = Array.isArray(x.days) ? [...new Set(x.days)].filter(d => Number.isInteger(d)&&d>=0&&d<7).sort((a,b)=>a-b) : [];
  if (days.length<2 || days.length>6 || !days.includes(x.long) || !Number.isInteger(x.runs) || x.runs<2 || x.runs>Math.min(days.length,maxRuns(x)) || days.length-x.runs>4) return null;
  const N = weeksTo(x); if (N<2 || N>MAXWEEKS) return null;
  const rt = x.rt && [5,10,21.1,42.2].includes(x.rt.d) && n(x.rt.s,600,36000) ? {d:x.rt.d,s:x.rt.s} : null;
  return {v:x.v===2?2:1,goal:x.goal,race:x.race,booked:!!x.booked,start:x.start,cur:x.cur,longest:x.longest,rt,days,long:x.long,runs:x.runs,kit:["g","d","b"].includes(x.kit)?x.kit:"g",target:n(x.target,600,43200)?x.target:null,gentle:!!x.gentle,ram:!!x.ram,...(["m","f"].includes(x.sex)?{sex:x.sex}:{}),...(Number.isInteger(x.age)&&n(x.age,13,99)?{age:x.age}:{}),...(x.push===true&&!x.gentle?{push:true}:{})};
}

/* A personal plan: hand-made days and texts, saved with someone's own data. Anything odd = no plan. */
function cleanPlan(x){
  try {
    if (!x || typeof x!=="object" || x.v!==1 || !Array.isArray(x.days) || x.days.length<8 || x.days.length>400) return null;
    const bad = () => { throw 0; }, tx = (v,n=300) => { if (typeof v!=="string") bad(); return v.replace(/[<>&"`]/g,"").slice(0,n); }, day = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v,0)===v ? v : bad(), has = (o,k) => Object.hasOwn(o,k) ? k : bad();
    const word = v => /^[a-zA-Z0-9]{1,12}$/.test(v) ? v : bad(), list = (a,f,n=40) => Array.isArray(a) && a.length<=n ? a.map(f) : bad(), row = (...f) => r => Array.isArray(r) && r.length===f.length ? r.map((v,i) => f[i](v)) : bad(), km = v => typeof v==="number" && v>=0 && v<=300 ? v : bad();
    const first = day(x.days[0].date), days = x.days.map((d,i) => { const o = {date:addDays(first,i),type:has(TYPES,d.type),title:tx(d.title,60),line2:tx(d.line2,60),details:tx(d.details,600),km:km(d.km),gym:d.gym==null?null:has(GYM,d.gym)}; if (d.date!==o.date) bad();
      if (o.gym) o.mode = has(MODES,d.mode); if (d.short!=null) o.short = tx(d.short,20); if (d.kmText!=null) o.kmText = tx(d.kmText,12); if (d.key) o.key = true; if (d.optional) o.optional = true; return o; });
    const inside = v => days.some(d => d.date===day(v)) ? v : bad(), race = inside(x.race), start = inside(x.start), taper = inside(x.taper), moons = x.ram!=null; if (days.filter(d => d.type==="race").map(d => d.date).join()!==race || start>=race) bad();
    const at = v => ["start","taper",...(moons?["ram","eid"]:[])].includes(v) ? v : inside(v), rule = v => /^(any|ram|run10|gym10|weeks\d+|km\d+)$/.test(v) ? v : String(v).split("+").map(inside).join("+");
    return {v:1,race,start,taper,ram:moons?day(x.ram):null,eid:moons?day(x.eid):null,dist:km(x.dist),who:tx(x.who,40),event:tx(x.event,40),title:tx(x.title,40),about:tx(x.about),days,paces:Object.fromEntries(Object.entries(x.paces).map(([k,v]) => [has(TYPES,k),tx(v,60)])),
      rows:list(x.rows,row(word,tx,tx,tx)),times:list(x.times,row(tx,tx,tx)),strip:list(x.strip,row(tx,tx)),pacing:list(x.pacing,v => tx(v)),rules:list(x.rules,v => tx(v)),road:list(x.road,row(at,word,tx,tx,word)),badges:list(x.badges,row(word,tx,tx,rule)),dated:list(x.dated,inside)};
  } catch(e) { return null; }
}
