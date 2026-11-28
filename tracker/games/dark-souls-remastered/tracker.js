/* Dark Souls Remastered tracker (ArsonAssassin's DSAP world, game "Dark Souls Remastered").
   Lordran as a cross-section, from Anor Londo's golden sky down to the fires of Lost Izalith: each area's bonfire burns
   when it has checks you can do right now, glows gold once everything there is done, and sits cold while it's still out
   of reach. Hover or tap one for what's ready there and, if it's locked, what opens it. A second tab is the Firelink
   Altar: the Lordvessel with its four Lord Souls, the keys, fog wall keys and bonfire warps.
   What's in logic comes from Archipelago itself: the relay rebuilds the player's world from slot data (relay/ap_logic.py).
   Boss kills are only events inside the world, never sent to the server, so bosses show through their fog walls (when
   those are checks) and through the Lord Souls you hold. Icons are drawn for this tracker. */
(() => {
  const esc = APTracker.esc, PF = "ds1";
  // animations restart whenever the page re-renders: start each at the phase the clock says it's in (see style.css)
  const NOW = () => (Date.now() / 1000 % 86400).toFixed(2);

  /* ---------- icons (original, 24×24) ---------- */
  const P = {
    soul:"M12 2.5c2.6 3 5.5 5.6 5.5 10a5.5 5.5 0 0 1-11 0c0-2.6 1.2-4.4 2.6-5.6-.2 2.4.8 3.8 2.2 4.1-.6-3 .2-5.6.7-8.5zM12 13.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z",
    key:"M7.5 6a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2.7a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM11.5 9.5h10V13h-2v3h-3v-3h-5z",
    skull:"M12 2.5c-4.7 0-8 3.3-8 7.6 0 2.5 1.2 4.3 2.8 5.4V19h2.4v-2h1.6v2h2.4v-2h1.6v2h2.4v-3.5c1.6-1.1 2.8-2.9 2.8-5.4 0-4.3-3.3-7.6-8-7.6zM8.8 9a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zm6.4 0a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z",
    lantern:"M10 2h4v2h2.5l1 3h-11l1-3H10zM7 8h10v10.5a3.5 3.5 0 0 1-3.5 3.5h-3A3.5 3.5 0 0 1 7 18.5zm5 2.5c-1.6 2-2.5 3.4-2.5 4.8a2.5 2.5 0 0 0 5 0c0-1.4-.9-2.8-2.5-4.8z",
    doll:"M12 2.5a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM8 10h8l2 6h-3l.8 5.5h-3L12 18l-.8 3.5h-3L9 16H6z",
    ring:"M12 7a7.25 7.25 0 1 1 0 14.5A7.25 7.25 0 0 1 12 7zm0 3a4.25 4.25 0 1 0 0 8.5 4.25 4.25 0 0 0 0-8.5zM9 2h6l-3 4z",
    pendant:"M7 2.5l5 6 5-6h2l-5.3 7.2a5.5 5.5 0 1 1-3.4 0L5 2.5zm5 9.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
    crest:"M12 2l8 3v6c0 5.2-3.4 9.3-8 11-4.6-1.7-8-5.8-8-11V5zm0 4.5L8 9v3.5c0 2.6 1.6 4.8 4 6 2.4-1.2 4-3.4 4-6V9z",
    vessel:"M6 3h12v2.5h-1.5V8c2.8 1.3 4.5 3.9 4.5 7 0 4-3.6 6.5-9 6.5S3 19 3 15c0-3.1 1.7-5.7 4.5-7V5.5H6zm6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
    flame:"M12 1.5c1.6 4 6 5.8 6 11a6 6 0 0 1-12 0c0-2.8 1.4-4.6 3-5.8 0 2.8 1.2 4.3 2.8 4.3 0-3.2-1.6-5.8.2-9.5z",
    sword:"M12 1.5l1.6 2.2V14h3.6v2.3h-3.6v5.7h-3.2v-5.7H6.8V14h3.6V3.7z",
    fog:"M2.5 6.5c3 0 3-1.8 6.3-1.8s3.3 1.8 6.4 1.8 3.2-1.8 6.3-1.8v3c-3.1 0-3.2 1.8-6.3 1.8S11.9 7.7 8.8 7.7 5.5 9.5 2.5 9.5zm0 5.5c3 0 3-1.8 6.3-1.8s3.3 1.8 6.4 1.8 3.2-1.8 6.3-1.8v3c-3.1 0-3.2 1.8-6.3 1.8s-3.3-1.8-6.4-1.8-3.3 1.8-6.3 1.8zm0 5.5c3 0 3-1.8 6.3-1.8s3.3 1.8 6.4 1.8 3.2-1.8 6.3-1.8v3c-3.1 0-3.2 1.8-6.3 1.8s-3.3-1.8-6.4-1.8-3.3 1.8-6.3 1.8z",
    box:"M3 7.5L12 3l9 4.5v10L12 22l-9-4.5zm2.5 2.2v6.3l5.3 2.7v-6.3zm13 0l-5.3 2.7v6.3l5.3-2.7z",
    lock:"M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11.5h-13V10zm2.5 0h5V7.5a2.5 2.5 0 0 0-5 0z",
    bell:"M12 2.5a1.5 1.5 0 0 1 1.5 1.5v.7c3 .8 5 3.5 5 6.8v4.5l2 2.5v1.5h-17V18l2-2.5V11c0-3.3 2-6 5-6.8V4A1.5 1.5 0 0 1 12 2.5zm-2.5 18h5a2.5 2.5 0 0 1-5 0z",
    estus:"M9.5 2.5h5V4h-.8v3.3c3.2 1 5.3 3.7 5.3 7.2a7 7 0 0 1-14 0c0-3.5 2.1-6.2 5.3-7.2V4h-.8z",
    crown:"M2.5 7.5l4.5 3.3L12 4l5 6.8 4.5-3.3-2.2 11.5H4.7zM5 20.3h14V22H5z"
  };
  const icon = (k, size, cls) => `<svg class="${PF}-i${cls ? " " + cls : ""}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${P[k] || P.soul}" fill-rule="evenodd"/></svg>`;
  // a bonfire: a coiled sword in a mound of ash and bones, with three tongues of flame that flicker when it's lit
  const bonfire = (cls = "") => `<svg class="${PF}-bf ${cls}" viewBox="0 0 64 64" aria-hidden="true">
    <ellipse class="glow" cx="32" cy="44" rx="26" ry="16"/>
    <g class="flames"><path class="f1" d="M32 10c5 9 13 14 13 25a13 13 0 0 1-26 0c0-6 3-10 6.5-12.5 0 5.5 2.5 8.5 5.5 8.5 0-7-3.5-12 1-21z"/>
      <path class="f2" d="M24 22c2 6 7 9 7 16a7 7 0 0 1-14 0c0-4 2.5-6.5 4.5-8 0 2 1 3.5 2.5 3.5 0-4-1.5-7.5 0-11.5z"/>
      <path class="f3" d="M41 20c3 6 7 9 7 16a7 7 0 0 1-14 0c0-4 2-6.8 4-8.2.2 2.3 1.2 3.7 2.6 3.7-.4-4.2-1.4-7.5.4-11.5z"/></g>
    <path class="sword" d="M30.6 8h2.8v30h-2.8zM26 13h12v2.4H26zM31 4.5h2l.6 3.5h-3.2z"/>
    <path class="coil" d="M28 22l8 3M28 27l8 3M28 32l8 3" />
    <path class="ash" d="M8 50c3-6 10-9 24-9s21 3 24 9c-6 4-15 5.5-24 5.5S14 54 8 50z"/>
    <path class="bone" d="M14 47l7-2.5M44 45l6 2.5M24 51.5l4-1.5"/></svg>`;

  /* ---------- Lordran ---------- */
  // x, y: where the area sits on the cross-section (% of the box; up is up). items/way: what lets you in, for the card
  const AREAS = [
    { k:"UA", n:"Northern Undead Asylum", x:6, y:9, items:["Dungeon Cell Key", "Undead Asylum F2 East Key", "Big Pilgrim's Key"] },
    { k:"KoFF", n:"Kiln of the First Flame", x:21, y:12, items:["Lordvessel", "Lord Soul (Nito)", "Lord Soul (Bed of Chaos)", "Bequeathed Lord Soul Shard (Four Kings)", "Bequeathed Lord Soul Shard (Seath)"], way:"both Bells rung, then Frampt" },
    { k:"UP", n:"Undead Parish", x:40, y:21, way:"past the Taurus Demon" },
    { k:"SF", n:"Sen's Fortress", x:52, y:9, way:"both Bells of Awakening rung (Bell Gargoyles and Quelaag)" },
    { k:"AL", n:"Anor Londo", x:66, y:6, way:"past the Iron Golem" },
    { k:"PW", n:"Painted World", x:80, y:9, items:["Peculiar Doll"] },
    { k:"DA", n:"The Duke's Archives", x:90, y:22, items:["Lordvessel"], way:"the Lordvessel placed (after Ornstein and Smough)" },
    { k:"CC", n:"Crystal Cave", x:90, y:38, items:["Archive Tower Giant Door Key"] },
    { k:"UB", n:"Undead Burg", x:30, y:33, keys:["Basement Key", "Residence Key", "Watchtower Basement Key", "Master Key"] },
    { k:"FS", n:"Firelink Shrine", x:15, y:45 },
    { k:"DG", n:"Darkroot Garden", x:62, y:31, keys:["Crest of Artorias"], way:"through the Parish" },
    { k:"DB", n:"Darkroot Basin", x:55, y:47, items:["Watchtower Basement Key"], alt:"Master Key", way:"or down from Darkroot Garden" },
    { k:"SG", n:"Sanctuary Garden", x:70, y:52, items:["Broken Pendant"], dlc:true, way:"Dusk rescued, then the portal in Darkroot Basin" },
    { k:"RW", n:"Royal Wood", x:80, y:58, dlc:true, way:"past the Sanctuary Guardian" },
    { k:"OT", n:"Oolacile Township", x:91, y:64, keys:["Crest Key", "Skull Lantern"], dlc:true, way:"past Knight Artorias" },
    { k:"CotA", n:"Chasm of the Abyss", x:88, y:81, dlc:true, way:"through Oolacile Township" },
    { k:"NL", n:"New Londo Ruins", x:6, y:58, keys:["Key to the Seal", "Key to New Londo Ruins"] },
    { k:"TA", n:"The Abyss", x:7, y:80, items:["Key to the Seal", "Covenant of Artorias"] },
    { k:"TC", n:"The Catacombs", x:21, y:66 },
    { k:"TotG", n:"Tomb of the Giants", x:18, y:89, items:["Skull Lantern"], way:"past Pinwheel" },
    { k:"DE", n:"The Depths", x:34, y:55, items:["Basement Key", "Key to Depths"], keys:["Sewer Chamber Key"] },
    { k:"BT", n:"Blighttown", x:41, y:72, items:["Blighttown Key"], way:"or in through the Valley of the Drakes" },
    { k:"VotD", n:"Valley of the Drakes", x:56, y:66, way:"from Darkroot Basin or Blighttown", keys:["Key to New Londo Ruins"] },
    { k:"GH", n:"The Great Hollow", x:55, y:83, way:"down from Blighttown" },
    { k:"ASH", n:"Ash Lake", x:67, y:93, way:"at the bottom of the Great Hollow" },
    { k:"DR", n:"Demon Ruins", x:41, y:89, way:"past Quelaag" },
    { k:"LI", n:"Lost Izalith", x:30, y:96, items:["Orange Charred Ring", "Lordvessel"], way:"past the Centipede Demon" }
  ];
  const ALIAS = { UA2:"UA", FA:"FS", OS:"SG" };
  const LINKS = [["UA", "FS", "far"], ["FS", "KoFF", "far"], ["FS", "UB"], ["FS", "TC"], ["FS", "NL"], ["UB", "UP"], ["UB", "DE"], ["UB", "DB"], ["UP", "DG"], ["UP", "SF"],
    ["SF", "AL"], ["AL", "PW", "far"], ["AL", "DA"], ["DA", "CC"], ["DG", "DB"], ["DB", "VotD"], ["DB", "SG", "far"], ["SG", "RW"], ["RW", "OT"], ["OT", "CotA"],
    ["NL", "TA"], ["NL", "VotD"], ["DE", "BT"], ["BT", "VotD"], ["BT", "GH"], ["GH", "ASH"], ["BT", "DR"], ["DR", "LI"], ["TC", "TotG"]];
  // bosses by area, with their fog wall check when Boss Fogwall Sanity makes it one
  const BOSSES = [["UA", "Asylum Demon"], ["UB", "Taurus Demon"], ["UB", "Capra Demon"], ["UP", "Bell Gargoyles"], ["UA", "Stray Demon"], ["DE", "Gaping Dragon"],
    ["BT", "Chaos Witch Quelaag", "Quelaag"], ["DG", "Moonlight Butterfly"], ["DG", "Great Grey Wolf Sif"], ["SF", "Iron Golem"], ["AL", "Ornstein and Smough"], ["AL", "Gwyndolin"],
    ["PW", "Crossbreed Priscilla"], ["TA", "Four Kings", null, "NL"], ["DA", "Seath the Scaleless", "Seath First Encounter"], ["DR", "Ceaseless Discharge"], ["DR", "Demon Firesage"],
    ["DR", "Centipede Demon"], ["LI", "Bed of Chaos"], ["TC", "Pinwheel"], ["TotG", "Gravelord Nito", "Nito"], ["KoFF", "Gwyn, Lord of Cinder", "Gwyn"],
    ["SG", "Sanctuary Guardian"], ["RW", "Knight Artorias", "Artorias"], ["RW", "Black Dragon Kalameet"], ["CotA", "Manus, Father of the Abyss", "Manus"]]
    .map(([k, name, fog, fk]) => ({ k, name, fog:`${fk || k}: Boss Fog Wall - ${fog || name}` }));
  const LORDS = [["Lord Soul (Nito)", "Gravelord Nito", "TotG"], ["Lord Soul (Bed of Chaos)", "the Bed of Chaos", "LI"],
    ["Bequeathed Lord Soul Shard (Four Kings)", "the Four Kings", "TA"], ["Bequeathed Lord Soul Shard (Seath)", "Seath the Scaleless", "CC"]];
  const KEYS = [
    ["The way on", [["Lordvessel", "vessel", "the Kiln, warping, the Archives"], ["Peculiar Doll", "doll", "the Painted World"], ["Skull Lantern", "lantern", "Tomb of the Giants"],
      ["Orange Charred Ring", "ring", "Lost Izalith"], ["Covenant of Artorias", "ring", "the Abyss"], ["Crest of Artorias", "crest", "Sif's forest"],
      ["Broken Pendant", "pendant", "Oolacile"], ["Master Key", "key", "many doors"]]],
    ["Keys", [["Dungeon Cell Key", "key"], ["Undead Asylum F2 East Key", "key"], ["Big Pilgrim's Key", "key"], ["Undead Asylum F2 West Key", "key"], ["Basement Key", "key"],
      ["Residence Key", "key"], ["Watchtower Basement Key", "key"], ["Key to Depths", "key"], ["Sewer Chamber Key", "key"], ["Blighttown Key", "key"],
      ["Key to New Londo Ruins", "key"], ["Key to the Seal", "key"], ["Cage Key", "key"], ["Mystery Key", "key"], ["Annex Key", "key"],
      ["Archive Tower Cell Key", "key"], ["Archive Prison Extra Key", "key"], ["Archive Tower Giant Door Key", "key"], ["Archive Tower Giant Cell Key", "key"], ["Crest Key", "key"]], "small"],
    ["Comforts of the shrine", [["Estus Flask", "estus"], ["Rite of Kindling", "flame"], ["Weapon Smithbox", "box"], ["Armor Smithbox", "box"], ["Repairbox", "box"], ["Bottomless Box", "box"]], "small"]];
  const AREA_BY = new Map(AREAS.map(a => [a.k, a]));
  const areaKey = name => { const p = name.split(":")[0]; const k = ALIAS[p] || p; return AREA_BY.has(k) ? k : name.startsWith("Oolacile") ? "OT" : "FS"; };
  const opts = t => (t.slotData || {}).options || {};

  /* ---------- state ---------- */
  const cache = new Map();
  function model(t){
    const key = t.slot + "|" + t.checked.length + "|" + t.items.length + "|" + (t.inLogic ? t.inLogic.size : -1);
    if(cache.has(key)) return cache.get(key);
    const logic = t.inLogic, A = new Map(AREAS.map(a => [a.k, { a, total:0, done:0, ready:[], left:0 }]));
    const locByName = new Map();
    for(const l of t.locations){
      const s = A.get(areaKey(l.name)); locByName.set(l.name, l);
      s.total++;
      if(l.done){ s.done++; continue; }
      s.left++;
      if(logic && logic.has(l.id)) s.ready.push(l);
    }
    const bosses = BOSSES.map(b => { const l = locByName.get(b.fog);
      return { ...b, l, passed:!!(l && l.done), ready:!!(l && !l.done && logic && logic.has(l.id)) }; });
    const ready = [...A.values()].reduce((n, s) => n + s.ready.length, 0);
    const m = { A, bosses, fogs:bosses.some(b => b.l), locByName, logic:!!logic, ready, done:t.locations.filter(l => l.done).length, total:t.locations.length,
      dlc:[...A.values()].some(s => s.a.dlc && s.total) };
    cache.set(key, m); if(cache.size > 20) cache.delete(cache.keys().next().value);
    return m;
  }
  const stateOf = (m, s) => !s.total ? "none" : s.done === s.total ? "done" : s.ready.length ? "go" : m.logic ? "shut" : "plain";
  const strip = n => n.replace(/^[A-Za-z0-9]+:\s*/, "");
  const lordsHeld = t => LORDS.filter(l => t.has(l[0])).length;

  /* ---------- banner ---------- */
  function banner(t, m){
    const allBosses = opts(t).goal_condition === "all_bosses", lords = lordsHeld(t), vessel = t.has("Lordvessel");
    const embers = Array.from({ length:14 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--d:${(i * 1.37) % 7}s;--x:${(i % 5 - 2) * 9}px"></i>`).join("");
    return `<header class="${PF}-banner${t.goal ? " won" : t.logicGoal ? " goal" : ""}">
      <div class="${PF}-embers" aria-hidden="true">${embers}</div>
      ${bonfire(t.goal ? "done" : "lit big")}
      <div class="${PF}-title"><small>Archipelago · Dark Souls Remastered</small><h2>${t.goal ? "The First Flame burns on" : "Chosen Undead"}</h2>
        <p>${t.goal ? (allBosses ? "Goal complete: every great soul in Lordran has fallen." : "Goal complete: Gwyn, Lord of Cinder, has fallen.")
          : allBosses ? `Goal: defeat every boss in Lordran${m.dlc ? " and Oolacile" : ""}.`
          : `Goal: fill the Lordvessel and defeat Gwyn. <b>${vessel ? "Lordvessel in hand" : "No Lordvessel yet"}</b> · <b>${lords}/4</b> Lord Souls.`}
        ${!t.goal && t.logicGoal ? ` <b class="${PF}-hot">Everything you need is in reach.</b>` : ""}</p>
        ${m.logic ? "" : `<p class="${PF}-note">${t.logicNote ? esc(t.logicNote) : `"Ready now" needs exact logic on the server: run <code>tracker update</code> in the console.`}</p>`}</div>
      <div class="${PF}-nums">
        ${m.logic ? `<div class="go"><b>${m.ready}</b><span>ready now</span></div>` : ""}
        <div><b>${m.done}<em>/${m.total}</em></b><span>checks</span></div>
        <div><b>${lords}<em>/4</em></b><span>Lord Souls</span></div></div></header>`;
  }

  /* ---------- the cross-section ---------- */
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

  const short = n => n.replace("Bequeathed Lord Soul Shard", "Lord Soul Shard");
  function needs(t, a){
    const item = (n, alt) => { const on = t.has(n) || (alt && t.has(alt));
      return `<li class="${on ? "on" : ""}"${on ? "" : t.hint(alt ? [n, alt] : [n], n)}>${icon(on ? "soul" : "lock", 14)}${esc(short(n))}${alt ? ` <small>or ${esc(alt)}</small>` : ""}</li>`; };
    const all = (a.items || []).map((n, i) => item(n, i === 0 ? a.alt : null));
    if(a.way) all.push(`<li class="way">${icon("flame", 14)}${esc(a.way)}</li>`);
    const keys = (a.keys || []).filter(n => !(a.items || []).includes(n));
    return (all.length ? `<ul class="${PF}-need">${all.join("")}</ul>` : `<p class="${PF}-quiet">Open from the start.</p>`)
      + (keys.length ? `<p class="${PF}-sub">Doors inside: ${keys.map(n => `<span class="${t.has(n) ? "on" : ""}">${esc(n)}</span>`).join(" · ")}</p>` : "");
  }
  function pop(t, m, s){
    const a = s.a, bosses = m.bosses.filter(b => b.k === a.k), st = stateOf(m, s);
    const list = arr => arr.slice(0, 9).map(l => `<li>${esc(strip(l.name))}</li>`).join("") + (arr.length > 9 ? `<li class="more">+${arr.length - 9} more</li>` : "");
    return `<div class="${PF}-pop${a.x > 58 ? " l" : a.x < 22 ? " r" : ""}${a.y > 55 ? " u" : ""}"><header><b>${esc(a.n)}</b><span>${s.ready.length ? `<em>${s.ready.length} ready</em> · ` : ""}${s.done}/${s.total} done</span></header>
      ${bosses.length ? `<div class="${PF}-pboss">${bosses.map(b => `<span class="${b.passed ? "slain" : b.ready ? "go" : ""}" title="${b.l ? (b.passed ? "Through the fog" : b.ready ? "Its fog wall is ready" : "Its fog wall is still out of reach") : ""}">${icon(b.passed ? "soul" : "skull", 15)}${esc(b.name)}</span>`).join("")}</div>` : ""}
      ${s.ready.length ? `<ul class="${PF}-plist">${list(s.ready)}</ul>` : ""}
      ${st === "done" ? `<p class="${PF}-quiet">Every check here is done.</p>` : ""}
      ${st === "shut" || st === "plain" ? `<p class="${PF}-quiet">${st === "shut" ? "Nothing reachable here yet. The way in:" : "The way in:"}</p>${needs(t, a)}` : ""}</div>`;
  }
  function renderMap(t){
    const m = model(t), shown = AREAS.filter(a => m.A.get(a.k).total);
    const pos = new Map(shown.map(a => [a.k, a]));
    const reached = x => x.done || x.ready.length;
    const lines = LINKS.filter(([p, q]) => pos.has(p) && pos.has(q)).map(([p, q, far]) => {
      const A = pos.get(p), B = pos.get(q);
      return `<line class="${far ? "far" : ""}${reached(m.A.get(p)) && reached(m.A.get(q)) ? " lit" : ""}" x1="${A.x * 10}" y1="${A.y * 6}" x2="${B.x * 10}" y2="${B.y * 6}"/>`;
    }).join("");
    const fires = shown.map(a => {
      const s = m.A.get(a.k), st = stateOf(m, s), open = openArea === a.k;
      const sub = st === "done" ? "kindled" : s.ready.length ? `${s.ready.length} ready` : st === "shut" ? (s.done ? "nothing ready" : "out of reach") : `${s.done}/${s.total}`;
      return `<div class="${PF}-fire ${st}${a.dlc ? " dlc" : ""}${open ? " open" : ""}" data-k="${a.k}" style="left:${a.x}%;top:${a.y}%" tabindex="0" role="button" aria-expanded="${open}" aria-label="${esc(a.n)}: ${s.done} of ${s.total} done${s.ready.length ? `, ${s.ready.length} ready now` : ""}">
        <span class="${PF}-node">${bonfire(st === "go" ? "lit" : st === "done" ? "done" : "cold")}${s.ready.length ? `<em class="${PF}-cnt">${s.ready.length}</em>` : ""}</span>
        <strong>${esc(a.n)}</strong><small>${sub}</small>${pop(t, m, s)}</div>`;
    }).join("");
    const legend = `<p class="${PF}-legend"><span class="go">burning: checks ready now</span><span class="done">golden: all done</span><span class="cold">cold: out of reach</span><span>hover or tap a bonfire</span></p>`;
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      <section class="${PF}-mapwrap"><div class="${PF}-map"><div class="${PF}-sky" aria-hidden="true"></div><div class="${PF}-lava" aria-hidden="true"></div>
        <span class="${PF}-depth up" aria-hidden="true">the heights</span><span class="${PF}-depth down" aria-hidden="true">the depths</span>
        <svg class="${PF}-roads" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${fires}</div></section>
      ${legend}${readyList(t, m)}</div>`;
  }
  function readyList(t, m){
    if(!m.logic) return "";
    const areas = AREAS.map(a => m.A.get(a.k)).filter(s => s.ready.length);
    if(!areas.length) return `<section class="${PF}-ready"><h3>Ready now</h3><p class="${PF}-quiet">Nothing reachable right now. Wait for more items, or ask for a hint.</p></section>`;
    return `<section class="${PF}-ready"><h3>Ready now <small>${m.ready} check${m.ready === 1 ? "" : "s"} you can do</small></h3><div class="${PF}-cols">
      ${areas.map(s => `<details class="${PF}-area"${s.ready.length <= 8 ? " open" : ""}><summary>${bonfire("lit")}<b>${esc(s.a.n)}</b><span><em>${s.ready.length}</em></span></summary>
        <ul>${s.ready.map(l => `<li>${esc(strip(l.name))}</li>`).join("")}</ul></details>`).join("")}</div></section>`;
  }

  /* ---------- Firelink Altar ---------- */
  function renderAltar(t){
    const m = model(t), o = opts(t), vessel = t.has("Lordvessel"), lords = lordsHeld(t);
    const sockets = LORDS.map(([item, who, k], i) => {
      const on = t.has(item), s = m.A.get(k), near = !on && s && s.ready.length;
      return `<div class="${PF}-sock sk${i}${on ? " on" : ""}${near ? " go" : ""}"${on ? "" : t.hint([item], short(item))}><span class="${PF}-orb">${icon("soul", 30)}</span>
        <b>${esc(short(item).replace(/ \(.+\)$/, ""))}</b><small>${esc(who)}${on ? "" : near ? ` · ${esc(AREA_BY.get(k).n)} has checks ready` : ""}</small></div>`;
    }).join("");
    const gwyn = m.bosses.find(b => b.k === "KoFF");
    const vesselTile = `<div class="${PF}-vessel${vessel ? " on" : ""}${vessel && lords === 4 ? " full" : ""}"${vessel ? "" : t.hint(["Lordvessel"], "Lordvessel")}>
      <span class="${PF}-cup">${icon("vessel", 84)}<i style="--f:${lords / 4}"></i></span><b>Lordvessel</b>
      <small>${!vessel ? "Not yet in hand" : lords === 4 ? "Filled: the Kiln is open" : `${lords} of 4 souls`}</small></div>`;
    const keyGroups = KEYS.map(([title, list, kind]) => `<section class="${PF}-keys ${kind || ""}"><h3>${esc(title)}</h3><div>${list.map(([n, ic, why]) => {
      const on = t.has(n);
      return `<span class="${PF}-key${on ? " on" : ""}"${on ? "" : t.hint([n], n)} title="${esc(n + (why ? ` · opens ${why}` : ""))}">${icon(ic, kind === "small" ? 18 : 26)}<b>${esc(n)}</b>${why && kind !== "small" ? `<small>${esc(why)}</small>` : ""}</span>`; }).join("")}</div></section>`);
    const chips = (title, names, strip2) => names.length ? `<section class="${PF}-keys small"><h3>${esc(title)} <small>${names.filter(n => t.has(n)).length} of ${names.length}</small></h3><div>${names.map(n => { const on = t.has(n);
      return `<span class="${PF}-key${on ? " on" : ""}"${on ? "" : t.hint([n], n)}>${icon(strip2 === "warp" ? "flame" : "fog", 16)}<b>${esc(n.replace(strip2 === "warp" ? "Bonfire Warp Unlock - " : /^(Boss )?Fog Wall Key - /, ""))}</b></span>`; }).join("")}</div></section>` : "";
    const fogNames = o.fogwall_sanity ? ["Northern Undead Asylum", "Undead Burg", "Undead Parish", "Darkroot Garden", "Depths Rat Room", "Lower Blighttown Entrance", "Ash Lake Entrance",
      "Sen's Fortress #1 (Outside Stairs)", "Sen's Fortress #2 (Upper Entrance)", "Anor Londo #1 (Rafters)", "Anor Londo #2 (Archers)", "Duke's Archives Courtyard Entrance",
      "Catacombs", "Tomb of the Giants", "New Londo (Upper)", "New Londo (Lower)", "Painted World"].map(n => "Fog Wall Key - " + n) : [];
    const bossFogNames = o.boss_fogwall_sanity ? ["Taurus Demon", "Capra Demon", "Gaping Dragon", "Quelaag", "Bell Gargoyles", "Iron Golem", "Ornstein and Smough", "Seath First Encounter",
      "Pinwheel", "Nito", "Four Kings", "Ceaseless Discharge", "Demon Firesage", "Centipede Demon", "Bed of Chaos", "Gwyn", ...(m.dlc ? ["Sanctuary Guardian", "Artorias", "Manus"] : []),
      "Gwyndolin", "Moonlight Butterfly", "Crossbreed Priscilla"].map(n => "Boss Fog Wall Key - " + n) : [];
    const warps = ["Firelink Shrine", "Sunlight Altar", "Undead Parish", "Depths", "Daughter of Chaos", "Stone Dragon", "Anor Londo", "Darkmoon Tomb", "Chamber of the Princess", "Painted World",
      "Duke's Archives", "Crystal Cave", "Catacombs", "Tomb of the Giants", "Altar of the Gravelord", "The Abyss", ...(m.dlc ? ["Sanctuary Garden", "Oolacile Sanctuary", "Oolacile Township", "Oolacile Township Dungeon", "Chasm of the Abyss"] : [])]
      .map(n => "Bonfire Warp Unlock - " + n);
    const anyWarp = warps.some(n => t.has(n));
    const bossList = m.fogs ? `<section class="${PF}-bosses"><h3>Boss fog walls <small>${m.bosses.filter(b => b.passed).length} of ${m.bosses.filter(b => b.l).length} passed</small></h3><ul>${m.bosses.filter(b => b.l).map(b => {
      const st = b.passed ? "slain" : b.ready ? "go" : m.logic ? "fog" : "";
      return `<li class="${PF}-boss ${st}"><span class="${PF}-orb">${icon(b.passed ? "soul" : b.ready ? "sword" : "fog", 22)}</span><div><b>${esc(b.name)}</b><small>${esc(AREA_BY.get(b.k).n)}</small></div>
        <em>${b.passed ? "passed" : b.ready ? "ready" : m.logic ? "beyond reach" : ""}</em></li>`; }).join("")}</ul></section>` : "";
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      <section class="${PF}-altar"><h3>The Firelink Altar${gwyn && gwyn.l ? ` <small>${gwyn.passed ? "Gwyn's fog wall passed" : ""}</small>` : ""}</h3>
        <div class="${PF}-ring">${vesselTile}${sockets}</div>
        <p class="${PF}-quiet">The Kiln of the First Flame opens once the Lordvessel holds all four souls. Tap one you lack to ask for a hint.</p></section>
      <div class="${PF}-keygrid">${keyGroups.join("")}${chips("Fog wall keys", fogNames)}${chips("Boss fog wall keys", bossFogNames)}${anyWarp ? chips("Bonfire warps", warps, "warp") : ""}</div>
      ${bossList}</div>`;
  }

  APTracker.register({
    game:"Dark Souls Remastered",
    slotData:true,
    tabs:[{ id:"ds1-map", label:"Lordran", render:renderMap }, { id:"ds1-altar", label:"Firelink Altar", render:renderAltar }],
    checksLabel:"Checks by area",
    locationGroup:n => AREA_BY.get(areaKey(n)).n,
    groupOrder:AREAS.map(a => a.n),
    card(t){
      const m = model(t);
      return `${m.logic ? `${m.ready} ready now · ` : ""}${lordsHeld(t)}/4 Lord Souls · ${m.done}/${m.total} checks`;
    }
  });
})();
