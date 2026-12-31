/* ===================== my own workouts =====================
   S.mine maps an id to a workout someone made: {d: date, k: run, gym, core or other, n: name, km, t: seconds, m: minutes, e: effort, x: exercises, in: 1 = instead of the planned day, done: 1}.
   A 0 means deleted, so that syncing can tell it from "never seen". Left out until first used, like S.runs.
   One with in:1 takes the place of that day in PLAN, so ticks, streaks and km just work. All others sit next to the plan and keep their own tick. */
const OWNK = {run:["easy","run","My run"],gym:["own","gym","My gym session"],core:["core","rocket","My core session"],other:["own","star","My workout"]};
const mineText = (v,n) => String(v??"").replace(/[<>&"`\u2066-\u2069]/g,"").replace(/\s+/g," ").trim().slice(0,n);
/* One exercise's log: s = ticked sets, w = weight (the heaviest one), p = [kg, reps] per set. p:0 means "one weight for all sets" was picked on purpose. */
const SLOTS = new Set(Object.values(GYM).flatMap(g => g.list.map(e => e.n)));
function cleanSets(e){
  const o = {s:Array.isArray(e.s)?e.s.slice(0,6).map(b=>b?1:0):[],w:num(e.w,999)}; if (EXINFO.has(e.n) || SLOTS.has(e.n)) o.n = e.n;
  if (Array.isArray(e.p)) o.p = e.p.slice(0,6).map(r => Array.isArray(r) ? [num(r[0],999),num(r[1],999)] : [null,null]); else if (e.p===0) o.p = 0;
  return o;
}
function cleanMine(x){
  const o = {}; if (!isObj(x)) return o;
  for (const [id,v] of Object.entries(x).slice(-1000)) { if (!/^m[a-z0-9]{5,24}$/.test(id)) continue; if (v===0) { o[id] = 0; continue; }
    if (!isObj(v) || !Object.hasOwn(OWNK,v.k) || !dayKey(String(v.d)) || addDays(v.d,0)!==v.d) continue;
    const w = {d:v.d,k:v.k,n:mineText(v.n,40)}; if (v.in) w.in = 1; if (v.done) w.done = 1; if ([1,2,3].includes(v.e)) w.e = v.e;
    if (v.k==="run") { if (!okKm(v.km)) continue; w.km = v.km; if (typeof v.t==="number" && okPace(v.t/v.km)) w.t = Math.round(v.t); }
    if (v.k==="other" && num(v.m,1440)) w.m = num(v.m,1440);
    if (v.k==="gym" || v.k==="core") { w.x = (Array.isArray(v.x)?v.x:[]).filter(isObj).slice(0,14).map(e => ({n:mineText(e.n,60),sets:clamp(Math.round(num(e.sets,99)||3),1,6),reps:mineText(e.reps,20)||"10",...(e.kg===false?{kg:false}:{}),...cleanSets(e)})).filter(e => e.n); if (!w.x.length) continue; }
    o[id] = w; }
  return o;
}
function ownDay(d,id,w){                       // a planned day with someone's own workout in its place
  const [type,icon,name] = OWNK[w.k], over = d.type!=="rest", about = w.k==="run" ? `Your own run, ${r1(w.km)} km.` : w.x ? `${plural(w.x.length,"exercise")}. Tick your sets and add your weights in the checklist.` : w.m ? `Your own workout, ${w.m} min.` : "Your own workout.";
  return {date:d.date,src:d.src,type,icon,title:w.n||(w.k==="run"?`My run ${r1(w.km)} km`:name),line2:"My own workout",details:about+(over?` Instead of: ${d.title}.`:""),km:w.km||0,gym:null,min:w.m||0,mine:id,plan0:d,optional:!over||!!d.optional,
    short:w.k==="run"?`${r1(w.km)} km`:w.n&&w.n.length<12?w.n:{gym:"My gym",core:"Core",other:"My own"}[w.k]};
}

/* Core workouts anyone can do, with or without gym in their plan. */
const CORE = [
  {n:"Quick core",min:8,about:"Short and gentle. Lovely after an easy run.",list:[
    {n:"Dead bug",sets:2,reps:"8 per side",kg:false},{n:"Glute bridge",sets:2,reps:"12",kg:false},{n:"Plank",sets:2,reps:"30 sec",kg:false},{n:"Side plank",sets:2,reps:"20 sec per side",kg:false}]},
  {n:"Runner's core",min:15,about:"Keeps your hips steady when your legs get tired.",list:[
    {n:"Dead bug",sets:3,reps:"10 per side",kg:false},{n:"Bird dog",sets:3,reps:"8 per side",kg:false},{n:"Side plank",sets:3,reps:"30 sec per side",kg:false},{n:"Single-leg glute bridge",sets:3,reps:"10 per leg",kg:false},{n:"Shoulder taps",sets:3,reps:"10 per side",kg:false}]},
  {n:"Strong core",min:20,about:"The spicy one. Not the day before a long run.",list:[
    {n:"Hollow hold",sets:3,reps:"20 sec",kg:false},{n:"Leg raise",sets:3,reps:"8–12",kg:false},{n:"Mountain climbers",sets:3,reps:"30 sec",kg:false},{n:"Bicycle crunch",sets:3,reps:"10 per side",kg:false},{n:"Superman",sets:3,reps:"12",kg:false},{n:"Plank",sets:3,reps:"45 sec",kg:false}]},
  {n:"Core with weights",min:20,about:"For the gym, or with one dumbbell and a band.",list:[
    {n:"Pallof press",sets:3,reps:"10 per side"},{n:"Suitcase carry",sets:3,reps:"30 sec per side"},{n:"Weighted sit-up",sets:3,reps:"10"},{n:"Russian twist",sets:3,reps:"10 per side"},{n:"Side plank",sets:3,reps:"30 sec per side",kg:false}]}
];
const HOWTO = {
  "Dead bug":"Lie on your back, arms and knees up. Slowly lower one arm and the opposite leg, and keep your lower back on the floor.",
  "Bird dog":"On hands and knees, stretch one arm and the opposite leg out long. Hold for a second, then switch.",
  "Plank":"On your elbows and toes, body in one straight line. Squeeze your glutes and keep breathing.",
  "Side plank":"On one elbow, feet stacked, hips high. Bend your knees if it's too much.",
  "Glute bridge":"Lie on your back, feet flat. Push your hips up, squeeze for a second, lower slowly.",
  "Single-leg glute bridge":"Same as a glute bridge, but with one foot in the air. Keep your hips level.",
  "Shoulder taps":"In a high plank, tap one shoulder, then the other. Try not to let your hips swing.",
  "Hollow hold":"On your back, lift your shoulders and legs a little, lower back pressed down. Bend your knees to make it easier.",
  "Leg raise":"On your back, lift straight legs up and lower them slowly. Stop before your lower back lifts off the floor.",
  "Mountain climbers":"In a high plank, bring your knees to your chest one at a time, as if you're running.",
  "Bicycle crunch":"On your back, bring one elbow towards the opposite knee, then switch. Slow beats fast.",
  "Superman":"Lie on your tummy and lift your arms and legs a little. Hold for a second, then lower.",
  "Pallof press":"Stand sideways to a cable or band. Push it straight out from your chest and don't let it turn you.",
  "Suitcase carry":"Hold one weight at your side and walk tall. Don't lean.",
  "Weighted sit-up":"Hold a light weight on your chest and sit up slowly.",
  "Russian twist":"Sit and lean back a little, then turn a light weight from side to side."
};

const noPlan = (s=S) => s.asked && !s.profile && !s.plan;          // signed in elsewhere, or the plan isn't on this device yet
const SAMPLE = cleanProfile({goal:"5k",race:"2027-03-14",start:"2027-01-04",cur:5,longest:3,days:[0,2,5],long:5,runs:3});      // only fills the page behind the questions
function loadPlan(profile,plan,extra){              // someone's answers, or their personal plan, plus the changes they accepted
  INFO = plan ? {...plan,own:false,weeks:Math.floor(daysBetween(plan.start,plan.race)/7)+1} : generate(profile||SAMPLE);
  const fit = profile && extra?.fit;
  if (fit) { const n = generate(profile,pacesFor({...profile,rt:{d:5,s:fit.s}})); INFO = {...n,days:INFO.days.map((d,i) => d.date<fit.from ? d : n.days[i])}; }
  if ((profile||plan) && Object.keys(extra?.adj||{}).length) { const ep = INFO.own ? INFO.pc && span(...INFO.pc.easy)+" /km" : INFO.paces.easy;
    INFO.days = INFO.days.map(d => extra.adj[d.date] ? changedDay(d,extra.adj[d.date],ep) : d);
    const at = s => INFO.days.find(d => d.date===s); if (INFO.own) { if (INFO.peak) INFO.peakKm = at(INFO.peak).km; if (INFO.halfway) INFO.halfKm = at(INFO.halfway).km; if (INFO.trial && at(INFO.trial).type!=="trial") INFO.trial = null; } }
  ({days:BASE,race:RACE,start:PLAN_START,taper:TAPER,weeks:WEEKS,ram:RAMADAN,eid:EID} = INFO); FIRST = BASE[0].date; LAST = BASE[BASE.length-1].date;
  MONTHS = []; for (let s = FIRST.slice(0,7)+"-01"; s<=RACE; s = addDays(s,32).slice(0,7)+"-01") MONTHS.push(s.slice(0,7));
  const q = INFO.pc, pace = !INFO.own ? INFO.paces : {race:goalPace(INFO.p,INFO.g,q)?`Start ${mmss(r5(goalPace(INFO.p,INFO.g,q)[1]))} /km or slower`:"Start gently",...(q?{easy:span(...q.easy)+" /km",long:span(...q.long)+" /km",tempo:"Tempo "+span(...q.tempo)+" /km",intervals:mmss(r5(q.int))+" /km",trial:span(...q.trial)+" /km"}:{easy:"Chatty pace",long:"Slow and chatty",tempo:"Comfortably hard",intervals:"Hard but even",trial:"Hard but even"})};
  for (const k in TYPES) TYPES[k].pace = pace[k]||"";
  usePlan({});
}
loadPlan(null);
const monthName = m => MOL[+m.slice(5)-1], typesUsed = () => Object.entries(TYPES).filter(([k]) => PLAN.some(d => d.type===k));
const bySrc = s => PLAN.find(d => d.src===s);                 // where a workout from the original plan is now
const weekOf = s => Math.floor(daysBetween(PLAN_START,s)/7)+1;      // 0 = pre-plan
const weekDays = w => PLAN.filter(d => weekOf(d.date)===w);
const weekName = w => w<1 ? "Pre-plan" : w===WEEKS ? (INFO.event==="race day" ? "Race week" : "Final week") : `Week ${w}`;
const isTraining = d => d.type!=="rest";
