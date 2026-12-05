/* Path of Exile tracker (StuBob's Path of Exile world, game "Path of Exile").
   Wraeclast as a map of waypoints, one per act: a waypoint glows when the act is open and has checks left, turns gold
   once it's cleared, and stays dark while you're short of what the world's logic asks for that act. Hover or tap one
   for that checklist (gear, flask slots, links, gems, passives, ascendancy) and the checks left there.
   This world can't be rebuilt from slot data (the per-act amounts aren't in it), so "likely ready" is the world's own
   act rule worked out here with its default per-act amounts and the settings slot data does record.
   "Character" is the equipment panel coloured by allowed rarity, flasks, links, class, passives and gems.
   Data: data/acts.json, data/gems.json, data/logic.json (taken from the Path of Exile world, MIT licence). */
(() => {
  const esc = APTracker.esc, PF = "poe";
  const NOW = () => (Date.now() / 1000 % 86400).toFixed(2);
  const RAR = ["Normal", "Magic", "Rare", "Unique"];
  const WEAPONS = ["Axe", "Bow", "Claw", "Dagger", "Mace", "Sceptre", "Staff", "Sword", "Wand", "Fishing Rod"];
  const LINK_MAX = { Weapon:5, Offhand:2, BodyArmour:5, Helm:3, Gloves:3, Boots:3 };
  const CLASSES = {
    Marauder:["Juggernaut","Berserker","Chieftain"], Duelist:["Slayer","Gladiator","Champion"], Ranger:["Deadeye","Pathfinder","Warden"],
    Shadow:["Assassin","Saboteur","Trickster"], Witch:["Necromancer","Occultist","Elementalist"], Templar:["Inquisitor","Hierophant","Guardian"],
    Scion:["Ascendant","Reliquarian","Luminary"]
  };
  const GOALS = { 0:"Complete the campaign", 1:"Complete Act 1", 2:"Complete Act 2", 3:"Complete Act 3", 4:"Complete Act 4", 5:"Kauri Fortress (Act 6)",
    6:"Complete Act 6", 7:"Complete Act 7", 8:"Complete Act 8", 9:"Complete Act 9", 10:"Defeat bosses" };
  let ACT_OF = {}, GEMS = { M:new Set(), S:new Set(), U:new Set() }, LOGIC = null;

  /* ---------- icons (original, 24×24) ---------- */
  const P = {
    wp:"M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zm0 3a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zm0 2.5l1.6 2.4L16 12l-2.4 1.6L12 16l-1.6-2.4L8 12l2.4-1.6z",
    lock:"M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11.5h-13V10zm2.5 0h5V7.5a2.5 2.5 0 0 0-5 0z",
    gem:"M12 2.5l7.5 5v9L12 21.5l-7.5-5v-9zm0 3.2L7.3 8.9v6.2L12 18.3l4.7-3.2V8.9z",
    flask:"M9.5 2.5h5V4h-.8v3.3c3.2 1 5.3 3.7 5.3 7.2a7 7 0 0 1-14 0c0-3.5 2.1-6.2 5.3-7.2V4h-.8z",
    skull:"M12 2.5c-4.7 0-8 3.3-8 7.6 0 2.5 1.2 4.3 2.8 5.4V19h2.4v-2h1.6v2h2.4v-2h1.6v2h2.4v-3.5c1.6-1.1 2.8-2.9 2.8-5.4 0-4.3-3.3-7.6-8-7.6zM8.8 9a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zm6.4 0a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z",
    star:"M12 2l2.6 6.4L21.5 9l-5.2 4.6 1.6 6.9L12 17l-5.9 3.5 1.6-6.9L2.5 9l6.9-.6z"
  };
  const icon = (k, size, cls) => `<svg class="${PF}-i${cls ? " " + cls : ""}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${P[k] || P.wp}" fill-rule="evenodd"/></svg>`;
  // a waypoint: a ring of runes around a light that turns when the act is open
  const waypoint = cls => `<svg class="${PF}-wp ${cls}" viewBox="0 0 48 48" aria-hidden="true"><circle class="glow" cx="24" cy="24" r="22"/>
    <circle class="stone" cx="24" cy="24" r="17"/><circle class="runes" cx="24" cy="24" r="13"/><path class="core" d="M24 13l3.5 7.5L35 24l-7.5 3.5L24 35l-3.5-7.5L13 24l7.5-3.5z"/></svg>`;

  /* ---------- acts ---------- */
  function actOf(name){
    let a = ACT_OF[name];
    if(a == null){ const m = / - (?:early |late |mid )?act (\d+)$/i.exec(name); if(m) a = +m[1]; }
    if(a == null && /^defeat /i.test(name)) return "Endgame bosses";
    return a == null ? "Other" : `Act ${a}`;
  }
  // the act region a check sits in, the way the world builds it (by drop or area level)
  const regionAct = n => { const a = LOGIC && LOGIC.act[n]; if(a != null) return a; if(/^defeat /i.test(n)) return 11; const m = / - (?:early |late |mid )?act (\d+)$/i.exec(n); return m ? +m[1] : 1; };
  const ACTS = [
    { a:0, n:"Twilight Strand", x:6, y:88 }, { a:1, n:"Act 1 · The Coast", x:15, y:66 }, { a:2, n:"Act 2 · The Forest", x:26, y:82 },
    { a:3, n:"Act 3 · Sarn", x:36, y:58 }, { a:4, n:"Act 4 · Highgate", x:46, y:78 }, { a:5, n:"Act 5 · Oriath", x:55, y:50 },
    { a:6, n:"Act 6 · Karui Shores", x:64, y:76 }, { a:7, n:"Act 7 · The Bridge", x:74, y:58 }, { a:8, n:"Act 8 · Sarn Docks", x:85, y:74 },
    { a:9, n:"Act 9 · Vastiri", x:88, y:44 }, { a:10, n:"Act 10 · Oriath Docks", x:76, y:24 }, { a:11, n:"The Atlas", x:58, y:16 }
  ];

  /* ---------- the act rule (Rules.can_reach), with the world's default per-act amounts ---------- */
  const DEF = { asc:1, gear:5, flasks:3, links:3, skills:2, supports:2 };
  function sumCount(t, names){ let n = 0; for(const x of names) n += t.count(x); return n; }
  function actNeeds(t, act){
    if(!LOGIC || act < 1) return [];
    const go = (t.slotData || {}).game_options || {}, start = go.starting_character;
    const maxLvl = (LOGIC.acts.find(x => x[0] === act) || [0, 86])[1];
    const weapons = WEAPONS.filter(w => w !== "Fishing Rod" && (LOGIC.weapons[w] || []).some(n => t.has(n)));
    const usableW = new Set([...weapons, "Unarmed"]);
    const usable = Object.entries(LOGIC.skills).filter(([, [lv, use]]) => lv >= 1 && lv <= maxLvl && (!use.length || use.some(w => usableW.has(w)))).reduce((s, [n]) => s + t.count(n), 0);
    const flasks = sumCount(t, LOGIC.flasks), totalGear = Number(go.total_gear_upgrades ?? 50);
    const out = [];
    const need = (label, have, want, items) => { if(want > 0) out.push({ label, have, want, ok:have >= want, items }); };
    if(start && LOGIC.asc[start] && act >= 3) need("Ascendancy", sumCount(t, LOGIC.asc[start]), Math.min(DEF.asc, 3), LOGIC.asc[start]);
    need("Gear upgrades", sumCount(t, LOGIC.gear), Math.min(DEF.gear * (act - 1), totalGear), null);
    need("Flask slots", flasks, Math.min(DEF.flasks * act, 10), LOGIC.flasks);
    need("Support gem links", sumCount(t, LOGIC.links), Math.min(DEF.links * act, 22), LOGIC.links);
    need("Support gems", sumCount(t, LOGIC.support), Math.min(DEF.supports * (act - 1), 50), null);
    need("Usable skill gems", usable, act === 1 ? Math.max(LOGIC.k.usable, 0) : Math.min(DEF.skills * (act - 1), 50), null);
    need("Movement gems", sumCount(t, LOGIC.movement), LOGIC.k.move, LOGIC.movement);
    if(go.passivePointsAsItems) need("Passive points", t.count("Progressive passive point"), LOGIC.passives[act] || 0, ["Progressive passive point"]);
    if(act === 1){
      need("Weapon types", weapons.length, LOGIC.k.wtypes, null);
      const armour = Object.values(LOGIC.armour).filter(names => names.some(n => t.has(n))).length;
      need("Armour slots", armour, LOGIC.k.atypes, null);
      need("Flask slots (start)", flasks, LOGIC.k.flask0, LOGIC.flasks);
    }
    return out;
  }

  /* ---------- state ---------- */
  const cache = new Map();
  function model(t){
    const key = t.slot + "|" + t.checked.length + "|" + t.items.length;
    if(cache.has(key)) return cache.get(key);
    const A = new Map(ACTS.map(x => [x.a, { x, total:0, done:0, left:[], needs:[], open:false }]));
    for(const l of t.locations){ const s = A.get(Math.min(11, regionAct(l.name))) || A.get(11); s.total++; if(l.done) s.done++; else s.left.push(l); }
    let chain = true;
    for(const x of ACTS){ const s = A.get(x.a); s.needs = actNeeds(t, x.a); chain = chain && s.needs.every(n => n.ok); s.open = chain; }
    const ready = [...A.values()].reduce((n, s) => n + (s.open ? s.left.length : 0), 0);
    const m = { A, est:!!LOGIC, ready, done:t.locations.filter(l => l.done).length, total:t.locations.length };
    cache.set(key, m); if(cache.size > 20) cache.delete(cache.keys().next().value);
    return m;
  }
  const stOf = s => !s.total ? "none" : s.done === s.total ? "done" : s.open ? "go" : "shut";

  /* ---------- banner ---------- */
  function banner(t, m){
    const go = (t.slotData || {}).game_options || {}, cls = Object.keys(CLASSES).find(c => t.has(c)) || go.starting_character;
    const asc = Object.values(CLASSES).flat().find(a => t.has(a));
    const ash = Array.from({ length:14 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--d:${(i * 1.37) % 8}s;--x:${(i % 5 - 2) * 10}px"></i>`).join("");
    return `<header class="${PF}-banner${t.goal ? " won" : ""}"><div class="${PF}-ash" aria-hidden="true">${ash}</div>
      ${waypoint(t.goal ? "done big" : "go big")}
      <div class="${PF}-title"><small>Archipelago · Path of Exile</small><h2>${t.goal ? "Wraeclast is free" : "Wraeclast"}</h2>
        <p>${esc([asc, cls && cls !== "Unknown" ? cls : ""].filter(Boolean).join(" · ") || t.name)} · goal: <b>${esc(GOALS[go.goal] || "Custom")}</b>${(go.bosses_for_goal || []).length ? ` (${esc(go.bosses_for_goal.join(", "))})` : ""}</p>
        <p class="${PF}-note">"Likely ready" uses the world's act rule with its default per-act amounts: this seed's own amounts aren't sent to the tracker.</p></div>
      <div class="${PF}-nums">${m.est ? `<div class="go"><b>${m.ready}</b><span>likely ready</span></div>` : ""}
        <div><b>${m.done}<em>/${m.total}</em></b><span>checks</span></div>
        <div><b>${t.count("Progressive passive point")}</b><span>passives</span></div></div></header>`;
  }

  /* ---------- Wraeclast ---------- */
  let openAct = null;
  function toggle(e){
    if(e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    const hot = e.target.closest && e.target.closest(`.${PF}-act`);
    if(hot && e.target.closest(`.${PF}-pop`) && e.type === "click") return;
    if(e.type === "keydown"){ if(!hot) return; e.preventDefault(); }
    const k = hot ? hot.dataset.k : null;
    openAct = k && openAct !== k ? k : null;
    for(const h of document.querySelectorAll(`.${PF}-act`)){ const on = h.dataset.k === openAct; h.classList.toggle("open", on); h.setAttribute("aria-expanded", on); }
  }
  document.addEventListener("click", toggle);
  document.addEventListener("keydown", toggle);
  const strip = n => n.replace(/ - (?:early |late |mid )?act \d+$/i, "");
  function pop(t, m, s){
    const x = s.x, st = stOf(s);
    const needs = s.needs.length ? `<ul class="${PF}-need">${s.needs.map(n => `<li class="${n.ok ? "ok" : ""}"${!n.ok && n.items ? t.hint(n.items, n.label) : ""}><span>${esc(n.label)}</span><b>${n.have}<em>/${n.want}</em></b></li>`).join("")}</ul>` : "";
    const left = s.left.slice(0, 8).map(l => `<li>${esc(strip(l.name))}</li>`).join("") + (s.left.length > 8 ? `<li class="more">+${s.left.length - 8} more</li>` : "");
    return `<div class="${PF}-pop${x.x > 64 ? " l" : x.x < 20 ? " r" : ""}${x.y > 55 ? " u" : ""}"><header><b>${esc(x.n)}</b><span>${st === "go" ? `<em>${s.left.length} likely ready</em> · ` : ""}${s.done}/${s.total} done</span></header>
      ${needs ? `<p class="${PF}-quiet">${s.open ? "This act's rule is met:" : "This act asks for (default amounts):"}</p>${needs}` : ""}
      ${!s.open && s.needs.every(n => n.ok) ? `<p class="${PF}-quiet">An earlier act is still short of its rule.</p>` : ""}
      ${s.left.length ? `<ul class="${PF}-plist ${st}">${left}</ul>` : `<p class="${PF}-quiet">Every check here is done.</p>`}</div>`;
  }
  function renderMap(t){
    const m = model(t), shown = ACTS.filter(x => m.A.get(x.a).total);
    const pts = shown.map(x => `${x.x * 10},${x.y * 5.6}`);
    const path = pts.length > 1 ? `M${pts[0]} ` + pts.slice(1).map((p, i) => { const [ax, ay] = pts[i].split(","), [bx, by] = p.split(","); return `Q${(+ax + +bx) / 2 + (i % 2 ? 30 : -30)},${(+ay + +by) / 2 + (i % 2 ? -30 : 30)} ${p}`; }).join(" ") : "";
    const lit = shown.filter(x => { const s = m.A.get(x.a); return s.open || s.done === s.total; }).length;
    const acts = shown.map(x => {
      const s = m.A.get(x.a), st = stOf(s), on = openAct === String(x.a);
      const sub = st === "done" ? "cleared" : st === "go" ? `${s.left.length} likely ready` : `${s.done}/${s.total}`;
      return `<div class="${PF}-act ${st}${on ? " open" : ""}" data-k="${x.a}" style="left:${x.x}%;top:${x.y}%" tabindex="0" role="button" aria-expanded="${on}" aria-label="${esc(x.n)}: ${s.done} of ${s.total} done">
        <span class="${PF}-node">${waypoint(st)}${st === "go" ? `<em class="${PF}-cnt">${s.left.length}</em>` : ""}</span><strong>${esc(x.n)}</strong><small>${sub}</small>${pop(t, m, s)}</div>`;
    }).join("");
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      <section class="${PF}-mapwrap"><div class="${PF}-map"><div class="${PF}-fog" aria-hidden="true"></div>
        <svg class="${PF}-road" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="${path}"/><path class="lit" d="${path}" pathLength="${shown.length - 1}" style="stroke-dasharray:${Math.max(0, lit - 1)} 999"/></svg>
        ${acts}</div></section>
      <p class="${PF}-legend"><span class="go">lit waypoint: act open, checks left</span><span class="done">gold: cleared</span><span class="shut">dark: still short of the act's rule</span><span>hover or tap a waypoint</span></p>
      ${readyList(t, m)}</div>`;
  }
  function readyList(t, m){
    const open = ACTS.map(x => m.A.get(x.a)).filter(s => s.open && s.left.length);
    if(!open.length) return `<section class="${PF}-ready"><h3>Likely ready</h3><p class="${PF}-quiet">No act is open with checks left. The first dark waypoint shows what it still asks for.</p></section>`;
    return `<section class="${PF}-ready"><h3>Likely ready <small>${m.ready} checks in open acts</small></h3><div class="${PF}-cols">
      ${open.map(s => `<details class="${PF}-area"${s.left.length <= 12 ? " open" : ""}><summary>${waypoint("go")}<b>${esc(s.x.n)}</b><em>${s.left.length}</em></summary>
        <ul>${s.left.map(l => `<li>${esc(strip(l.name))}</li>`).join("")}</ul></details>`).join("")}</div></section>`;
  }

  /* ---------- Character ---------- */
  function gearItems(t, slot){
    const mode = t.slotData?.game_options?.ProgressiveGear;     // 0 off, 1 on, 2 on except uniques
    const prog = `Progressive ${slot}`, flat = RAR.map(r => `${r} ${slot}`);
    if(mode === 1) return [prog];
    if(mode === 0) return flat;
    if(mode === 2) return [prog, `Unique ${slot}`];
    return [prog, ...flat];
  }
  function best(t, slot){
    const prog = t.count(`Progressive ${slot}`);
    for(let i = 3; i >= 0; i--) if(t.has(`${RAR[i]} ${slot}`) || prog > i) return i;
    return -1;
  }
  const rc = i => i < 0 ? "locked" : "r-" + RAR[i].toLowerCase();
  function panel(t){
    const m = model(t), e = esc;
    const pips = (n, max) => n || max ? `<span class="${PF}-links">${Array.from({ length:max }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>` : "";
    const slotBox = (cls, key, label, linkKey) => {
      const b = best(t, key), links = linkKey ? Math.min(LINK_MAX[linkKey], t.count(`Progressive max links - ${linkKey}`)) : 0;
      return `<div class="${PF}-slot ${cls} ${rc(b)}"${t.hint(gearItems(t, key), label)} title="${e(label)}: ${b < 0 ? "locked" : RAR[b] + " or lower"}">
        <span class="sn">${e(label)}</span><span class="sr">${b < 0 ? icon("lock", 14) : RAR[b]}</span>${linkKey ? pips(links, LINK_MAX[linkKey]) : ""}</div>`;
    };
    const multiBox = (cls, label, keys, linkKey) => {
      const bs = keys.map(k => best(t, k)), b = Math.max(...bs), links = Math.min(LINK_MAX[linkKey], t.count(`Progressive max links - ${linkKey}`));
      return `<div class="${PF}-slot ${cls} ${rc(b)}" title="${e(label)}"><span class="sn">${e(label)}</span>
        <div class="types">${keys.map((k, i) => `<span class="${rc(bs[i])}"${t.hint(gearItems(t, k), k)}>${e(k)}</span>`).join("")}</div>${pips(links, LINK_MAX[linkKey])}</div>`;
    };
    const doll = [
      multiBox("s-weapon", "Weapon", WEAPONS, "Weapon"), multiBox("s-offhand", "Off-hand", ["Shield", "Quiver"], "Offhand"),
      slotBox("s-helmet", "Helmet", "Helmet", "Helm"), slotBox("s-body", "BodyArmour", "Body Armour", "BodyArmour"), slotBox("s-amulet", "Amulet", "Amulet"),
      slotBox("s-ringl", "Ring (left)", "Ring"), slotBox("s-ringr", "Ring (right)", "Ring"),
      slotBox("s-gloves", "Gloves", "Gloves", "Gloves"), slotBox("s-belt", "Belt", "Belt"), slotBox("s-boots", "Boots", "Boots", "Boots")
    ].join("");
    // flasks: a generic progressive unlock fills Normal, then Magic, then Unique
    let fp = t.count("Progressive Flask Unlock");
    const fN = Math.min(5, Math.max(t.count("Progressive Normal Flask Unlock"), fp)); fp -= 5;
    const fM = Math.min(5, Math.max(t.count("Progressive Magic Flask Unlock"), Math.max(0, fp))); fp -= 5;
    const fU = Math.min(5, Math.max(t.count("Progressive Unique Flask Unlock"), Math.max(0, fp)));
    const flaskNames = ["Progressive Flask Unlock", "Progressive Normal Flask Unlock", "Progressive Magic Flask Unlock", "Progressive Unique Flask Unlock"];
    const flasks = [0, 1, 2, 3, 4].map(i => { const r = i < fU ? 3 : i < fM ? 1 : i < fN ? 0 : -1;
      return `<div class="${PF}-flask ${rc(r)}"${t.hint(flaskNames, "Flask slots")} title="Flask slot ${i + 1}: ${r < 0 ? "locked" : RAR[r]}">${icon("flask", 30)}<span>${r < 0 ? "locked" : RAR[r]}</span></div>`; }).join("");
    const legend = RAR.map(r => `<span class="lg r-${r.toLowerCase()}"><i></i>${r}</span>`).join("") + `<span class="lg locked"><i></i>Locked</span>`;
    const go = t.slotData?.game_options || {}, start = go.starting_character;
    const classes = Object.entries(CLASSES).map(([base, ascs]) => { const on = t.has(base) || base === start;
      return `<div class="${PF}-cl${on ? " on" : ""}"><b${t.hint(base)}>${icon("star", 14)}${base}${base === start ? " <small>start</small>" : ""}</b>
        <div>${ascs.map(a => `<span class="${t.has(a) ? "on" : ""}"${t.hint(a)}>${a}</span>`).join("")}</div></div>`; }).join("");
    const seen = new Set();
    const gems = k => t.items.map(i => i.name).filter(n => GEMS[k].has(n) && !seen.has(k + n) && seen.add(k + n)).sort();
    const gemBox = (k, label, cls) => { const g = gems(k);
      return `<section class="${PF}-gembox ${cls}"><h3>${label} <small>${g.length}</small></h3>${g.length ? `<div class="${PF}-gems">${g.map(n => `<span>${icon("gem", 14)}${e(n)}</span>`).join("")}</div>` : `<p class="${PF}-quiet">None yet</p>`}</section>`; };
    const passives = t.count("Progressive passive point");
    return `<div class="${PF}" style="--now:${NOW()}">${banner(t, m)}
      <div class="${PF}-char">
        <section class="${PF}-equip"><h3>Equipment <small>frame = the best rarity allowed in that slot${t.isMine ? " · click a slot for a hint" : ""}</small></h3>
          <div class="${PF}-inv">${doll}</div><div class="${PF}-flasks">${flasks}</div><div class="${PF}-legend2">${legend}<span class="lg">pips = socket links</span></div></section>
        <aside class="${PF}-side">
          <section class="${PF}-tree"${go.passivePointsAsItems ? t.hint("Progressive passive point", "Passive points") : ""}><h3>Passive points</h3>
            <div class="${PF}-orbring"><b>${passives}</b><span>${go.passivePointsAsItems ? "received as items" : "earned by levelling"}</span></div></section>
          <section><h3>Classes &amp; ascendancies</h3><div class="${PF}-classes">${classes}</div>
            ${["Vaal Gems", "Alternate Gems"].filter(n => t.itemNames.includes(n)).map(n => `<span class="${PF}-unlock${t.has(n) ? " on" : ""}"${t.has(n) ? "" : t.hint(n)}>${icon("gem", 14)}${n}</span>`).join("")}</section>
        </aside></div>
      <div class="${PF}-gemcols">${gemBox("M", "Skill gems", "sk")}${gemBox("S", "Support gems", "sup")}${gemBox("U", "Utility gems", "util")}</div></div>`;
  }

  APTracker.register({
    game:"Path of Exile",
    slotData:true,
    async init(api){
      const [acts, gems, logic] = await Promise.all([api.json("data/acts.json"), api.json("data/gems.json"), api.json("data/logic.json").catch(() => null)]);
      for(const [a, names] of Object.entries(acts)) for(const n of names) ACT_OF[n] = +a;
      GEMS = { M:new Set(gems.M), S:new Set(gems.S), U:new Set(gems.U) };
      LOGIC = logic;
    },
    tabs:[{ id:"poe-map", label:"Wraeclast", render:renderMap }, { id:"poe-gear", label:"Character", render:panel }],
    checksLabel:"Checks by act",
    locationGroup:actOf,
    groupOrder:g => { const m = /^Act (\d+)$/.exec(g); return m ? +m[1] : g === "Endgame bosses" ? 100 : 200; },
    card(t){
      const m = model(t);
      const cls = Object.keys(CLASSES).find(c => t.has(c)) || t.slotData?.game_options?.starting_character;
      const asc = Object.values(CLASSES).flat().find(a => t.has(a));
      return [m.est ? `${m.ready} likely ready` : "", asc || (cls && cls !== "Unknown" ? cls : ""), `${t.count("Progressive passive point")} passives`].filter(Boolean).map(esc).join(" · ");
    }
  });
})();
