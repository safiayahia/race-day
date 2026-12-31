/* ===================== helpers ===================== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad = n => String(n).padStart(2,"0");
const toUTC = s => { const [y,m,d] = s.split("-").map(Number); return Date.UTC(y,m-1,d); };
const daysBetween = (a,b) => Math.round((toUTC(b)-toUTC(a))/864e5);
const addDays = (s,n) => new Date(toUTC(s)+n*864e5).toISOString().slice(0,10);
const WD = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], WDL = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const MO = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], MOL = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const wdi = s => (new Date(toUTC(s)).getUTCDay()+6)%7;
const dnum = s => +s.slice(8), mnum = s => +s.slice(5,7);
const nice = s => `${WD[wdi(s)]} ${dnum(s)} ${MO[mnum(s)-1]}`;
const niceLong = s => `${WDL[wdi(s)]} ${dnum(s)} ${MOL[mnum(s)-1]}`;
const monday = s => addDays(s,-wdi(s));
const r1 = x => Math.round(x*10)/10;
const plural = (n,w) => `${n} ${w}${n===1?"":"s"}`;
// Add ?today=2027-01-16 to the address to preview the app on another day.
const PREVIEW = (new URLSearchParams(location.search).get("today")||"").match(/^\d{4}-\d{2}-\d{2}$/)?.[0];
const today = () => { if (PREVIEW) return PREVIEW; const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
/* PLAN is BASE with your swaps and your own workouts applied. S.swap maps a date to the date its workout came from (d.src). */
let MINE = {};                                 // someone's own workouts, see S.mine
function planWith(swap,mine=MINE){
  const base = Object.fromEntries(BASE.map(d => [d.date,d])), own = {}; for (const id of Object.keys(mine).sort()) if (mine[id] && mine[id].in && mine[id].d!==RACE) own[mine[id].d] ??= id;
  const put = d => own[d.date] ? ownDay(d,own[d.date],mine[own[d.date]]) : d;
  return BASE.map(({date}) => { const src = swap[date]||date, d = {...base[src],date,src};
    return !INFO.own && src!==date && INFO.dated.includes(src) ? put({...d,line2:"Recharge",details:"Rest day."}) : put(d); });
}
let PLAN, DAY;
function usePlan(swap){ PLAN = planWith(swap); DAY = Object.fromEntries(PLAN.map(d => [d.date,d])); }
