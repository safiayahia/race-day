/* ===================== updates: main and optional =====================
   Every change people can notice gets one line here, newest first. main:1 = everyone has it. main:0 = off until someone turns it on, and the code asks opt("id") first.
   To give an optional one to everyone, change its main to 1. Never reuse an id.
   S.opt maps an id to [1 on or 0 off, when it was switched]. Ids this version doesn't know are kept, because another device may have a newer version. Left out until first used, like S.card. */
const UPDATES = [
  {id:"wheels",on:"2027-01-02",main:1,n:"Scroll to log a run",t:"Spin the wheels for distance, time and pace. Set two and the third is worked out."},
  {id:"motion",on:"2027-01-01",main:1,n:"A new opening every time",t:"The sun from the app icon does something different each time you open the app. Pull a page down to refresh it."},
  {id:"swap",on:"2026-12-31",main:0,n:"Swap exercise",t:"Machine taken, or just not your thing? Pick another gym exercise for the same muscles.",where:"gym"},
  {id:"rest",on:"2026-12-31",main:0,n:"My own rest time",t:"Set the rest timer to any time from 15 seconds to 10 minutes.",where:"gym"},
  {id:"ask",on:"2026-12-31",main:1,n:"Easier questions",t:"Fewer steps, and you can change only your goal or your date whenever you like."},
  {id:"weights",on:"2026-12-31",main:1,n:"Weights stay put",t:"Change your equipment and every weight stays with its own exercise."},
  {id:"tabs",on:"2026-12-31",main:1,n:"Four simple tabs",t:"Today, Plan, Gym and Me. Everything has one clear place."},
  {id:"share",on:"2026-12-31",main:1,n:"Share your workout",t:"Finish a workout and turn it into a picture for your story."}
];
const opt = id => { const u = UPDATES.find(u => u.id===id); return !!u && (!!u.main || S.opt?.[id]?.[0]===1); };
function cleanOpt(x){ const o = {}; for (const [k,v] of Object.entries(isObj(x) ? x : {}).slice(0,60)) if (/^[a-z][a-z0-9]{1,15}$/.test(k) && Array.isArray(v) && (v[0]===0 || v[0]===1) && v[1]>0 && Number.isFinite(v[1])) o[k] = [v[0],v[1]]; return o; }
const mergeOpt = (...all) => { const o = {}; for (const x of all) for (const [k,v] of Object.entries(x||{})) if (!o[k] || v[1]>o[k][1]) o[k] = v; return Object.keys(o).length ? o : null; };      // the latest switch wins
