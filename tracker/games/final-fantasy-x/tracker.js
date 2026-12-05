/* Final Fantasy X tracker (the FFX-AP world, game "Final Fantasy X").
   Spira as a pilgrimage map: each area is a sphere that glows when it has checks you can do right now, turns gold once
   everything there is done, and stays sealed until its "Region:" item arrives. Hover or tap a sphere for its visits,
   the bosses between them and what's ready. "Party" has the guardians and aeons, overdrives, the celestial weapons,
   Jecht's spheres and the Al Bhed primers.
   What's in logic comes from Archipelago itself: the relay rebuilds the player's world from slot data (relay/ap_logic.py).
   data/ffx.json lists each check's area and visit, taken from the world's region data (MIT licence).
   Icons are drawn for this tracker. */
(() => {
  const esc = APTracker.esc, PF = "ffx";
  const NOW = () => (Date.now() / 1000 % 86400).toFixed(2);
  let DATA = { levels:{}, visits:{}, loc:{}, celestial:[] };

  /* ---------- icons (original, 24×24) ---------- */
  const P = {
    sphere:"M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zm-3.5 4a4 3 -30 1 0 3 2.2 4 3 -30 0 0-3-2.2z",
    seal:"M12 2.5l2.2 4.6 5 .7-3.6 3.5.9 5L12 13.9l-4.5 2.4.9-5L4.8 7.8l5-.7z",
    lock:"M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11.5h-13V10zm2.5 0h5V7.5a2.5 2.5 0 0 0-5 0z",
    sword:"M12 1.5l1.6 2.2V14h3.6v2.3h-3.6v5.7h-3.2v-5.7H6.8V14h3.6V3.7z",
    fiend:"M12 3c4.4 0 8 3.1 8 7.6 0 2.6-1.3 4.6-3.2 5.9L18 21l-3.4-1.8L12 21l-2.6-1.8L6 21l1.2-4.5C5.3 15.2 4 13.2 4 10.6 4 6.1 7.6 3 12 3zM8.8 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6.4 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
    ball:"M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM4.6 9.5a12 12 0 0 1 14.8 0 12 12 0 0 0-14.8 0zm0 5a12 12 0 0 0 14.8 0 12 12 0 0 1-14.8 0zM11 3v18h2V3z",
    book:"M4 4.5h7a2 2 0 0 1 1 .3 2 2 0 0 1 1-.3h7v15h-7a2 2 0 0 0-1 .3 2 2 0 0 0-1-.3H4zm2 2v11h5V6.5zm7 0v11h5v-11z",
    star:"M12 2l2.6 6.4L21.5 9l-5.2 4.6 1.6 6.9L12 17l-5.9 3.5 1.6-6.9L2.5 9l6.9-.6z",
    key:"M7.5 6a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2.7a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM11.5 9.5h10V13h-2v3h-3v-3h-5z",
    ship:"M3 14h18l-3 6H6zM11 3h2v10h-2zM13 4l6 6h-6z",
    flower:"M12 8a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM12 2a3 3 0 0 1 3 3c0 1.2-.7 2.3-1.7 2.8A3.5 3.5 0 0 0 12 7.5c-.5 0-.9.1-1.3.3A3 3 0 0 1 12 2zm6.7 4.9a3 3 0 0 1 .4 4.2c-.8.9-2 1.2-3.1 1l.1-.6c0-1-.4-1.9-1.1-2.6a3 3 0 0 1 3.7-2zM5.3 6.9a3 3 0 0 1 3.7 2A3.5 3.5 0 0 0 7.9 11.5l.1.6c-1.1.2-2.3-.1-3.1-1a3 3 0 0 1 .4-4.2zM10 14.5h4l-1 7h-2z"
  };
  const icon = (k, size, cls) => `<svg class="${PF}-i${cls ? " " + cls : ""}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${P[k] || P.sphere}" fill-rule="evenodd"/></svg>`;
  // a sphere: glass orb with a light inside, the light rising in pyreflies when there's something to do
  const orb = cls => `<svg class="${PF}-orb ${cls}" viewBox="0 0 48 48" aria-hidden="true"><circle class="halo" cx="24" cy="24" r="22"/><circle class="glass" cx="24" cy="24" r="15"/>
    <circle class="core" cx="24" cy="24" r="7"/><path class="shine" d="M15 18a10 10 0 0 1 8-7"/><circle class="ring" cx="24" cy="24" r="19"/></svg>`;

  /* ---------- Spira ---------- */
  // x, y on a 1000×620 map; the route follows the pilgrimage
  const AREAS = [
    { k:"Baaj Temple", x:60, y:330 }, { k:"Besaid", x:150, y:548 }, { k:"Kilika", x:290, y:478 }, { k:"Luca", x:392, y:400 },
    { k:"Mi'ihen Highroad", x:480, y:448 }, { k:"Mushroom Rock Road", x:594, y:428 }, { k:"Djose", x:706, y:392 }, { k:"Moonflow", x:640, y:300 },
    { k:"Guadosalam", x:520, y:280 }, { k:"Thunder Plains", x:596, y:196 }, { k:"Macalania", x:704, y:128 }, { k:"Bikanel", x:240, y:206 },
    { k:"Airship", x:392, y:86, sky:true }, { k:"Bevelle", x:500, y:120 }, { k:"Calm Lands", x:826, y:184 }, { k:"Monster Arena", x:772, y:270 },
    { k:"Cavern of the Stolen Fayth", x:892, y:262 }, { k:"Omega Ruins", x:900, y:378 }, { k:"Mt. Gagazet", x:860, y:92 }, { k:"Zanarkand Ruins", x:944, y:34 },
    { k:"Sin", x:180, y:70, sky:true }, { k:"Across Spira", x:84, y:200, other:true }
  ];
  const ROUTE = [["Baaj Temple", "Besaid", 1], ["Besaid", "Kilika"], ["Kilika", "Luca"], ["Luca", "Mi'ihen Highroad"], ["Mi'ihen Highroad", "Mushroom Rock Road"],
    ["Mushroom Rock Road", "Djose"], ["Djose", "Moonflow"], ["Moonflow", "Guadosalam"], ["Guadosalam", "Thunder Plains"], ["Thunder Plains", "Macalania"],
    ["Macalania", "Bikanel", 1], ["Bikanel", "Airship", 1], ["Airship", "Bevelle", 1], ["Bevelle", "Calm Lands"], ["Calm Lands", "Mt. Gagazet"],
    ["Mt. Gagazet", "Zanarkand Ruins"], ["Zanarkand Ruins", "Sin", 1], ["Calm Lands", "Monster Arena"], ["Calm Lands", "Cavern of the Stolen Fayth"], ["Calm Lands", "Omega Ruins", 1]];
  const AREA = new Map(AREAS.map(a => [a.k, a]));
  const regionItem = k => k === "Across Spira" ? null : `Region: ${k}`;
  const areaOf = n => { const a = (DATA.loc[n] || [])[0]; return AREA.has(a) ? a : a === "Party" ? "Party" : "Across Spira"; };
  const visitOf = n => (DATA.loc[n] || [])[1] || "";
  const short = n => n.replace(/^[A-Z]{3,5}(?: & [A-Z]{3,5})?:\s*/, "");

  /* ---------- state ---------- */
  const cache = new Map();
  function model(t){
    const key = t.slot + "|" + t.checked.length + "|" + t.items.length + "|" + (t.inLogic ? t.inLogic.size : -1);
    if(cache.has(key)) return cache.get(key);
    const logic = t.inLogic, A = new Map([...AREAS.map(a => [a.k, { a, total:0, done:0, ready:[], left:0, visits:new Map() }]), ["Party", { a:{ k:"Party" }, total:0, done:0, ready:[], left:0, visits:new Map() }]]);
    for(const l of t.locations){
      const s = A.get(areaOf(l.name)), v = visitOf(l.name);
      if(!s.visits.has(v)) s.visits.set(v, { total:0, done:0, ready:0 });
      const vs = s.visits.get(v);
      s.total++; vs.total++;
      if(l.done){ s.done++; vs.done++; continue; }
      s.left++;
      if(logic && logic.has(l.id)){ s.ready.push(l); vs.ready++; }
    }
    const m = { A, logic:!!logic, ready:[...A.values()].reduce((n, s) => n + s.ready.length, 0), done:t.locations.filter(l => l.done).length, total:t.locations.length };
    cache.set(key, m); if(cache.size > 20) cache.delete(cache.keys().next().value);
    return m;
  }
  const opened = (t, k) => { const it = regionItem(k); return !it || t.has(it) || !t.itemNames.includes(it); };
  const stateOf = (t, m, s) => !s.total ? "none" : s.done === s.total ? "done" : !opened(t, s.a.k) ? "sealed" : s.ready.length ? "go" : m.logic ? "shut" : "plain";

  const PARTY = ["Tidus", "Yuna", "Auron", "Kimahri", "Wakka", "Lulu", "Rikku", "Seymour"];
  const AEONS = ["Valefor", "Ifrit", "Ixion", "Shiva", "Bahamut", "Anima", "Yojimbo", "Magus Sisters"];
  const GOALS = { 0:"Defeat Yu Yevon", 1:"Defeat Nemesis" };
  function goalReq(t){
    const sd = t.slotData || {}, r = Number(sd.goal_requirement || 0);
    const members = PARTY.filter(n => t.has(`Party Member: ${n}`) || n === "Tidus").length, aeons = AEONS.filter(n => t.has(`Party Member: ${n}`)).length;
    const need = Number(sd.required_party_members || 0);
    if(r === 1) return [`${Math.min(members, need)}/${need} party members`, members >= need];
    if(r === 3) return [`${Math.min(members + aeons, need)}/${need} party members & aeons`, members + aeons >= need];
    if(r === 2) return ["visit every temple on the pilgrimage", null];
    if(r === 4) return ["defeat Nemesis first", null];
    return null;
  }

  /* ---------- banner ---------- */
  function banner(t, m){
    const sd = t.slotData || {}, req = goalReq(t), primers = Number(sd.required_primers || 0);
    const flies = Array.from({ length:16 }, (_, i) => `<i style="left:${(i * 29 + 7) % 100}%;--d:${(i * 1.13) % 9}s;--x:${(i % 5 - 2) * 12}px"></i>`).join("");
    const regs = AREAS.filter(a => regionItem(a.k) && t.itemNames.includes(regionItem(a.k)) && m.A.get(a.k).total);
    return `<header class="${PF}-banner${t.goal ? " won" : t.logicGoal ? " goal" : ""}">
      <div class="${PF}-flies" aria-hidden="true">${flies}</div>
      ${orb(t.goal ? "done big" : "go big")}
      <div class="${PF}-title"><small>Archipelago · Final Fantasy X</small><h2>${t.goal ? "The Calm has come" : "Spira"}</h2>
        <p>${t.goal ? "Goal complete. Sin is no more." : `Goal: <b>${esc(GOALS[sd.goal] || "Defeat Yu Yevon")}</b>${req ? ` · ${esc(req[0])}` : ""}${primers ? ` · ${Math.min(t.count("Progressive Al Bhed Primer"), primers)}/${primers} primers` : ""}.`}
        ${!t.goal && t.logicGoal ? ` <b class="${PF}-hot">Everything you need is in reach.</b>` : ""}</p>
        ${m.logic ? "" : `<p class="${PF}-note">${t.logicNote ? esc(t.logicNote) : `"Ready now" needs exact logic on the server: run <code>tracker update</code> in the console.`}</p>`}</div>
      <div class="${PF}-nums">
        ${m.logic ? `<div class="go"><b>${m.ready}</b><span>ready now</span></div>` : ""}
        <div><b>${m.done}<em>/${m.total}</em></b><span>checks</span></div>
        <div><b>${regs.filter(a => t.has(regionItem(a.k))).length}<em>/${regs.length}</em></b><span>regions</span></div></div></header>`;
  }

  /* ---------- the map ---------- */
  let openA = null;
  function toggle(e){
    if(e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    const hot = e.target.closest && e.target.closest(`.${PF}-site`);
    if(hot && e.target.closest(`.${PF}-pop`) && e.type === "click") return;
    if(e.type === "keydown"){ if(!hot) return; e.preventDefault(); }
    const k = hot ? hot.dataset.k : null;
    openA = k && openA !== k ? k : null;
    for(const h of document.querySelectorAll(`.${PF}-site`)){ const on = h.dataset.k === openA; h.classList.toggle("open", on); h.setAttribute("aria-expanded", on); }
  }
  document.addEventListener("click", toggle);
  document.addEventListener("keydown", toggle);

  function pop(t, m, s){
    const a = s.a, st = stateOf(t, m, s), it = regionItem(a.k), x = a.x / 10;
    const visits = (DATA.visits[a.k] || []).filter(([v]) => s.visits.has(v)).map(([v, bosses]) => {
      const vs = s.visits.get(v), cls = vs.done === vs.total ? "done" : vs.ready ? "go" : "";
      return `<li class="${cls}">${bosses.length ? `<span class="${PF}-boss">${icon("fiend", 12)}${esc(bosses.join(", "))}</span>` : ""}<b>${esc(v.replace(/^.*?(\d)(st|nd|rd) visit:?\s*/, "$1$2 visit · ").replace(/ · $/, ""))}</b><span>${vs.ready ? `<em>${vs.ready} ready</em> · ` : ""}${vs.done}/${vs.total}</span></li>`;
    }).join("");
    const other = [...s.visits].filter(([v]) => !(DATA.visits[a.k] || []).some(([n]) => n === v));
    const extra = other.length ? `<li><b>${a.k === "Monster Arena" ? "Fiend captures & arena" : "Elsewhere"}</b><span>${other.reduce((n, [, v]) => n + v.done, 0)}/${other.reduce((n, [, v]) => n + v.total, 0)}</span></li>` : "";
    const list = s.ready.slice(0, 8).map(l => `<li>${esc(short(l.name))}</li>`).join("") + (s.ready.length > 8 ? `<li class="more">+${s.ready.length - 8} more</li>` : "");
    return `<div class="${PF}-pop${x > 64 ? " l" : x < 22 ? " r" : ""}${a.y > 330 ? " u" : ""}"><header><b>${esc(a.k)}</b><span>${s.ready.length ? `<em>${s.ready.length} ready</em> · ` : ""}${s.done}/${s.total} done${DATA.levels[a.k] ? ` · battle level ${DATA.levels[a.k]}` : ""}</span></header>
      ${st === "sealed" ? `<p class="${PF}-seal">${icon("lock", 14)} Sealed until <b${t.hint([it], it)}>${esc(it)}</b> arrives</p>` : ""}
      ${visits || extra ? `<ol class="${PF}-visits">${visits}${extra}</ol>` : ""}
      ${s.ready.length ? `<ul class="${PF}-plist">${list}</ul>` : ""}
      ${st === "shut" ? `<p class="${PF}-quiet">Nothing reachable yet. Bosses here need a big enough party (and the right members) for this world's logic.</p>` : ""}
      ${st === "done" ? `<p class="${PF}-quiet">Every check here is done.</p>` : ""}</div>`;
  }
  function renderMap(t){
    const m = model(t), shown = AREAS.filter(a => m.A.get(a.k).total), has = new Set(shown.map(a => a.k));
    const lines = ROUTE.filter(([p, q]) => has.has(p) && has.has(q)).map(([p, q, far]) => {
      const A = AREA.get(p), B = AREA.get(q), lit = x => { const s = m.A.get(x); return s.done || s.ready.length; };
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 - (far ? 40 : 12);
      return `<path class="${far ? "far" : ""}${lit(p) && lit(q) ? " lit" : ""}" d="M${A.x} ${A.y} Q${mx} ${my} ${B.x} ${B.y}"/>`;
    }).join("");
    const sites = shown.map(a => {
      const s = m.A.get(a.k), st = stateOf(t, m, s), on = openA === a.k;
      const sub = st === "done" ? "complete" : st === "sealed" ? "sealed" : s.ready.length ? `${s.ready.length} ready` : st === "shut" ? (s.done ? "nothing ready" : "out of reach") : `${s.done}/${s.total}`;
      return `<div class="${PF}-site ${st}${a.sky ? " sky" : ""}${a.other ? " other" : ""}${on ? " open" : ""}" data-k="${esc(a.k)}" style="left:${a.x / 10}%;top:${a.y / 6.2}%" tabindex="0" role="button" aria-expanded="${on}" aria-label="${esc(a.k)}: ${s.done} of ${s.total} done${s.ready.length ? `, ${s.ready.length} ready now` : ""}${st === "sealed" ? ", sealed" : ""}">
        <span class="${PF}-node">${orb(st)}${st === "sealed" ? `<i class="${PF}-lk">${icon("lock", 13)}</i>` : ""}${s.ready.length ? `<em class="${PF}-cnt">${s.ready.length}</em>` : ""}</span>
        <strong>${esc(a.k)}</strong><small>${sub}</small>${pop(t, m, s)}</div>`;
    }).join("");
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      <section class="${PF}-mapwrap"><div class="${PF}-map"><div class="${PF}-waves" aria-hidden="true"></div>
        <svg class="${PF}-land" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
          <path d="M330 360 C 380 330, 470 380, 560 360 S 700 330, 740 300 S 700 220, 660 120 S 760 60, 880 50 S 990 120, 960 240 S 980 420, 900 440 S 720 470, 600 470 S 420 470, 350 430 Z"/>
          <path d="M210 150 C 260 130, 310 170, 300 220 S 240 270, 190 250 S 150 170, 210 150 Z"/>
          <path d="M250 450 C 280 440, 320 460, 320 490 S 280 520, 250 505 Z"/>
          <path d="M110 520 C 140 505, 190 520, 190 552 S 150 590, 115 580 S 85 540, 110 520 Z"/>
          <path d="M440 90 C 480 70, 560 90, 560 140 S 500 180, 460 160 S 410 110, 440 90 Z"/></svg>
        <svg class="${PF}-route" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${sites}</div></section>
      <p class="${PF}-legend"><span class="go">glowing: checks ready now</span><span class="done">gold: complete</span><span class="sealed">sealed: needs its Region item</span><span class="shut">dim: nothing ready yet</span><span>hover or tap a sphere</span></p>
      ${readyList(t, m)}</div>`;
  }
  function readyList(t, m){
    if(!m.logic) return "";
    const areas = [...m.A.values()].filter(s => s.ready.length);
    if(!areas.length) return `<section class="${PF}-ready"><h3>Ready now</h3><p class="${PF}-quiet">Nothing reachable right now. Wait for more items, or ask for a hint.</p></section>`;
    return `<section class="${PF}-ready"><h3>Ready now <small>${m.ready} check${m.ready === 1 ? "" : "s"} you can do</small></h3><div class="${PF}-cols">
      ${areas.map(s => `<details class="${PF}-area"${s.ready.length <= 10 ? " open" : ""}><summary>${orb("go")}<b>${esc(s.a.k)}</b><em>${s.ready.length}</em></summary>
        <ul>${s.ready.map(l => `<li>${esc(short(l.name))}</li>`).join("")}</ul></details>`).join("")}</div></section>`;
  }

  /* ---------- party ---------- */
  const HUE = { Tidus:"#5bb7ff", Yuna:"#e9e1ff", Auron:"#e0503c", Kimahri:"#6f8cff", Wakka:"#ffb347", Lulu:"#b06bd6", Rikku:"#ffd84a", Seymour:"#7ad3c4",
    Valefor:"#f29fb0", Ifrit:"#ff7a3c", Ixion:"#ffe36b", Shiva:"#8fe3ff", Bahamut:"#a88cff", Anima:"#8b5a7a", Yojimbo:"#c9c9c9", "Magus Sisters":"#ff9ae0" };
  const OVERDRIVES = [["Tidus · Swordplay", "Swordplay"], ["Auron · Bushido", "Bushido"], ["Kimahri · Ronso Rages", "Ronso Rage"]];
  const KEYS = [["Withered Bouquet", "flower"], ["Flint", "star"], ["Rusty Sword", "sword"], ["Summoner's Soul", "sphere"], ["Aeon's Soul", "sphere"], ["Blossom Crown", "flower"], ["Flower Scepter", "flower"]];
  function renderParty(t){
    const m = model(t);
    const medal = n => { const on = n === "Tidus" || t.has(`Party Member: ${n}`), it = `Party Member: ${n}`;
      return `<div class="${PF}-mem${on ? " on" : ""}" style="--h:${HUE[n]}"${on ? "" : t.hint([it], n)}><span class="${PF}-face">${esc(n === "Magus Sisters" ? "MS" : n.slice(0, 2))}</span><b>${esc(n)}</b><small>${on ? "joined" : "not yet"}</small></div>`; };
    const party = PARTY.filter(n => n === "Tidus" || t.itemNames.includes(`Party Member: ${n}`)).map(medal).join("");
    const aeons = AEONS.filter(n => t.itemNames.includes(`Party Member: ${n}`)).map(medal).join("");
    const ods = OVERDRIVES.map(([title, pre]) => { const list = t.itemNames.filter(n => n.startsWith(pre + ":"));
      return list.length ? `<div class="${PF}-od"><h4>${esc(title)}</h4><div>${list.map(n => `<span class="${t.has(n) ? "on" : ""}"${t.has(n) ? "" : t.hint([n], n)}>${esc(n.split(": ")[1])}</span>`).join("")}</div></div>` : ""; }).join("");
    const cel = DATA.celestial.filter(n => t.itemNames.includes(n)).map(n => { const c = t.count(n), max = /Brotherhood/.test(n) ? 2 : 3, nm = n.replace("Progressive ", "");
      const parts = max === 2 ? ["Weapon", "Upgrade"] : ["Weapon", "Crest", "Sigil"];
      return `<div class="${PF}-cel${c >= max ? " full" : c ? " on" : ""}"${c < max ? t.hint([n], nm) : ""}>${icon("sword", 26)}<b>${esc(nm)}</b><span>${parts.map((p, i) => `<i class="${i < c ? "on" : ""}" title="${p}"></i>`).join("")}</span></div>`; }).join("");
    const jecht = t.count("Progressive Jecht's Sphere"), primers = t.count("Progressive Al Bhed Primer"), mirror = t.count("Progressive Mirror");
    const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const keys = KEYS.filter(([n]) => t.itemNames.includes(n)).map(([n, ic]) => `<span class="${PF}-key${t.has(n) ? " on" : ""}"${t.has(n) ? "" : t.hint([n], n)}>${icon(ic, 18)}${esc(n)}</span>`).join("");
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      <section><h3>Guardians</h3><div class="${PF}-party">${party}</div></section>
      ${aeons ? `<section><h3>Aeons</h3><div class="${PF}-party">${aeons}</div></section>` : ""}
      ${ods ? `<section><h3>Overdrives</h3><div class="${PF}-ods">${ods}</div></section>` : ""}
      ${cel ? `<section><h3>Celestial weapons <small>weapon, crest, sigil</small></h3><div class="${PF}-cels">${cel}</div></section>` : ""}
      <div class="${PF}-two">
        ${t.itemNames.includes("Progressive Jecht's Sphere") ? `<section${jecht < 10 ? t.hint(["Progressive Jecht's Sphere"], "Jecht's Sphere") : ""}><h3>Jecht's spheres <small>${jecht}/10</small></h3><div class="${PF}-jecht">${Array.from({ length:10 }, (_, i) => `<span class="${i < jecht ? "on" : ""}">${orb(i < jecht ? "done" : "none")}</span>`).join("")}</div></section>` : ""}
        ${t.itemNames.includes("Progressive Al Bhed Primer") ? `<section${primers < 26 ? t.hint(["Progressive Al Bhed Primer"], "Al Bhed Primer") : ""}><h3>Al Bhed primers <small>${primers}/26</small></h3><div class="${PF}-abc">${[...ABC].map((c, i) => `<span class="${i < primers ? "on" : ""}">${c}</span>`).join("")}</div></section>` : ""}
      </div>
      <section><h3>Key items</h3><div class="${PF}-keys">${keys}${t.itemNames.includes("Progressive Mirror") ? `<span class="${PF}-key${mirror ? " on" : ""}"${mirror < 2 ? t.hint(["Progressive Mirror"], "Mirror") : ""}>${icon("sphere", 18)}${mirror >= 2 ? "Celestial Mirror" : mirror ? "Cloudy Mirror" : "Mirror"} <small>${mirror}/2</small></span>` : ""}</div></section></div>`;
  }

  APTracker.register({
    game:"Final Fantasy X",
    slotData:true,
    async init(api){ DATA = await api.json("data/ffx.json"); },
    tabs:[{ id:"ffx-map", label:"Spira", render:renderMap }, { id:"ffx-party", label:"Party", render:renderParty }],
    checksLabel:"Checks by area",
    locationGroup:n => areaOf(n),
    groupOrder:[...AREAS.map(a => a.k), "Party"],
    card(t){
      const m = model(t), members = [...PARTY, ...AEONS].filter(n => n === "Tidus" || t.has(`Party Member: ${n}`)).length;
      return `${m.logic ? `${m.ready} ready now · ` : ""}${members} in the party · ${AREAS.filter(a => regionItem(a.k) && t.has(regionItem(a.k))).length} regions open`;
    }
  });
})();
