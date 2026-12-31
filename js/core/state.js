/* ===================== saved state ===================== */
const KEY = "road-to-21-1", isObj = o => o && typeof o==="object" && !Array.isArray(o);
const fresh = () => ({app:KEY,version:1,name:"",asked:false,shift:0,swap:{},days:{},gym:{},profile:null,plan:null,style:cleanStyle()});
const num = (v,max) => { if (v===""||v==null) return null; v = Number(v); return Number.isFinite(v)&&v>=0&&v<=max ? v : null; };
function clean(raw){                       // keeps only what we recognise, so a broken backup can't break the app
  const s = fresh(), obj = o => o && typeof o==="object" && !Array.isArray(o) ? o : {};
  raw = obj(raw);
  s.name = String(raw.name||"").slice(0,24); s.asked = !!raw.asked; s.shift = [-1,0,1].includes(raw.shift) ? raw.shift : 0;
  s.profile = cleanProfile(raw.profile); s.plan = s.profile ? null : cleanPlan(raw.plan);
  if (raw.runs) s.runs = cleanRuns(raw.runs); if (raw.coach) s.coach = cleanCoach(raw.coach); if (raw.card) s.card = cleanCard(raw.card); if (raw.opt) s.opt = cleanOpt(raw.opt); if (raw.mine) s.mine = cleanMine(raw.mine);
  loadPlan(s.profile,s.plan,s.coach); const lost = noPlan(s);      // lost: keep every tick and note until the plan is back
  const sw = Object.entries(obj(raw.swap)), keys = sw.map(e=>e[0]).sort().join(), ok = d => DAY[d] && d!==RACE;
  if (sw.every(([a,b]) => ok(a) && ok(b) && weekOf(a)===weekOf(b)) && sw.map(e=>e[1]).sort().join()===keys) s.swap = Object.fromEntries(sw);
  if (lost) { s.swap = obj(raw.swap); s.gym = obj(raw.gym); }
  const plan = Object.fromEntries(planWith(s.swap,{}).map(d => [d.date,d]));
  for (const [k,v] of Object.entries(obj(raw.days))) if (lost ? /^\d{4}-\d{2}-\d{2}$/.test(k) : DAY[k]) { const x = obj(v), o = {};
    if (["done","skip","sick"].includes(x.status)) o.status = x.status;
    if ([1,2,3,4,5].includes(x.feel)) o.feel = x.feel;
    if (x.notes) o.notes = String(x.notes).slice(0,4000);
    if (num(x.km,300)!=null) o.km = num(x.km,300);
    if (Object.keys(o).length) s.days[k] = o; }
  for (const [k,v] of Object.entries(obj(raw.gym))) if (!lost && plan[k]?.gym) { s.gym[k] = {};
    GYM[plan[k].gym].list.forEach((_,i) => { const e = obj(obj(v)[i]);
      if (e.s||e.w!=null||e.p||e.n) s.gym[k][i] = cleanSets(e); }); }
  s.style = cleanStyle(raw.style);
  return s;
}
let S = fresh(), demo = false;              // demo: a visitor is looking around with a made-up plan
try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch(e) {}
const swapIn = () => { MINE = S.mine||{}; usePlan(noPlan() ? {} : S.swap); }; swapIn();
let warned = false;
function save(){ if (demo) return; try { localStorage.setItem(KEY,JSON.stringify(S)); cloudSoon(); remindSoon(); } catch(e) { if (!warned) { warned = true; toast("This browser is blocking saved data. Save a backup in Settings."); } } }
const log = date => S.days[date] || {};
const setLog = (date,patch) => { S.days[date] = {...log(date),...patch}; save(); };
