/* ===================== logged runs =====================
   S.runs maps a date to {d: km, s: seconds, e: 1 easy, 2 okay, 3 hard}. A 0 means "wiped", so that syncing can tell it from "never seen".
   The key is left out until it is first used: older versions of the app drop it, and merge() must be able to notice that. */
const EFFORTS = [["f4","Easy"],["f3","Okay"],["f1","Hard"]];
const okKm = v => typeof v==="number" && v>=.1 && v<=300, okPace = v => v>=150 && v<=1500, dayKey = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
function cleanRuns(x){
  const o = {}; if (!x || typeof x!=="object" || Array.isArray(x)) return o;
  for (const [k,v] of Object.entries(x)) if (dayKey(k)) { if (v===0) { o[k] = 0; continue; } if (!v || !okKm(v.d)) continue;
    const r = {d:v.d}; if (typeof v.s==="number" && okPace(v.s/v.d)) r.s = Math.round(v.s); if ([1,2,3].includes(v.e)) r.e = v.e; o[k] = r; }
  return o;
}
/* S.coach holds what someone accepted: adj = new km (k), quality run made easy (e) or lighter gym (g) per original date, fit = new 5 km time for the paces from a date. */
function cleanCoach(x){
  const o = {adj:{}}; if (!x || typeof x!=="object") return o;
  if (x.adj && typeof x.adj==="object") for (const [k,v] of Object.entries(x.adj)) if (dayKey(k) && v && typeof v==="object") { const a = {}; if (okKm(v.k)) a.k = v.k; if (v.e) a.e = 1; if (v.g) a.g = 1; if (a.k||a.g) o.adj[k] = a; }
  if (x.fit && typeof x.fit.s==="number" && x.fit.s>=600 && x.fit.s<=5400 && dayKey(x.fit.from)) o.fit = {s:x.fit.s,from:x.fit.from};
  if (dayKey(x.seen)) o.seen = x.seen; if (dayKey(x.more)) o.more = x.more; if (typeof x.no==="string") o.no = x.no.slice(0,40); if (typeof x.pno==="number") o.pno = x.pno;
  return o;
}
/* One day of the plan with an accepted change applied. The day's texts follow the new distance. */
function changedDay(d,a,easyPace){
  if (d.gym) return a.g && ["full","w70"].includes(d.mode) ? {...d,mode:"light",title:d.title+", light",line2:"Keep it easy",details:d.details+" Changed: use lighter weights and leave feeling fresh.",was:d} : d;
  if (!d.km || !a.k || d.type==="race" || (a.k===d.km && !a.e)) return d;
  const n = {...d,km:a.k,was:d}; delete n.kmText; delete n.short;
  if (a.e && ["tempo","intervals","trial"].includes(d.type)) return {...n,type:"easy",title:`Easy ${a.k} km`,line2:easyPace||"Chatty pace",details:`Easy run, ${a.k} km. You should be able to talk in full sentences. Changed from: ${d.title}.`};
  const swap = t => t.split(`${d.km} km`).join(`${a.k} km`), title = swap(d.title);
  return {...n,title:title!==d.title?title:`${TYPES[d.type].name} ${a.k} km`,details:(swap(d.details)!==d.details?swap(d.details):`Run ${a.k} km today. ${d.details}`)+` Changed from ${d.km} km.`};
}

/* S.card = {k: chosen design, d: longest distance ticked by hand, 0 to 4, c: the card's own six colours in HUES order, or "" to match the app, kt, dt and ct: when each was changed}.
   Older versions of the app drop it when they save, so merge() ignores a missing card and otherwise keeps the newest choice. Left out until first used. */
const CARDS = [["track","The track"],["number","The giant number"],["steps","The footprints"],["all","Everything together"]];
function cleanCard(x){ const o = {}; if (!isObj(x)) return o; if (CARDS.some(c => c[0]===x.k)) o.k = x.k; if ([0,1,2,3,4].includes(x.d)) o.d = x.d; if (typeof x.c==="string" && /^([0-9a-f]{36})?$/i.test(x.c)) o.c = x.c.toLowerCase(); for (const k of ["kt","dt","ct"]) if (k[0] in o && x[k]>0 && Number.isFinite(x[k])) o[k] = x[k]; return o; }
const mergeCard = (...all) => { const o = {}; for (const f of ["k","d","c"]) { const c = all.filter(c => c && c[f]!=null).reduce((a,c) => !a || (c[f+"t"]||0)>(a[f+"t"]||0) ? c : a,null); if (c) { o[f] = c[f]; if (c[f+"t"]) o[f+"t"] = c[f+"t"]; } } return Object.keys(o).length ? o : null; };
