/* ===================== Arabic =====================
   The app is written in English. When someone picks Arabic, this part swaps each finished text on the page for its line in AR_TEXT ("English|Arabic"),
   so saved data and every other part stay the same. A text without a line simply stays in English.
   # is a number, {x} another text from the list, {d} a date, {r} something typed by a person. #[one/two/few/many] picks the right Arabic plural, @[…] does that for a number shown beside the text. */
const arabic = (() => {
  if (LANG!=="ar") return null;
  const NUM = /\d+(?:[:.]\d+)*(?:[–-]\d+(?:[:.]\d+)*)?/g, exact = new Map(), shaped = new Map(), loose = [], seen = new Map();
  const flat = s => s.replace(/[\s\u00a0]+/g," ").trim();
  for (const line of AR_TEXT.trim().split("\n")) {
    const i = line.indexOf("|"), en = line.slice(0,i), ar = line.slice(i+1);
    if (/{[xdr]}/.test(en)) loose.push({ar,kinds:[...en.matchAll(/{([xdr])}|#/g)].map(m => m[1]||"#"),len:en.length,
      re:new RegExp("^"+en.replace(/[.*+?^$()|[\]\\]/g,"\\$&").replace(/{x}/g,"(.+?)").replace(/{[dr]}/g,"(.+)").replace(/#/g,"(\\d[\\d:.–]*)")+"$")});
    else if (/\d|#/.test(en)) { const key = en.replace(NUM,"#"); if (!shaped.has(key)) shaped.set(key,[]); shaped.get(key).push({ar,lit:en.match(/#|\d+(?:[:.]\d+)*(?:[–-]\d+(?:[:.]\d+)*)?/g)}); }
    else if (!exact.has(en)) exact.set(en,ar);
  }
  loose.sort((a,b) => b.len-a.len);
  const DAYS = {Mon:"الاثنين",Tue:"الثلاثاء",Wed:"الأربعاء",Thu:"الخميس",Fri:"الجمعة",Sat:"السبت",Sun:"الأحد"};
  function date(s){                              // "Sat 14 Mar 2027", "Saturday 14 March", "14 March" or "March 2027"
    let m = s.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]* (\d+) ([A-Z][a-z]+)( \d{4})?$/); if (m && exact.has(m[3])) return `${DAYS[m[1]]} ${m[2]} ${exact.get(m[3])}${m[4]||""}`;
    m = s.match(/^(\d+) ([A-Z][a-z]+)$/); if (m && MONTH.test(m[2])) return `${m[1]} ${exact.get(m[2])}`;
    m = s.match(/^([A-Z][a-z]+) (\d{4})$/); return m && MONTH.test(m[1]) ? `${exact.get(m[1])} ${m[2]}` : null;
  }
  const MONTH = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/;
  const join = s => s.replace(/لـال/g,"لل").replace(/لـ(?=[ء-ي])/g,"ل");      // the little "for" sticks to its word
  const form = (n,forms) => { const f = forms.split("/"), v = +n, h = v%100; return v<=2 && v%1===0 ? f[v===2 ? 1 : 0] : h>=3 && h<=10 && v%1===0 ? f[2] : h<3 && v%1===0 ? f[0] : f[3]; };
  const count = (n,forms) => (+n===1 || +n===2 ? "" : n+" ")+form(n,forms);
  function fill(ar,nums,texts=[]){
    let i = 0, j = 0; ar = ar.replace(/{#(\d)}\[([^\]]*)\]/g,(_,k,f) => count(nums[k-1],f));
    return join(ar.replace(/#\[([^\]]*)\]|#|{[xdr]}/g,(m,f) => f ? count(nums[i++],f) : m==="#" ? nums[i++] ?? "" : texts[j++]));
  }
  function one(s){                               // a whole text or a single sentence, or null when there is no line for it
    if (exact.has(s)) return exact.get(s);
    const nums = s.match(NUM) || [];
    if (nums.length) for (const e of shaped.get(s.replace(NUM,"#"))||[]) if (e.lit.every((l,i) => l==="#" || l===nums[i])) return fill(e.ar,nums.filter((_,i) => e.lit[i]==="#"));
    const d = date(s); if (d) return d;
    const hue = s.match(/^(.+) (#[0-9a-f]{6})$/); if (hue && tr(hue[1])) return `${tr(hue[1])} ${hue[2]}`;
    next: for (const e of loose) { const m = s.match(e.re); if (!m) continue; const n = [], t = [];
      for (const [i,k] of e.kinds.entries()) { const v = m[i+1]; if (k==="#") n.push(v); else { const a = k==="r" ? `\u2068${v}\u2069` : k==="d" ? date(v) : tr(v); if (a==null) continue next; t.push(a); } }
      return fill(e.ar,n,t); }
    return null;
  }
  function tr(s){
    const w = one(s); if (w!=null) return w;
    const p = s.split(/(?<=[.!?:])\s+/); if (p.length<2) return null; const out = [];
    for (let i=0; i<p.length;) { let j = p.length, a = null; for (; j>i; j--) if (!(i===0 && j===p.length) && (a = one(p.slice(i,j).join(" ")))!=null) break; if (a==null) return null; out.push(a); i = j; }
    return out.join(" ");
  }
  const steady = s => s.replace(/\d[\d:.]*(?:\s?[–×]\s?\d[\d:.]*)+/g,"\u2066$&\u2069");      // 5:30–6:00 and 3 × 10 keep their order
  function say(raw){
    if (!/[A-Za-z]/.test(raw)) return /\d\s?[–×]\s?\d/.test(raw) && !raw.includes("\u2066") ? steady(raw) : raw;
    if (seen.has(raw)) return seen.get(raw);
    const s = flat(raw), a = tr(s), out = a==null ? raw : (/^\s/.test(raw)?" ":"")+steady(a)+(/\s$/.test(raw)?" ":"");
    if (seen.size>4000) seen.clear(); seen.set(raw,out); return out;
  }
  const SKIP = "svg,script,style,textarea,[translate=no]", ATTR = ["aria-label","placeholder","title","alt","abbr"];
  const text = n => { const p = n.parentElement; if (!p || p.closest(SKIP)) return; let a = say(n.data);
    if (a.includes("@[")) { const b = p.closest(".bib,.streak,.dt")?.querySelector(".num,b"); a = a.replace(/@\[([^\]]*)\]/,(_,f) => form(parseInt(b?.textContent) || 0,f)); }      // the number sits in the box next to the word
    if (a!==n.data) n.data = a; };
  const attrs = e => { if (e.closest("svg,[translate=no]")) return; for (const k of ATTR) { const v = e.getAttribute(k); if (v) { const a = say(v); if (a!==v) e.setAttribute(k,a); } }
    if (e.tagName==="IMG" && /^assets\/screens\/\w+\.jpg$/.test(e.getAttribute("src"))) e.setAttribute("src",e.getAttribute("src").replace("screens/","screens/ar-")); };
  function walk(n){
    if (n.nodeType===3) return text(n); if (n.nodeType!==1 || n.matches("svg,script,style")) return;
    attrs(n); const w = document.createTreeWalker(n,5,{acceptNode:x => x.nodeType===1 && x.matches("svg,script,style") ? 2 : 1});
    while (w.nextNode()) w.currentNode.nodeType===3 ? text(w.currentNode) : attrs(w.currentNode);
  }
  new MutationObserver(list => { for (const m of list) m.type==="childList" ? m.addedNodes.forEach(walk) : m.type==="characterData" ? text(m.target) : attrs(m.target); })
    .observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});      // runs before the screen is painted
  walk(document.body); document.documentElement.classList.remove("arwait");
  return {say,tr};
})();
function setLang(v){ try { localStorage.setItem(LANG_KEY,v); if (demo) sessionStorage.setItem("race-day-look","1"); } catch(e) {} location.reload(); }
const langButton = id => `<button type="button" class="langbtn" id="${id}" data-act="lang" lang="${LANG==="ar"?"en":"ar"}" translate="no">${LANG==="ar"?"English":"العربية"}</button>`;
