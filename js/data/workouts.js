// Plans come from generate() (someone's answers) or from a personal plan kept in that person's own saved data.
let INFO, BASE, RACE, PLAN_START, TAPER, WEEKS, RAMADAN, EID, FIRST, LAST, MONTHS;      // filled in by loadPlan()

const TYPES = {
  easy:{name:"Easy run",icon:"run",pace:""},
  long:{name:"Long run",icon:"long",pace:""},
  tempo:{name:"Tempo",icon:"tempo",pace:""},
  intervals:{name:"Intervals",icon:"int",pace:""},
  trial:{name:"5K time trial",icon:"trial",pace:""},
  race:{name:"Race day",icon:"race",pace:""},
  lowerA:{name:"Lower A",icon:"gym"}, upper:{name:"Upper",icon:"up"}, lowerB:{name:"Lower B",icon:"leg"},
  full:{name:"Full body",icon:"gym"}, core:{name:"Core",icon:"rocket"}, own:{name:"My own workout",icon:"star"}, rest:{name:"Rest",icon:"rest"}
};

/* Gym lists. kg:false hides the weight box. */
const GYM = {
  A:{name:"Lower A",cls:"t-lowerA",tab:"A",list:[
    {n:"Back squat or leg press",sets:4,reps:"5",tip:"2 reps in reserve"},
    {n:"Romanian deadlift",sets:3,reps:"6–8"},
    {n:"Bulgarian split squat",sets:3,reps:"8 per leg"},
    {n:"Hip thrust",sets:3,reps:"8–10",tip:"Pause 1 sec at the top"},
    {n:"Standing calf raise",sets:3,reps:"10–12",tip:"2 sec up, 2 sec down"},
    {n:"Plank or dead bug",sets:3,reps:"30–40 sec",kg:false}]},
  U:{name:"Upper",cls:"t-upper",tab:"U",list:[
    {n:"Bench press or dumbbell press",sets:3,reps:"6–10"},
    {n:"Lat pulldown or pull-up",sets:3,reps:"8–10"},
    {n:"Seated cable row",sets:3,reps:"10"},
    {n:"Overhead press",sets:3,reps:"8–10"},
    {n:"Face pull",sets:3,reps:"12–15"},
    {n:"Biceps and triceps",sets:2,reps:"12 each",tip:"Optional",opt:true}]},
  B:{name:"Lower B",cls:"t-lowerB",tab:"B",list:[
    {n:"Step-up",sets:3,reps:"10 per leg"},
    {n:"Single-leg Romanian deadlift",sets:3,reps:"8 per leg"},
    {n:"Hamstring curl",sets:3,reps:"10–12"},
    {n:"Banded side walk or hip abduction",sets:3,reps:"12–15"},
    {n:"Single-leg calf raise",sets:3,reps:"12–15"},
    {n:"Side plank",sets:3,reps:"30 sec per side",kg:false}]},
  C:{name:"Upper + core",cls:"t-upper",tab:"U",list:[
    {n:"Bench press or dumbbell press",sets:3,reps:"6–10"},
    {n:"Lat pulldown or pull-up",sets:3,reps:"8–10"},
    {n:"Seated cable row",sets:3,reps:"10"},
    {n:"Plank or dead bug",sets:3,reps:"30–40 sec",kg:false},
    {n:"Side plank",sets:3,reps:"30 sec per side",kg:false}]}
};
/* Lists for made-to-measure plans: g = full gym, d = dumbbells, b = just your body */
GYM.gA = GYM.A; GYM.gU = GYM.U; GYM.gB = GYM.B;
Object.assign(GYM,{
  gF:{name:"Full body",cls:"t-full",tab:"F",list:[
    {n:"Squat or leg press",sets:3,reps:"6–8"},
    {n:"Bench press or dumbbell press",sets:3,reps:"8–10"},
    {n:"Romanian deadlift",sets:3,reps:"8"},
    {n:"Lat pulldown or pull-up",sets:3,reps:"8–10"},
    {n:"Standing calf raise",sets:3,reps:"10–12"},
    {n:"Plank or dead bug",sets:3,reps:"30–40 sec",kg:false}]},
  dA:{name:"Lower A",cls:"t-lowerA",tab:"A",list:[
    {n:"Goblet squat",sets:4,reps:"8–10"},
    {n:"Dumbbell Romanian deadlift",sets:3,reps:"8–10"},
    {n:"Dumbbell split squat",sets:3,reps:"8 per leg"},
    {n:"Hip thrust with dumbbell",sets:3,reps:"10–12"},
    {n:"Standing calf raise",sets:3,reps:"12–15"},
    {n:"Plank or dead bug",sets:3,reps:"30–40 sec",kg:false}]},
  dU:{name:"Upper",cls:"t-upper",tab:"U",list:[
    {n:"Dumbbell floor press",sets:3,reps:"8–12"},
    {n:"One-arm dumbbell row",sets:3,reps:"10 per side"},
    {n:"Dumbbell shoulder press",sets:3,reps:"8–10"},
    {n:"Dumbbell rear raise",sets:3,reps:"12–15"},
    {n:"Biceps and triceps",sets:2,reps:"12 each",tip:"Optional",opt:true}]},
  dB:{name:"Lower B",cls:"t-lowerB",tab:"B",list:[
    {n:"Step-up",sets:3,reps:"10 per leg"},
    {n:"Single-leg Romanian deadlift",sets:3,reps:"8 per leg"},
    {n:"Glute bridge with dumbbell",sets:3,reps:"12"},
    {n:"Single-leg calf raise",sets:3,reps:"12–15"},
    {n:"Side plank",sets:3,reps:"30 sec per side",kg:false}]},
  dF:{name:"Full body",cls:"t-full",tab:"F",list:[
    {n:"Goblet squat",sets:3,reps:"8–10"},
    {n:"Dumbbell floor press",sets:3,reps:"8–12"},
    {n:"Dumbbell Romanian deadlift",sets:3,reps:"8–10"},
    {n:"One-arm dumbbell row",sets:3,reps:"10 per side"},
    {n:"Standing calf raise",sets:3,reps:"12–15"},
    {n:"Plank or dead bug",sets:3,reps:"30–40 sec",kg:false}]},
  bA:{name:"Lower A",cls:"t-lowerA",tab:"A",list:[
    {n:"Slow squat",sets:4,reps:"10–15",kg:false},
    {n:"Reverse lunge",sets:3,reps:"10 per leg",kg:false},
    {n:"Single-leg glute bridge",sets:3,reps:"10 per leg",kg:false},
    {n:"Standing calf raise",sets:3,reps:"15–20",kg:false},
    {n:"Plank or dead bug",sets:3,reps:"30–40 sec",kg:false}]},
  bU:{name:"Upper",cls:"t-upper",tab:"U",list:[
    {n:"Push-up (on your knees is fine)",sets:3,reps:"6–12",kg:false},
    {n:"Pike push-up",sets:3,reps:"6–10",kg:false},
    {n:"Chair dip",sets:3,reps:"8–12",kg:false},
    {n:"Superman",sets:3,reps:"10–12",kg:false},
    {n:"Shoulder taps",sets:3,reps:"10 per side",kg:false}]},
  bB:{name:"Lower B",cls:"t-lowerB",tab:"B",list:[
    {n:"Step-up on a sturdy step",sets:3,reps:"10 per leg",kg:false},
    {n:"Side-lying leg raise",sets:3,reps:"12 per side",kg:false},
    {n:"Glute bridge",sets:3,reps:"15",kg:false},
    {n:"Single-leg calf raise",sets:3,reps:"12–15",kg:false},
    {n:"Side plank",sets:3,reps:"30 sec per side",kg:false}]},
  bF:{name:"Full body",cls:"t-full",tab:"F",list:[
    {n:"Slow squat",sets:3,reps:"10–15",kg:false},
    {n:"Push-up (on your knees is fine)",sets:3,reps:"6–12",kg:false},
    {n:"Reverse lunge",sets:3,reps:"10 per leg",kg:false},
    {n:"Glute bridge",sets:3,reps:"15",kg:false},
    {n:"Standing calf raise",sets:3,reps:"15–20",kg:false},
    {n:"Plank or dead bug",sets:3,reps:"30–40 sec",kg:false}]}
});
/* Other exercises for the same muscles. A row: [names in the plan it belongs to, exercises]. An exercise: [name, what it needs (g full gym, d dumbbells, b just your body), reps when they differ, 0 = no weight]. */
const ALTS = [
 [["Back squat or leg press","Squat or leg press"],[["Back squat","g"],["Leg press","g","8–10"],["Hack squat","g","8–10"],["Smith machine squat","g","6–8"],["Goblet squat","d","8–10"],["Slow squat","b","10–15",0],["Chair squat","b","10–15",0],["Wall sit","b","30–40 sec",0]]],
 [[],[["Romanian deadlift","g","8"],["Cable pull-through","g","10–12"],["Back extension","g","10–12"],["Dumbbell Romanian deadlift","d","8–10"],["Single-leg Romanian deadlift","d","8 per leg"],["Hamstring curl","g","10–12"],["Glute bridge with dumbbell","d","12"]]],
 [[],[["Bulgarian split squat","d","8 per leg"],["Dumbbell split squat","d","8 per leg"],["Walking lunge","d","8 per leg"],["Step-up","d","10 per leg"],["Reverse lunge","b","10 per leg",0],["Step-up on a sturdy step","b","10 per leg",0],["Wall sit","b","30–40 sec",0]]],
 [[],[["Hip thrust","g","8–10"],["Cable kickback","g","12 per leg"],["Hip thrust with dumbbell","d","10–12"],["Glute bridge with dumbbell","d","12"],["Glute bridge","b","15",0],["Single-leg glute bridge","b","10 per leg",0],["Slow squat","b","10–15",0]]],
 [[],[["Standing calf raise","b","12–15"],["Seated calf raise","g","12–15"],["Calf press on the leg press","g","12–15"],["Single-leg calf raise","b","12–15"],["Slow calf raise on a step","b","10–12"]]],
 [["Bench press or dumbbell press"],[["Bench press","g","6–10"],["Dumbbell bench press","g","8–12"],["Chest press machine","g","8–12"],["Dumbbell floor press","d","8–12"],["Dumbbell squeeze press","d","10–12"],["Push-up (on your knees is fine)","b","6–12",0],["Chair dip","b","8–12",0],["Close-hands push-up","b","6–10",0]]],
 [[],[["Seated cable row","g","10"],["Chest-supported row","g","10"],["Lat pulldown","g","8–10"],["One-arm dumbbell row","d","10 per side"],["Two-arm dumbbell row","d","10–12"],["Dumbbell pullover","d","10–12"]]],
 [["Lat pulldown or pull-up"],[["Lat pulldown","g","8–10"],["Pull-up","g","5–8",0],["Assisted pull-up","g","8–10",0],["Straight-arm pulldown","g","10–12"],["One-arm dumbbell row","d","10 per side"]]],
 [[],[["Overhead press","g","8–10"],["Shoulder press machine","g","8–10"],["Dumbbell shoulder press","d","8–10"],["Dumbbell side raise","d","12–15"],["Pike push-up","b","6–10",0],["Shoulder taps","b","10 per side",0],["Push-up (on your knees is fine)","b","6–12",0]]],
 [[],[["Face pull","g","12–15"],["Reverse fly machine","g","12–15"],["Dumbbell rear raise","d","12–15"],["Superman","b","10–12",0],["Lying Y raise","b","10–12",0],["Bird dog","b","8 per side",0]]],
 [["Banded side walk or hip abduction"],[["Banded side walk","g","12 per side",0],["Hip abduction machine","g","12–15"],["Side-lying leg raise","b","12 per side",0],["Single-leg glute bridge","b","10 per leg",0],["Side plank","b","30 sec per side",0]]],
 [["Biceps and triceps"],[["Dumbbell curl","d","12"],["Triceps pushdown","g","12"],["Overhead triceps extension","d","10–12"],["Hammer curl","d","12"]]],
 [["Plank or dead bug"],[["Plank","b","30–40 sec",0],["Dead bug","b","8 per side",0],["Bird dog","b","8 per side",0],["Hollow hold","b","20–30 sec",0],["Shoulder taps","b","10 per side",0]]],
 [["Side plank"],[["Pallof press","g","10 per side"],["Suitcase carry","d","30 sec per side"],["Bicycle crunch","b","12 per side",0],["Dead bug","b","8 per side",0]]]
];
const ALTTIP = {"Leg press":"Don't lock your knees at the top","Hack squat":"Only as deep as your back stays flat","Smith machine squat":"Set the safety stops first","Chair squat":"Touch the chair, then stand up","Wall sit":"Back flat on the wall, knees over your ankles","Cable pull-through":"Push your hips back, keep your back flat","Back extension":"Stop when your body is in one straight line",
 "Walking lunge":"Front heel stays down","Cable kickback":"Small and slow, without arching your back","Seated calf raise":"2 sec up, 2 sec down","Calf press on the leg press":"Keep your knees soft","Slow calf raise on a step":"3 sec down, and hold on to something","Chest press machine":"Handles level with your chest","Dumbbell squeeze press":"Press the dumbbells together all the way up","Close-hands push-up":"Elbows close to your body",
 "Chest-supported row":"Chest stays on the bench","Two-arm dumbbell row":"Lean forward with a flat back","Dumbbell pullover":"Go only as far back as feels good","Pull-up":"Leave 1 or 2 clean reps","Straight-arm pulldown":"Arms long, pull with your back","Dumbbell side raise":"Light weight, up to shoulder height","Reverse fly machine":"Light weight, slow on the way back","Lying Y raise":"On your tummy, arms in a Y, thumbs up","Hip abduction machine":"Slow on the way back","Banded side walk":"Band above your knees, stay low"};
const EXINFO = new Map(ALTS.flatMap(([,l]) => l).map(a => [a[0],a])), KITS = "bdg", kitOf = key => key[0]==="d" || key[0]==="b" ? key[0] : "g";
const altsOf = (key,i) => { const e = GYM[key].list[i], g = ALTS.find(([n]) => n.includes(e.n)) || ALTS.find(([,l]) => l.some(a => a[0]===e.n)); return (g?.[1]||[]).filter(a => a[0]!==e.n && KITS.indexOf(a[1])<=KITS.indexOf(kitOf(key))).map(a => a[0]); };
/* The exercise in place i on a gym day. A logged one keeps the name it was logged with. Otherwise it's the latest choice for that place, up to that day. */
const hasSets = e => !!e && (e.w!=null || !!e.p || !!e.s?.some(Boolean));
function exNamed(e,n){ const a = n && n!==e.n && EXINFO.get(n); return a ? {n,sets:e.sets,reps:a[2]||e.reps,...(e.opt?{opt:true}:{}),...(ALTTIP[n]?{tip:ALTTIP[n]}:{}),...(a[3]===0||e.kg===false?{kg:false}:{}),was:e.n} : e; }
function exPick(d,i){
  const own = S.gym[d.date]?.[i], base = GYM[d.gym].list[i]; if (own?.n && (hasSets(own) || opt("swap"))) return own.n; if (hasSets(own) || !opt("swap")) return base.n;
  for (let k = PLAN.indexOf(d)-1; k>=0; k--) { const q = PLAN[k], g = q.gym && S.gym[q.date]; if (!g) continue; const j = GYM[q.gym].list.findIndex(e => e.n===base.n), n = j<0 ? null : g[j]?.n; if (n) return n===base.n || altsOf(d.gym,i).includes(n) ? n : base.n; }
  return base.n;
}
const dayList = d => GYM[d.gym].list.map((e,i) => exNamed(e,exPick(d,i)));
const MODES = {
  full:{sets:n=>n,note:"Normal session."},
  w70:{sets:n=>n,note:"Use about 70% of your usual load."},
  half:{sets:n=>Math.ceil(n/2),note:"Half the sets this week."},
  light:{sets:n=>n,note:"Light session. Drop the weights and leave feeling fresh."},
  two:{sets:()=>2,note:"2 sets per exercise. No heavy squats or deadlifts."},
  taper:{sets:n=>Math.ceil(n/2),note:"Taper: half the sets on every lift, nothing heavy."}
};

const LINES = [
"Somewhere out there is a finish-line banana with your name on it.",
"You don't have to feel like it. You just have to find your shoes.",
"Slow kilometres count exactly the same as fast ones. Maths is on your side.",
"Today's mood: main character with a sports watch.",
"Your legs called. They're a bit scared, and very proud.",
"Nobody has ever finished a run and thought, wow, I miss the sofa.",
"Easy pace is a real pace. Ask anyone who's still running at 18 km.",
"Be the reason your neighbours google half marathon plans.",
"Small run, big smug feeling. Excellent trade.",
"If you can sing the chorus, you're pacing it perfectly.",
"Future you is already bragging about this.",
"You're not slow, you're giving the crowd more time to admire you.",
"Playlist up, shoulders down, off we go.",
"Consistency beats heroics. Snacks help too.",
"One workout at a time. That's the whole secret.",
"Warm up like a grandma, finish like a legend.",
"The hardest hill is the one between bed and front door.",
"Every step today is one you won't be surprised by in April.",
"Sweat is just your body applauding.",
"Your running shoes believe in you. They've seen things.",
"Rest is training in pyjamas. Take it seriously.",
"You've survived every tough run so far. Perfect record.",
"Hydrate, stretch, conquer, nap.",
"Progress is sneaky. It's happening right now.",
"Go gently, go often, go have a good snack.",
"The road doesn't care about your pace. It's just happy to see you.",
"Look at you, casually becoming a half marathoner.",
"Some days you fly, some days you shuffle. Both get you there.",
"Permission to be proud of the small ones: granted.",
"Plot twist: you're the athlete now."];
const CHEERS = ["Boom! That one's in the bank.","Look at you go!","Legs of steel, heart of gold.","Another one ticked. Snack time!","That's how it's done!","April is getting nervous.","Certified legend behaviour."];
const FEELS = [["f1","Rough"],["f2","Tough"],["f3","Okay"],["f4","Good"],["rocket","Flying"]];
const RACE_LISTS = [
  ["Gear",["Bib and 4 safety pins","Worn-in shoes, tested socks","Outfit from a past long run","Watch, fully charged","Gels or snacks I've already tried","Anti-chafe balm","Warm layer for the start"]],
  ["Breakfast",["Eat 2 to 3 hours before the start","Familiar carbs: toast, oats, banana","Nothing new today","Sip water, don't chug","Toilet stop, then one more"]],
  ["Warm-up",["5 to 10 min brisk walk or easy jog","Leg swings and ankle circles","2 relaxed strides","Line up towards the back","Deep breath, big smile"]]
];
