/* ===================== help ===================== */
const PUSHED = true;            // true once PUSH_ID is filled in
const HELP = [
  ["What are optional updates?","Big updates reach everyone. Small extras start switched off, and you choose the ones you want. Tap Me, then Updates."],
  ["How do I log a run?","Open the day, tap Done, then type your distance and either your total time or your average pace. I work out the other one. Pick easy, okay or hard, and save. In a hurry? Just tap Done and add the rest later."],
  ["How does the run/walk timer work?","Open a run/walk day and tap the timer button. It beeps when it's time to run or walk. Keep the screen open, because the beeps can stop when a phone locks. No beeps? Turn up the volume and turn off silent mode."],
  ["What do easy, okay and hard mean?","Easy: you could chat in full sentences. Okay: you could say a sentence or two. Hard: only a few words. Be honest, it's what makes the prediction and the plan fit you."],
  ["How does the predicted time work?","Each timed run shows roughly what you could race today, based on its pace and how hard it felt. The last 6 weeks count, newer runs count more, and a 5K time trial counts most. Speed sessions are left out, because rests and warm-ups change the average. It's an estimate. Heat, hills and a bad night can easily change it by a few minutes, and marathon times are the hardest to predict."],
  ["My prediction got slower. Is that bad?","Usually not. One slow day moves it only a little, and slow easy runs barely count against you. Look at where it goes over a few weeks."],
  ["What happens if I miss a run?","One missed run changes nothing. After several days off, I suggest a gentler way back: hard sessions become easy, and after a week or more your distances start lower and grow back. You always see the changes first, and nothing changes unless you say yes."],
  ["Should I make up missed runs?","No. Squeezing extra runs into a week is a common way to get hurt. Let them go and carry on."],
  ["I'm sick. What now?","Tap \"I'm sick\" on the day and rest. Your streak is frozen, not lost. With a fever or anything in your chest, don't run. Start again gently when you feel normal, and ask a doctor if you're unsure."],
  ["Something hurts. Can I keep running?","Sore muscles for a day or two are normal. Stop for sharp pain, pain in one spot, or pain that changes how you run, and see a doctor or physio. Stop right away and get medical help for chest pain, fainting or trouble breathing."],
  ["Can I move a workout?","Yes. Open the day and tap \"Swap or change this day\". You can trade it with another day, or make your own workout for it. Try not to put two hard days next to each other."],
  ["I ran more or less than the plan. What do I do?","Tap \"I ran a different distance\" on that day and type what you really ran. Your weekly km and your prediction use the real number."],
  ["Can I log a workout that isn't in my plan?","Yes, on any day, rest days too. Open the day and add it at the bottom, or go to Gym, then \"My own\". Runs you add count in your km."],
  ["How do I log my weights?","Go to Gym and type one weight for all your sets, or pick \"A weight for each set\" to write the kg and reps of every set. Next time, tap \"Last time\" to fill in the same weights."],
  ["How slow should easy runs be?","Slow enough to talk. Most runners go too fast on easy days. Walking breaks count too."],
  ["How do I undo a plan change?","Tap Me, then Settings. Under \"Your plan\", tap \"Undo plan changes\". Days that have passed stay as they were."],
  ["What is my card?","A runner's license with your name on it. Open it from the bottom of Today, swipe to pick one of four designs, choose its colours, and save it as a picture. 5K, 10K, 21K and 42K light up by themselves when you finish a run that long. If you ran one before you had Race Day, tap it under your card. The QR code only opens the Race Day website, it holds nothing about you."],
  ...(PUSHED?[["Can it remind me to train?","Yes. Tap Me, then Settings, then Reminders, and pick a time. On iPhone, add the app to your Home Screen first."]]:[]),
  ["Does it cost anything?","No. Race Day is free."]
];

/* ===================== the name at the top =====================
   Saf's name drawn as a running track. The dot is the runner: it sits as far round as they are through their own plan, short or long. Tap it for a full lap. */
const TRACK = [["M50 18C44 2 8 2 8 22C8 42 50 36 50 58C50 80 10 80 5 62",0],["M4 78V32C4-4 52-4 52 32V78M4 50H52",74],["M50 5H24C10 5 5 12 5 24V78M5 42H42",148]];
const LANES = [[24,"a"],[16,"b"],[13.6,"a"],[6.6,"b"],[4.2,"a"]];
const trackSvg = r => `<svg class="trk" viewBox="-10 -12 224 104" aria-hidden="true">${TRACK.map(([d,x]) => `<g transform="translate(${x} 0)">${LANES.map(([w,c],i) => `<path d="${d}" class="${c}" stroke-width="${w}"${i?"":' data-lane=""'}/>`).join("")}</g>`).join("")}<circle r="${r}" class="dot"/></svg>`;
const planPart = () => { const all = noPlan() ? 0 : sum(PLAN,d=>d.km||0); return all ? Math.min(1,sum(PLAN,kmDone)/all) : 0; };
function placeDot(svg,part){
  const ps = [...svg.querySelectorAll("[data-lane]")], ls = ps.map(p => p.getTotalLength()); let s = part*sum(ls,x=>x), i = 0;
  while (i<ps.length-1 && s>ls[i]) s -= ls[i++];
  const q = ps[i].getPointAtLength(s), c = svg.querySelector(".dot"); c.setAttribute("cx",q.x+TRACK[i][1]); c.setAttribute("cy",q.y);
}
function drawNames(){ for (const b of document.querySelectorAll(".madeby")) { if (!b.querySelector("svg")) b.insertAdjacentHTML("beforeend",trackSvg(11.5)); placeDot(b.querySelector("svg"),planPart()); } }
let lap = 0;
function showMaker(){
  const e = $("#maker"), part = planPart(), pc = part>=1 ? 100 : Math.min(99,Math.round(part*100));
  e.innerHTML = `<button class="x" data-act="makerclose" id="mk-x" aria-label="Close">✕</button>${trackSvg(9)}<h2>Made by Saf</h2><p>${pc>=100?"You've run the whole track. Take a bow.":pc?`The dot is you: ${pc}% of the way through your plan.`:"The dot is you, on the start line."}</p>`;
  e.showModal(); const svg = e.querySelector("svg"); cancelAnimationFrame(lap); if (calm.matches) return placeDot(svg,part);
  placeDot(svg,0); let t0; const full = 3600, back = 300+900*part;            // one full lap, then on to where they really are
  const step = t => { if (!e.open) return; t0 ??= t+350; const k = Math.max(0,t-t0); placeDot(svg,k<full ? k/full : part*Math.min(1,(k-full)/back)); if (k<full+back) lap = requestAnimationFrame(step); };
  lap = requestAnimationFrame(step);
}
