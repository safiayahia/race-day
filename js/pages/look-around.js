/* ===================== looking around first =====================
   Someone new can explore the app with the plan of a made-up runner. While demo is on, nothing is saved or synced. */
function setDemo(on){ demo = on; document.documentElement.classList.toggle("demo",on); }
function lookAround(){
  const t = today(), start = addDays(monday(t),-28), style = S.style; setDemo(true);
  for (let k=0;k<7;k++) { const days = [0,1,3,5,6].map(d => (d+k)%7).sort((a,b) => a-b);       // turn the week until Sam has a run today
    S = clean({...fresh(),name:LANG==="ar"?"سام":"Sam",asked:true,style,profile:{goal:"half",race:addDays(start,97),booked:false,start,cur:20,longest:8,rt:{d:5,s:1830},days,long:days[4],runs:4,kit:"g",target:null,gentle:false,ram:false}});
    if (DAY[t]?.km) break; }
  S.runs = {}; PLAN.filter(d => d.date<t).forEach((d,i) => { S.days[d.date] = {status:"done"}; if (d.km && !isQ(d) && d.type!=="trial") { S.days[d.date].km = d.km; S.runs[d.date] = {d:d.km,s:Math.round(d.km*(INFO.pc.easy[1]*.99+i%3*3)),e:1}; } });
  RF = {}; swapIn(); calMonth = null; gymTab = null; gymDate = null; buildPrint(); location.hash = "today"; view = "today"; render(); scrollTo(0,0);
}
function lookDone(){                           // puts the example away. The look they picked stays
  const style = S.style; setDemo(false); S = {...fresh(),style}; RF = {}; loadPlan(null); swapIn(); calMonth = null; gymTab = null; gymDate = null;
  for (const id of ["#sheet","#coach","#cardbox","#party","#ownbox","#exbox"]) if ($(id).open) $(id).close(); buildPrint(); render(); scrollTo(0,0);
}
