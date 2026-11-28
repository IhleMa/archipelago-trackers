/* Dark Souls III tracker (Archipelago's own world, game "Dark Souls III").
   Lothric as a map of bonfires: each area's bonfire burns when it has checks you can do right now, glows gold once
   everything there is done, and sits cold while it's still out of reach. Hover or tap one for its boss, what's ready
   there and, if it's locked, what opens it. A second tab is Firelink Shrine: the five thrones (four Lords of Cinder and the
   Transposing Kiln), the key items, and every boss with its soul.
   What's in logic comes from Archipelago itself: the relay rebuilds the player's world from slot data (relay/ap_logic.py).
   Late Basin of Vows and Late DLC aren't in slot data, so checks that only one of those settings allows show as "maybe".
   Icons are drawn for this tracker. */
(() => {
  const esc = APTracker.esc, PF = "ds3";
  // animations restart whenever the page re-renders: start each at the phase the clock says it's in (see style.css)
  const NOW = () => (Date.now() / 1000 % 86400).toFixed(2);

  /* ---------- icons (original, 24×24) ---------- */
  const P = {
    soul:"M12 2.5c2.6 3 5.5 5.6 5.5 10a5.5 5.5 0 0 1-11 0c0-2.6 1.2-4.4 2.6-5.6-.2 2.4.8 3.8 2.2 4.1-.6-3 .2-5.6.7-8.5zM12 13.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z",
    key:"M7.5 6a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2.7a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM11.5 9.5h10V13h-2v3h-3v-3h-5z",
    crown:"M2.5 7.5l4.5 3.3L12 4l5 6.8 4.5-3.3-2.2 11.5H4.7zM5 20.3h14V22H5z",
    skull:"M12 2.5c-4.7 0-8 3.3-8 7.6 0 2.5 1.2 4.3 2.8 5.4V19h2.4v-2h1.6v2h2.4v-2h1.6v2h2.4v-3.5c1.6-1.1 2.8-2.9 2.8-5.4 0-4.3-3.3-7.6-8-7.6zM8.8 9a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zm6.4 0a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z",
    banner:"M5.5 2h2v20h-2zM8.5 3h11v11.5l-5.5-3-5.5 3z",
    doll:"M12 2.5a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM8 10h8l2 6h-3l.8 5.5h-3L12 18l-.8 3.5h-3L9 16H6z",
    basin:"M2.5 9h19c0 4.9-3.6 8.4-7.5 9.1v1.9h3.5v1.5h-11V20H10v-1.9C6.1 17.4 2.5 13.9 2.5 9zM11 2.5h2l1 4h-4z",
    scroll:"M6.5 2.5h12a2.5 2.5 0 0 1 0 5H17v11.5a2.5 2.5 0 0 1-2.5 2.5h-11a2.5 2.5 0 0 1 0-5h1.5V5a2.5 2.5 0 0 1 1.5-2.5zm1 3V16h5.5a2.5 2.5 0 0 1 1.5 2.3V5.5z",
    tome:"M5 3.5h11.5A2.5 2.5 0 0 1 19 6v15.5H7.5A2.5 2.5 0 0 1 5 19zm2.5 13.5v2h9v-2zM9 6.5v6h6v-6z",
    kiln:"M5 21.5V11a7 7 0 0 1 14 0v10.5zm4.5-3h5V13a2.5 2.5 0 0 0-5 0z",
    flame:"M12 1.5c1.6 4 6 5.8 6 11a6 6 0 0 1-12 0c0-2.8 1.4-4.6 3-5.8 0 2.8 1.2 4.3 2.8 4.3 0-3.2-1.6-5.8.2-9.5z",
    sword:"M12 1.5l1.6 2.2V14h3.6v2.3h-3.6v5.7h-3.2v-5.7H6.8V14h3.6V3.7z",
    fog:"M2.5 6.5c3 0 3-1.8 6.3-1.8s3.3 1.8 6.4 1.8 3.2-1.8 6.3-1.8v3c-3.1 0-3.2 1.8-6.3 1.8S11.9 7.7 8.8 7.7 5.5 9.5 2.5 9.5zm0 5.5c3 0 3-1.8 6.3-1.8s3.3 1.8 6.4 1.8 3.2-1.8 6.3-1.8v3c-3.1 0-3.2 1.8-6.3 1.8s-3.3-1.8-6.4-1.8-3.3 1.8-6.3 1.8zm0 5.5c3 0 3-1.8 6.3-1.8s3.3 1.8 6.4 1.8 3.2-1.8 6.3-1.8v3c-3.1 0-3.2 1.8-6.3 1.8s-3.3-1.8-6.4-1.8-3.3 1.8-6.3 1.8z",
    ring:"M12 7a7.25 7.25 0 1 1 0 14.5A7.25 7.25 0 0 1 12 7zm0 3a4.25 4.25 0 1 0 0 8.5 4.25 4.25 0 0 0 0-8.5zM9 2h6l-3 4z",
    throne:"M7 2.5h10V12h2.5v9.5H17v-3H7v3H4.5V12H7zm2.5 2.5v7h5V5z",
    dragon:"M2 18.5c3.2-1 5.8-3.8 7.3-7.6L12 14l2.7-3.1c1.5 3.8 4.1 6.6 7.3 7.6-3.7.6-6.3-.4-7.9-2.3L12 19l-2.1-2.8c-1.6 1.9-4.2 2.9-7.9 2.3zM12 3.5l2.3 4.2L12 11 9.7 7.7z",
    ashes:"M8 3h8l-1.2 2.5c2.9 1.2 4.7 4 4.7 7.4C19.5 17.6 16.2 21 12 21s-7.5-3.4-7.5-8.1c0-3.4 1.8-6.2 4.7-7.4z",
    bottle:"M9.5 2.5h5V4h-.8v3.3c3.2 1 5.3 3.7 5.3 7.2a7 7 0 0 1-14 0c0-3.5 2.1-6.2 5.3-7.2V4h-.8z",
    bell:"M12 2.5a1.5 1.5 0 0 1 1.5 1.5v.7c3 .8 5 3.5 5 6.8v4.5l2 2.5v1.5h-17V18l2-2.5V11c0-3.3 2-6 5-6.8V4A1.5 1.5 0 0 1 12 2.5zm-2.5 18h5a2.5 2.5 0 0 1-5 0z",
    lock:"M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11.5h-13V10zm2.5 0h5V7.5a2.5 2.5 0 0 0-5 0z",
    eye:"M12 5c5 0 8.5 4.5 9.5 7-1 2.5-4.5 7-9.5 7s-8.5-4.5-9.5-7C3.5 9.5 7 5 12 5zm0 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"
  };
  const icon = (k, size, cls) => `<svg class="${PF}-i${cls ? " " + cls : ""}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${P[k] || P.soul}" fill-rule="evenodd"/></svg>`;
  // a bonfire: coiled sword in a mound of ash and bones, with three tongues of flame that flicker when it's lit
  const bonfire = (cls = "") => `<svg class="${PF}-bf ${cls}" viewBox="0 0 64 64" aria-hidden="true">
    <ellipse class="glow" cx="32" cy="44" rx="26" ry="16"/>
    <g class="flames"><path class="f1" d="M32 10c5 9 13 14 13 25a13 13 0 0 1-26 0c0-6 3-10 6.5-12.5 0 5.5 2.5 8.5 5.5 8.5 0-7-3.5-12 1-21z"/>
      <path class="f2" d="M24 22c2 6 7 9 7 16a7 7 0 0 1-14 0c0-4 2.5-6.5 4.5-8 0 2 1 3.5 2.5 3.5 0-4-1.5-7.5 0-11.5z"/>
      <path class="f3" d="M41 20c3 6 7 9 7 16a7 7 0 0 1-14 0c0-4 2-6.8 4-8.2.2 2.3 1.2 3.7 2.6 3.7-.4-4.2-1.4-7.5.4-11.5z"/></g>
    <path class="sword" d="M30.6 8h2.8v30h-2.8zM26 13h12v2.4H26zM31 4.5h2l.6 3.5h-3.2z"/>
    <path class="coil" d="M28 22l8 3M28 27l8 3M28 32l8 3" />
    <path class="ash" d="M8 50c3-6 10-9 24-9s21 3 24 9c-6 4-15 5.5-24 5.5S14 54 8 50z"/>
    <path class="bone" d="M14 47l7-2.5M44 45l6 2.5M24 51.5l4-1.5"/></svg>`;

  /* ---------- Lothric ---------- */
  // x, y: where the area sits on the map (% of the box). needs: what lets you in (items, and bosses by their soul's check)
  const AREAS = [
    { k:"CA", n:"Cemetery of Ash", x:7, y:86 },
    { k:"FS", n:"Firelink Shrine", x:17, y:68 },
    { k:"FSBT", n:"Bell Tower", x:7, y:48, items:["Tower Key"] },
    { k:"HWL", n:"High Wall of Lothric", x:29, y:50 },
    { k:"US", n:"Undead Settlement", x:37, y:72, items:["Small Lothric Banner"], bosses:["HWL: Soul of Boreal Valley Vordt"] },
    { k:"RS", n:"Road of Sacrifices", x:50, y:84, via:"US" },
    { k:"CD", n:"Cathedral of the Deep", x:40, y:94, bosses:["RS: Soul of a Crystal Sage"] },
    { k:"FK", n:"Farron Keep", x:62, y:92, via:"RS" },
    { k:"CC", n:"Catacombs of Carthus", x:71, y:76, bosses:["FK: Soul of the Blood of the Wolf"] },
    { k:"SL", n:"Smouldering Lake", x:85, y:90, via:"CC" },
    { k:"IBV", n:"Irithyll of the Boreal Valley", x:77, y:58, items:["Small Doll"], bosses:["CC: Soul of High Lord Wolnir"] },
    { k:"ID", n:"Irithyll Dungeon", x:90, y:44, via:"IBV" },
    { k:"PC", n:"Profaned Capital", x:94, y:64, via:"ID" },
    { k:"AP", n:"Archdragon Peak", x:92, y:18, items:["Path of the Dragon"], via:"ID" },
    { k:"AL", n:"Anor Londo", x:72, y:36, bosses:["IBV: Soul of Pontiff Sulyvahn"] },
    { k:"LC", n:"Lothric Castle", x:36, y:30, items:["Basin of Vows"], bosses:["HWL: Soul of the Dancer"] },
    { k:"CKG", n:"Consumed King's Garden", x:24, y:20, via:"LC" },
    { k:"UG", n:"Untended Graves", x:12, y:28, bosses:["CKG: Soul of Consumed Oceiros"] },
    { k:"GA", n:"Grand Archives", x:47, y:14, items:["Grand Archives Key"], bosses:["LC: Soul of Dragonslayer Armour"] },
    { k:"KFF", n:"Kiln of the First Flame", x:5, y:10, items:["Cinders of a Lord - Abyss Watcher", "Cinders of a Lord - Yhorm the Giant", "Cinders of a Lord - Aldrich", "Cinders of a Lord - Lothric Prince", "Transposing Kiln"] },
    { k:"PW1", n:"Painted World of Ariandel", x:53, y:62, via:"CD", dlc:true },
    { k:"PW2", n:"Ariandel Chapel", x:58, y:44, items:["Contraption Key"], dlc:true },
    { k:"DH", n:"Dreg Heap", x:59, y:26, bosses:["PW2: Soul of Sister Friede"], dlc:true },
    { k:"RC", n:"The Ringed City", x:68, y:10, items:["Small Envoy Banner"], bosses:["DH: Soul of the Demon Prince"], dlc:true }
  ];
  const LINKS = [["CA", "FS"], ["FS", "FSBT"], ["FS", "HWL"], ["FS", "KFF", "far"], ["HWL", "US"], ["HWL", "LC"], ["US", "RS"], ["RS", "CD"], ["RS", "FK"], ["FK", "CC"],
    ["CC", "SL"], ["CC", "IBV"], ["IBV", "ID"], ["IBV", "AL"], ["ID", "PC"], ["ID", "AP"], ["LC", "CKG"], ["LC", "GA"], ["CKG", "UG"],
    ["CD", "PW1", "far"], ["PW1", "PW2"], ["PW2", "DH"], ["DH", "RC"]];
  const BOSSES = [
    ["CA", "Iudex Gundyr", "CA: Coiled Sword - boss drop"], ["HWL", "Vordt of the Boreal Valley", "HWL: Soul of Boreal Valley Vordt"],
    ["US", "Curse-rotted Greatwood", "US: Soul of the Rotted Greatwood"], ["RS", "Crystal Sage", "RS: Soul of a Crystal Sage"],
    ["CD", "Deacons of the Deep", "CD: Soul of the Deacons of the Deep"], ["FK", "Abyss Watchers", "FK: Soul of the Blood of the Wolf", 1],
    ["CC", "High Lord Wolnir", "CC: Soul of High Lord Wolnir"], ["SL", "Old Demon King", "SL: Soul of the Old Demon King"],
    ["IBV", "Pontiff Sulyvahn", "IBV: Soul of Pontiff Sulyvahn"], ["PC", "Yhorm the Giant", "PC: Soul of Yhorm the Giant", 1],
    ["AL", "Aldrich, Devourer of Gods", "AL: Soul of Aldrich", 1], ["HWL", "Dancer of the Boreal Valley", "HWL: Soul of the Dancer"],
    ["LC", "Dragonslayer Armour", "LC: Soul of Dragonslayer Armour"], ["CKG", "Oceiros, the Consumed King", "CKG: Soul of Consumed Oceiros"],
    ["GA", "Lothric and Lorian", "GA: Soul of the Twin Princes", 1], ["UG", "Champion Gundyr", "UG: Soul of Champion Gundyr"],
    ["AP", "Ancient Wyvern", "AP: Dragon Head Stone - fort, boss drop"], ["AP", "The Nameless King", "AP: Soul of the Nameless King"],
    ["KFF", "Soul of Cinder", "KFF: Soul of the Lords", 2],
    ["PW1", "Champion's Gravetender", "PW1: Valorheart - boss drop"], ["PW2", "Sister Friede", "PW2: Soul of Sister Friede"],
    ["DH", "Demon Prince", "DH: Soul of the Demon Prince"], ["RC", "Halflight, Spear of the Church", "RC: Spears of the Church - hidden boss drop"],
    ["RC", "Darkeater Midir", "RC: Soul of Darkeater Midir"], ["RC", "Slave Knight Gael", "RC: Soul of Slave Knight Gael"]];
  const BOSS_BY_LOC = new Map(BOSSES.map(b => [b[2], b]));
  const CINDERS = [["Cinders of a Lord - Abyss Watcher", "Abyss Watchers", "FK"], ["Cinders of a Lord - Yhorm the Giant", "Yhorm the Giant", "PC"],
    ["Cinders of a Lord - Aldrich", "Aldrich", "AL"], ["Cinders of a Lord - Lothric Prince", "Lothric, Younger Prince", "GA"]];
  const KEYS = [
    ["The way on", [["Small Lothric Banner", "banner", "Undead Settlement"], ["Basin of Vows", "basin", "Lothric Castle (with the Dancer)"], ["Small Doll", "doll", "Irithyll"],
      ["Grand Archives Key", "key", "Grand Archives"], ["Path of the Dragon", "dragon", "Archdragon Peak"], ["Transposing Kiln", "kiln", "the Kiln, with the cinders"],
      ["Storm Ruler", "sword", "Yhorm"], ["Pyromancy Flame", "flame", "pyromancies"], ["Coiled Sword", "sword", "the first bonfire"]]],
    ["Keys", [["Tower Key", "key", "Bell Tower"], ["Cell Key", "key", "Greirat"], ["Jailbreaker's Key", "key", "Irithyll Dungeon"], ["Old Cell Key", "key", "Siegward's cell"],
      ["Jailer's Key Ring", "key", "Karla"], ["Lift Chamber Key", "key", "High Wall"]]],
    ["Ashes of Ariandel & The Ringed City", [["Contraption Key", "key", "Ariandel Chapel"], ["Small Envoy Banner", "banner", "the Ringed City"]], "dlc"],
    ["Scrolls & tomes", [["Sage's Scroll", "scroll"], ["Golden Scroll", "scroll"], ["Logan's Scroll", "scroll"], ["Crystal Scroll", "scroll"],
      ["Braille Divine Tome of Carim", "tome"], ["Braille Divine Tome of Lothric", "tome"], ["Deep Braille Divine Tome", "tome"], ["Londor Braille Divine Tome", "tome"],
      ["Carthus Pyromancy Tome", "tome"], ["Great Swamp Pyromancy Tome", "tome"], ["Izalith Pyromancy Tome", "tome"], ["Quelana Pyromancy Tome", "tome"], ["Grave Warden Pyromancy Tome", "tome"]], "small"],
    ["Ashes", [["Mortician's Ashes", "ashes"], ["Dreamchaser's Ashes", "ashes"], ["Paladin's Ashes", "ashes"], ["Grave Warden's Ashes", "ashes"], ["Prisoner Chief's Ashes", "ashes"],
      ["Xanthous Ashes", "ashes"], ["Dragon Chaser's Ashes", "ashes"], ["Easterner's Ashes", "ashes"], ["Captain's Ashes", "ashes"]], "small"]];
  const AREA_BY = new Map(AREAS.map(a => [a.k, a]));
  const areaKey = name => { const p = name.split(":")[0]; return AREA_BY.has(p) ? p : "FS"; };

  /* ---------- state ---------- */
  const cache = new Map();
  function model(t){
    const key = t.slot + "|" + t.checked.length + "|" + t.items.length + "|" + (t.inLogic ? t.inLogic.size : -1) + "|" + (t.inLogicMaybe ? t.inLogicMaybe.size : -1);
    if(cache.has(key)) return cache.get(key);
    const logic = t.inLogic, maybe = t.inLogicMaybe, A = new Map(AREAS.map(a => [a.k, { a, total:0, done:0, ready:[], maybe:[], left:0 }]));
    const locByName = new Map();
    for(const l of t.locations){
      const s = A.get(areaKey(l.name)); locByName.set(l.name, l);
      s.total++;
      if(l.done){ s.done++; continue; }
      s.left++;
      if(logic && logic.has(l.id)) s.ready.push(l);
      else if(maybe && maybe.has(l.id)) s.maybe.push(l);
    }
    const bosses = BOSSES.map(([k, name, loc, lord]) => {
      const l = locByName.get(loc);
      return { k, name, loc, lord, l, slain:!!(l && l.done), ready:!!(l && !l.done && logic && logic.has(l.id)), maybe:!!(l && !l.done && maybe && maybe.has(l.id)) };
    }).filter(b => b.l);
    const ready = [...A.values()].reduce((n, s) => n + s.ready.length, 0), maybeN = [...A.values()].reduce((n, s) => n + s.maybe.length, 0);
    const m = { A, bosses, locByName, logic:!!logic, ready, maybe:maybeN, done:t.locations.filter(l => l.done).length, total:t.locations.length,
      dlc:[...A.values()].some(s => s.a.dlc && s.total) };
    cache.set(key, m); if(cache.size > 20) cache.delete(cache.keys().next().value);
    return m;
  }
  const stateOf = (t, m, s) => !s.total ? "none" : s.done === s.total ? "done" : s.ready.length ? "go" : s.maybe.length ? "maybe" : m.logic ? "shut" : "plain";
  const strip = n => n.replace(/^[A-Z0-9]+:\s*/, "");
  const yhormAt = t => { const y = (t.slotData || {}).yhorm; return y ? String(y).replace(/\s+\d+$/, "") : null; };
  // the world's boss names, where they differ from the ones shown here
  const BOSS_ALIAS = { "Consumed King Oceiros":"Oceiros, the Consumed King", "King of the Storm":"The Nameless King", "Nameless King":"The Nameless King",
    "Lothric, Younger Prince":"Lothric and Lorian", "Lorian, Elder Prince":"Lothric and Lorian", "Champion's Gravetender and Gravetender Greatwolf":"Champion's Gravetender",
    "Blackflame Friede":"Sister Friede", "Slave Knight Gael 1":"Slave Knight Gael", "Slave Knight Gael 2":"Slave Knight Gael", "Lords of Cinder":"Soul of Cinder" };

  /* ---------- banner ---------- */
  function banner(t, m){
    const slain = m.bosses.filter(b => b.slain).length, cinders = CINDERS.filter(c => t.has(c[0])).length;
    const embers = Array.from({ length:14 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--d:${(i * 1.37) % 7}s;--x:${(i % 5 - 2) * 9}px"></i>`).join("");
    return `<header class="${PF}-banner${t.goal ? " won" : t.logicGoal ? " goal" : ""}">
      <div class="${PF}-embers" aria-hidden="true">${embers}</div>
      ${bonfire(t.goal ? "done" : "lit big")}
      <div class="${PF}-title"><small>Archipelago · Dark Souls III</small><h2>${t.goal ? "The fire is linked" : "Ashen One"}</h2>
        <p>${t.goal ? "Goal complete: the Soul of Cinder has fallen." : `Goal: return the Lords of Cinder to their thrones and defeat the Soul of Cinder. <b>${cinders}/4</b> cinders.`}
        ${!t.goal && t.logicGoal ? ` <b class="${PF}-hot">Everything you need is in reach.</b>` : ""}</p>
        ${m.logic ? "" : `<p class="${PF}-note">${t.logicNote ? esc(t.logicNote) : `"Ready now" needs exact logic on the server: run <code>tracker update</code> in the console.`}</p>`}</div>
      <div class="${PF}-nums">
        ${m.logic ? `<div class="go"><b>${m.ready}</b><span>ready now</span></div>` : ""}
        ${m.maybe ? `<div class="mb"><b>${m.maybe}</b><span>maybe</span></div>` : ""}
        <div><b>${m.done}<em>/${m.total}</em></b><span>checks</span></div>
        <div><b>${slain}<em>/${m.bosses.length}</em></b><span>bosses</span></div></div></header>`;
  }

  /* ---------- the map ---------- */
  let openArea = null;
  function toggle(e){
    if(e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    const hot = e.target.closest && e.target.closest(`.${PF}-fire`);
    if(hot && e.target.closest(`.${PF}-pop`) && e.type === "click") return;
    if(e.type === "keydown"){ if(!hot) return; e.preventDefault(); }
    const k = hot ? hot.dataset.k : null;
    openArea = k && openArea !== k ? k : null;
    for(const h of document.querySelectorAll(`.${PF}-fire`)){ const on = h.dataset.k === openArea; h.classList.toggle("open", on); h.setAttribute("aria-expanded", on); }
  }
  document.addEventListener("click", toggle);
  document.addEventListener("keydown", toggle);

  function needs(t, m, a){
    const items = (a.items || []).map(n => { const on = t.has(n); return `<li class="${on ? "on" : ""}"${on ? "" : t.hint([n], n)}>${icon(on ? "soul" : "lock", 14)}${esc(n.replace("Cinders of a Lord - ", "Cinders: "))}</li>`; });
    const bosses = (a.bosses || []).map(loc => { const b = BOSS_BY_LOC.get(loc), l = m.locByName.get(loc), on = l && l.done;
      return `<li class="${on ? "on" : ""}">${icon(on ? "soul" : "skull", 14)}${esc(b ? b[1] : strip(loc))} slain</li>`; });
    const via = a.via ? [`<li class="${(m.A.get(a.via) || {}).done ? "on" : ""}">${icon("flame", 14)}through ${esc(AREA_BY.get(a.via).n)}</li>`] : [];
    const all = items.concat(bosses, via);
    return all.length ? `<ul class="${PF}-need">${all.join("")}</ul>` : "";
  }
  function pop(t, m, s, x, y){
    const a = s.a, bosses = m.bosses.filter(b => b.k === a.k), st = stateOf(t, m, s);
    const list = (arr, cls) => arr.slice(0, 9).map(l => `<li class="${cls}">${esc(strip(l.name))}</li>`).join("") + (arr.length > 9 ? `<li class="more">+${arr.length - 9} more</li>` : "");
    return `<div class="${PF}-pop${x > 58 ? " l" : x < 22 ? " r" : ""}${y > 55 ? " u" : ""}"><header><b>${esc(a.n)}</b><span>${s.ready.length ? `<em>${s.ready.length} ready</em> · ` : ""}${s.maybe.length ? `<i>${s.maybe.length} maybe</i> · ` : ""}${s.done}/${s.total} done</span></header>
      ${bosses.length ? `<div class="${PF}-pboss">${bosses.map(b => `<span class="${b.slain ? "slain" : b.ready ? "go" : b.maybe ? "mb" : ""}">${icon(b.slain ? "soul" : "skull", 15)}${esc(b.name)}</span>`).join("")}</div>` : ""}
      ${s.ready.length ? `<ul class="${PF}-plist">${list(s.ready, "go")}</ul>` : ""}
      ${s.maybe.length ? `<ul class="${PF}-plist">${list(s.maybe, "mb")}</ul>` : ""}
      ${st === "done" ? `<p class="${PF}-quiet">Every check here is done.</p>` : ""}
      ${st === "shut" || st === "plain" || (st === "maybe" && !s.ready.length) ? `${st === "shut" ? `<p class="${PF}-quiet">Nothing reachable here yet. The way in:</p>` : `<p class="${PF}-quiet">The way in:</p>`}${needs(t, m, a) || `<p class="${PF}-quiet">Open from the start.</p>`}` : ""}</div>`;
  }
  function renderMap(t){
    const m = model(t), shown = AREAS.filter(a => m.A.get(a.k).total);
    const pos = new Map(shown.map(a => [a.k, a]));
    const lines = LINKS.filter(([p, q]) => pos.has(p) && pos.has(q)).map(([p, q, far]) => {
      const A = pos.get(p), B = pos.get(q), reached = x => x.done || x.ready.length;
      return `<line class="${far ? "far" : ""}${reached(m.A.get(p)) && reached(m.A.get(q)) ? " lit" : ""}" x1="${A.x * 10}" y1="${A.y * 6}" x2="${B.x * 10}" y2="${B.y * 6}"/>`;
    }).join("");
    const fires = shown.map(a => {
      const s = m.A.get(a.k), st = stateOf(t, m, s), open = openArea === a.k;
      const sub = st === "done" ? "kindled" : s.ready.length ? `${s.ready.length} ready` : s.maybe.length ? `${s.maybe.length} maybe` : st === "shut" ? (s.done ? "nothing ready" : "out of reach") : `${s.done}/${s.total}`;
      return `<div class="${PF}-fire ${st}${a.dlc ? " dlc" : ""}${open ? " open" : ""}" data-k="${a.k}" style="left:${a.x}%;top:${a.y}%" tabindex="0" role="button" aria-expanded="${open}" aria-label="${esc(a.n)}: ${s.done} of ${s.total} done${s.ready.length ? `, ${s.ready.length} ready now` : ""}">
        <span class="${PF}-node">${bonfire(st === "go" ? "lit" : st === "maybe" ? "low" : st === "done" ? "done" : "cold")}${s.ready.length ? `<em class="${PF}-cnt">${s.ready.length}</em>` : ""}</span>
        <strong>${esc(a.n)}</strong><small>${sub}</small>${pop(t, m, s, a.x, a.y)}</div>`;
    }).join("");
    const legend = `<p class="${PF}-legend"><span class="go">burning: checks ready now</span>${m.maybe ? `<span class="mb">low flame: maybe, depending on Late Basin / Late DLC</span>` : ""}<span class="done">golden: all done</span><span class="cold">cold: out of reach</span><span>hover or tap a bonfire</span></p>`;
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      <section class="${PF}-mapwrap"><div class="${PF}-map"><div class="${PF}-mist" aria-hidden="true"></div>
        <svg class="${PF}-roads" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${fires}</div></section>
      ${legend}${readyList(t, m)}</div>`;
  }
  function readyList(t, m){
    const areas = AREAS.map(a => m.A.get(a.k)).filter(s => s.ready.length || s.maybe.length);
    if(!m.logic) return "";
    if(!areas.length) return `<section class="${PF}-ready"><h3>Ready now</h3><p class="${PF}-quiet">Nothing reachable right now. Wait for more items, or ask for a hint.</p></section>`;
    return `<section class="${PF}-ready"><h3>Ready now <small>${m.ready} check${m.ready === 1 ? "" : "s"} you can do${m.maybe ? `, ${m.maybe} maybe` : ""}</small></h3><div class="${PF}-cols">
      ${areas.map(s => `<details class="${PF}-area"${s.ready.length + s.maybe.length <= 8 ? " open" : ""}><summary>${bonfire(s.ready.length ? "lit" : "low")}<b>${esc(s.a.n)}</b><span>${s.ready.length ? `<em>${s.ready.length}</em>` : ""}${s.maybe.length ? `<i>${s.maybe.length}?</i>` : ""}</span></summary>
        <ul>${s.ready.map(l => `<li>${esc(strip(l.name))}</li>`).join("")}${s.maybe.map(l => `<li class="mb">${esc(strip(l.name))}</li>`).join("")}</ul></details>`).join("")}</div>
      ${m.maybe ? `<p class="${PF}-quiet">"Maybe" checks are in logic only if your Late Basin of Vows / Late DLC settings allow it: the server isn't told those.</p>` : ""}</section>`;
  }

  /* ---------- Firelink Shrine ---------- */
  function renderShrine(t){
    const m = model(t), yh = yhormAt(t), kiln = t.has("Transposing Kiln");
    const thrones = CINDERS.map(([item, lord, k]) => {
      const on = t.has(item), b = m.bosses.find(x => x.k === k && x.lord), st = on ? "on" : b && b.ready ? "go" : "";
      return `<div class="${PF}-throne ${st}"${on ? "" : t.hint([item], item)}><span class="${PF}-seat">${icon("throne", 64)}<i class="${PF}-cinder">${icon("flame", 26)}</i></span>
        <b>${esc(lord)}</b><small>${on ? "Cinders returned" : b && b.slain ? "Slain, cinders elsewhere" : b && b.ready ? "Can be fought now" : "Still out there"}</small></div>`;
    }).join("");
    const kilnTile = `<div class="${PF}-throne kiln ${kiln ? "on" : ""}"${kiln ? "" : t.hint(["Transposing Kiln"], "Transposing Kiln")}><span class="${PF}-seat">${icon("kiln", 56)}</span><b>Transposing Kiln</b><small>${kiln ? "In hand" : "Needed for the Kiln"}</small></div>`;
    const groups = KEYS.filter(g => g[2] !== "dlc" || m.dlc).map(([title, list, kind]) => `<section class="${PF}-keys ${kind || ""}"><h3>${esc(title)}</h3><div>${list.map(([n, ic, why]) => {
      const on = t.has(n);
      return `<span class="${PF}-key${on ? " on" : ""}"${on ? "" : t.hint([n], n)} title="${esc(n + (why ? ` · opens ${why}` : ""))}">${icon(ic, kind === "small" ? 18 : 26)}<b>${esc(n)}</b>${why && kind !== "small" ? `<small>${esc(why)}</small>` : ""}</span>`; }).join("")}</div></section>`).join("");
    const bosses = m.bosses.map(b => {
      const st = b.slain ? "slain" : b.ready ? "go" : b.maybe ? "mb" : m.logic ? "fog" : "";
      return `<li class="${PF}-boss ${st}${b.lord ? " lord" : ""}"><span class="${PF}-orb">${icon(b.slain ? "soul" : b.ready ? "sword" : "fog", 22)}</span><div><b>${esc(b.name)}</b><small>${esc(AREA_BY.get(b.k).n)}${yh && (BOSS_ALIAS[yh] || yh) === b.name ? ` · <span class="${PF}-yh">Yhorm waits here</span>` : ""}</small></div>
        <em>${b.slain ? "slain" : b.ready ? "ready" : b.maybe ? "maybe" : m.logic ? "beyond the fog" : ""}</em></li>`;
    }).join("");
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      <section class="${PF}-shrine"><h3>Thrones of the Lords of Cinder</h3><div class="${PF}-thrones">${thrones}${kilnTile}</div>
        ${yh ? `<p class="${PF}-yhorm">${icon("eye", 18)} Enemies are randomized: <b>Yhorm the Giant</b> waits where <b>${esc(BOSS_ALIAS[yh] || yh)}</b> should be. Bring the <span${t.has("Storm Ruler") ? "" : t.hint(["Storm Ruler"], "Storm Ruler")}>Storm Ruler</span>${t.has("Storm Ruler") ? " (you have it)" : ""}.</p>` : ""}</section>
      <div class="${PF}-keygrid">${groups}</div>
      <section class="${PF}-bosses"><h3>Boss souls <small>${m.bosses.filter(b => b.slain).length} of ${m.bosses.length} slain</small></h3><ul>${bosses}</ul></section></div>`;
  }

  APTracker.register({
    game:"Dark Souls III",
    slotData:true,
    tabs:[{ id:"ds3-map", label:"Lothric", render:renderMap }, { id:"ds3-shrine", label:"Firelink Shrine", render:renderShrine }],
    checksLabel:"Checks by area",
    locationGroup:n => AREA_BY.get(areaKey(n)).n,
    groupOrder:AREAS.map(a => a.n),
    card(t){
      const m = model(t);
      return `${m.logic ? `${m.ready} ready now · ` : ""}${CINDERS.filter(c => t.has(c[0])).length}/4 cinders · ${m.bosses.filter(b => b.slain).length}/${m.bosses.length} bosses`;
    }
  });
})();
