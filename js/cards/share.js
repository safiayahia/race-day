/* ===================== sharing a workout =====================
   A finished workout as a picture: on the app's colours, without a background, or on the person's own photo. Everything is drawn on this device and nothing is uploaded.
   v is a date for the plan's workout, or the id of an own workout. Only what was logged is shown, never notes or how it felt. */
function shareOf(v){
  const own = S.mine?.[v], d = own ? (takesDay(v) ? DAY[own.d] : null) : DAY[v], w = own || (d?.mine && S.mine[d.mine]); if (demo || noPlan() || !(own ? mineDone(v) : d && isTraining(d) && isDone(d))) return null;
  const o = {date:own ? own.d : v,title:w ? w.n || OWNK[w.k][2] : d.type==="race" ? INFO.who || TYPES.race.name : TYPES[d.type].name,typed:!!w?.n,big:"",unit:"",stats:[]};
  if (w ? w.k==="run" : d.km) {
    const r = d ? runOf(d.date) : {d:w.km,s:w.t}; if (!r?.d) return null;      // a run is shared once its distance is saved
    return {...o,big:String(r1(r.d)),unit:"km",stats:r.s ? [["Time",hms(r.s)],["Pace",`${mmss(r.s/r.d)} /km`]] : []};
  }
  const list = w ? w.x : d.gym && GYM[d.gym].list; if (!list) return {...o,stats:w?.m ? [["Time",`${w.m} min`]] : []};
  const done = list.map((e,x) => { const l = w ? e : S.gym[d.date]?.[x] || {}; return {sets:(l.s||[]).slice(0,w ? e.sets : exSets(e,d)).filter(Boolean).length,kg:e.kg===false ? 0 : l.w||0}; }).filter(e => e.sets), kg = Math.max(0,...done.map(e => e.kg));
  return {...o,stats:done.length ? [["Exercises",String(done.length)],["Sets",String(sum(done,e => e.sets))],...(kg?[["Heaviest",`${kg} kg`]]:[])] : []};
}
const shareBtn = (v,id,name="Share this workout") => shareOf(v) ? `<button type="button" class="btn lime" id="${id}" data-act="share" data-v="${v}">${name}</button>` : "";
/* The designs without a background. "track" is drawn in sharePicture. The others get k, with the words, the colours and put(), and make their own size.
   paper: the design has its own paper, so light or dark is the paper and not the text. */
const LOOKS = {
  track:{n:"Track"},
  rings:{n:"Rings",size:() => [1080,1080],draw(k){                     // one ring for every km, set or 10 minutes, so a longer workout makes a fuller picture. They run anticlockwise, like people on a track
    const {g} = k, [n] = ringsOf(k.o), N = Math.ceil(n-1e-6), R = 520, pitch = Math.min(46,250/N); g.lineCap = "round"; g.lineWidth = pitch*.7;
    for (let i=0; i<N; i++) { const from = -Math.PI/2-i*Math.min(.17,5/N), part = i===N-1 ? n-i : 1; g.strokeStyle = k.lanes[i%4]; g.beginPath(); g.arc(540,540,R-pitch*(i+.5),from,from-part*(Math.PI*2-.05-pitch/(R-pitch*(i+.5))),true); g.stroke(); }
    const r = R-N*pitch; k.shade(true); k.stack(540,540-r,2*r,r*(k.big ? 1.5 : 1.6),Math.min(1.05,r/(k.big ? 430 : 330))); }},
  bib:{n:"Bib",paper:1,size:() => [1080,820],draw(k){                  // a race bib. The pin holes really are holes
    const {g,C} = k, dark = k.ink==="dark", ink = dark ? C.W : C.D, p = k.box(10,10,1060,800,46,dark ? C.D : C.W); g.save(); g.clip(p);
    g.fillStyle = dark ? C.N : C.D; g.fillRect(0,0,1080,140); C.lanes.forEach((c,i) => { g.fillStyle = c; g.fillRect(0,140+i*11,1080,11); }); g.restore();
    const a = k.rtl ? "right" : "left", z = k.rtl ? "left" : "right", x = k.rtl ? 960 : 120; k.put("Race Day",x,98,56,380,true,a,C.W); k.put(k.date,1080-x,96,38,380,false,z,C.W);
    if (k.big) { k.put(k.title,540,266,58,800,true,"center",ink); k.beside(540,564,360,860,ink); } else { const L = k.split(k.title,190,860); L.forEach(([t,px],i) => k.put(t,540,(L.length>1 ? 370 : 460)+i*px*1.12,px,860,true,"center",ink)); }
    k.cols(120,960,744,62,36,ink); g.globalCompositeOperation = "destination-out"; for (const [x,y] of [[62,62],[1018,62],[62,758],[1018,758]]) { g.beginPath(); g.arc(x,y,19,0,7); g.fill(); } }},
  receipt:{n:"Receipt",paper:1,size:k => [760,receiptRows(k).reduce((a,r) => a+r[0],0)+110],draw(k){
    const {g,C,W,H} = k, dark = k.ink==="dark", n = 19, t = W/n; g.fillStyle = dark ? C.D : C.W; g.beginPath(); g.moveTo(0,26); for (let i=0; i<n; i++) { g.lineTo((i+.5)*t,2); g.lineTo((i+1)*t,26); } g.lineTo(W,H-26); for (let i=n; i>0; i--) { g.lineTo((i-.5)*t,H-2); g.lineTo((i-1)*t,H-26); } g.fill();
    let y = 60; for (const [h,draw] of receiptRows(k)) { draw?.(y+h,dark ? C.W : C.D); y += h; } }},
  number:{n:"Big number",size(k){ const L = numberLines(k); return [1080,L.at(-1)[2]+(k.big ? 110 : 40+L.at(-1)[1]*.28)+(k.stats.length ? 160 : 10)]; },draw(k){      // the number is cut out like a sticker, with the four lanes running through it
    const {g,C,W,H} = k, L = numberLines(k), dark = k.ink==="dark", edge = dark ? C.D : C.W, [c,q] = canvasOf(g.canvas.width,g.canvas.height); q.setTransform(g.getTransform()); q.direction = g.direction; q.textAlign = "center";
    for (const [t,px,y] of L) { g.font = q.font = k.font(px,true); g.textAlign = "center"; g.strokeStyle = edge; g.lineWidth = 46; g.strokeText(t,540,y); q.globalCompositeOperation = "source-over"; const [d,p] = canvasOf(c.width,c.height); p.setTransform(g.getTransform()); p.direction = g.direction; p.textAlign = "center"; p.font = q.font; p.fillText(t,540,y);
      const m = p.measureText(t), top = y-m.actualBoundingBoxAscent, h = (m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/4+.5; p.globalCompositeOperation = "source-in"; const all = p.createLinearGradient(0,top,0,top+h*4); [dark ? C.W : C.D,C.A,C.Y,C.L].forEach((f,i) => { all.addColorStop(i/4,f); all.addColorStop((i+1)/4,f); }); p.fillStyle = all; p.fillRect(0,0,W,H); q.save(); q.resetTransform(); q.drawImage(d,0,0); q.restore(); }
    g.save(); g.resetTransform(); g.drawImage(c,0,0); g.restore(); const y = L.at(-1)[2];
    if (k.big) { const px = 84; g.font = k.font(px,true); const w = g.measureText(k.unit).width+84; k.box(540-w/2,y-34,w,124,62,edge); k.put(k.unit,540,y+(k.rtl ? 46 : 54),px,400,true,"center",dark ? C.W : C.D); }
    k.shade(true); if (k.big) k.put(k.title,540,78,72,940,true); k.cols(120,960,H-28,70,38); }},
  plain:{n:"Simple",size:k => [1080,k.big||k.stats.length ? 400 : 230],draw(k){
    const {g,H} = k, x = k.rtl ? 960 : 120, a = k.rtl ? "right" : "left", all = [...(k.big ? [[inAr("Distance"),`${k.big} ${k.unit}`]] : []),...k.stats]; k.lanes.forEach((c,i) => { g.fillStyle = c; g.fillRect(k.rtl ? 1080-24-i*19-13 : 24+i*19,20,13,H-40); });
    k.shade(true); k.put(k.title,x,98,86,900,true,a); k.put(`${k.date}  ·  Race Day`,x,166,36,900,false,a); all.forEach(([n,v],i) => { const at = x+(k.rtl?-1:1)*i*310; k.put(n,at,260,36,290,false,a); k.put(v,at,342,76,286,true,a); }); }}
};
function ringsOf(o){                           // how many rings, and what one stands for
  const of = n => o.stats.find(s => s[0]===n)?.[1], d = +o.big, sets = +(of("Sets")||0), min = parseInt(of("Time")||0);
  return d ? (d<=50 ? [d,"One ring for every km."] : [Math.min(60,d/5),"One ring for every 5 km."]) : sets ? [Math.min(60,sets),"One ring for every set."] : min ? [clamp(min/10,.5,60),"One ring for every 10 minutes."] : [4,""];
}
function receiptRows(k){                       // height, and how to draw it on its baseline
  const {g} = k, m = 60, W = 760, line = (y,c) => { g.strokeStyle = c; g.lineWidth = 4; g.setLineDash([14,12]); g.beginPath(); g.moveTo(m,y-28); g.lineTo(W-m,y-28); g.stroke(); g.setLineDash([]); };
  const pair = ([n,v]) => [74,(y,c) => { k.put(n,k.rtl ? W-m : m,y-20,42,300,false,k.rtl ? "right" : "left",c); k.put(v,k.rtl ? m : W-m,y-20,50,320,true,k.rtl ? "left" : "right",c); }];
  const bars = (y,c) => { g.fillStyle = c; let x = m; const code = [...k.o.date.replace(/-/g,"")].map(Number), unit = (W-2*m)/96; for (let i=0; x<W-m-unit*3; i++) { const w = unit*(1+(code[i%8]+i)%3); g.fillRect(x,y-110,w,96); x += w+unit*(1+(code[(i*3)%8]+i)%2); } };
  return [[90,(y,c) => k.put("Race Day",W/2,y-12,88,W-2*m,true,"center",c)],[56,(y,c) => k.put(k.date,W/2,y-12,38,W-2*m,false,"center",c)],[64,line],
    ...k.split(k.title,66,W-2*m).map(([t,px]) => [px+14,(y,c) => k.put(t,W/2,y-14,px,W-2*m,true,"center",c)]),[24],...(k.big ? [pair([inAr("Distance"),`${k.big} ${k.unit}`])] : []),...k.stats.map(pair),[64,line],
    [56,(y,c) => k.put(inAr("Paid in full, in sweat."),W/2,y-16,38,W-2*m,false,"center",c)],[122,bars]];
}
const numberLines = k => { if (k.big) { const px = k.fit(k.big,900,980,true); return [[k.big,px,146+px*.74]]; } let y = 40; return k.split(k.title,300,960).map(([t,px]) => [t,px,y += px*(k.rtl ? 1.05 : .95)]); };
async function sharePicture(o,kind,ink,photo,look="track",zoom=1){
  const rtl = LANG==="ar", css = getComputedStyle(document.documentElement), font = (px,big) => `${big ? css.getPropertyValue("--dw") : 700} ${px}px ${css.getPropertyValue(big ? "--display" : "--body")}`;
  const C = cardColours(S.style), design = kind==="clear" && LOOKS[look].draw ? LOOKS[look] : null; let [c,g] = canvasOf(1,1); const col = kind==="story" ? C.W : ink==="dark" ? C.D : "#ffffff";
  const title = o.typed ? o.title : inAr(o.title), stats = o.stats.map(([n,v]) => [inAr(n),inAr(v)]), unit = inAr(o.unit), date = inAr(nice(o.date)), all = [title,date,unit,...stats.flat(),"Race Day 0123456789",...["Distance","Paid in full, in sweat."].map(inAr)].join(" ");
  await Promise.all([true,false].map(b => document.fonts.load(font(60,b),all).catch(() => {})));
  const fit = (t,px,max,big) => { g.font = font(px,big); const w = g.measureText(t).width; return w>max ? px*max/w : px; };
  const put = (t,x,y,px,max,big,align="center",fill=col) => { g.font = font(fit(t,px,max,big),big); g.textAlign = align; g.fillStyle = fill; g.fillText(t,x,y); };
  const shade = on => { g.shadowColor = on && ink==="light" && kind!=="story" ? "rgba(0,0,0,.55)" : "transparent"; g.shadowBlur = 22*zoom; };
  const split = (t,px,max) => {                 // a long name goes on two lines instead of getting tiny
    const words = t.split(" "), row = (i,j) => words.slice(i,j).join(" "), cut = words.length>1 && fit(t,px,max,true)<px*.7 ? words.slice(1).map((_,i) => i+1).reduce((a,i) => { const q = Math.min(fit(row(0,i),px,max,true),fit(row(i),px,max,true)); return q>a[1] ? [i,q] : a; },[1,0]) : null;
    return cut ? [[row(0,cut[0]),cut[1]],[row(cut[0]),cut[1]]] : [[t,fit(t,px,max,true)]]; };
  const stack = (cx,top,h,max,s=1,fill=col) => {      // everything under each other, in the middle of h. s makes it smaller. Each row: height, gap above it, how to draw it on its baseline
    const two = stats.slice(0,2), third = stats[2], tw = max*(o.big?.8:.96), at = (t,x,b,px,m,big) => put(t,x,b,px*s,m,big,"center",fill), rows = split(title,(o.big ? 62 : 92)*s,tw).map(([t,px],i) => i ? [px*.75/s,px*.4/s,b => at(t,cx,b,px/s,tw,true)] : [54,0,b => at(t,cx,b,px/s,tw,true)]);
    if (o.big) { const px = fit(o.big,330*s,max,true)/s; rows.push([px*.74,58,b => at(o.big,cx,b,px,max,true)],[54,34,b => at(unit,cx,b,76,max,true)]); }
    if (two.length) rows.push([92,70,b => two.forEach(([n,v],i) => { const x = two.length>1 ? cx+(i?1:-1)*(rtl?-1:1)*max/4 : cx; at(v,x,b-46*s,58,max/2-20*s,true); at(n,x,b,34,max/2-20*s,false); })]);
    if (third) rows.push([92,44,b => { at(third[1],cx,b-46*s,58,max,true); at(third[0],cx,b,34,max,false); }]);
    rows.push([26,66,b => at(date,cx,b,34,max*.8,false)],[36,28,b => at("Race Day",cx,b,44,max*.7,true)]);
    let b = top+(h-s*rows.reduce((a,r) => a+r[0]+r[1],0))/2; for (const [hh,up,draw] of rows) { b += (up+hh)*s; draw(b); } };
  const lanes = C.lanes.map(l => ink==="dark" && l===C.W ? C.D : l), k = {o,C,ink,rtl,title,stats,unit,date,big:o.big,lanes,font,fit,put,split,stack,shade,get g(){ return g; },
    box:(x,y,w,h,r,fill) => { const p = new Path2D(ovalPath(x,y,w,h,r)); g.fillStyle = fill; g.fill(p); return p; },
    beside:(cx,y,px,max,fill) => { const u = px*.24, q = fit(o.big,px,max-u*2.2,true); g.font = font(q,true); const w = g.measureText(o.big).width; g.font = font(u,true); const v = g.measureText(unit).width+24, d = rtl ? -1 : 1, x = cx-d*(w+v)/2; put(o.big,x,y,q,max,true,rtl ? "right" : "left",fill); put(unit,x+d*(w+24),y,u,max,true,rtl ? "right" : "left",fill); },      // the distance with its unit next to it
    cols:(a,b,y,px,small,fill=col) => { const each = Math.min((b-a)/(stats.length||1),340), mid = (a+b)/2; stats.forEach(([n,v],i) => { const x = mid+(rtl?-1:1)*(i-(stats.length-1)/2)*each; put(v,x,y-small-10,px,each-24,true,"center",fill); put(n,x,y,small,each-24,false,"center",fill); }); }};
  const [W,H] = design ? design.size(k).map(Math.round) : kind==="clear" ? [900,1200] : [1080,1920]; [c,g] = canvasOf(Math.round(W*zoom),Math.round(H*zoom)); g.scale(zoom,zoom); g.direction = rtl ? "rtl" : "ltr"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
  if (design) { k.W = W; k.H = H; design.draw(k); return c; }
  if (kind==="photo") {                         // the photo fills the story, the numbers sit low and leave room for Instagram's own buttons
    const k = Math.max(W/photo.naturalWidth,H/photo.naturalHeight), w = photo.naturalWidth*k, h = photo.naturalHeight*k; g.drawImage(photo,(W-w)/2,(H-h)/2,w,h);
    const back = ink==="dark" ? "255,253,248" : "8,8,14", f = g.createLinearGradient(0,H*.42,0,H*.8); f.addColorStop(0,`rgba(${back},0)`); f.addColorStop(1,`rgba(${back},.78)`); g.fillStyle = f; g.fillRect(0,H*.42,W,H*.58);
    const x = rtl ? W-170 : 170, a = rtl ? "right" : "left", max = W-240; let y = 1590;
    if (stats.length) { const each = max/3, step = Math.min(each,330); stats.forEach(([n,v],i) => { const at = rtl ? x-i*step : x+i*step; put(v,at,y,62,step-24,true,a); put(n,at,y-78,34,step-24,false,a); }); y -= 170; }
    if (o.big) { put(o.big,x,y,250,max-190,true,a); const w = g.measureText(o.big).width; put(unit,rtl ? x-w-24 : x+w+24,y,84,160,true,a); y -= 262; }
    put(title,x,y,o.big?66:120,max,true,a); put(`${date}  ·  Race Day`,x,1590+76,36,max,false,a);
    const top = y-(o.big?66:120)*.8; [0,1,2,3].forEach(i => { g.fillStyle = C.lanes[i]; g.fillRect(rtl ? W-76-i*18-12 : 76+i*18,top,12,1590+76-top); }); return c;      // four lanes beside the text
  }
  const story = kind==="story", x = story ? 70 : 20, y = story ? 270 : 20, w = W-2*x, h = story ? 1300 : H-40, lane = story ? 40 : 34, gap = 7; if (story) { g.fillStyle = C.D; g.fillRect(0,0,W,H); }
  for (let i=0; i<4; i++) { const m = i*(lane+gap)+lane/2; g.lineWidth = lane; g.strokeStyle = story ? C.lanes[i] : lanes[i]; g.stroke(new Path2D(ovalPath(x+m,y+m,w-2*m,h-2*m,w/2-m))); }      // four lanes of a track around the numbers
  shade(true); stack(W/2,y,h,w-2*(4*(lane+gap))-60);
  return c;
}
async function drawShare(change,first){        // draws the picture again after a choice, then shows it
  const b = {...box,...change}; try { b.pic = (await sharePicture(b.o,b.kind,b.ink,b.photo,b.look)).toDataURL("image/png");
    if (b.kind==="clear" && b.small?.ink!==b.ink) { b.small = {ink:b.ink}; for (const l of Object.keys(LOOKS)) b.small[l] = (await sharePicture(b.o,"clear",b.ink,null,l,.2)).toDataURL("image/png"); } } catch(e) { return toast("The picture didn't work here. Please try again."); }
  if (first) openBox(b); else if (box?.o===b.o && $("#cardbox").open) { box = b; drawBox(); }
}
function openShare(v){ const o = shareOf(v); if (!o) return; if ($("#party").open) $("#party").close(); box = {mode:"share",o,kind:"story",ink:"light",look:"track",photo:null,file:`race-day-${o.date}.png`}; return drawShare({},true); }
function sharePhoto(file){ if (!file) return; const i = new Image(), u = URL.createObjectURL(file); i.onload = async () => { await drawShare({kind:"photo",photo:i}); URL.revokeObjectURL(u); }; i.onerror = () => { URL.revokeObjectURL(u); toast("That photo didn't open. Try another one."); }; i.src = u; }
$("#cardbox").addEventListener("change",e => { if (e.target.id==="sh-file") sharePhoto(e.target.files[0]); });

const BLEED = 3, PXMM = CW/85.6;               // print shops cut a little inside the paper, so the colours run 3 mm past the edge
async function cardPdf(o){                     // two pages at real size: front, then back
  const [w,h] = cardSize(o.k), b = Math.round(BLEED*PXMM), pt = 72/25.4, mm = o.k==="steps" ? [54,85.6] : [85.6,54], W = (mm[0]+2*BLEED)*pt, H = (mm[1]+2*BLEED)*pt, parts = [], at = []; let len = 0;
  const add = x => { const u = typeof x==="string" ? new TextEncoder().encode(x) : x; parts.push(u); len += u.length; }, obj = (n,...x) => { at[n] = len; add(`${n} 0 obj\n`); x.forEach(add); add("\nendobj\n"); };
  add("%PDF-1.4\n"); obj(1,"<</Type/Catalog/Pages 2 0 R>>"); obj(2,"<</Type/Pages/Count 2/Kids[3 0 R 6 0 R]>>");
  for (const s of [0,1]) { const i = await loadArt(o,s), [f,fg] = canvasOf(w,h), [c,g] = canvasOf(w+2*b,h+2*b); fg.drawImage(i,0,0,w,h);
    g.imageSmoothingEnabled = false; g.drawImage(f,0,0,w,2,b,0,w,b+1); g.drawImage(f,0,h-2,w,2,b,h+b-1,w,b+1); g.drawImage(f,b,b,w,h); g.drawImage(f,0,0,w,h,b,b,w,h);
    g.drawImage(c,b,0,2,h+2*b,0,0,b+1,h+2*b); g.drawImage(c,w+b-2,0,2,h+2*b,w+b-1,0,b+1,h+2*b);
    const j = Uint8Array.from(atob(c.toDataURL("image/jpeg",.95).split(",")[1]),x => x.charCodeAt(0)), n = 3+s*3, body = `q ${W.toFixed(3)} 0 0 ${H.toFixed(3)} 0 0 cm /I Do Q`, t = BLEED*pt;
    obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W.toFixed(3)} ${H.toFixed(3)}]/TrimBox[${t.toFixed(3)} ${t.toFixed(3)} ${(W-t).toFixed(3)} ${(H-t).toFixed(3)}]/Resources<</XObject<</I ${n+1} 0 R>>>>/Contents ${n+2} 0 R>>`);
    obj(n+1,`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`,j,"\nendstream"); obj(n+2,`<</Length ${body.length}>>\nstream\n${body}\nendstream`); }
  const x = len; add(`xref\n0 9\n0000000000 65535 f \n${[1,2,3,4,5,6,7,8].map(n => String(at[n]).padStart(10,"0")+" 00000 n \n").join("")}trailer\n<</Size 9/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts,{type:"application/pdf"});
}
