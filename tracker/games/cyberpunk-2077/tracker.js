/* Cyberpunk 2077 tracker (247Tossing's cyberpunk_archipelago world, game "Cyberpunk 2077").
   Night City as a neon map: every district lights up with the jobs you can do there right now, and districts you still
   need an access token for sit behind a red "access denied" grid. Hover or tap a district for what's ready and what's
   blocking the rest. "Jobs" lays out the story's branches (prologue, the four act 2 threads, the point of no return,
   Phantom Liberty) and every side job, gig, cyberpsycho sighting, tarot card and vendor slot. "Gear" has the access
   tokens, weapon passes and quickhacks.
   What's in logic comes from Archipelago itself: the relay rebuilds the player's world (relay/ap_logic.py).
   data/cyberpunk.json lists each check's category, districts and prerequisite quests, read from the world (see data/NOTICE.txt).
   Icons are drawn for this tracker. */
(() => {
  const esc = APTracker.esc, PF = "cp";
  const NOW = () => (Date.now() / 1000 % 86400).toFixed(2);
  let DATA = { locations:{}, items:{}, vendors:{} };

  /* ---------- icons (original, 24×24) ---------- */
  const P = {
    story:"M12 2l2.6 6.4L21.5 9l-5.2 4.6 1.6 6.9L12 17l-5.9 3.5 1.6-6.9L2.5 9l6.9-.6z",
    pl:"M12 2.5l8.5 4.9v9.2L12 21.5l-8.5-4.9V7.4zm0 4.2L7.3 9.4v5.2L12 17.3l4.7-2.7V9.4z",
    side:"M12 2.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 21.5c0-4.6 3.6-8 8-8s8 3.4 8 8z",
    gig:"M4 4h16v11H9l-5 4.5zM7 7.5v2h10v-2zm0 3.5v1.5h7V11z",
    psycho:"M12 2.5c4.7 0 8 3.2 8 7.5 0 2.2-1 4-2.6 5.2V19l-2.4 2.5h-6L6.6 19v-3.8C5 14 4 12.2 4 10c0-4.3 3.3-7.5 8-7.5zM8 9l3 2.2L8 13zm8 0l-3 2.2 3 1.8zM10 17v2h4v-2z",
    tarot:"M6 2.5h12v19H6zm6 4.5l-3 5 3 5 3-5z",
    vendor:"M3 4h3l2.2 10h10.3L21 7H8.4L7.9 5M9.5 17.5a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zm8 0a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z",
    minor:"M12 3.5l8.5 8.5-8.5 8.5L3.5 12zm0 4.8L8.3 12l3.7 3.7 3.7-3.7z",
    lock:"M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11.5h-13V10zm2.5 0h5V7.5a2.5 2.5 0 0 0-5 0z",
    chip:"M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zm2 5v6h6V9zM9 1.5h1.5V4H9zm4.5 0H15V4h-1.5zM9 20h1.5v2.5H9zm4.5 0H15v2.5h-1.5zM1.5 9H4v1.5H1.5zm0 4.5H4V15H1.5zM20 9h2.5v1.5H20zm0 4.5h2.5V15H20z",
    card:"M3 6h18v12H3zm0 3h18v2H3zm2 5h5v1.5H5z",
    eddie:"M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM9 7v10h6.5v-2.2H11.4v-1.7h3.6V11h-3.6V9.2h4.1V7z",
    pistol:"M2.5 6.5h16l1.5 1.5v2.5h-9.5l-.8 1.8L11 14l-.8 1.2-2.4-.6-1.7 4.4H2.5l2.2-6.5L3 11z",
    smg:"M1.5 7.5h15v2h4v2.5h-6l-1 2h-2.5l-.5 4h-3l.5-4H6l-1.5 2H2l1.5-4.5H1.5z",
    shotgun:"M1 8h18.5l3.5 1.5V11H12l-1 1.5H7.5L5 16.5H1.5L3.5 12H1z",
    sniper:"M.5 10h12V8h3v2h8v1.5H13l-1 1.2H7l-3 4.3H1.5l2.3-4.3H.5zM6 5.5h6V8H6z",
    lmg:"M1 8.5h17l4 1.5v2H15l-1 1.5h-3l-.5 2.5H8L7 13.5H5l-2 4H.5l2-5.5H1zM9 13.5h2.5l1 3h-2z",
    rifle:"M1 9h16l1-1.5h2V9h3v2h-9l-1.5 1.5H10l-.6 3.5H6.5l.6-3.5H4l-2 4H.5L2.4 12H1z",
    melee:"M21.5 2.5L22 4 9.5 16.5l-1.5-1.5zM7.4 15.6l1.5 1.5L6 20l1.5 1.5-1 1L2 18l1-1 1.5 1.5z",
    hack:"M4 4h16v13H4zm2 2v9h12V6zM8 8l3 2.5L8 13zm4.5 4h4v1.5h-4zM9 19h6v1.5H9z",
    orbit:"M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2.5 12c0-2.4 4.3-4.3 9.5-4.3s9.5 1.9 9.5 4.3-4.3 4.3-9.5 4.3S2.5 14.4 2.5 12zm2 0c0 1 3 2.3 7.5 2.3s7.5-1.3 7.5-2.3-3-2.3-7.5-2.3S4.5 11 4.5 12z"
  };
  const icon = (k, size, cls) => `<svg class="${PF}-i${cls ? " " + cls : ""}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${P[k] || P.minor}" fill-rule="evenodd"/></svg>`;

  /* ---------- kinds of checks ---------- */
  const KINDS = {
    main_quest:{ k:"story", n:"Story" }, dlc_main:{ k:"pl", n:"Phantom Liberty" }, ending_side_quest:{ k:"side", n:"Side jobs" },
    side_quest:{ k:"side", n:"Side jobs" }, dlc_side:{ k:"side", n:"Side jobs" }, gig:{ k:"gig", n:"Gigs" }, cyberpsycho:{ k:"psycho", n:"Cyberpsycho sightings" },
    ncpd_hustle:{ k:"psycho", n:"NCPD hustles" }, tarot:{ k:"tarot", n:"Tarot" }, minor_quest:{ k:"minor", n:"Minor jobs" }, vendor:{ k:"vendor", n:"Vendor stock" },
    misc:{ k:"minor", n:"Other" }
  };
  const KIND_ORDER = ["story", "pl", "side", "gig", "psycho", "tarot", "minor", "vendor"];
  const KIND_NAME = { story:"Story", pl:"Phantom Liberty", side:"Side jobs", gig:"Gigs", psycho:"Cyberpsycho", tarot:"Tarot", minor:"Minor jobs", vendor:"Vendors" };

  /* ---------- Night City ---------- */
  // pts: the district's outline on a 1000×620 map. x, y: where its marker sits. bit: its place in the slot data's token mask.
  const DISTRICTS = [
    { k:"Watson", pts:"120,48 420,36 452,196 318,236 150,200", x:270, y:122, tag:"Kabuki · Little China · Northside" },
    { k:"Westbrook", pts:"440,34 712,52 760,214 606,286 466,214", bit:0, x:598, y:146, tag:"Japantown · Charter Hill · North Oak" },
    { k:"City Center", pts:"318,244 462,222 566,300 504,384 344,374", bit:1, x:430, y:306, tag:"Corpo Plaza · Downtown" },
    { k:"Heywood", pts:"156,214 310,244 336,382 262,470 132,420", bit:2, x:232, y:338, tag:"Wellsprings · The Glen · Vista del Rey" },
    { k:"Santo Domingo", pts:"512,392 610,300 772,260 818,446 646,524 520,486", bit:3, x:662, y:396, tag:"Arroyo · Rancho Coronado" },
    { k:"Pacifica", pts:"88,438 262,476 300,506 286,592 104,600", bit:4, x:188, y:536, tag:"Coastview · West Wind Estate" },
    { k:"Dogtown", pts:"306,506 450,486 470,594 314,600", bit:6, x:390, y:548, tag:"Phantom Liberty" },
    { k:"Badlands", pts:"776,58 986,40 992,606 664,606 836,452 808,262", bit:5, x:900, y:300, tag:"Biotechnica Flats · Rocky Ridge · Laguna Bend" }
  ];
  const DIST = new Map(DISTRICTS.map(d => [d.k, d]));
  const ALIAS = { "Rancho Coronado":"Santo Domingo", "Arroyo":"Santo Domingo", "Afterlife":"Watson", "Orbital Station":"City Center", "Morro Rock":"Badlands", "North Oak":"Westbrook" };
  const distOf = info => { for(const r of info.r || []){ const k = ALIAS[r] || r; if(DIST.has(k)) return k; } return "Watson"; };
  const SUBS = { Westbrook:["Japantown", "Charter Hill", "North Oak"], "City Center":["Corpo Plaza", "Downtown"], Heywood:["Wellsprings", "The Glen", "Vista Del Rey"],
    "Santo Domingo":["Arroyo", "Rancho Coronado"], Pacifica:["Coastview", "West Wind Estate"],
    Badlands:["Biotechnica Flats", "Jackson Plains", "Laguna Bend", "Red Peaks", "Rocky Ridge", "Sierra Sonora", "SoCal Badlands", "Yucca", "Morro Rock"] };

  /* ---------- state ---------- */
  const cache = new Map();
  const gated = (t, k) => { const d = DIST.get(k); return !!(d && d.bit != null && ((t.slotData || {}).district_token_gated_major_mask >> d.bit & 1)); };
  const tokenOf = k => `${k} Access Token`;
  const open = (t, k) => !gated(t, k) || t.has(tokenOf(k));
  function model(t){
    const key = t.slot + "|" + t.checked.length + "|" + t.items.length + "|" + (t.inLogic ? t.inLogic.size : -1);
    if(cache.has(key)) return cache.get(key);
    const logic = t.inLogic, D = new Map(DISTRICTS.map(d => [d.k, { d, total:0, done:0, ready:[], left:[] }]));
    const all = [], byName = new Map();
    for(const l of t.locations){
      const info = DATA.locations[l.name] || { c:"misc", r:["Watson"] };
      const kind = (KINDS[info.c] || KINDS.misc).k;
      const x = { ...l, info, kind, dist:distOf(info), ready:!l.done && !!(logic && logic.has(l.id)) };
      all.push(x); byName.set(l.name, x);
      const s = D.get(x.dist); s.total++;
      if(l.done) s.done++; else { s.left.push(x); if(x.ready) s.ready.push(x); }
    }
    const m = { D, all, byName, logic:!!logic, ready:all.filter(x => x.ready).length, done:all.filter(x => x.done).length, total:all.length,
      pl:all.some(x => x.kind === "pl" || x.dist === "Dogtown") };
    cache.set(key, m); if(cache.size > 20) cache.delete(cache.keys().next().value);
    return m;
  }
  const short = n => n.replace(/^(Prologue|Main|Phantom Liberty|Point of No Return) - /, "").replace(/^Gig: /, "").replace(/^Cyberpsycho Sighting: /, "");
  // why a check that isn't ready is still blocked: its district's token, or the quest before it
  function blockers(t, m, x){
    const out = [];
    for(const r of x.info.r || []){ const k = ALIAS[r] || r; if(DIST.has(k) && !open(t, k) && !out.includes(tokenOf(k))) out.push(tokenOf(k)); }
    const p = x.info.p;
    if(p){
      const names = p.all || p.any || [], pend = names.filter(n => { const y = m.byName.get(n); return y && !y.done; });
      if(pend.length && (p.all || pend.length === names.length)) out.push((p.any ? "one of: " : "after ") + pend.map(short).join(", "));
    }
    return out;
  }

  /* ---------- banner ---------- */
  function banner(t, m){
    const story = m.all.filter(x => x.kind === "story"), sd = story.filter(x => x.done).length;
    const gatedKs = DISTRICTS.filter(d => gated(t, d.k) && m.D.get(d.k).total), openN = gatedKs.filter(d => t.has(tokenOf(d.k))).length;
    const goalTxt = { 0:"reach an ending", 1:"reach an ending and clear every side job", 2:"finish the Phantom Liberty story" }[(t.slotData || {}).completion_goal] || "reach an ending";
    return `<header class="${PF}-banner${t.goal ? " won" : t.logicGoal ? " goal" : ""}">
      <div class="${PF}-scan" aria-hidden="true"></div>
      <div class="${PF}-title"><small>Archipelago · Cyberpunk 2077</small>
        <h2 data-text="${esc(t.goal ? "Legend of the Afterlife" : "Night City")}">${esc(t.goal ? "Legend of the Afterlife" : "Night City")}</h2>
        <p>${t.goal ? "Goal complete. See you in the major leagues." : `${esc(t.name)} · goal: ${goalTxt}.`}${!t.goal && t.logicGoal ? ` <b class="${PF}-hot">Everything you need is in reach.</b>` : ""}</p>
        ${m.logic ? "" : `<p class="${PF}-note">${t.logicNote ? esc(t.logicNote) : `"Ready now" needs exact logic on the server: run <code>tracker update</code> in the console.`}</p>`}</div>
      <div class="${PF}-nums">
        ${m.logic ? `<div class="go"><b>${m.ready}</b><span>ready now</span></div>` : ""}
        <div><b>${m.done}<em>/${m.total}</em></b><span>checks</span></div>
        ${story.length ? `<div><b>${sd}<em>/${story.length}</em></b><span>story</span></div>` : ""}
        ${gatedKs.length ? `<div><b>${openN}<em>/${gatedKs.length}</em></b><span>districts</span></div>` : ""}</div></header>`;
  }

  /* ---------- the map ---------- */
  let openD = null;
  function toggle(e){
    if(e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    const hot = e.target.closest && e.target.closest(`.${PF}-spot`);
    if(hot && e.target.closest(`.${PF}-pop`) && e.type === "click") return;
    if(e.type === "keydown"){ if(!hot) return; e.preventDefault(); }
    const k = hot ? hot.dataset.k : null;
    openD = k && openD !== k ? k : null;
    for(const h of document.querySelectorAll(`.${PF}-spot`)){ const on = h.dataset.k === openD; h.classList.toggle("open", on); h.setAttribute("aria-expanded", on); }
  }
  document.addEventListener("click", toggle);
  document.addEventListener("keydown", toggle);

  const stOf = (t, m, s) => !s.total ? "none" : s.done === s.total ? "done" : !open(t, s.d.k) ? "locked" : s.ready.length ? "go" : m.logic ? "shut" : "plain";
  function byKind(list){
    const g = new Map(); for(const x of list){ if(!g.has(x.kind)) g.set(x.kind, []); g.get(x.kind).push(x); }
    return KIND_ORDER.filter(k => g.has(k)).map(k => [k, g.get(k)]);
  }
  function pop(t, m, s){
    const d = s.d, st = stOf(t, m, s), x = d.x / 10, tok = tokenOf(d.k);
    const subs = (t.slotData || {}).restrict_by_sub_district && gated(t, d.k) ? (SUBS[d.k] || []).map(n => `${d.k} ${n} Access Token`).filter(n => t.itemNames.includes(n)) : [];
    const groups = byKind(s.ready).map(([k, xs]) => `<div class="${PF}-pk">${icon(k, 14)}<b>${KIND_NAME[k]}</b><span>${xs.length}</span></div>
      <ul>${xs.slice(0, 6).map(y => `<li>${esc(short(y.name))}</li>`).join("")}${xs.length > 6 ? `<li class="more">+${xs.length - 6} more</li>` : ""}</ul>`).join("");
    const left = s.left.filter(y => !y.ready);
    const why = st === "locked" ? `<p class="${PF}-deny">${icon("lock", 15)} Access denied: needs the <b${t.hint([tok], tok)}>${esc(tok)}</b></p>` : "";
    const stuck = !s.ready.length && left.length && st !== "locked" && m.logic ? (() => {
      const reasons = new Map();
      for(const y of left) for(const b of blockers(t, m, y)) reasons.set(b, (reasons.get(b) || 0) + 1);
      const top = [...reasons].sort((a, b) => b[1] - a[1]).slice(0, 4);
      return top.length ? `<p class="${PF}-quiet">What's holding the rest back:</p><ul class="${PF}-need">${top.map(([r, n]) => `<li>${esc(r)} <span>(${n})</span></li>`).join("")}</ul>` : "";
    })() : "";
    return `<div class="${PF}-pop${x > 62 ? " l" : x < 24 ? " r" : ""}${d.y > 330 ? " u" : ""}"><header><b>${esc(d.k)}</b><span>${s.ready.length ? `<em>${s.ready.length} ready</em> · ` : ""}${s.done}/${s.total} done</span><small>${esc(d.tag)}</small></header>
      ${why}${subs.length ? `<div class="${PF}-subs">${subs.map(n => `<span class="${t.has(n) ? "on" : ""}"${t.has(n) ? "" : t.hint([n], n)}>${icon(t.has(n) ? "card" : "lock", 12)}${esc(n.replace(d.k + " ", "").replace(" Access Token", ""))}</span>`).join("")}</div>` : ""}
      ${groups}${stuck}${st === "done" ? `<p class="${PF}-quiet">Every job here is done.</p>` : ""}</div>`;
  }
  function renderMap(t){
    const m = model(t), shown = DISTRICTS.filter(d => m.D.get(d.k).total);
    const shapes = shown.map(d => { const s = m.D.get(d.k), st = stOf(t, m, s);
      return `<polygon class="${PF}-dz ${st}" points="${d.pts}"/>`; }).join("");
    const spots = shown.map(d => {
      const s = m.D.get(d.k), st = stOf(t, m, s), on = openD === d.k;
      const sub = st === "done" ? "cleared" : st === "locked" ? "access denied" : s.ready.length ? `${s.ready.length} ready` : st === "shut" ? (s.done ? "nothing ready" : "out of reach") : `${s.done}/${s.total}`;
      return `<div class="${PF}-spot ${st}${on ? " open" : ""}" data-k="${esc(d.k)}" style="left:${d.x / 10}%;top:${d.y / 6.2}%" tabindex="0" role="button" aria-expanded="${on}" aria-label="${esc(d.k)}: ${s.done} of ${s.total} done${s.ready.length ? `, ${s.ready.length} ready now` : ""}${st === "locked" ? ", needs its access token" : ""}">
        <span class="${PF}-node">${icon(st === "locked" ? "lock" : st === "done" ? "story" : "chip", 22)}${s.ready.length ? `<em class="${PF}-cnt">${s.ready.length}</em>` : ""}</span>
        <strong>${esc(d.k)}</strong><small>${sub}</small>${pop(t, m, s)}</div>`;
    }).join("");
    const rain = Array.from({ length:26 }, (_, i) => `<i style="left:${(i * 41) % 100}%;--d:${(i * 0.53) % 4}s;--h:${18 + (i * 7) % 30}px"></i>`).join("");
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      <section class="${PF}-mapwrap"><div class="${PF}-map">
        <div class="${PF}-rain" aria-hidden="true">${rain}</div>
        <svg class="${PF}-city" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
          <defs><pattern id="${PF}-deny" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="rgba(255,0,60,.06)"/><rect width="3" height="14" fill="rgba(255,0,60,.28)"/></pattern></defs>
          <path class="${PF}-sea" d="M0 0H120L150 200 132 420 88 438 104 600 0 620z"/>
          ${shapes}
          <path class="${PF}-hw" d="M300 70 C 340 200, 420 260, 460 330 S 600 420, 720 380 S 860 300, 990 260"/>
          <path class="${PF}-hw" d="M560 40 C 520 160, 500 260, 470 330 S 360 500, 300 600"/></svg>
        ${spots}</div></section>
      <p class="${PF}-legend"><span class="go">lit: jobs ready now</span><span class="done">gold: cleared</span><span class="locked">red grid: needs an access token</span><span class="shut">dark: nothing ready yet</span><span>hover or tap a district</span></p>
      ${readyList(t, m)}</div>`;
  }
  function readyList(t, m){
    if(!m.logic) return "";
    const ready = m.all.filter(x => x.ready);
    if(!ready.length) return `<section class="${PF}-ready"><h3>Ready now</h3><p class="${PF}-quiet">Nothing reachable right now. Wait for more items, or ask for a hint.</p></section>`;
    return `<section class="${PF}-ready"><h3>Ready now <small>${ready.length} job${ready.length === 1 ? "" : "s"} you can do</small></h3><div class="${PF}-cols">
      ${byKind(ready).map(([k, xs]) => `<details class="${PF}-area k-${k}"${xs.length <= 10 ? " open" : ""}><summary>${icon(k, 20)}<b>${KIND_NAME[k]}</b><em>${xs.length}</em></summary>
        <ul>${xs.map(x => `<li>${esc(short(x.name))}<small>${esc(x.dist)}</small></li>`).join("")}</ul></details>`).join("")}</div></section>`;
  }

  /* ---------- jobs ---------- */
  // the story as the game branches it: each thread is a chain of main quests
  const THREADS = [
    ["Prologue", ["Lifepath Chosen", "Prologue - The Rescue", "Prologue - The Ripperdoc", "Prologue - The Ride", "Prologue - The Pickup", "Prologue - The Information", "Prologue - The Heist", "Prologue - Love Like Fire"]],
    ["Act 2 · Panam", ["Main - Playing for Time", "Main - Ghost Town", "Main - Lightning Breaks", "Main - Life During Wartime"]],
    ["Act 2 · Voodoo Boys", ["Main - Automatic Love", "Main - The Space in Between", "Main - Disasterpiece", "Main - Double Life", "Main - M'ap Tann Pèlen", "Main - I Walk the Line", "Main - Transmission"]],
    ["Act 2 · Takemura", ["Main - Down on the Street", "Main - Gimme Danger", "Main - Play It Safe", "Main - Search and Destroy"]],
    ["Act 2 · Johnny", ["Main - Never Fade Away"]],
    ["Act 3", ["Point of No Return - Nocturne Op55N1", "Ending Reached"]],
    ["Phantom Liberty", ["Phantom Liberty - Phantom Liberty", "Phantom Liberty - Dog Eat Dog", "Phantom Liberty - Hole in the Sky", "Phantom Liberty - Spider and the Fly",
      "Phantom Liberty - Lucretia My Reflection", "Phantom Liberty - The Damned", "Phantom Liberty - Get It Together", "Phantom Liberty - You Know My Name",
      "Phantom Liberty - Birds with Broken Wings", "Phantom Liberty - I've Seen That Face Before", "Phantom Liberty - Firestarter", "PL - Split Quest 1", "PL - Split Quest 2",
      "PL - Split Quest 3", "Phantom Liberty - Who Wants to Live Forever"]]
  ];
  let jobFilter = "open", jobKind = "all";
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest(`[data-${PF}f],[data-${PF}k]`); if(!b) return;
    if(b.dataset[PF + "f"]) jobFilter = b.dataset[PF + "f"];
    if(b.dataset[PF + "k"]) jobKind = b.dataset[PF + "k"];
    APTracker.refresh();
  });
  const st3 = (m, x) => x.done ? "done" : x.ready ? "go" : m.logic ? "shut" : "plain";
  function renderJobs(t){
    const m = model(t);
    const threads = THREADS.map(([title, names]) => [title, names.map(n => m.byName.get(n)).filter(Boolean)]).filter(([, xs]) => xs.length);
    const story = threads.length ? `<section class="${PF}-story"><h3>The story <small>${m.all.filter(x => x.kind === "story" || x.kind === "pl").filter(x => x.done).length} of ${m.all.filter(x => x.kind === "story" || x.kind === "pl").length} done</small></h3>
      <div class="${PF}-threads">${threads.map(([title, xs]) => `<div class="${PF}-thread"><h4>${esc(title)}</h4><ol>${xs.map(x => {
        const s = st3(m, x), b = !x.done && !x.ready && m.logic ? blockers(t, m, x) : [];
        return `<li class="${s}" title="${esc(x.name + (b.length ? " · " + b.join(" · ") : ""))}"><i></i><span>${esc(short(x.name))}</span>${s === "go" ? `<em>ready</em>` : ""}</li>`; }).join("")}</ol></div>`).join("")}</div></section>` : "";
    const rest = m.all.filter(x => x.kind !== "story" && x.kind !== "pl");
    const kinds = KIND_ORDER.filter(k => rest.some(x => x.kind === k));
    const shown = rest.filter(x => (jobKind === "all" || x.kind === jobKind) && (jobFilter === "all" || (jobFilter === "open" ? !x.done : jobFilter === "ready" ? x.ready : x.done)));
    const seg = (attr, cur, list) => `<div class="${PF}-seg">${list.map(([k, l]) => `<button type="button" data-${PF}${attr}="${k}" aria-pressed="${cur === k}">${l}</button>`).join("")}</div>`;
    const tiles = shown.sort((a, b) => (b.ready - a.ready) || (a.done - b.done) || a.name.localeCompare(b.name, undefined, { numeric:true })).slice(0, 240).map(x => {
      const s = st3(m, x), b = s === "shut" ? blockers(t, m, x) : [];
      return `<li class="${PF}-job ${s} k-${x.kind}">${icon(x.kind, 18)}<div><b>${esc(short(x.name))}</b><small>${esc(x.dist)}${b.length ? ` · ${esc(b[0])}` : ""}</small></div>${s === "go" ? "<em>ready</em>" : s === "done" ? "<em>done</em>" : ""}</li>`; }).join("");
    const tarots = m.all.filter(x => x.kind === "tarot"), tdone = tarots.filter(x => x.done).length;
    const tarot = tarots.length ? `<section class="${PF}-tarot"><h3>Tarot <small>${tdone} of ${tarots.length} graffiti found</small></h3><div class="${PF}-deck">${tarots.sort((a, b) => parseInt(a.name.replace(/\D+/g, "")) - parseInt(b.name.replace(/\D+/g, ""))).map((x, i) =>
      `<span class="${st3(m, x)}" style="--i:${i}" title="${esc(x.name)}">${icon("tarot", 16)}</span>`).join("")}</div></section>` : "";
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}${story}${tarot}${vendorShelves(t, m)}
      <section class="${PF}-jobs"><h3>Jobs <small>${shown.length} shown</small></h3>
        <div class="${PF}-filters">${seg("f", jobFilter, [["open", "Left"], ["ready", "Ready"], ["done", "Done"], ["all", "All"]])}
          ${seg("k", jobKind, [["all", "Everything"], ...kinds.map(k => [k, KIND_NAME[k]])])}</div>
        ${tiles ? `<ul class="${PF}-joblist">${tiles}</ul>` : `<p class="${PF}-quiet">Nothing matches.</p>`}
        ${shown.length > 240 ? `<p class="${PF}-quiet">${shown.length - 240} more: narrow it down with the filters.</p>` : ""}</section></div>`;
  }
  // vendor sanity: slot data says what each shop slot holds and for whom
  function vendorShelves(t, m){
    const raw = (t.slotData || {}).vendor_sanity_stock; if(!raw) return "";
    const stock = new Map();
    for(const rec of String(raw).split(",")){ const [vk, idx, item, who] = rec.split(":"); const name = DATA.vendors[`${vk}_${idx}`]; if(name) stock.set(name, [item, who]); }
    const shops = new Map();
    for(const x of m.all.filter(y => y.kind === "vendor")){ const shop = x.name.replace(/\s+\d+$/, ""); if(!shops.has(shop)) shops.set(shop, []); shops.get(shop).push(x); }
    if(!shops.size) return "";
    return `<section class="${PF}-shops"><h3>Vendor stock <small>what each shop slot sells, and for whom</small></h3><div class="${PF}-shopgrid">${[...shops].map(([shop, xs]) =>
      `<div class="${PF}-shop"><b>${icon("vendor", 15)}${esc(shop)}</b><ol>${xs.map(x => { const [item, who] = stock.get(x.name) || ["?", ""];
        return `<li class="${st3(m, x)}"><span>${esc(item)}</span><small>${esc(who)}</small></li>`; }).join("")}</ol></div>`).join("")}</div></section>`;
  }

  /* ---------- gear ---------- */
  const WEAPONS = [["Pistol", "pistol"], ["SMG", "smg"], ["Shotgun", "shotgun"], ["Sniper", "sniper"], ["LMG", "lmg"], ["Rifle", "rifle"], ["Melee", "melee"]];
  function renderGear(t){
    const m = model(t), sd = t.slotData || {};
    const tokens = DISTRICTS.filter(d => gated(t, d.k) && m.D.get(d.k).total).map(d => {
      const n = tokenOf(d.k), on = t.has(n);
      return `<div class="${PF}-key${on ? " on" : ""}"${on ? "" : t.hint([n], n)}><span class="${PF}-kc">${icon(on ? "card" : "lock", 26)}</span><b>${esc(d.k)}</b><small>${on ? "access granted" : "access token needed"}</small></div>`; }).join("");
    const subs = sd.restrict_by_sub_district ? t.itemNames.filter(n => / Access Token$/.test(n) && !DIST.has(n.replace(" Access Token", ""))).filter(n => gated(t, DISTRICTS.find(d => n.startsWith(d.k + " "))?.k)) : [];
    const passOn = Number(sd.weapon_restriction_type) === 2;
    const weapons = WEAPONS.map(([n, ic]) => {
      const restricted = !!sd[`weapon_restrict_${ic}`], pass = `${n} Weapon Pass`, on = !restricted || (passOn && t.has(pass)), banned = restricted && !passOn;
      return `<div class="${PF}-gun${on ? " on" : ""}${banned ? " ban" : ""}"${restricted && passOn && !on ? t.hint([pass], pass) : ""}>${icon(ic, 46)}<b>${esc(n)}</b><small>${!restricted ? "free to use" : banned ? "banned this run" : on ? "pass received" : "needs its weapon pass"}</small></div>`; }).join("");
    const hacks = Object.entries(DATA.items).filter(([n, v]) => v[0] === "quickhack" && t.itemNames.includes(n)).map(([n, v]) => {
      const c = t.count(n), max = v[1];
      return `<div class="${PF}-hack${c ? " on" : ""}"${c < max ? t.hint([n], n) : ""}>${icon("hack", 20)}<b>${esc(n.replace("Progressive ", "").replace(" Quickhack", ""))}</b><span>${Array.from({ length:max }, (_, i) => `<i class="${i < c ? "on" : ""}"></i>`).join("")}</span></div>`; }).join("");
    const eddies = t.items.reduce((s, i) => { const mm = /^(\d+) Eddies$/.exec(i.name); return s + (mm ? +mm[1] : 0); }, 0);
    const comps = t.items.filter(i => / Component$/.test(i.name)).length;
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      ${tokens ? `<section><h3>District access</h3><div class="${PF}-keys">${tokens}</div>
        ${subs.length ? `<div class="${PF}-subs wide">${subs.map(n => `<span class="${t.has(n) ? "on" : ""}"${t.has(n) ? "" : t.hint([n], n)}>${icon(t.has(n) ? "card" : "lock", 12)}${esc(n.replace(" Access Token", ""))}</span>`).join("")}</div>` : ""}</section>` : ""}
      <section><h3>Weapons ${passOn ? "<small>restricted types unlock with their weapon pass</small>" : ""}</h3><div class="${PF}-guns">${weapons}</div></section>
      ${hacks ? `<section><h3>Quickhacks <small>each pip is one tier</small></h3><div class="${PF}-hacks">${hacks}</div></section>` : ""}
      <section class="${PF}-stash"><div>${icon("eddie", 30)}<b>${eddies.toLocaleString()}</b><span>eddies received</span></div><div>${icon("chip", 30)}<b>${comps}</b><span>crafting components</span></div>
        <div>${icon("psycho", 30)}<b>${t.items.filter(i => i.flags & 4).length}</b><span>traps received</span></div></section></div>`;
  }

  APTracker.register({
    game:"Cyberpunk 2077",
    slotData:true,
    async init(api){ DATA = await api.json("data/cyberpunk.json"); },
    tabs:[{ id:"cp-map", label:"Night City", render:renderMap }, { id:"cp-jobs", label:"Jobs", render:renderJobs }, { id:"cp-gear", label:"Gear", render:renderGear }],
    checksLabel:"Checks by kind",
    locationGroup:n => (KINDS[(DATA.locations[n] || {}).c] || KINDS.misc).n,
    groupOrder:["Story", "Phantom Liberty", "Side jobs", "Gigs", "Cyberpsycho sightings", "NCPD hustles", "Tarot", "Minor jobs", "Vendor stock", "Other"],
    card(t){
      const m = model(t), gk = DISTRICTS.filter(d => gated(t, d.k) && m.D.get(d.k).total);
      const story = m.all.filter(x => x.kind === "story");
      return [m.logic ? `${m.ready} ready now` : "", story.length ? `story ${story.filter(x => x.done).length}/${story.length}` : "", gk.length ? `${gk.filter(d => t.has(tokenOf(d.k))).length}/${gk.length} districts` : ""].filter(Boolean).join(" · ");
    }
  });
})();
