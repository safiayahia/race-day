/* ===================== ordering a printed card =====================
   An order is one Firestore document, orders/<the orderer's account id>, so each person has at most one open order.
   The database rules (firestore.rules) do the protecting: only the owner can list or change orders, and other people only reach their own.
   Order details are never put in S, in localStorage or in backups. */
const SHOP_OPEN = false;                       // false: the Shop says "Coming soon" and nobody can order. Change it to true to open ordering again
const OWNER = "Hs4fAN3HxFXd87DcvBlfY3VF7wn1";                              // the account id that gets the orders. It isn't secret. Ordering stays hidden until it's filled in
/* What cards cost, in EGP: 1, 2 and 3 cards, then each one after that. The names are for 2 cards and for 3 or more. Change the amounts here and the order form follows. */
const PRICE = {cards:[225,400,550],names:["","Running buddies","The squad"],more:180,delivery:80}, MAXCARDS = 6;
const cardsCost = n => n ? n<=PRICE.cards.length ? PRICE.cards[n-1] : PRICE.cards.at(-1)+(n-PRICE.cards.length)*PRICE.more : 0, saved = n => n*PRICE.cards[0]-cardsCost(n), bundle = n => PRICE.names[Math.min(n,PRICE.names.length)-1], many = n => n===1 ? "1 card" : `${n} cards`;
const canOrder = () => !!OWNER, isOwner = () => !!OWNER && user?.uid===OWNER;
const OSTEPS = [["new","New"],["paid","Paid"],["printed","Printed"],["delivered","Delivered"]], stepName = k => OSTEPS.find(s => s[0]===k)?.[1] || "New";
const orderCode = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([1,o.k,o.n,o.name,o.no,HUES.map(h => o.style[h].slice(1)).join("")])))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const plain = (t,n,lines) => String(t??"").replace(lines ? /[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g : /[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g,"").trim().slice(0,n);
function readOrder(code){                      // written by someone else's browser, so every part is checked and nothing else is used
  try { if (code.length>600) return null; const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g,"+").replace(/_/g,"/")),c => c.charCodeAt(0)))), hex = String(a[5]).match(/[0-9a-f]{6}/gi);
    if (a[0]!==1 || !CARDS.some(c => c[0]===a[1]) || ![0,1,2,3,4].includes(a[2]) || typeof a[3]!=="string" || !/^\d{6}$/.test(a[4]) || !/^[0-9a-f]{36}$/i.test(a[5])) return null;
    return {k:a[1],n:a[2],name:plain(a[3],24),no:a[4],style:Object.fromEntries(HUES.map((h,i) => [h,"#"+hex[i].toLowerCase()]))};
  } catch(e) { return null; }
}
const cleanOrder = (id,d) => ({id,cards:String(d.cards||"").split(".").slice(0,MAXCARDS).map(readOrder),name:plain(d.name,80),phone:plain(d.phone,24),address:plain(d.address,300,true),note:plain(d.note,300,true),status:OSTEPS.some(s => s[0]===d.status) ? d.status : "new",at:d.at?.toMillis?.() || 0});
const orderRef = id => fb.doc(fb.db,"orders",id);
const ORD = {
  mine:async () => { const d = await fb.getDoc(orderRef(user.uid)); return d.exists() ? cleanOrder(d.id,d.data()) : null; },
  place:f => fb.setDoc(orderRef(user.uid),{...f,status:"new",at:fb.serverTimestamp()}),
  all:async () => (await fb.getDocs(fb.query(fb.collection(fb.db,"orders"),fb.orderBy("at","desc"),fb.limit(300)))).docs.map(d => cleanOrder(d.id,d.data())),
  step:(id,status) => fb.updateDoc(orderRef(id),{status}),
  remove:id => fb.deleteDoc(orderRef(id)),
  removeMine:() => ORD.remove(user.uid)
};
async function dropMyOrder(){                  // when someone deletes their account. An order that's already paid or printed stays until the owner deletes it
  if (!canOrder()) return; let m;
  try { m = await ORD.mine(); } catch(e) { if (!SHOP_OPEN && e?.code==="permission-denied") return; throw e; }      // shop closed and the database rules block orders: that must not stop the account from being deleted
  if (m?.status==="new") await ORD.removeMine();
}

/* ---- for the person ordering ---- */
let draft = {}, cart = [], touched = false, sending = false;               // what's typed so far, and the cards in this order. Only kept while the page is open, and never changes the person's own card
const bothSides = o => `<div class="sides ${o.k==="steps"?"tall":""}">${cardSvg(o,0)}${cardSvg(o,1)}</div>`;
const costList = n => `<ul class="ex"><li>${bundle(n)?`${bundle(n)}, `:""}${many(n)}<b>${cardsCost(n)} EGP</b></li>${saved(n)>0?`<li>You save<b>${saved(n)} EGP</b></li>`:""}<li>Delivery, one for the whole order<b>about ${PRICE.delivery} EGP</b></li><li class="sum">Total<b>about ${cardsCost(n)+PRICE.delivery} EGP</b></li></ul>`;
const cardFacts = o => `<b>${esc(o.name||"Runner")}</b>, ${cardTitle(o.k).toLowerCase()}, ${o.n?DIST[o.n-1]:"no distance yet"}, ${o.k==="steps"?"54 × 85.6":"85.6 × 54"} mm`;
const phoneOf = t => { const s = String(t||"").replace(/[\u0660-\u0669\u06f0-\u06f9]/g,c => c.charCodeAt(0)&15), n = s.replace(/\D/g,""); return /^[\s\d()+.\/-]+$/.test(s) && n.length>=7 && n.length<=15 ? (s.trim()[0]==="+"?"+":"")+n : ""; };
BOXES.none = () => `${boxClose}<h2 id="bx-h" tabindex="-1">Coming soon</h2><p>You have no order, and the Shop isn't open yet.</p>`;
BOXES.wait = () => `${boxClose}<h2 id="bx-h" tabindex="-1">Order a real card</h2><p role="status">One moment…</p>`;
BOXES.fail = () => `${boxClose}<h2 id="bx-h" tabindex="-1">Order a real card</h2><p class="msg">Ordering didn't load. Check your internet, then try again.</p><button class="btn lime" id="bx-again" data-act="cardorder">Try again</button>`;
const cartRow = (o,i) => `<li class="cartrow ${o.k==="steps"?"tall":""}">${cardSvg(o,0)}<div><b>${esc(o.name||"Runner")}</b><span>${cardTitle(o.k)}, ${o.n?DIST[o.n-1]:"no distance yet"}</span><span>Colours: ${PALETTES[palOf(o)]?.[0] || "your own mix"}</span><div class="row"><button type="button" class="linky" id="ce-${i}" data-act="cartedit" data-v="${i}" aria-label="Change card ${i+1}: colours, design or name">Change colours</button>${cart.length>1?`<button type="button" class="linky" id="cx-${i}" data-act="cartdrop" data-v="${i}" aria-label="Remove card ${i+1}">Remove</button>`:""}</div></div></li>`;
const nextDeal = n => { const extra = cardsCost(n+1)-cardsCost(n), b = bundle(n+1); return `${b && b!==bundle(n) ? `Make it "${b}": a` : "A"}nother card adds ${extra} EGP${extra<PRICE.cards[0]?` instead of ${PRICE.cards[0]}`:""}.`; };
const cardStep = (n,t) => `<h2 id="bx-h" tabindex="-1"><span><small>Step ${n} of 2</small>${t}</span></h2>`;
BOXES.form = ({err}) => { const v = k => esc(draft[k]??""), off = sending?"disabled":"", n = cart.length; return `${boxClose}${cardStep(2,"Check your order")}
  <p>These exact cards, printed. The card in the app is free, printed ones cost money.</p><p><b>We print the colours you see here.</b> Tap a card's button to change its colours, design or name.</p><ul class="cart">${cart.map(cartRow).join("")}</ul>
  ${n<MAXCARDS?`<button type="button" class="btn" id="c-add" data-act="cartadd">Add another card</button><p>For a friend, or in other colours. ${nextDeal(n)}</p>`:`<p>That's the most for one order.</p>`}
  <div role="status">${costList(n)}</div><p>Saf will message you on WhatsApp to confirm your order and the delivery cost. Then you pay by InstaPay, before printing starts. Don't pay anything yet.</p>
  <form id="o-form" novalidate><label class="f" for="o-name">Your full name</label><input type="text" id="o-name" name="name" maxlength="80" autocomplete="name" required value="${v("name")}">
  <label class="f" for="o-phone">Phone number, with WhatsApp</label><input type="tel" id="o-phone" name="phone" maxlength="24" autocomplete="tel" required value="${v("phone")}">
  <label class="f" for="o-address">Delivery address</label><textarea id="o-address" name="address" rows="3" maxlength="300" autocomplete="street-address" required>${v("address")}</textarea>
  <label class="f" for="o-note">Anything else? (optional)</label><textarea id="o-note" name="note" rows="2" maxlength="300">${v("note")}</textarea>
  <p>Your details go to Saf, only to agree and deliver this order. Other people using the app can't see them. Under 16? Ask a parent first.</p>
  <p><b>You can cancel until you've paid. Once it's paid or printed, your order is final.</b></p>
  <p class="zerr" id="o-err" role="alert">${esc(err||"")}</p><button type="submit" class="btn lime" id="o-go" ${off}>${sending?"Sending…":`Send my order for ${many(n)}`}</button></form>`; };
BOXES.edit = ({i,o,first,mix}) => { const p = palOf(o); return `${boxClose}${first ? cardStep(1,"Make your card") : `<h2 id="bx-h" tabindex="-1">${i==null?"Add a card":"Change this card"}</h2>`}
  <div id="ed-pic">${bothSides(o)}</div>
  <h3>Pick the card's colours</h3><p>Any colours you like. This only changes the card, your app stays as it is.</p><div class="picks" role="group" aria-label="Card colours">${PALETTES.map((q,v) => swatch("ep"+v,"editpal",v,p===v,q[0],q.slice(1))).join("")}</div>
  ${mixer("ed-mix","data-hue",o.style,mix||p<0)}
  <h3>Design</h3><div class="edk" role="group" aria-label="Design">${CARDS.map(([k,t]) => `<button type="button" class="${k==="steps"?"tall":""}" id="ek-${k}" data-act="editkind" data-v="${k}" aria-pressed="${k===o.k}">${cardSvg({...o,k},0)}<span>${t}</span></button>`).join("")}</div>
  <label class="f" for="ed-name">Name on the card</label><input type="text" id="ed-name" maxlength="24" autocomplete="off" value="${esc(o.name)}">
  <h3>Longest distance finished</h3><div class="cdist five" role="group" aria-label="Longest distance finished">${["None",...DIST].map((d,n) => `<button type="button" id="en${n}" data-act="editdist" data-v="${n}" aria-pressed="${n===o.n}">${d}</button>`).join("")}</div>
  <button type="button" class="btn lime" id="ed-ok" data-act="editok">${first?"Next: your details":i==null?"Add this card":"Save this card"}</button>${first?"":`<button type="button" class="btn" id="ed-no" data-act="editno">Back</button>`}`; };
const OSTEPTEXT = {new:"Saf has your order and will message you on WhatsApp to confirm it. You pay by InstaPay after that, before printing starts.",paid:"Paid. Printing is next.",printed:"Printed, and coming to you soon.",delivered:"Delivered. Enjoy!"};
BOXES.mine = ({m,ask}) => `${boxClose}<h2 id="bx-h" tabindex="-1">Your order</h2><div class="orderpics">${m.cards.map(o => o?cardSvg(o,0):"").join("")}</div><p class="msg" role="status">${OSTEPTEXT[m.status]}</p>${m.status==="new"?costList(m.cards.length):""}<ul class="ex"><li>Name<b>${esc(m.name)}</b></li><li>Phone<b>${esc(m.phone)}</b></li><li>Address<b class="lines">${esc(m.address)}</b></li>${m.note?`<li>Note<b class="lines">${esc(m.note)}</b></li>`:""}</ul>
  ${m.status==="new" ? ask ? `<p>Cancel this order? Your details are deleted too.</p><div class="two"><button class="btn pink" id="o-yes" data-act="ordercancel">Yes, cancel it</button><button class="btn" id="o-no" data-act="orderkeep">Keep it</button></div>` : `<p>Something wrong? You can cancel and order again until you've paid. After that it's final.</p><button class="btn" id="o-cancel" data-act="orderask">Cancel this order</button>` : `<p>This order is final. You can order again once Saf has closed it.</p>`}`;
async function openOrder(){
  if (!SHOP_OPEN && !hasOrder) return toast("The Shop isn't open yet.");
  if (!user) { if ($("#cardbox").open) $("#cardbox").close(); return openAcct("in","Sign in to order, so you can see how your card is coming along."); }
  const o = myCard(view==="card" ? cardK() : S.card?.k || "track"), b = {mode:"wait",o}; openBox(b); draft.name ??= S.name || ""; if (!touched || !cart.length) { cart = [o]; touched = false; }
  try { const m = await ORD.mine(); if (box===b && $("#cardbox").open) openBox(m ? {mode:"mine",m} : !SHOP_OPEN ? {mode:"none"} : touched ? {mode:"form"} : {mode:"edit",i:0,first:true,o:{...cart[0]}}); } catch(e) { if (box===b && $("#cardbox").open) openBox({mode:"fail",o}); }
}
async function sendOrder(){
  if (!SHOP_OPEN || sending || box.mode!=="form") return; const b = box, no = (t,id) => { b.err = t; drawBox(); $(id||"#o-go").focus(); }, f = {name:plain(draft.name,80),phone:phoneOf(draft.phone),address:plain(draft.address,300,true),note:plain(draft.note,300,true)};
  if (!f.name) return no("Add your name.","#o-name"); if (!f.phone) return no("Add a phone number Saf can reach on WhatsApp.","#o-phone"); if (f.address.length<8) return no("Add the full delivery address.","#o-address");
  sending = true; b.err = ""; drawBox(); let m = null, okay = false;
  try { await ORD.place({cards:cart.map(orderCode).join("."),...f}); okay = true; } catch(e) {}
  try { m = await ORD.mine(); } catch(e) {}                 // also catches an order that did arrive although the answer got lost
  sending = false; if (okay || m) { draft = {}; cart = []; touched = false; }
  if (box!==b || !$("#cardbox").open) { if (okay) toast("Your order is with Saf."); return; }
  if (m) { openBox({mode:"mine",m}); if (okay) { confetti(90); toast("Your order is with Saf."); } } else if (okay) { $("#cardbox").close(); toast("Your order is with Saf."); } else no("Your order wasn't sent. Check your internet, then try again.");
}
async function cancelOrder(){ try { await ORD.removeMine(); } catch(e) { toast("That didn't work. Please try again."); return openOrder(); } $("#cardbox").close(); toast("Your order is cancelled."); if (hasOrder) { hasOrder = false; if (view==="shop") render(); } }
$("#cardbox").addEventListener("submit",e => { e.preventDefault(); sendOrder(); });
$("#cardbox").addEventListener("input",e => { if (e.target.closest("#o-form")) draft[e.target.name] = e.target.value; if (e.target.id==="ed-name") { box.o.name = plain(e.target.value,24); $("#ed-pic").innerHTML = bothSides(box.o); }
  if (e.target.dataset.hue) { box.mix = true; box.o.style = {...box.o.style,[e.target.dataset.hue]:e.target.value}; $("#ed-pic").innerHTML = bothSides(box.o); } });      // only the picture: redrawing everything would close the colour picker
$("#cardbox").addEventListener("change",e => { if (e.target.dataset.hue) drawBox(); });

/* ---- the shop. One item for now: the runner's cards ---- */
let hasOrder = false, orderAsked = null;       // while the shop is closed, someone who ordered before can still see or cancel that order
async function findOrder(){ if (!user || !canOrder() || orderAsked===user.uid) return; const id = orderAsked = user.uid; try { const m = await ORD.mine(); if (user?.uid===id && !!m!==hasOrder) { hasOrder = !!m; if (view==="shop") render(); } } catch(e) { orderAsked = null; } }
V.shop = () => { if (!SHOP_OPEN && !user) hasOrder = false; if (!SHOP_OPEN) findOrder(); const k = S.card?.k || "track", second = CARDS.find(c => c[0]!==k && c[0]!=="steps")[0], other = {...myCard(second),style:paint(PALETTES[palOf(myCard(k))===3?1:3])}, price = PRICE.cards.map((c,i) => `<li>${bundle(i+1)?`${bundle(i+1)}, `:""}${many(i+1)}<b>${c} EGP</b></li>`).join("");
  if (!SHOP_OPEN) return `${BACKME}<div class="head"><h1>Shop</h1><p class="lede">Things you've earned, made real.</p></div>
  <div class="shop soon"><section class="card set-card" aria-labelledby="sh-h"><div class="shoppic">${cardSvg(other,0)}${cardSvg(myCard(k),0)}</div><div class="soontext"><p class="soonbadge">Coming soon</p><h2 id="sh-h">Your runner's card, printed</h2><p>A real card with your name and the distances you've finished. You can't order one yet, but your free card is ready: pick a design and any colours you like.</p>
    <a class="btn lime" id="sh-card" href="#card">${S.card?.k?"See my free card":"Make my free card"}</a>${hasOrder?`<button class="btn" id="sh-mine" data-act="cardorder">See the order I placed</button>`:""}</div></section></div>`;
  return `${BACKME}<div class="head"><h1>Shop</h1><p class="lede">Things you've earned, made real.</p></div>
  <div class="shop"><section class="card set-card" aria-labelledby="sh-h"><div class="shoppic">${cardSvg(other,0)}${cardSvg(myCard(k),0)}</div><h2 id="sh-h">Your runner's card, printed</h2><p>The same card you have here, front and back, the size of a bank card. Your name and the distances you've finished.</p><p><b>Any colours you like.</b> You pick the colours of each card when you order, and see it change as you tap. Your app stays as it is.</p>
    <ul class="ex">${price}<li>Each card after that<b>${PRICE.more} EGP</b></li><li>Delivery, one for the whole order<b>about ${PRICE.delivery} EGP</b></li></ul>
    <button class="btn lime" id="sh-go" data-act="cardorder">Order cards</button><a class="btn" id="sh-card" href="#card">Pick my design first</a></section>
  <section class="card set-card" aria-labelledby="sh-how"><h2 id="sh-how">How it works</h2><ol class="how"><li>Pick the colours, design and name for each card. One order can hold several.</li><li>Saf messages you on WhatsApp to confirm, and you pay by InstaPay.</li><li>Your cards are printed and delivered to you.</li></ol><p>Already ordered? Tap "Order cards" to see how it's going.</p></section></div>`; };

/* ---- for the owner ---- */
const PAYKEY = KEY+"-instapay";                // the owner's InstaPay address: typed on the orders page, kept on that device only, never in this public file
const payTo = () => { try { return localStorage.getItem(PAYKEY) || ""; } catch(e) { return ""; } };
function waNumber(t){                          // WhatsApp wants the country code and no zeros in front. Numbers without one are read as Egyptian mobiles
  const n = t.replace(/\D/g,"").replace(/^00/,""), eg = n.match(/^(?:20)?0?(1\d{9})$/); return eg ? "20"+eg[1] : t[0]==="+" || /^00/.test(t) ? n : "";
}
const ARCARD = {track:"المضمار",number:"الرقم الكبير",steps:"آثار الأقدام",all:"كله مع بعض"};
function waText(x,ar){                         // written so it fits anyone, man or woman
  const n = x.cards.length, all = cardsCost(n), to = payTo() || "__________", first = x.name.split(/\s+/)[0], L = x.cards.filter(Boolean);
  const rtl = s => s.replace(/^(?=.)/gm,"\u200f");
  return ar ? rtl(`أهلاً ${first}! أنا Saf من Race Day.\nوصلني طلب الكروت:\n${L.map(o => `• ${o.name||"Runner"}، ${ARCARD[o.k]}${o.n?`، ${DIST[o.n-1]}`:""}`).join("\n")}\n\nالكروت: ${all} جنيه\nالتوصيل: ${PRICE.delivery} جنيه\nالإجمالي: ${all+PRICE.delivery} جنيه\n\nالعنوان:`)+`\n${x.address}`+rtl(`\n\nالدفع عن طريق إنستاباي على: ${to}\nالطباعة بتبدأ بعد الدفع. لو كل حاجة مظبوطة، ممكن تأكيد هنا؟`)
    : `Hi ${first}! It's Saf from Race Day.\nI got your card order:\n${L.map(o => `• ${o.name||"Runner"}, ${cardTitle(o.k).toLowerCase()}${o.n?`, ${DIST[o.n-1]}`:""}`).join("\n")}\n\nCards: ${all} EGP\nDelivery: ${PRICE.delivery} EGP\nTotal: ${all+PRICE.delivery} EGP\n\nAddress: ${x.address}\n\nPayment is by InstaPay to: ${to}\nI start printing after that. If everything looks right, can you confirm here?`;
}
const waLink = (x,ar) => `https://wa.me/${waNumber(x.phone)}?text=${encodeURIComponent(waText(x,ar))}`;
const waButtons = (x,id) => waNumber(x.phone) ? `<div class="two"><a class="btn lime" id="ow-${id}" data-wa="en" data-v="${id}" href="${esc(waLink(x,false))}" target="_blank" rel="noopener">Message on WhatsApp</a><a class="btn lime" id="oa-${id}" data-wa="ar" data-v="${id}" href="${esc(waLink(x,true))}" target="_blank" rel="noopener">WhatsApp in Arabic</a></div>` : `<p class="msg">This number has no country code, so WhatsApp can't open it. Call them, or add the code yourself.</p>`;
document.addEventListener("input",e => { if (e.target.id!=="ol-pay") return; try { localStorage.setItem(PAYKEY,plain(e.target.value,80)); } catch(_) {} for (const a of document.querySelectorAll("[data-wa]")) a.href = waLink(orderOf(a),a.dataset.wa==="ar"); });
let OL = {}, delAsk = null; const shut = new Set();                    // the orders on screen. Forgotten when leaving the page
const ownerCard = (o,i,id) => `<div class="ocard">${o?`${bothSides(o)}<p>${cardFacts(o)}</p><button class="btn lime" id="op-${id}-${i}" data-act="orderpdf" data-v="${id}" data-i="${i}">Save the print shop file</button><button class="linky" id="oi-${id}-${i}" data-act="orderprint" data-v="${id}" data-i="${i}">Print it myself</button>`:`<p class="msg">This card can't be read, so don't print it. Ask them to order it again.</p>`}</div>`;
const orderCard = x => { const id = esc(x.id), i = x.at ? new Date(x.at).toLocaleDateString([],{day:"numeric",month:"long",year:"numeric"}) : "", n = x.cards.length; return `<section class="card set-card order" aria-labelledby="oh-${id}"><h2 id="oh-${id}">${esc(x.name)||"No name"}</h2><p>${many(n)}${i?`, ordered ${i}`:""}</p>
  <div class="cdist" role="group" aria-label="Status">${OSTEPS.map(([k,t]) => `<button type="button" id="os-${k}-${id}" data-act="orderstep" data-v="${id}" data-k="${k}" aria-pressed="${k===x.status}">${t}</button>`).join("")}</div>
  <ul class="ex"><li>Phone<b dir="ltr">${esc(x.phone)}</b></li><li>Address<b class="lines">${esc(x.address)}</b></li>${x.note?`<li>Note<b class="lines">${esc(x.note)}</b></li>`:""}<li>${many(n)}, at today's prices<b>${cardsCost(n)} EGP</b></li><li>Delivery<b>about ${PRICE.delivery} EGP</b></li></ul>${waButtons(x,id)}<button class="btn" id="oc-${id}" data-act="ordercopy" data-v="${id}">Copy phone and address</button>
  <details class="ocards" ${shut.has(x.id)||x.status==="delivered"?"":"open"} data-id="${id}"><summary>${n===1?"The card":`The ${n} cards`}</summary>${x.cards.map((o,i) => ownerCard(o,i,id)).join("")}</details>
  ${delAsk===x.id ? `<p>Delete this order and their details forever?</p><div class="two"><button class="btn pink" id="oy-${id}" data-act="orderdelete" data-v="${id}">Yes, delete it</button><button class="btn" id="on-${id}" data-act="ordernodelete" data-v="${id}">Keep it</button></div>` : `<button type="button" class="linky" id="od-${id}" data-act="orderdelask" data-v="${id}">Delete this order</button>`}</section>`; };
document.addEventListener("toggle",e => { const i = e.target.classList?.contains("ocards") && e.target.dataset.id; if (i) e.target.open ? shut.delete(i) : shut.add(i); },true);
V.orders = () => {
  const head = t => `<div class="head"><h1>Card orders</h1><p class="lede">${t}</p></div>`;
  if (!isOwner()) { OL = {}; return head(!canOrder() || authKnown ? "This page is only for the person who prints the cards." : "Connecting to your account…"); }
  if (!OL.list && !OL.busy && !OL.err) loadOrders();
  if (OL.err) return head("Your orders didn't load. Check your internet, then try again.")+`<button class="btn lime" id="ol-again" data-act="ordersload">Try again</button>`;
  if (!OL.list) return head("Loading your orders…");
  const open = OL.list.filter(x => x.status!=="delivered"), done = OL.list.filter(x => x.status==="delivered"), grid = l => `<div class="orders">${l.map(orderCard).join("")}</div>`;
  return head(open.length ? `${open.length===1?"One order":open.length+" orders"} to take care of. Only your account can open them.` : "No orders waiting. New orders show up here.")+`<div class="stack"><button class="btn" id="ol-again" data-act="ordersload">Check for new orders</button><section class="card set-card"><label class="f" for="ol-pay">Your InstaPay address</label><input type="text" id="ol-pay" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(payTo())}"><p>It goes into your WhatsApp messages and is only saved on this device. Nothing is sent until you press send in WhatsApp, so check the delivery cost there first.</p></section>${grid(open)}${done.length?`<h2>Delivered</h2><p>Delete these once the cards have arrived, so you don't keep people's addresses longer than you need. After that they can order again too.</p>${grid(done)}`:""}</div>`;
};
async function loadOrders(){ const l = OL = {busy:true}; try { l.list = (await ORD.all()).sort((a,b) => a.at-b.at); } catch(e) { l.err = true; } l.busy = false; if (OL===l && view==="orders") render(); }
const orderOf = b => OL.list?.find(x => x.id===b.dataset.v), oneCard = b => orderOf(b).cards[+b.dataset.i];
function printOrder(o){ $("#cardprint").innerHTML = `<div class="${o.k==="steps"?"tall":""}">${cardSvg(o,0)}${cardSvg(o,1)}</div><p>Print at 100%. Each side is ${o.k==="steps"?"54 × 85.6":"85.6 × 54"} mm.</p>`; document.body.classList.add("cp"); window.print(); }
addEventListener("afterprint",() => document.body.classList.remove("cp"));
Object.assign(CARDACT,{
  cardorder:() => openOrder(), orderask:() => { box.ask = true; drawBox(); $("#o-no").focus(); }, orderkeep:() => { box.ask = false; drawBox(); $("#o-cancel").focus(); }, ordercancel:() => cancelOrder(),
  cartadd:() => openBox({mode:"edit",i:null,o:{...cart.at(-1),name:""}}), cartedit:b => openBox({mode:"edit",i:+b.dataset.v,o:{...cart[b.dataset.v]}}), cartdrop:b => { cart.splice(+b.dataset.v,1); touched = true; drawBox(); $("#c-add").focus(); },
  editkind:b => { box.o.k = b.dataset.v; drawBox(); }, editdist:b => { box.o.n = +b.dataset.v; drawBox(); }, editpal:b => { box.o.style = paint(PALETTES[b.dataset.v]); box.mix = $("#ed-mix").open; drawBox(); },
  editok:() => { const {i,o} = box; if (i==null) cart.push(o); else cart[i] = o; touched = true; openBox({mode:"form"}); }, editno:() => openBox({mode:"form"}),
  ordersload:() => { OL = {}; render(); },
  orderstep:async b => { const x = orderOf(b), k = b.dataset.k, was = x.status; if (was===k) return; x.status = k; render(); try { await ORD.step(x.id,k); toast(`${x.name}: ${stepName(k).toLowerCase()}.`); } catch(e) { x.status = was; if (view==="orders") render(); toast("That wasn't saved. Please try again."); } },
  orderprint:b => printOrder(oneCard(b)),
  orderpdf:async b => { const o = oneCard(b); try { await giveFile(new File([await cardPdf(o)],`race-day-card-${(o.name||"runner").toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"")||"runner"}-${+b.dataset.i+1}.pdf`,{type:"application/pdf"})); } catch(e) { toast("The file didn't work. Please try again."); } },
  ordercopy:async b => { const x = orderOf(b); try { await navigator.clipboard.writeText([x.name,x.phone,x.address].join("\n")); toast("Copied."); } catch(e) { toast("Copying didn't work here. Press and hold the text instead."); } },
  orderdelask:b => { delAsk = b.dataset.v; render(); document.getElementById("on-"+delAsk)?.focus(); }, ordernodelete:() => { const i = delAsk; delAsk = null; render(); document.getElementById("od-"+i)?.focus(); },
  orderdelete:async b => { const x = orderOf(b); try { await ORD.remove(x.id); OL.list = OL.list.filter(q => q!==x); toast("Order deleted."); } catch(e) { toast("That wasn't deleted. Please try again."); } delAsk = null; render(); $("#ol-again")?.focus({preventScroll:true}); }
});
