/* ===================== welcome questions ===================== */
const BACKUP = KEY+"-before";                 // the plan you had before switching
let Z = null, zs = 0, zErr = "", zEdit = false;
const STEPS = ["you","goal","now","days","health","review"], SEE = STEPS.length-1;
let zOne = "";                                 // changing one answer from the overview: "goal", "date" or a step. "" = going through all of them
const nextMonday = () => { const t = today(); return wdi(t)===0 ? t : addDays(monday(t),7); };
function openWizard(edit,one){
  if (demo) edit = false;
  const p = S.profile; zEdit = !!edit; zErr = "";
  Z = {name:demo?"":S.name,goal:"",booked:true,race:"",weeks:12,cur:"",longest:"",rd:0,rh:"",rm:"",rs:"",days:[],long:null,mode:"run",runs:3,kit:"g",th:"",tm:"",health:null,hk:[],ack:false,soft:false,ram:false,start:nextMonday(),sex:"",age:"",how:"days",times:null,usual:"",own:false,push:false};
  if (edit && p) { const h = s => [Math.floor(s/3600)||"",Math.floor(s/60)%60,s%60];
    Object.assign(Z,{goal:p.goal,booked:p.booked,race:p.booked?p.race:"",weeks:weeksTo(p),cur:p.cur,longest:p.longest,days:[...p.days],long:p.long,longSet:true,mode:p.runs<p.days.length?"both":"run",runs:p.runs,kit:p.kit,soft:p.gentle,ram:p.ram,start:p.start,sex:p.sex||"",age:p.age||"",how:"km",push:!!p.push});
    if (p.rt) [Z.rd,[Z.rh,Z.rm,Z.rs]] = [p.rt.d,h(p.rt.s)]; if (p.target) [Z.th,Z.tm] = h(p.target); }
  zOne = ""; zs = edit ? SEE : 0; if (edit && one) zGoto(one); else drawWizard(true); if (!$("#wiz").open) $("#wiz").showModal();
}
const zNum = v => v==="" || v==null ? NaN : Number(String(v).replace(",","."));
const zTime = (h,m,s) => (zNum(h)||0)*3600+(zNum(m)||0)*60+(zNum(s)||0);
function zProfile(){                          // the answers so far as a profile, or null
  const cur = zNum(Z.cur), days = [...Z.days].sort((a,b)=>a-b), rt = Z.rd ? {d:Z.rd,s:zTime(Z.rh,Z.rm,Z.rs)} : null, tg = Z.booked && Z.goal!=="fit" ? zTime(Z.th,Z.tm,0) : 0;
  let start = Z.start, race = Z.booked ? Z.race : addDays(start,(Z.weeks-1)*7+(Z.long??5)); if (!race) return null;
  if (weeksTo({start,race})>MAXWEEKS) start = addDays(monday(race),-7*(MAXWEEKS-1));
  return cleanProfile({v:2,goal:Z.goal,race,booked:Z.booked,start,cur,longest:zNum(Z.longest),rt,days,long:Z.long,runs:Z.mode==="both"?Z.runs:days.length,kit:Z.kit,target:tg||null,gentle:Z.soft,ram:Z.ram&&zRam(),sex:Z.sex,age:zNum(Z.age),push:Z.push&&zMayPush()});
}
/* How much someone runs: days a week x a usual run. Easier to remember than a weekly total, so it's closer to the truth. */
function zKm(){ if (Z.how!=="days" || Z.times===null) return; if (!Z.times) { Z.cur = Z.longest = "0"; Z.rd = 0; return; } const u = zNum(Z.usual); Z.cur = u>0 ? String(half(Z.times*u)) : ""; }
const zDates = () => ({start:Z.start,race:Z.booked ? Z.race : addDays(Z.start,(Z.weeks-1)*7+(Z.long??5))});
const zRam = () => { const d = zDates(); return !!d.race && !!moonsFor({...d,ram:true}); };       // only ask about Ramadan when the plan meets it
const zAge = () => zNum(Z.age), zMax = () => Math.min(zAge()>=60 ? 5 : 6,maxRuns({cur:zNum(Z.cur)||0,longest:zNum(Z.longest)||0}));      // from 60 on, muscles need longer between runs
const zFix = () => { const n = Z.days.length, m = Math.min(zMax(),n-1), lo = Math.max(2,n-4); if (Z.mode==="both") Z.runs = clamp(Z.runs,lo,Math.max(lo,m)); return [lo,m]; };
/* Going on with too little time is someone's own choice, but not under 18 and not with a health "yes". */
/* A challenging start needs a runner between 18 and 59 who already runs, no health "yes", and speed or gym days it can change. */
const zMayPush = () => { const p = {cur:zNum(Z.cur)||0,longest:zNum(Z.longest)||0}, gym = Z.mode==="both"; return zAge()>=18 && zAge()<60 && !Z.health && !isNew(p) && (gym || Z.goal!=="fit" && Z.days.length>=3); };
const zMayOwn = () => zAge()>=18 && !Z.health;
function zCheck(){                            // what still needs fixing on this step ("" = all good)
  zKm(); const s = STEPS[zs], cur = zNum(Z.cur), lo = zNum(Z.longest), n = Z.days.length, m = zMax();
  if (s==="you") { if (!Z.sex) return "Pick male or female."; if (!(Number.isInteger(zAge())&&zAge()>=13&&zAge()<=99)) return zAge()<13 && zAge()>0 ? "Race Day is made for ages 13 and up." : "Add your age in years."; }
  if (s==="goal" && !Z.goal) return "Pick what you're training for.";
  if (s==="goal" && Z.goal==="full" && zAge()<18) return "Most marathons only take runners from 18. Pick a shorter goal for now.";
  if (s==="goal" && Z.booked) { if (!Z.race || isNaN(toUTC(Z.race))) return "Add your race date, or choose \"No race yet\"."; if (Z.race<=today()) return "That date has passed. Pick a later one."; const w = weeksTo({start:Z.start,race:Z.race});
    if (w<2) return `That's too close to train for. Your plan would start on ${nice(Z.start)}, so pick a date at least a week after that.`; if (w>60) return "That's more than a year away. Pick a closer race, or choose \"No race yet\"."; }
  if (s==="goal" && Z.booked && Z.goal!=="fit" && zTime(Z.th,Z.tm,0)) { const k = zTime(Z.th,Z.tm,0)/GOALS[Z.goal].d; if (k<165||k>780) return "That goal time doesn't look right. Check the hours and minutes."; }
  if (s==="now") { if (Z.how==="days" && Z.times===null && Z.cur==="") return "Pick how many days you run. If you don't run yet, pick 0.";
    if (Z.how==="days" && Z.times && !(zNum(Z.usual)>0&&zNum(Z.usual)<=60)) return "Add how long your usual run is, in km."; if (Z.how==="days" && Z.times && lo<zNum(Z.usual)) return "Your longest run can't be shorter than your usual one.";
    if (!(cur>=0&&cur<=200)) return "Add your km per week. If you don't run yet, write 0."; if (!(lo>=0&&lo<=60)) return "Add your longest recent run in km. If you don't run yet, write 0.";
    if (cur===0 && lo>5) return "You did a longer run last month, so your normal week is more than 0. Add your average km per week.";
    if (cur>0 && lo<cur/7) return "Your longest run looks too short for that many km a week. Check both numbers."; if (cur>0 && lo>cur*2 && lo>5) return "Your longest run is much more than you run in a normal week. Use your longest run from the last month.";
    if (Z.rd) { const t = zTime(Z.rh,Z.rm,Z.rs), k = t/Z.rd; if (!t) return "Add your fastest time, or choose \"None\" or \"No\"."; if (k<165||k>780) return `That's ${mmss(k)} per km, which doesn't look right. Check the hours, minutes and seconds.`; } }
  if (s==="days") { if (n<2) return "Pick at least 2 days."; if (n>6) return "Keep at least one rest day. That's when you get stronger."; if (!Z.days.includes(Z.long)) return "Pick a day for your long run.";
    if (Z.mode==="run" && n>m) return `Right now, ${m} running days is the safe maximum for you. Add gym, or pick fewer days.`; if (Z.mode==="both" && n<3) return "Running plus gym needs at least 3 training days. Add one more."; zFix(); }
  if (s==="health") { if (Z.health===null) return "Answer the health question first. It keeps your plan safe."; if (Z.health && !Z.ack) return "Please check with a doctor or physio first, then tick the box."; }
  return "";
}
const zPick = (k,v,label,on,extra="") => `<button type="button" id="z-${k}-${v}" data-z="${k}" data-v="${v}" aria-pressed="${on}">${label}${extra?`<small>${extra}</small>`:""}</button>`;
const zIn = (k,label,attrs="",unit="") => `<label class="zin"><span>${label}</span><input type="number" inputmode="decimal" id="z-${k}" data-zi="${k}" value="${esc(Z[k])}" min="0" ${attrs}>${unit?`<b>${unit}</b>`:""}</label>`;
const HEALTH = () => [["pain","Injury or pain"],["cond","Heart or other condition"],...(Z.sex==="m" ? [] : [["preg","Pregnant"],["baby","Had a baby recently"]])];      // men aren't asked about pregnancy
const zDays = d => [...d].sort((a,b)=>a-b).map(i => LANG==="ar" ? (arabic?.tr(WD[i])??WD[i]) : WD[i]).join(LANG==="ar" ? "، " : ", ");
const zKmLine = () => { zKm(); return Z.how==="days" && Z.times && zNum(Z.cur)>0 ? `That's about ${zNum(Z.cur)} km a week.` : ""; };
const zStep = (k,label,max) => `<div class="zstep"><label for="z-${k}">${label}</label><div><button type="button" id="z-less-${k}" data-z="less" data-v="${k}" aria-label="Less">−</button><input type="number" inputmode="decimal" id="z-${k}" data-zi="${k}" value="${esc(Z[k])}" min="0" max="${max}" step="any" placeholder="0"><button type="button" id="z-more-${k}" data-z="more" data-v="${k}" aria-label="More">+</button><b>km</b></div></div>`;
/* Only distances someone really runs now: a 5K for a 6 km runner, a 10K too from 10 km on. */
const zFast = () => { const l = zNum(Z.longest)||0, L = [[5,"5K",5],[10,"10K",10],[21.1,"Half",16],[42.2,"Marathon",30]].filter(([v,,min]) => l>=min || Z.rd===v); if (!L.length) return "";
  return `<p class="flabel">${L.length===1 && L[0][0]===5?"Do you know your fastest recent 5K?":"Which fastest recent time do you know?"}</p><p>From the last 3 months. It makes your paces more exact.</p><div class="picks ${L.length===2?"three3":"two2"}">${L.map(([v,n]) => zPick("rd",v,L.length===1&&v===5?"Yes":n,Z.rd===v)).join("")}${zPick("rd",0,L.length===1&&L[0][0]===5?"No":"None",!Z.rd)}</div>${Z.rd?`<div class="ztime" role="group" aria-label="Your time">${zIn("rh","Hours",'max="9"')}${zIn("rm","Min",'max="59"')}${zIn("rs","Sec",'max="59"')}</div>`:""}`; };
const goalTile = ([v,n,x]) => zPick("goal",v,n,Z.goal===v,x);
const STEP = {
  you:() => `<h2 tabindex="-1" id="z-h">First, a bit about you</h2><p>${zOne?"Your age decides how much rest you get.":`5 short steps, about a minute. Your answers are saved on this device${CLOUD?", and in the free account you make at the end":""}.`}</p>
    <label class="f" for="z-name">What's your name?</label><input type="text" id="z-name" data-zi="name" maxlength="24" autocomplete="given-name" value="${esc(Z.name)}">
    <p class="flabel">Are you male or female?</p><div class="picks two2">${zPick("sex","m","Male",Z.sex==="m")}${zPick("sex","f","Female",Z.sex==="f")}</div>
    ${zIn("age","How old are you?",'max="99" step="1"')}
    ${zOne?"":`<div class="zlinks two2">${CLOUD&&!user&&(demo||!S.asked)?`<button type="button" class="linky" id="z-acct" data-act="signin">I already have an account</button>`:""}<button type="button" class="linky" id="z-file" data-act="import">Open a backup</button></div>`}`,
  goal:() => { const goals = `<div class="picks two2">${[["5k","5K","A great first goal"],["10k","10K","A real challenge"],["half","Half marathon","21.1 km"],["full","Marathon","42.2 km, needs a solid base"]].map(goalTile).join("")}</div><div class="picks one">${goalTile(["fit","Just getting fitter","Easy running, no speed sessions"])}</div>`;
    const date = `<div class="picks two2">${zPick("booked",1,"I have a race date",Z.booked)}${zPick("booked",0,"No race yet",!Z.booked)}</div>
    ${Z.booked?`<label class="f" for="z-race">Race date</label><input type="date" id="z-race" data-zi="race" value="${Z.race}" min="${addDays(Z.start,7)}" max="${addDays(Z.start,419)}">${Z.goal&&Z.goal!=="fit"?`<details class="zmore" ${Z.th||Z.tm?"open":""}><summary>Add a dream finish time</summary><div class="ztime" role="group" aria-label="Goal time">${zIn("th","Hours",'max="9"')}${zIn("tm","Min",'max="59"')}</div></details>`:""}`
      :`<p class="flabel">How long do you want to train?</p><div class="picks three3">${[8,10,12,16,20].map(w=>zPick("weeks",w,w+" weeks",Z.weeks===w)).join("")}</div><p>You'll finish with your own big day.</p>`}`;
    if (zOne==="date") return `<h2 tabindex="-1" id="z-h">When's the big day?</h2>${date}`;
    return `<h2 tabindex="-1" id="z-h">What are you training for?</h2>${goals}${Z.goal&&zOne!=="goal"?`<h3 class="zsub">When's the big day?</h3>${date}`:""}`; },
  now:() => `<h2 tabindex="-1" id="z-h">How much do you run now?</h2><p>Think of the last month. Be honest, not heroic.</p>
    ${Z.how==="days"?`<p class="flabel">How many days a week do you run?</p><div class="zdays">${[0,1,2,3,4,5,6].map(i=>`<button type="button" id="z-times-${i}" data-z="times" data-v="${i}" aria-pressed="${Z.times===i}">${i}</button>`).join("")}</div>
      ${Z.times===0?`<p class="msg">Great, everyone starts at zero. Your plan begins with short runs and walking breaks.</p>`:Z.times?`${zStep("usual","A usual run",60)}${zStep("longest","Longest run in the last month",60)}<p class="zkm" id="z-km" role="status">${zKmLine()}</p>`:""}
      ${Z.times===0?"":`<button type="button" class="linky" id="z-how-km" data-z="how" data-v="km">I know my km per week</button>`}`
    :`${zStep("cur","A normal week",200)}${zStep("longest","Longest run in the last month",60)}<button type="button" class="linky" id="z-how-days" data-z="how" data-v="days">Work it out from my days</button>`}
    <div id="z-fast" class="zfast">${Z.how==="km"||Z.times?zFast():""}</div>`,
  days:() => { const n = Z.days.length, [lo,m] = zFix();
    return `<h2 tabindex="-1" id="z-h">Which days can you train?</h2><div class="zdays">${WD.map((d,i)=>`<button type="button" id="z-days-${i}" data-z="days" data-v="${i}" aria-pressed="${Z.days.includes(i)}" aria-label="${WDL[i]}">${d}</button>`).join("")}</div>
    ${n<2?`<p>Runs and gym together. Leave at least one rest day.</p>`:`<p class="flabel">Which one is best for your long run?</p><div class="zdays">${[...Z.days].sort((a,b)=>a-b).map(i=>`<button type="button" id="z-long-${i}" data-z="long" data-v="${i}" aria-pressed="${Z.long===i}" aria-label="Long run on ${WDL[i]}">${WD[i]}</button>`).join("")}</div>
    <p class="flabel">Only running, or gym too?</p><div class="picks two2">${zPick("mode","run","Only running",Z.mode==="run")}${zPick("mode","both","Running and gym",Z.mode==="both")}</div>
    ${Z.mode==="both"&&n>=3?`<p class="flabel">You train ${n} days. How many should be runs?</p><div class="picks two2">${Array.from({length:Math.max(1,m-lo+1)},(_,i)=>lo+i).map(r=>zPick("runs",r,plural(r,"run"),Z.runs===r,"+ "+plural(n-r,"gym day"))).join("")}</div>
      <p class="flabel">What can you use?</p><div class="picks three3">${[["g","Full gym"],["d","Dumbbells"],["b","Just my body"]].map(([v,x])=>zPick("kit",v,x,Z.kit===v)).join("")}</div>`:""}`}`; },
  health:() => `<h2 tabindex="-1" id="z-h">Does any of this fit you now?</h2><p>Tap all that fit. This is only used now and never saved.</p><div class="picks two2">${HEALTH().map(([k,t])=>zPick("hk",k,t,Z.hk.includes(k))).join("")}</div><div class="picks one">${zPick("health",0,"None of these",Z.health===false)}</div>
    ${Z.health?`<div class="msg">${Z.hk.includes("preg")?`<p>Your doctor or midwife decides if you can keep running while pregnant. A race plan isn't made for pregnancy, so slow down or stop whenever something feels off.</p>`:""}${Z.hk.includes("baby")?`<p>Health guidance says to wait about 12 weeks after birth before you run again. Check with your doctor or midwife first.</p>`:""}${Z.hk.some(k=>k==="pain"||k==="cond")?`<p>Please talk to a doctor or physio before you start. An app can't check if running is safe for you.</p>`:""}</div><label class="zack"><input type="checkbox" id="z-ack" data-zi="ack" ${Z.ack?"checked":""}><span>I've checked with a professional, or I will before my first workout</span></label>`:""}
    ${zRam()?`<p class="flabel">Your plan meets Ramadan. Make it lighter then?</p><div class="picks two2">${zPick("ram",1,"Yes",Z.ram)}${zPick("ram",0,"No",!Z.ram)}</div>`:""}
    ${zAge()<18?`<p>Under 18? Go through your plan with a parent or coach.</p>`:""}`,
  review:() => { const p = zProfile(); if (!p) return `<h2 tabindex="-1" id="z-h">Something's missing</h2><p>Tap an answer to check it.</p>${zRows(null)}`;
    const c = checkTime(p), g = goalOf(p), no = c.level==="no"; if (no && !Z.own) return `<h2 tabindex="-1" id="z-h">That's sooner than I'd advise</h2><p class="msg">From where you are now, ${plural(c.weeks,"week")} isn't enough for a ${g.name.toLowerCase()}. ${c.enough<60?`You'd need about ${c.enough} weeks, so a race around ${nice(addDays(p.start,c.enough*7-1))} ${addDays(p.start,c.enough*7-1).slice(0,4)} or later.`:"Build up with a shorter goal first."}</p>
      <div class="zlinks two2"><button type="button" class="btn lime" id="z-goto2" data-z="goto" data-v="date">Change the date</button><button type="button" class="btn lime" id="z-goto1" data-z="goto" data-v="goal">Change my goal</button>${zEdit&&(Z.health===null||isNaN(zAge()))||zMayOwn()?`<button type="button" class="btn wide" id="z-own" data-z="own" data-v="1">Go on at my own risk</button>`:""}</div>
      ${zMayOwn()||zEdit&&Z.health===null?`<p>If you go on, your training still grows slowly. The risky part is race day itself.</p>`:`<p>${zAge()<18?"Going on at your own risk is only for 18 and over.":"With your health answer, please pick more time or a shorter goal."}</p>`}`;
    const o = generate(p), w1 = o.days.slice(0,7), tgt = tooFast(p,o.pc);
    return `<h2 tabindex="-1" id="z-h">${zEdit?"Change your plan":`${Z.name.trim()?esc(Z.name.trim())+", your":"Your"} plan is ready`}</h2><p>${zEdit?"Tap only what you want to change. The rest stays.":"Tap any answer to change it."}</p>
      ${no?`<p class="msg">You're going on at your own risk. Your longest run before the day will be ${o.peakKm} km, and the day itself is ${g.d} km. Take walk breaks, and stop if something hurts.</p>`:""}${c.level==="tight"?`<p class="msg">Time is a bit tight. Your longest run will be ${o.peakKm} km, so plan some walk breaks on the day. About ${c.enough} weeks would be more comfortable.</p>`:""}${tgt?`<p class="msg">Your dream time is ambitious. Right now you're closer to ${hms(o.pc.finish[0])} to ${hms(o.pc.finish[1])}, so your training and race paces fit you today, not the dream. Log your runs, and when you get faster I'll suggest faster paces.</p>`:""}
      ${zRows(p)}
      <p class="flabel">How should your first weeks feel?</p><div class="picks ${zMayPush()?"three3":"two2"}">${zPick("soft",1,LANG==="ar"?"خفيفة":"Easy",Z.soft)}${zPick("soft",0,"Normal",!Z.soft&&!p.push)}${zMayPush()?zPick("soft",2,"Challenging",!!p.push):""}</div>${p.push?`<p>Your first weeks get harder, not longer: speed and full gym weights come sooner, and your km still grow slowly.</p>`:""}${zAge()>=60&&Z.soft?`<p>From 60 on, your body needs more rest between runs, so I start you easier.</p>`:""}
      <h3 class="zsub">Your plan</h3><ul class="ex"><li><span>Starts</span><b>${nice(p.start)}</b></li><li><span>Length</span><b>${plural(o.weeks,"week")}</b></li><li><span>Longest run</span><b>${o.peakKm} km</b></li><li><span>Easy pace</span><b>${o.pc?span(...o.pc.easy)+" /km":"By feel"}</b></li></ul>
      <details class="zmore" id="z-week"><summary>See your first week</summary><ul class="ex">${w1.map(d=>`<li><span>${WDL[wdi(d.date)]}</span><b>${esc(d.title)}</b></li>`).join("")}</ul></details>
      ${zEdit?`<p>Your ticks and notes stay on their dates. Swapped days and accepted plan changes go back to normal.</p>`:""}`; }
};
/* The overview: every answer is a button that opens only that question. */
function zRows(p){
  const g = Z.goal && (p ? goalOf(p) : GOALS[Z.goal]), cur = zNum(Z.cur), gym = Z.mode==="both" ? Z.days.length-Z.runs : 0, runs = Z.days.length-gym;
  const row = (k,t,v) => `<li><button type="button" id="z-row-${k}" data-z="goto" data-v="${k}"><span>${t}</span><b>${v}</b><i aria-hidden="true">›</i></button></li>`;
  return `<ul class="zrows">${row("goal","Goal",g?g.name:"")}${row("date",Z.booked?"Race day":"Your big day",p?`${nice(p.race)} ${p.race.slice(0,4)}`:"")}${row("now","Running now",cur>0?`${cur} km a week`:"Not yet")}${row("days","Training days",Z.days.length>5?plural(Z.days.length,"day"):`<span translate="no">${zDays(Z.days)}</span>`)}${row("health",zRam()?"Health and Ramadan":"Health",Z.health===null?"Any change?":Z.health?"Checked":"All good")}${row("you","About you",Z.sex&&zAge()?`<span>${Z.sex==="m"?"Male":"Female"}</span>${LANG==="ar"?"،":","} <span translate="no">${zAge()}</span>`:"Add your age")}</ul>`;
}
const zWell = () => { Z.ack = false; if (Z.auto) Z.soft = Z.auto = false; };      // the easier start that came with a health answer goes away with it
function zGoto(k){ zOne = k; zs = STEPS.indexOf(k==="date" ? "goal" : k); drawWizard(true); }
function drawWizard(moved){
  const f = document.activeElement?.id, s = STEPS[zs], last = s==="review", p = last ? zProfile() : null, okay = !last || (p && (Z.own || checkTime(p).level!=="no")), open = moved ? [] : [...document.querySelectorAll("#wiz details[open]")].map(d => d.id);
  $("#wiz").innerHTML = `<form id="z-form" novalidate><div class="ztop"><span>${zOne||zEdit?"Your answers":last?"All done":`Step ${zs+1} of ${SEE}`}</span><button type="button" class="x" data-act="wizclose" id="z-x" aria-label="Close">✕</button></div>${zOne||zEdit?"":`<div class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${SEE}" aria-valuenow="${Math.min(zs+1,SEE)}"><i style="width:${Math.min(zs+1,SEE)/SEE*100}%"></i></div>`}
    <div class="zbody">${STEP[s]()}</div><p class="zerr" id="z-err" role="alert">${zErr}</p><div class="znav">${zs&&!zOne&&!zEdit?`<button type="button" class="btn" id="z-back" data-z="back">Back</button>`:""}${okay?`<button type="submit" class="btn lime" id="z-next">${last?(zEdit?"Update my plan":"Start training"):zOne?"Done":"Next"}</button>`:""}</div></form>`;
  for (const i of open) { const d = i && document.getElementById(i); if (d) d.open = true; }
  if (moved) { $("#wiz").scrollTop = 0; $("#z-h")?.focus(); } else if (f) document.getElementById(f)?.focus({preventScroll:true});
}
function zClick(k,v){
  zErr = ""; const n = Number(v);
  if (k==="back") { zs--; return drawWizard(true); } if (k==="goto") return zGoto(v);
  if (k==="own") { if (isNaN(zAge()) || !Z.sex) return zGoto("you"); if (Z.health===null) { zGoto("health"); zErr = "Answer the health question first. It keeps your plan safe."; return drawWizard(); } Z.own = zMayOwn(); return drawWizard(true); }
  if (["goal","booked","weeks"].includes(k)) Z.own = false;
  if (k==="hk") { Z.hk = Z.hk.includes(v) ? Z.hk.filter(x => x!==v) : [...Z.hk,v]; Z.health = Z.hk.length ? true : null; if (Z.health) { Z.push = false; if (!Z.soft) Z.soft = Z.auto = true; Z.own = false; } else zWell(); return drawWizard(); }
  if (k==="sex") { Z.sex = v; if (v==="m" && Z.hk.some(x => x==="preg"||x==="baby")) { Z.hk = Z.hk.filter(x => x!=="preg"&&x!=="baby"); if (!Z.hk.length) { Z.health = null; zWell(); } } return drawWizard(); }
  if (k==="times") { Z.times = n; if (Z.longest==="0") Z.longest = ""; zKm(); return drawWizard(); }
  if (k==="more"||k==="less") { const now = zNum(Z[v]), up = k==="more", max = v==="cur" ? 200 : 60; Z[v] = String(isNaN(now) ? (up ? (v==="longest" && zNum(Z.usual)>0 ? Z.usual : v==="cur" ? 10 : 3) : 0) : clamp(up ? Math.floor(now)+1 : Math.ceil(now)-1,0,max)); Z.own = false; zKm(); return drawWizard(); }
  if (k==="how") { zKm(); Z.how = v; return drawWizard(); }
  if (k==="days") { Z.days = Z.days.includes(n) ? Z.days.filter(d=>d!==n) : [...Z.days,n]; if (!Z.longSet || !Z.days.includes(Z.long)) Z.long = Z.days.includes(5) ? 5 : Z.days.includes(6) ? 6 : Z.days.length ? Math.max(...Z.days) : null; }
  else if (k==="long") { Z.long = n; Z.longSet = true; } else if (k==="booked"||k==="ram") Z[k] = !!n; else if (k==="soft") { Z.soft = n===1; Z.push = n===2; Z.auto = false; } else if (k==="health") { Z.health = !!n; if (n) Z.soft = true; else { Z.hk = []; zWell(); } }
  else Z[k] = ["goal","mode","kit"].includes(k) ? v : n;
  drawWizard();
}
/* Sets and weights are saved by an exercise's place in the list, so they can't stay on a date that gets another list when the answers change.
   A session someone really did is kept as their own workout on that date, with its real exercises. Weights only typed ahead move along when the new list has the same exercise. */
function gymLogs(){
  return Object.entries(S.gym).filter(([k]) => DAY[k]).map(([date,log]) => { const d = DAY[date].mine ? DAY[date].plan0 : DAY[date]; return {date,log,d,base:d.gym ? GYM[d.gym].list : [],list:d.gym ? dayList(d) : [],done:isDone(DAY[date])}; }).filter(o => o.list.length);
}
/* The exercises someone swapped to, up to today: {the plan's exercise: the chosen one}. Read as saved, also while swapping is switched off. */
function swapsNow(){ const o = {}; for (const d of PLAN) if (d.gym && d.date<=today()) GYM[d.gym].list.forEach((e,i) => { const n = S.gym[d.date]?.[i]?.n; if (n) o[e.n] = n; }); return o; }
function keepGym(logs,swaps){                  // after the new plan is loaded
  for (const {date,log,d,base,list,done} of logs) { const day = DAY[date], now = day?.mine ? day.plan0 : day, next = now?.gym ? GYM[now.gym].list : [];
    if (same(next.map(e => e.n),base.map(e => e.n))) continue;
    delete S.gym[date]; const L = Object.values(log), used = L.some(e => e.s?.some(Boolean)) || (date<=today() || done) && L.some(e => e.w!=null);
    if (used && !day?.mine && date!==RACE) { S.mine = {...S.mine,["mlog"+date.replace(/-/g,"")]:{d:date,k:"gym",n:d.title.replace(/, light$/,""),in:1,...(done?{done:1}:{}),x:list.map((e,i) => ({...cleanSets(log[i]||{}),n:e.n,sets:exSets(e,d),reps:e.reps,...(e.kg===false?{kg:false}:{})}))}}; continue; }
    const left = Object.entries(log).filter(([i]) => base[i]).map(([i,q]) => ({q,n:q.n||base[i].n})), put = (i,k,n) => { const {n:_,...q} = left.splice(k,1)[0].q; (S.gym[date] ??= {})[i] = n ? {...q,n} : q; };
    next.forEach((e,i) => { const k = left.findIndex(o => o.n===e.n); if (k>=0) put(i,k); });
    next.forEach((e,i) => { if (S.gym[date]?.[i]) return; const k = left.findIndex(o => o.q.n && altsOf(now.gym,i).includes(o.n)); if (k>=0) put(i,k,left[k].n); }); }
  const has = swapsNow();                      // a chosen exercise stays chosen where the new plan still offers it
  for (const [b,n] of Object.entries(swaps)) { if ((has[b]||b)===n) continue;
    for (const d of PLAN) { if (!d.gym || d.date<today()) continue; const i = GYM[d.gym].list.findIndex(e => e.n===b); if (i<0) continue;
      const own = S.gym[d.date]?.[i]; if (!own?.n && !hasSets(own) && (n===b || altsOf(d.gym,i).includes(n))) { (S.gym[d.date] ??= {})[i] = {s:[],w:null,n}; break; } if (own?.n) break; } }
  swapIn();
}
/* The sun from the app icon. It rises when a plan is made or changed, and peeks over the one answer that was changed. Only transforms and opacity move. */
const SUN = `<svg viewBox="0 0 512 512" aria-hidden="true" style="overflow:visible"><clipPath id="sunc"><circle cx="256" cy="256" r="250"/></clipPath><circle cx="256" cy="256" r="250" fill="#dc5539"/><g clip-path="url(#sunc)"><path d="M0 92Q256 48 512 92V160Q256 116 0 160Z" fill="#fffaf2"/><path d="M0 114Q256 70 512 114V138Q256 94 0 138Z" fill="#26336b"/></g><g class="eyes" style="transform-origin:256px 226px"><circle cx="190" cy="226" r="50" fill="#fffaf2"/><circle cx="322" cy="226" r="50" fill="#fffaf2"/><g class="pup" fill="#17183a"><circle cx="190" cy="226" r="25"/><circle cx="322" cy="226" r="25"/></g></g><path d="M214 306Q256 372 298 306Z" fill="#17183a" stroke="#17183a" stroke-width="12" stroke-linejoin="round"/></svg>`;
const moves = () => !calm.matches && !!document.body.animate, BOUNCE = "cubic-bezier(.3,1.5,.5,1)";
const glide = (e,k,delay,duration,easing="cubic-bezier(.2,.8,.2,1)") => e.animate(k,{delay,duration,easing,fill:"both"});
function sunrise(big,title,sub,show){          // show() changes the page once the sky covers it, then the sun rises away and leaves the new page
  if (!moves()) return show(false);
  const e = $("#dawn"), k = big ? 1.4 : 1; let ready = false, gone = false, t;
  e.innerHTML = `<div class="sky"><div class="rays" aria-hidden="true">${[-66,-44,-22,0,22,44,66].map(a => `<i style="transform:rotate(${a}deg) translateY(-68em)"></i>`).join("")}</div>${SUN}<div class="say"><h2 id="dawn-h">${title}</h2><p>${sub}</p></div></div>`;
  const q = x => e.querySelector(x), sky = q(".sky"), end = () => { if (e.open) e.close(); e.innerHTML = ""; if (!$("#acct").open) gateSoon(300); };
  const leave = () => { if (gone || !ready) return; gone = true; clearTimeout(t); glide(sky,[{transform:"none"},{transform:"translateY(calc(-100% - 46em))"}],0,big?850:650,"cubic-bezier(.6,0,.35,1)").onfinish = end; };
  e.onclick = ev => { ev.stopPropagation(); leave(); }; e.onkeydown = ev => { if (ev.key==="Enter" || ev.key===" ") { ev.preventDefault(); leave(); } }; e.oncancel = ev => { ev.preventDefault(); leave(); };
  e.onclose = () => { if (!e.open && ready && e.innerHTML) { gone = true; clearTimeout(t); end(); } };
  e.showModal();
  glide(sky,[{transform:"translateY(100%)"},{transform:"none"}],0,360*k);
  glide(q("svg"),[{transform:"translateY(62em)"},{transform:"none"}],220*k,620*k,BOUNCE); glide(q(".rays"),[{transform:"scale(.5) rotate(-14deg)",opacity:0},{transform:"none",opacity:1}],520*k,520*k,BOUNCE);
  glide(q(".pup"),[{transform:"none"},{transform:"translate(0,-20px)"}],860*k,220*k); glide(q(".eyes"),[{transform:"none"},{transform:"scaleY(.08)"},{transform:"none"}],1180*k,180*k,"ease");
  [q("h2"),q("p")].forEach((x,i) => glide(x,[{transform:"translateY(18px)",opacity:0},{transform:"none",opacity:1}],(480+i*100)*k,300*k));
  setTimeout(() => { try { show(true); } finally { if (e.open) e.close(); e.showModal(); ready = true; t = setTimeout(leave,1280*k); } },370*k);      // closed and opened again, so it stays on top of whatever show() opened
}
function peek(k){                              // Done on one answer: the sun looks over its row
  const li = $("#z-row-"+k)?.parentNode; if (!li || !moves()) return;
  li.insertAdjacentHTML("beforeend",`<div class="zring" aria-hidden="true"></div><div class="zpeek" aria-hidden="true">${SUN}</div>`);
  const ring = li.querySelector(".zring"), box = li.querySelector(".zpeek"), up = y => `translateY(${y}px)`;
  glide(box.querySelector("svg"),[{transform:up(0)},{transform:up(-58),offset:.25,easing:"linear"},{transform:up(-50),offset:.4},{transform:up(-58),offset:.55},{transform:up(-58),offset:.78,easing:"cubic-bezier(.6,0,.9,.4)"},{transform:up(0)}],120,1300,BOUNCE).onfinish = () => { ring.remove(); box.remove(); };
  glide(box.querySelector(".pup"),[{transform:"none"},{transform:"translate(-6px,20px)"}],420,280); glide(ring,[{opacity:0},{opacity:1,offset:.3},{opacity:1,offset:.7},{opacity:0}],200,1200,"ease");
}
function zNext(){
  zErr = zCheck(); if (zErr) return drawWizard();
  if (STEPS[zs]==="you" && zAge()>=60) { Z.soft = true; Z.push = false; }
  if (zOne) { const k = zOne; zOne = ""; zs = SEE; drawWizard(true); return peek(k); }
  if (zs<SEE) { zs++; return drawWizard(true); }
  const p = zProfile(); if (!p || checkTime(p).level==="no" && !(Z.own && zMayOwn())) return;
  if (zEdit && Z.health===null && p.push && !S.profile.push) { zGoto("health"); zErr = "Answer the health question first. It keeps your plan safe."; return drawWizard(); }
  if (zEdit && Z.health===null && GOALS[p.goal].d>GOALS[S.profile.goal].d) { zGoto("health"); zErr = "Your new goal is longer, so answer the health question once more."; return drawWizard(); }
  if (demo) lookDone(); if (!zEdit) keepOld();
  const name = Z.name.trim().slice(0,24), days = S.days, logs = zEdit ? gymLogs() : [], swaps = zEdit ? swapsNow() : {};
  S = clean({...S,name,asked:true,profile:p,plan:null,swap:{},shift:zEdit?S.shift:0,days:zEdit?days:{},gym:zEdit?S.gym:{},runs:zEdit?S.runs:wipedRuns(),mine:zEdit?S.mine:wipedMine(),coach:{adj:{},...(zEdit&&S.coach?.fit&&same(S.profile?.rt,p.rt)?{fit:S.coach.fit}:{})},...keptCard()}); RF = {};
  swapIn(); keepGym(logs,swaps); calMonth = null; gymTab = null; gymDate = null; save();
  const edit = zEdit, g = p.goal==="fit" ? "big day" : {half:"half marathon",full:"marathon"}[p.goal] || goalOf(p).name;
  sunrise(!edit,edit?"Plan updated!":name?`Let's go, ${esc(name)}!`:"Let's go!",edit?`${p.booked?"Race day":"Your big day"}: ${nice(RACE)}`:`${plural(WEEKS,"week")} to your ${g}`,sun => {
    $("#wiz").close(); buildPrint(); location.hash = "today"; render(); scrollTo(0,0);
    if (!sun) { confetti(240); toast(edit?"Plan updated!":"Your plan is ready. Let's go!"); if (!edit) gateSoon(2600); }
    else if (!edit && needAcct()) openAcct(meta()||noPlan()?"in":"up");
  });
}
/* Switching plans keeps a copy of the old one, so nothing is lost by accident. */
function keepOld(){ if (!demo && S.asked && (S.profile || S.plan || Object.keys(S.days).length)) try { localStorage.setItem(BACKUP,JSON.stringify(S)); } catch(e) {} }
function hasOld(){ try { return JSON.parse(localStorage.getItem(BACKUP))?.app===KEY; } catch(e) { return false; } }
function useState(raw){ if (raw && !raw.profile && !raw.plan && S.plan) raw = {...raw,plan:S.plan}; S = clean(raw); S.asked = true; RF = {}; swapIn(); calMonth = null; gymTab = null; gymDate = null; save(); applyStyle(S.style); useIcons(S.style.i); buildPrint(); render(); }
function planPanel(){
  const p = S.profile, g = p && goalOf(p);
  return `<section class="card set-card"><h2>Your plan</h2><p>${p?`${g.name}, ${plural(WEEKS,"week")}, ${p.booked?"race day":"big day"} on ${nice(RACE)} ${RACE.slice(0,4)}. ${plural(p.runs,"run")}${p.days.length>p.runs?` and ${plural(p.days.length-p.runs,"gym day")}`:""} a week.${INFO.trial&&!p.rt?" Log a few runs with a time, and I'll suggest your own paces.":""}`:INFO.about}</p>
    <div class="row">${p?`<button class="btn" id="pl-edit" data-act="wizedit">Change my answers</button>`:""}<button class="btn" id="pl-new" data-act="wiznew">${p?"Start a new plan":"Make my own plan"}</button>${hasOld()?`<button class="btn" id="pl-old" data-act="oldplan">Bring back my previous plan</button>`:""}</div>
    ${changedDays()||coach().fit?`<p>${[changedDays()?`${plural(changedDays(),"day")} ahead ${changedDays()===1?"is":"are"} changed`:"",coach().fit?"your paces come from your logged runs":""].filter(Boolean).join(", and ").replace(/^y/,"Y")}.</p><div class="row"><button class="btn" id="pl-undo" data-act="coundo">Undo plan changes</button></div>`:""}
    <p>A new plan starts with clean ticks. Your current one is kept, so you can switch back.</p></section>`;
}
