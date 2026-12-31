const LANG_KEY = "race-day-lang"; let LANG = "en"; try { if (localStorage.getItem(LANG_KEY)==="ar") LANG = "ar"; } catch(e) {}
if (LANG==="ar") { const r = document.documentElement; r.lang = "ar"; r.dir = "rtl"; r.classList.add("arwait"); setTimeout(() => r.classList.remove("arwait"),4000); }      // no flash of English

/* ===================== your style: colours, fonts, icons ===================== */
// name, background, main, buttons, easy runs, tempo, gym
const PALETTES = [
["Blue hour","#eeeee4","#26336b","#dc5539","#b0b8dc","#dc5539","#c9cde0"],
["Race day","#151a10","#ff5c34","#c8d955","#fff0eb","#ff9a7c","#8f9a5a"],
["Night run club","#121310","#2f51b5","#e0f750","#e5e8ec","#e0f750","#5f7a62"],
["Sun glare","#e8e7e2","#dc6039","#1f1d1f","#dff24a","#dff24a","#8b7fd0"],
["Lime and petrol","#1d3a45","#f1f1ee","#e2f94b","#a9bcc2","#e2f94b","#8d9a9e"],
["Red track","#f6e8cf","#d8603f","#8f1b16","#ebcf9f","#c23a26","#b8a595"],
["Play on","#0d0d0d","#e3a23c","#f5f3ec","#e8e2d0","#f0c277","#8f8a7e"],
["Fit green","#ffffff","#bcf04f","#141414","#dcefb4","#8fcf2a","#d4d4d2"],
["Cyan pulse","#0f1d3c","#62c4a8","#f5f5f5","#c4e8dd","#3fa58a","#7e8aa6"],
["Calm gym","#e9e6d9","#8d9474","#2e2c26","#c9ccb6","#5d7080","#b9b5a4"],
["Blaze orange","#1b2630","#db6427","#f3efe9","#f0b797","#f08a50","#7d8b97"],
["City ride","#ffffff","#7baf88","#151515","#c5dccb","#c06a48","#c3c4d2"]];
// heading font, body font, heading size in %
const FONTS = [["Titan One","Quicksand",100],["Bungee","Poppins",92],["Lilita One","Nunito",106],["Bowlby One","DM Sans",86],["Dela Gothic One","Outfit",86],["Rubik Mono One","Rubik",70],["Luckiest Guy","Fredoka",106],
["Baloo 2","Baloo 2",106],["Chango","Lexend",82],["Shrikhand","Work Sans",98],["Bagel Fat One","Figtree",100],["Sigmar One","Karla",84],["Righteous","Urbanist",100],["Climate Crisis","Space Grotesk",66],["Darumadrop One","M PLUS Rounded 1c",106],["Anton","Barlow",108],["Passion One","Signika",112],["Rammetto One","Mulish",84]];
const MIXES = {bg:["Background",["#ffffff","#fbf5ea","#fdf0f2","#f4f0fb","#eef5fb","#eff4ec","#111113","#26272b","#141d38","#16291f","#2b1430","#33101a"]],
 m:["Main colour",["#f7bfd0","#ec5c93","#d9414a","#8a2340","#f08a70","#ee8a3a","#f5dc8c","#dcae3c","#a9c09a","#2f8f6b","#3f9c9c","#9ccbea","#3a62d8","#27376b","#c3b1ea","#7d55c7","#8a5f45","#1b1b1e"]]};
MIXES.a = ["Buttons",MIXES.m[1]];
const HUES = ["bg","m","a","e","t","g"];
const paint = p => Object.fromEntries(HUES.map((k,i) => [k,p[i+1]]));
const styleOf = p => ({p:p[0],own:false,...paint(p),f:FONTS[0][0],i:"Soft two-tone"});
function cleanStyle(raw){
  const s = styleOf(PALETTES[0]); if (!raw || typeof raw!=="object") return s;
  const p = PALETTES.find(p => p[0]===raw.p);
  if (p) Object.assign(s,{p:p[0]},paint(p));
  else if (HUES.every(k => /^#[0-9a-f]{6}$/i.test(raw[k]))) { s.p = ""; s.own = !!raw.own; for (const k of HUES) s[k] = raw[k].toLowerCase(); }
  if (FONTS.some(f => f[0]===raw.f)) s.f = raw.f;
  if (ICON_SETS.includes(raw.i)) s.i = raw.i;
  return s;
}
const ICON_SETS = ["Soft two-tone","Solid","Bold line","Two-tone","Rounded solid","Thin line","Comic","Shiny emojis","Flat emojis","Google emojis","Hand-drawn emojis"];
const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
const mix = (x,y,k) => "#"+rgb(x).map((v,i) => Math.round(v*(1-k)+rgb(y)[i]*k).toString(16).padStart(2,"0")).join("");
const lum = h => { const q = rgb(h).map(v => v/255).map(v => v<=.03928 ? v/12.92 : ((v+.055)/1.055)**2.4); return .2126*q[0]+.7152*q[1]+.0722*q[2]; };
const contrast = (x,y) => { const a = lum(x), b = lum(y); return (Math.max(a,b)+.05)/(Math.min(a,b)+.05); };
const on = h => contrast(h,"#050505")>=contrast(h,"#ffffff") ? "#050505" : "#ffffff";       // always readable on h
function themeVars(s){
  const T = on(s.bg), dark = T==="#ffffff", tx0 = dark ? "#ffffff" : mix("#141216",s.a,.12);
  const lift = contrast(T,mix(s.bg,"#ffffff",.2))>=6, deep = contrast(T,mix(s.bg,"#141216",.07))<6;      // mid-tone backgrounds need panels that go the other way
  const panel = dark ? mix(s.bg,lift?"#ffffff":"#000000",lift?.12:.25) : mix(s.bg,"#ffffff",.7), panel2 = dark ? mix(s.bg,lift?"#ffffff":"#000000",lift?.2:.4) : deep ? mix(s.bg,"#ffffff",.4) : mix(s.bg,"#141216",.07);
  const areas = [s.bg,panel,panel2], ok = (c,n=4.5) => areas.every(a => contrast(c,a)>=n);
  const text = ok(tx0,6) ? tx0 : T, readable = c => { for (let k=0; k<1; k+=.05) { const v = mix(c,text,k); if (ok(v)) return v; } return text; };
  const flip = c => on(c)==="#ffffff" ? "#000000" : "#ffffff";
  const v = {bg:s.bg,panel,panel2,text,soft:readable(mix(text,s.bg,.32)),hi:readable(s.a),line:mix(s.bg,text,.24),field:dark?mix(s.bg,"#000000",.3):"#ffffff",fline:mix(s.bg,text,.6),
    well:dark?mix(s.bg,"#000000",.4):mix(s.bg,"#141216",.12),shade:dark?mix(s.bg,"#000000",.55):mix(s.bg,"#141216",.2),lane:mix(s.bg,T,.045),btn2:mix(s.a,flip(s.a),.28)};
  const col = {main:s.m,btn:s.a,easy:s.e,tempo:s.t,int:mix(s.t,flip(s.t),.35),lowA:s.g,upper:mix(s.g,s.e,.5),lowB:mix(s.g,panel,.35),rest:mix(s.bg,text,.16)};
  v.ring = ok(s.m,1.25) ? "transparent" : text;
  v.trk = s.a; for (let k=.05; k<=1 && !ok(v.trk,3); k+=.05) v.trk = mix(s.a,text,k);                       // the name at the top: button colour, and a dot that stands out from it
  v.trkdot = ok(s.m,1.25) && contrast(s.m,v.trk)>=1.8 ? s.m : contrast(text,v.trk)>=1.8 ? text : mix(v.trk,s.bg,.55);
  for (const k in col) { v[k] = col[k]; v["on-"+k] = on(col[k]); }
  return {v,dark};
}
const getText = u => fetch(u).then(r => r.ok ? r.text() : "");
const loaded = {};
function loadFonts(f){                       // the first pair is built in, the others come from Google Fonts
  if (f===FONTS[0] || loaded[f[0]]) return; loaded[f[0]] = 1;
  const q = [...new Set(f.slice(0,2))].map(n => "family="+n.replace(/ /g,"+")+(n==="Baloo 2"?":wght@500;600;700;800":n==="M PLUS Rounded 1c"?":wght@500;700;800":n===f[1]&&n!=="Bagel Fat One"?":wght@500;600;700":"")).join("&");
  getText(`https://fonts.googleapis.com/css2?${q}&display=swap`).then(css => { const e = document.createElement("style");
    e.textContent = f[0]===f[1] ? css : css.replace(/@font-face\s*{([^}]*)}/g,(m,b) => b.includes(`'${f[0]}'`) ? `@font-face{${b}size-adjust:${f[2]}%}` : m); document.head.append(e); }).catch(() => { loaded[f[0]] = 0; });
}
function applyStyle(s){
  const r = document.documentElement, {v,dark} = themeVars(s), f = FONTS.find(x => x[0]===s.f);
  for (const k in v) r.style.setProperty("--"+k,v[k]);
  r.style.setProperty("--display",`"${f[0]}",${LANG==="ar"?'"Baloo Bhaijaan 2",':""}"Arial Black","Segoe UI Black",Impact,system-ui,sans-serif`);
  r.style.setProperty("--body",`"${f[1]}",${LANG==="ar"?'"Baloo Bhaijaan 2",':""}"Segoe UI",system-ui,-apple-system,Roboto,sans-serif`);
  r.style.setProperty("--dw",LANG==="ar"||f[0]==="Baloo 2"?800:400);
  r.style.colorScheme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]').content = v.panel;
  loadFonts(f);
}
if (LANG==="ar") getText("https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@500;600;700;800&display=swap").then(css => { const e = document.createElement("style"); e.textContent = css; document.head.append(e); }).catch(() => {});
try { applyStyle(cleanStyle(JSON.parse(localStorage.getItem("road-to-21-1"))?.style)); } catch(e) { applyStyle(styleOf(PALETTES[0])); }
