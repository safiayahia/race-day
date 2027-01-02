/* ===================== the run/walk timer =====================
   Works from the clock, not by counting ticks, so it's still right after the phone was busy or asleep. The time so far is kept on this device in case the page closes. */
let TM = null, tmTick, tmAudio = null, tmLock = null;
const TMKEY = KEY+"-timer", TMREADY = 5000;
const rwOf = d => { const m = d.km && d.type!=="race" && String(d.details).match(/Run (\d+) min, walk (\d+) min/); return m && +m[1] && +m[2] ? [+m[1],+m[2]] : null; };
const tmSaved = date => { try { const x = JSON.parse(localStorage.getItem(TMKEY)); return x?.date===date && x.ms>0 && x.ms<6*36e5 && Date.now()-x.at<6*36e5 ? x.ms : 0; } catch(e) { return 0; } };
const tmMs = () => TM.base+(TM.on ? Date.now()-TM.on : 0);
function tmAt(ms,[r,w]){                       // where in the run/walk pattern we are after this many milliseconds
  if (ms<0) return {k:"ready",left:Math.ceil(-ms/1000),round:1}; const s = ms/1000, all = (r+w)*60, q = s%all, run = q<r*60;
  return {k:run?"run":"walk",left:Math.ceil((run?r*60:all)-q),round:Math.floor(s/all)+1};
}
function tmBeep(k){                            // run: two rising beeps, walk: one long low one, tick: a short one for the last 3 seconds
  if (k!=="tick") try { navigator.vibrate?.(k==="run" ? [200,100,200] : [600]); } catch(e) {}
  if (!tmAudio || TM?.mute) return; try { tmAudio.resume?.(); } catch(e) {}
  for (const [hz,at,len] of {run:[[660,0,.16],[990,.2,.34]],walk:[[440,0,.7]],tick:[[780,0,.07]]}[k]) { const o = tmAudio.createOscillator(), g = tmAudio.createGain(), s = tmAudio.currentTime+at;
    o.frequency.value = hz; g.gain.setValueAtTime(.0001,s); g.gain.exponentialRampToValueAtTime(.6,s+.02); g.gain.setValueAtTime(.6,s+len-.03); g.gain.exponentialRampToValueAtTime(.0001,s+len); o.connect(g).connect(tmAudio.destination); o.start(s); o.stop(s+len+.02); }
}
async function tmAwake(on){                    // asks the phone not to lock while the timer runs
  try { if (!on) { const l = tmLock; tmLock = null; await l?.release(); } else if (!tmLock && navigator.wakeLock) { const l = await navigator.wakeLock.request("screen"); if (!TM?.on || tmLock) return l.release(); tmLock = l; l.addEventListener("release",()=>{ if (tmLock===l) tmLock = null; tmNote(); }); } } catch(e) {}
  tmNote();
}
const tmNoteText = () => tmLock ? "I'll keep your screen on." : "Keep this screen open. The beeps can stop if your phone locks.";
function tmNote(){ const e = $("#tm-note"); if (e && e.textContent!==tmNoteText()) e.textContent = tmNoteText(); }
function tmKeep(){ if (demo || !TM || tmMs()<=0) return; try { localStorage.setItem(TMKEY,JSON.stringify({date:TM.date,ms:Math.round(tmMs()),at:Date.now()})); } catch(e) {} }
function openTimer(date){
  const d = DAY[date], rw = d && rwOf(d); if (!rw) return; const old = tmSaved(date);
  try { tmAudio ??= new (window.AudioContext||window.webkitAudioContext)(); tmAudio.resume(); } catch(e) {}      // phones only allow sound after a tap
  TM = {date,rw,base:old||-TMREADY,on:old?0:Date.now(),ask:false,mute:false,k:"",left:-1,kept:0};
  tmDraw(); if (!$("#timer").open) $("#timer").showModal(); $("#tm-main")?.focus(); clearInterval(tmTick); tmTick = setInterval(tmStep,200); if (TM.on) tmAwake(true);
}
function tmStep(){
  if (!TM?.on) return; const ms = tmMs(), a = tmAt(ms,TM.rw), was = TM.k;
  if (a.k!==was) { TM.k = a.k; TM.left = a.left; tmBeep(a.k); tmDraw(document.activeElement?.id); }
  else if (a.left!==TM.left) { TM.left = a.left; if (a.left<=3) tmBeep("tick"); $("#tm-left").textContent = mmss(a.left); $("#tm-total").textContent = hms(Math.max(0,Math.floor(ms/1000))); }
  if (Date.now()-TM.kept>5000) { TM.kept = Date.now(); tmKeep(); }
}
function tmDraw(focus){
  const ms = tmMs(), a = tmAt(ms,TM.rw), [r,w] = TM.rw, box = $("#timer"), total = hms(Math.max(0,Math.floor(ms/1000))), b = (id,act,label,main) => `<button type="button" class="btn ${main?"main":""}" id="${id}" data-act="${act}">${label}</button>`;
  TM.k = a.k; TM.left = a.left; box.dataset.k = TM.on && !TM.ask ? a.k : "paused";
  box.innerHTML = TM.ask ? `<div class="tm"><h2 id="tm-h" tabindex="-1">All done?</h2><div class="big" id="tm-total" style="font-size:clamp(60px,20vw,110px)">${total}</div><p>Running and walking both count.</p><div class="tmb">${b("tm-main","tmsave","Save this run",true)}${b("tm-back","tmback","Keep going")}${b("tm-later","tmlater","Continue later")}${b("tm-drop","tmdrop","Delete this time")}</div></div>`
    : `<div class="tm"><h2 id="tm-h" tabindex="-1" role="status">${!TM.on?"Paused":a.k==="ready"?"Get ready":a.k==="run"?"Run now":"Walk now"}</h2><div class="big" id="tm-left" role="timer">${mmss(a.left)}</div>
      <p>${a.k==="run"?`Next: walk ${w} min`:`Next: run ${r} min`}</p><p><span>Round ${a.round}</span> · <span>Total time</span> <b id="tm-total" dir="ltr">${total}</b></p>
      <div class="tmb">${b("tm-main","tmpause",TM.on?"Pause":"Resume",true)}${b("tm-fin","tmfinish","Finish")}${b("tm-snd","tmsound",TM.mute?"Turn sound on":"Turn sound off")}</div><p class="sm" id="tm-note">${tmNoteText()}</p></div>`;
  if (focus) (document.getElementById(focus)||$("#tm-main"))?.focus({preventScroll:true});
}
function tmHold(){ if (TM.on) { TM.base = tmMs(); TM.on = 0; } tmKeep(); tmAwake(false); }
function tmGo(){ TM.on = Date.now(); try { tmAudio?.resume(); } catch(e) {} tmAwake(true); }
function tmPause(){ TM.on ? tmHold() : tmGo(); tmDraw("tm-main"); }
function tmAsk(on){ if (on && tmMs()<=0) return tmClose(true); if (on) { TM.was = !!TM.on; tmHold(); } else if (TM.was) tmGo(); TM.ask = on; tmDraw("tm-main"); }
function tmClose(drop){ clearInterval(tmTick); if (TM) { tmHold(); if (drop) try { localStorage.removeItem(TMKEY); } catch(e) {} } TM = null; if ($("#timer").open) $("#timer").close(); render(); }
function tmSave(){                             // ticks the day and fills in the time. The person still checks the distance and how it felt
  const {date} = TM, s = Math.floor(tmMs()/1000), d = DAY[date]; tmClose(true); if (!d) return;
  const f = formOf(d); Object.assign(f,{by:"time",h:Math.floor(s/3600)||"",m:Math.floor(s/60)%60,s:s%60,open:true,err:"",set:{km:f.set.km}}); linkRun(f,"time");
  if (log(date).status!=="done") setStatus(date,"done"); else render();
  document.querySelector(`${$("#sheet").open?"#sheet":"#main"} .runform`)?.scrollIntoView({block:"center"});
}
$("#timer").addEventListener("cancel",e => { e.preventDefault(); if (!TM) return; TM.ask ? tmAsk(false) : tmAsk(true); });
$("#timer").addEventListener("close",() => { if (TM) tmClose(); });      // closed some other way: the time is kept
document.addEventListener("visibilitychange",() => { if (!TM) return; if (document.hidden) return tmKeep(); if (TM.on) { try { tmAudio?.resume(); } catch(e) {} tmAwake(true); tmStep(); } });
addEventListener("pagehide",() => tmKeep());
/* One short tip, picked from how the run went compared with the plan. */
function tipFor(d){
  const r = runOf(d.date), f = fitness(), q = INFO.pc || (f.p5 ? pacesFor({...(INFO.p||{goal:"half",cur:20}),rt:{d:5,s:f.p5*5}}) : null), pace = r.s ? r.s/r.d : 0, plan = d.type==="trial"||d.type==="race" ? r.d : d.km, pick = a => a[dnum(d.date)%a.length];
  if (d.type==="race") return "You did it! Eat, drink and take gentle walks. Give your legs several easy days before you run again.";
  if (d.type==="trial") return r.s ? "This is the best clue there is about your race time, so it counts most in your prediction. Take tomorrow easy." : "Add your 5 km time if you have it. It's the best clue about your race time.";
  if (isQ(d)) return r.e===3 ? "Hard sessions should feel hard, so that's fine. Keep your next run really easy, that's when you get stronger. If you faded near the end, start a bit slower next time." : r.e===1 ? "Strong work. If the next speed session feels this easy too, I'll suggest a little more." : "Just right. A speed session should leave you feeling you could have done one more repeat.";
  const easy = q && (d.type==="long" ? q.long : q.easy), quick = easy && pace && pace<easy[0]-5;
  if (r.e===3) return quick ? `You ran ${mmss(pace)} per km, and your ${d.type==="long"?"long run":"easy"} pace is ${span(...easy)}. Start slower next time, slow enough to chat.` : "When an easy run feels hard, it's often heat, poor sleep, too little food or tired legs. Go slower next time, and walk whenever you like. If something hurts, rest and get it checked.";
  if (r.d>plan*1.25 && r.d-plan>=1) return "You did more than planned. It feels great now, but extra km add up. Stick to the plan next time, so your legs stay fresh.";
  if (r.d<plan*.8) return "Shorter than planned is completely fine. Don't add the missing km to another day, just carry on with the plan.";
  if (moon(d.date)==="ramadan") return "Spread your water between iftar and suhoor, and keep runs gentle while you're fasting.";
  if (quick) return "That was quick for an easy day, and it still felt good. A nice sign! Save the speed for speed days, though. Easy runs work best when they're slow.";
  if (d.type==="long") return r.d>=14 ? "Great long run. These are the days to practise what you'll drink and eat in the race, so nothing is new on the day." : pick(["Long run done, the most important one of the week. Eat something good soon and sleep well tonight.","Nicely done. Next time, make the first third even slower and see how strong the end feels."]);
  if (r.e===2) return pick(["Okay is good. If you can't chat in full sentences on an easy day, slow down a little.","Solid run. Try starting the first km slower than you want to, the rest will feel easier."]);
  return pick(["Exactly right. Easy runs should feel easy, and they build most of your fitness.","Perfect easy effort. Keep this feeling, even on days when you want to go faster.","That's how easy runs should feel. A few minutes of calf raises and stretching after will help too.","Easy and done. Running relaxed is what lets you come back and do it again."]);
}
