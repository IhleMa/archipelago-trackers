/* Minecraft tracker (game "Minecraft": qixils' NeoForgeAP apworld, or the world Archipelago shipped up to 0.6.1).
   World: the Overworld, the Nether and the End as little scenes, with each structure standing in the dimension your seed put
   it in, the two portals, and everything bobbing that you can get right now. Hover or tap any of it for its advancements or
   for what it still needs. Advancements: every advancement in its frame (task, hard, unreasonable, after a boss), ready ones
   glowing. Inventory: gear tiers, recipes, compasses, books and resources in the game's grey slots.
   What's in logic comes from Archipelago itself: the relay rebuilds the player's world from slot data (relay/ap_logic.py).
   Built for qixils' NeoForgeAP world (and the older world Archipelago shipped up to 0.6.1): its releases differ in their
   structures and advancements, so each slot uses the region list of the release its advancements match. Seeds from before
   NeoForgeAP 2.1 don't record combat difficulty or Structure Compasses, so there "ready" assumes the strictest and anything
   only looser settings allow shows as "maybe".
   Everything is drawn as original 16x16 pixel art (no game textures). Advancement regions and categories come from
   data/minecraft.json (from the Minecraft Archipelago world, MIT licence). */
(() => {
  /* original 16×16 pixel icons; K = outline, other letters map to each icon's palette */
  const K0="#1d1a1c";
  const TIER={wood:{H:"#9b6b38",h:"#c4955a",d:"#6b4520"},stone:{H:"#8c8c8c",h:"#b8b8b8",d:"#5c5c5c"},iron:{H:"#cfcfcf",h:"#f4f4f4",d:"#8e8e8e"},gold:{H:"#e8c33a",h:"#fbe98a",d:"#a8831a"},diamond:{H:"#3fc9c3",h:"#a8f5f0",d:"#1f7f7b"},netherite:{H:"#4d4246",h:"#7a6c70",d:"#2e2629"}};
  const WOOD={W:"#8a5a2b",w:"#5c3a1a"};
  const SHAPES={
  pick:["","...KKKKKKKKK","..KhhhhhhhhHK",".KhHHHHHHHHHdK",".KdK...KWK..KdK",".KK...KWwK...KK","......KWwK",".....KWwK",".....KWwK","....KWwK","....KWwK","...KWwK","...KWwK","..KWwK","..KKK"],
  sword:["............KKK","...........KhHK","..........KhHdK",".........KhHdK","........KhHdK",".......KhHdK","..KK..KhHdK","..KGKKhHdK","...KGKHdK","....KGKK","...KWwKGK","..KWwK.KGK",".KWwK...KK","KWwK","KKK"],
  chest:["","..KKKK....KKKK",".KhHHdK..KhHHdK",".KhHHHdKKdHHHdK",".KhHHHHHHHHHHdK","..KKhHHHHHHdKK","...KhHHHHHHdK","...KhHHHHHHdK","...KhHHHHHHdK","...KhHHHHHHdK","...KhHHHHHHdK","...KddddddddK","...KKKKKKKKKK"],
  ingot:["","","","",".....KKKKKKKK","....KhhhhhhHK","...KhHHHHHHdK","..KKKKKKKKKdK","..KhHHHHHHKdK","..KHHHHHHHKK","..KddddddK","..KKKKKKKK"],
  block:["","..KKKKKKKKKKKK","..KhhhhhhhhhHK","..KhHHHHHHHHdK","..KhHdHHHHdHdK","..KhHHHHHHHHdK","..KhHHHHHHHHdK","..KhHHHHHHHHdK","..KhHdHHHHdHdK","..KhHHHHHHHHdK","..KHdddddddddK","..KKKKKKKKKKKK"],
  bow:["......KKK",".....KWwK.S","....KWK...S","...KWK.....S","...KWK.....S","..KWK......S","..KhK......S","..KhK......S","..KWK......S","..KWK......S","...KWK.....S","...KWK.....S","....KWK...S",".....KWwK.S","......KKK"],
  shield:["","..KKKKKKKKKKKK","..KWWWWhhWWWWK","..KWwwWhhWwwWK","..KWwwWhhWwwWK","..KhhhhhhhhhhK","..KhhhhhhhhhhK","..KWwwWhhWwwWK","..KWwwWhhWwwWK","...KWwWhhWwWK","....KWWhhWWK",".....KWhhWK","......KhhK",".......KK"],
  bucket:["",".....KKKKKK","....K......K","...K........K","..KKKKKKKKKKKK","..KhHHHHHHHHdK","..KKddddddddKK","...KhHHHHHHdK","...KhHHHHHHdK","...KhHHHHHHdK","....KhHHHHdK","....KhHHHHdK","....KKKKKKKK"],
  bottle:["","......KKKK","......KccK","......KKKK",".......KgK",".......KgK","......KgggK",".....KgGGGgK","....KgGGGGGgK","....KgGGGGGgK","....KgGGGGGgK","....KgGGGGGgK",".....KgGGGgK","......KKKKK"],
  book:["","...KKKKKKKKK","..KPPPPPPPPpK","..KPppppppppK","..KPpYYYYYYpK","..KPpYppppYpK","..KPpYYYYYYpK","..KPppppppppK","..KPppppSpppK","..KPpppSSSppK","..KPppppSpppK","..KPPPPPPPPPK","..KccccccccccK","...KKKKKKKKKK"],
  bed:["","","","","..KK","..KwK","..KwKKKKKKKKKKK","..KwKpppRRRRRRRK","..KwKpppRRRRRRRK","..KwKKKKKKKKKKKK","..KwWWWWWWWWWWwK","..KwKKKKKKKKKKwK","..KK..........KK"],
  rod:["...........KK","..........KWK",".........KWKS","........KWK.S",".......KWK..S","......KWK...S",".....KWK....S","....KWK.....S","...KWK......S","..KWK......KRK",".KWK.......KRK","KWK.........K","KK"],
  flint:["","..KKKKK",".KhHHHdK","KhK...KdK","KhK...KdK","KhK...KdK",".KdK.KdK","..KK.KK....KKK","..........KfFK",".........KfFFK","........KfFFdK",".......KfFFdK","......KfFddK","......KKKKK"],
  fire:["","......o",".....oOo","....oOYOo","...oOYYYOo","...oOYYYOo","....oOYOo",".KKKKKKKKKKKKK",".KWwWwWwWwWwWK",".KKKKKKKKKKKKK","..KwWWWWWWWWK",".KKKKKKKKKKKKK",".KWwWwWwWwWwWK",".KKKKKKKKKKKKK"],
  saddle:["","","","....KKKKKKKK","...KWWWWWWWWK","..KWwwwwwwwWK",".KWwwwwwwwwwWK",".KWwwwwwwwwwWK",".KKKKWwwwWKKKK","....KKhKKKK","....KhhK","....KhK","....KK"],
  spyglass:["..........KKKK",".........KYYgK","........KYYYYK",".......KYYYdK","......KyyydK",".....KyyydK","....KyyydK","...KYYYdK","..KYYYdK",".KYYdK",".KKKK"],
  lead:["",".....KKKKK","...KKrrrrrKK","..KrrKKKKKrrK",".KrK.KKKK.KrK",".KrK.KrrK.KrK",".KrK..KK..KrK","..KrK....KrK","...KrrKKrrK",".....KrrK","......KrK","......KrK","......KK"],
  brush:["............KK","...........KWK","..........KWK",".........KWK","........KWK",".......KWK","......KhK",".....KhhK","...KKYYK","..KYYYYK",".KYYYYK",".KYYYK",".KKKK"],
  shulker:["",".KKKKKKKKKKKKK",".KPPPPPPPPPPpK",".KPppppppppppK",".KPpPPPPPPPPpK",".KKKKKKKKKKKKK",".KPpYYYYYYYYpK",".KPppppppppppK",".KPppppppppppK",".KPppppppppppK",".KPppppppppppK",".KPPPPPPPPPPPK",".KKKKKKKKKKKKK"],
  compass:["","....KKKKKK","...KhhhhhhK","..KhGGGGGGhK",".KhGGGGRGGGhK",".KhGGGGRRGGhK",".KhGGGRRRGGhK",".KhGGGWWWGGhK",".KhGGWWGGGGhK",".KhGGWGGGGGhK","..KhGGGGGGhK","...KhhhhhhK","....KKKKKK"],
  egg:["","......KKKK",".....KpPPpK","....KpPmPPpK","...KpPPPPmPpK","...KPmPPPPPpK","..KpPPPPmPPPpK","..KpPPmPPPPPpK","..KpPPPPPPmPpK","..KpPmPPPPPPpK","...KpPPPmPPpK","....KpPPPPpK",".....KKKKKK"],
  gem:["","......KKKK",".....KhhHHK","....KhHHHHdK","...KhHHHHHHdK","...KhHHHHHHdK","...KHHHHHHHdK","....KHHHHHdK",".....KHHHdK","......KdK",".......K"],
  ore:["","..KKKKKKKKKKKK","..KsssssssssSK","..KsOOssssssSK","..KsOoSssOOsSK","..KssssssOosSK","..KsssOOsssssK","..KsssOossssSK","..KsSsssssOOSK","..KsOOsssssoSK","..KsOosSssssSK","..KSSSSSSSSSSK","..KKKKKKKKKKKK"],
  orb:["","","","......KKKK",".....KhhHHK","....KhHHHHdK","....KHHHHHdK","....KHHHHddK",".....KHdddK","......KKKK"],
  arrow:["............KK","...........KhK","..........KhK",".........KWK","........KWK",".......KWK","......KWK",".....KWK","..KFKWK","..KFWK",".KFFK","KFFK","KK"],
  meat:["","","....KKKKKK","...KRRRRrRK","..KRRpRRRRrK","..KRRRRRRRRrK","..KRRRRRpRRRrK","...KRRRRRRRrrK","....KKRRRRrrK","......KKrrrK","........KKK"],
  bee:["","","......hh.hh",".....hWWhWWh","..KKKKKKKKKK",".KYYKKYYKKYK",".KYYKKYYKKYK",".KYYKKYYKKYK","..KKKKKKKKKK","...K.K..K.K"]
  };
  const PAL={
  bow:{...WOOD,h:"#d9d2c0",S:"#e8e8e8"},shield:{...WOOD,h:"#c9c9c9"},bucket:TIER.iron,bottle:{c:"#8a5a2b",g:"#e9f6ff",G:"#cde7f5"},potion:{c:"#8a5a2b",g:"#f2d9ff",G:"#c04ee0"},
  book:{P:"#6b2fa0",p:"#4a1d73",Y:"#e8c33a",S:"#ff9cf6",c:"#efe4c8"},bed:{w:"#6b4520",W:"#9b6b38",p:"#f2f2f2",R:"#c8322f"},rod:{...WOOD,S:"#e8e8e8",R:"#d93030"},
  flint:{...TIER.iron,f:"#6a6a6a",F:"#4a4a4a"},fire:{...WOOD,o:"#c8322f",O:"#f08a24",Y:"#ffd84a"},saddle:{...WOOD,h:"#bdbdbd"},spyglass:{Y:"#d08a4a",y:"#9c5d2b",d:"#6e3d18",g:"#bfe8ff"},
  lead:{r:"#c9a46a"},brush:{...WOOD,h:"#d08a4a",Y:"#e6d3a3"},shulker:{P:"#9b5fc0",p:"#6c3a8c",Y:"#c7a2e0"},compass:{h:"#cfcfcf",G:"#4f4f4f",R:"#d93030",W:"#e8e8e8"},
  egg:{P:"#3b1a4a",p:"#1a0d22",m:"#a259c4"},emerald:{H:"#35c46a",h:"#9cf2bd",d:"#18803e"},lapis:{H:"#2f5fd0",h:"#88a8ff",d:"#1b3a8a"},scrap:{H:"#6b5048",h:"#9a7a6e",d:"#3e2c27"},diamondg:TIER.diamond,
  oreDiamond:{s:"#8f8f8f",S:"#6a6a6a",O:"#5fe8e0",o:"#2a9e98"},oreIron:{s:"#8f8f8f",S:"#6a6a6a",O:"#e0c0a0",o:"#a5825f"},oreGold:{s:"#8f8f8f",S:"#6a6a6a",O:"#fcd34d",o:"#c8961a"},
  pearl:{H:"#1f8a7a",h:"#7fe0cc",d:"#0d4a40"},xp:{H:"#9be23a",h:"#e6ff9c",d:"#4c8a10"},arrow:{...WOOD,h:"#cfcfcf",F:"#f2f2f2"},meat:{R:"#e8838a",p:"#ffd3d6",r:"#b24a54"},flesh:{R:"#8a6a3a",p:"#a99a5a",r:"#5a4a24"},
  bee:{Y:"#f2c230",W:"#e8f4ff",h:"#b8d6ee"}
  };

  function icon(shape, pal){
    const key = shape + JSON.stringify(pal); if(cache.has(key)) return cache.get(key);
    const P = { K:K0, ...pal }; let r = "";
    (SHAPES[shape] || []).forEach((row, y) => { let x = 0; while(x < row.length){ const ch = row[x]; if(ch === "." || !P[ch]){ x++; continue; } let w = 1; while(row[x + w] === ch) w++; r += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${P[ch]}"/>`; x += w; } });
    const uri = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${r}</svg>`);
    cache.set(key, uri); return uri;
  }
  const cache = new Map();
  const img = (shape, pal, alt) => `<img src="${icon(shape, pal)}" alt="${alt ? APTracker.esc(alt) : ""}" width="32" height="32">`;

  const LADDERS = [
    { item:"Progressive Tools", label:"Tools", tiers:[["Stone","pick",{...TIER.stone,...WOOD}],["Iron","pick",{...TIER.iron,...WOOD}],["Diamond","pick",{...TIER.diamond,...WOOD}]] },
    { item:"Progressive Weapons", label:"Weapons", tiers:[["Stone","sword",{...TIER.stone,...WOOD,G:"#6b4520"}],["Iron","sword",{...TIER.iron,...WOOD,G:"#8e8e8e"}],["Diamond","sword",{...TIER.diamond,...WOOD,G:"#e8c33a"}]] },
    { item:"Progressive Armor", label:"Armor", tiers:[["Iron","chest",TIER.iron],["Diamond","chest",TIER.diamond]] },
    { item:"Progressive Resource Crafting", label:"Resource crafting", tiers:[["Ingots from nuggets","ingot",TIER.iron],["Storage blocks","block",TIER.gold]] }
  ];
  const UNLOCKS = [
    [/^archery/i,"bow","bow","Archery"],[/^shields?$/i,"shield","shield","Shield"],[/^buckets?$/i,"bucket","bucket","Bucket"],[/flint/i,"flint","flint","Flint and Steel"],
    [/^beds?$/i,"bed","bed","Bed"],[/^bottles?$/i,"bottle","bottle","Bottles"],[/^brewing/i,"bottle","potion","Brewing"],[/^enchanting$/i,"book","book","Enchanting"],
    [/fishing/i,"rod","rod","Fishing Rod"],[/^campfires?$/i,"fire","fire","Campfire"],[/^saddles?$/i,"saddle","saddle","Saddle"],[/^spyglass/i,"spyglass","spyglass","Spyglass"],
    [/^leads?$/i,"lead","lead","Lead"],[/^brush/i,"brush","brush","Brush"],[/shulker/i,"shulker","shulker","Shulker Box"]
  ];
  const RES = [
    [/emerald/i,"gem","emerald","Emeralds"],[/diamond ore/i,"ore","oreDiamond","Diamond Ore"],[/iron ore/i,"ore","oreIron","Iron Ore"],[/gold ore/i,"ore","oreGold","Gold Ore"],
    [/netherite/i,"gem","scrap","Netherite Scrap"],[/lapis/i,"gem","lapis","Lapis Lazuli"],[/ender pearl/i,"orb","pearl","Ender Pearls"],[/arrow/i,"arrow","arrow","Arrows"],
    [/porkchop/i,"meat","meat","Porkchops"],[/rotten flesh/i,"meat","flesh","Rotten Flesh"],[/\bxp\b/i,"orb","xp","Experience"]
  ];

  /* ---------- more original pixel art: structures, portals, bosses, blocks ---------- */
  Object.assign(SHAPES, {
    house:["","........KK","......KKRRKK",".....KRRRRrK","....KRRRRRRrK","...KRRRRRRRRrK","..KRRRRRRRRRRrK",".KKKKKKKKKKKKKKK","..KLWWWWWWWWWLK","..KLWGGWWWWWWLK","..KLWGGWWWDDWLK","..KLWWWWWWDDWLK","..KLwwwwwwDDwLK","..KKKKKKKKKKKKK"],
    tower:["...........K","...........KFFK","...........KFfK","...KKKKKKKKKFFK","...KLLLLLLLLKK","...KKKKKKKKKK","....KWWWWWWK","....KWGWWGWK","....KWWWWWWK","....KLLLLLLK","....KWWWWWWK","....KWGWWGWK","....KWWWWWWK","....KWWDDWWK","....KLLDDLLK","....KKKKKKKK"],
    fortress:["","","..KKK......KKK","..KNK......KNK",".KKNKKKKKKKKNKK",".KhhhhhhhhhhhhK",".KNNNNNNNNNNNNK",".KNnNNnNNnNNnNK",".KNNNKKKKKKNNNK",".KNNK......KNNK",".KNK........KNK",".KNK........KNK",".KNK........KNK",".KNK........KNK",".KKK........KKK"],
    bastion:["","..KKK..KKK..KKK","..KBK..KBK..KBK","..KBKKKKBKKKKBK","..KBBBBBBBBBBBK","..KBbBBBBBBBbBK","..KBBBYBBYBBBBK","..KBBBBBBBBBBBK","..KBbBBKKKBBbBK","..KBBBK...KBBBK","..KBBBK...KBBBK","..KBBYK...KYBBK","..KBBBK...KBBBK","..KKKKK...KKKKK"],
    endcity:[".......KK","......KPPK",".....KPPPPK","....KKKKKKKK",".....KPPPPK",".....KPGGPK","...KKKKKKKKKK","....KPPPPPPK","....KPpPPpPK","....KPPGGPPK","....KPPPPPPK","....KPpPPpPK","...KKKKKKKKKK","....KPPPPPPK","....KPPDDPPK","....KKKKKKKK"],
    portal:["...KKKKKKKKKK","...KOOOOOOOOK","...KOVvVVvVOK","...KOvVVvVVOK","...KOVVvVVvOK","...KOVvVVvVOK","...KOvVVvVVOK","...KOVVvVVvOK","...KOVvVVvVOK","...KOvVVvVVOK","...KOVVvVVvOK","...KOVvVVvVOK","...KOOOOOOOOK","...KKKKKKKKKK"],
    endportal:["","..KKKKKKKKKKKK","..KEeEEeEEeEEK","..KEKKKKKKKKEK","..KeKSSsSSSKeK","..KEKSSSSsSKEK","..KEKsSSSSSKEK","..KeKSSSsSSKeK","..KEKSsSSSSKEK","..KEKKKKKKKKEK","..KEeEEeEEeEEK","..KKKKKKKKKKKK"],
    dragon:["","....KKKKKKKK","...KDDDDDDDDK","..KDdDDDDDDdDK","..KDPPDDDDPPDK","..KDDDDDDDDDDK","..KDDDDDDDDDDKKK","..KDdDDDDDDDDDDK","..KDDDDDDDDDDDDK","..KDDKDDDDKDDDDK","..KDDDDDDDDDDDK","...KKKKKKKKKKK"],
    wither:["","...KKKKKKKKKK","..KSSSSSSSSSSK","..KSsSSSSSSsSK","..KSKKSSSSKKSK","..KSKKSSSSKKSK","..KSSSSKKSSSSK","..KSSSSSSSSSSK","..KSKSKSKSKSSK","...KSSSSSSSSK","....KKKKKKKK"],
    temple:["",".......KK",".....KKPPKK",".....KPLLPK","....KKKKKKKK","...KPPpPPpPPK","..KKKKKKKKKKKK","..KPLPPPPPPLPK",".KKKKKKKKKKKKKK",".KPpPPPLLPPPpPK",".KPPPPPLLPPPPPK",".KPpPPPLLPPPpPK",".KKKKKKKKKKKKKK"],
    map:["","..KKKKKKKKKKKK","..KMMmMMMMmMMK","..KMgggMMMbbMK","..KMggMMMbbbMK","..KMMMMRMMbbMK","..KmMMMMMMMMmK","..KMMyyMMMgMMK","..KMyyyMMggMMK","..KMMMMMMMMMMK","..KKKKKKKKKKKK"],
    grass:["","..KKKKKKKKKKKK","..KGGgGGGgGGGK","..KgGGGgGGGgGK","..KGgDGGgDGgGK","..KDDDDgDDDDDK","..KDdDDDDDdDDK","..KDDDDdDDDDDK","..KDDdDDDDDdDK","..KDDDDDDdDDDK","..KdDDDDDDDDDK","..KKKKKKKKKKKK"]
  });
  Object.assign(PAL, {
    house:{R:"#8a4a2a",r:"#5e2f17",W:"#c8a46a",w:"#9c7a44",L:"#6b4520",D:"#5c3a1a",G:"#a8d8ff"},
    tower:{W:"#5a3d25",L:"#3b2a1a",G:"#15100c",D:"#2a1c10",F:"#e8e8e8",f:"#3a3a3a"},
    fortress:{N:"#4a2026",n:"#2e1216",h:"#6e3238"},
    bastion:{B:"#3b3640",b:"#25212a",Y:"#e8c33a"},
    endcity:{P:"#b48bb4",p:"#80588a",G:"#f1e6ff",D:"#3a2440"},
    portalOn:{O:"#1c1030",o:"#2e1d4a",V:"#8a3cff",v:"#c58bff"}, portalOff:{O:"#1c1030",o:"#2e1d4a"},
    endOn:{E:"#d8d49a",e:"#2f7a5a",S:"#0b0b1a",s:"#7fe0ff"}, endOff:{E:"#d8d49a",e:"#a9a676",S:"#3a3a2e",s:"#3a3a2e"},
    dragon:{D:"#202024",d:"#3a3a40",P:"#c45cff"}, wither:{S:"#2f2f33",s:"#4a4a50"},
    grass:{G:"#7ccf4a",g:"#5aa832",D:"#8a5a32",d:"#6b4520"}, netherrack:{G:"#8e2f2f",g:"#6e2020",D:"#7a2626",d:"#5a1a1a"},
    endstone:{G:"#e8e4a8",g:"#cfc98a",D:"#dcd79a",d:"#bdb77a"},
    monument:{P:"#5fa89a",p:"#3f7f74",L:"#c8f0e6"}, ruins:{P:"#b0653c",p:"#7d4428",L:"#e2c08a"},
    mansion:{R:"#3a2a1a",r:"#24180e",W:"#5a3d25",w:"#3b2a1a",L:"#2a1c10",D:"#1a120a",G:"#e8d8a8"}, ancient:{N:"#2b2d33",n:"#1b1c20",h:"#1f8f99"},
    trial:{H:"#c8703a",h:"#e8a070",d:"#8a4a24"}, sulfur:{s:"#8f8a6a",S:"#6a6650",O:"#f2e24a",o:"#b8a820"}, biomes:{M:"#e8dcb0",m:"#c8b888",g:"#5aa832",b:"#3a6ad0",y:"#e8c33a",R:"#c8322f"}
  });
  const big = (shape, pal, alt, size = 64) => `<img class="mc-px" src="${icon(shape, pal)}" alt="${alt ? esc(alt) : ""}" width="${size}" height="${size}">`;
  const esc = APTracker.esc;
  const NOW = () => (Date.now() / 1000 % 86400).toFixed(2);

  /* ---------- the world's layout ---------- */
  const STRUCT = { "Village":["house", "house"], "Pillager Outpost":["tower", "tower"], "Nether Fortress":["fortress", "fortress"], "Bastion Remnant":["bastion", "bastion"], "End City":["endcity", "endcity"],
    "Ocean Monument":["temple", "monument"], "Woodland Mansion":["house", "mansion"], "Ancient City":["fortress", "ancient"], "Trail Ruins":["temple", "ruins"],
    "Trial Chambers":["block", "trial"], "Sulfur Caves":["ore", "sulfur"], "Unvisited Biomes":["map", "biomes"] };
  // NeoForgeAP's structures that always sit in the Overworld (their own scene: far and deep)
  const FIXED = ["Ocean Monument", "Woodland Mansion", "Ancient City", "Trail Ruins", "Trial Chambers", "Sulfur Caves", "Unvisited Biomes"];
  const EXITS = { "Overworld Structure 1":"Overworld", "Overworld Structure 2":"Overworld", "Nether Structure 1":"The Nether", "Nether Structure 2":"The Nether", "The End Structure":"The End" };
  const DEFAULT = { "Overworld Structure 1":"Village", "Overworld Structure 2":"Pillager Outpost", "Nether Structure 1":"Nether Fortress", "Nether Structure 2":"Bastion Remnant", "The End Structure":"End City" };
  const DIMS = [
    { k:"Overworld", cls:"ow", ground:["grass", "grass"], blurb:"Where every run begins" },
    { k:"Far and deep", cls:"fd", fixed:true, blurb:"Landmarks of the Overworld" },
    { k:"The Nether", cls:"ne", ground:["grass", "netherrack"], blurb:"Through an obsidian portal" },
    { k:"The End", cls:"en", ground:["grass", "endstone"], blurb:"Past the stronghold's portal" }];
  const ORDER = ["Overworld", "Village", "Pillager Outpost", "Ocean Monument", "Woodland Mansion", "Ancient City", "Trail Ruins", "Trial Chambers", "Sulfur Caves", "Unvisited Biomes",
    "The Nether", "Nether Fortress", "Bastion Remnant", "The End", "End City"];
  // advancement icons by what they're about (anything unmatched uses its region's block)
  const ADV_ICON = [
    [/diamond|cover me with/i, "gem", "diamondg"], [/netherite|debris|hidden in the depths|serious dedication/i, "gem", "scrap"], [/iron|hardware|suit up|getting an upgrade/i, "ingot", "iron"],
    [/stone age|time to mine|getting wood|minecraft$|benchmaking/i, "pick", "stonepick"], [/fish|tactical/i, "rod", "rod"], [/bow|arrow|sniper|bullseye|take aim|arbal|betsy|frightening|two birds|shot/i, "bow", "bow"],
    [/brew|cocktail|potion|furious/i, "bottle", "potion"], [/enchant/i, "book", "book"], [/dream|bed/i, "bed", "bed"], [/bee|sticky|honey/i, "bee", "bee"],
    [/trade|emerald|deal|hired help|star trader/i, "gem", "emerald"], [/zombie doctor|flesh/i, "meat", "flesh"], [/bucket|hot stuff|axolotl|tadpole/i, "bucket", "bucket"],
    [/shield|not today/i, "shield", "shield"], [/pigs fly|saddle|boat has legs|this boat/i, "saddle", "saddle"], [/spyglass|is it a/i, "spyglass", "spyglass"],
    [/oh shiny|bastion|gold|those were the days|war pigs|cover me in/i, "ingot", "gold"], [/free the end|next generation|dragon|end\.\.\. again|mint/i, "dragon", "dragon"],
    [/wither|beacon/i, "wither", "wither"], [/nether|deeper|hot tourist|subspace|return to sender|uneasy|into fire|spooky/i, "fire", "fire"], [/pearl|end$|remote getaway|the city|sky's the limit|great view/i, "orb", "pearl"],
    [/husbandry|best friends|two by two|cow|seedy|balanced diet|bake|monster|hunter|lead/i, "meat", "meat"]];
  const REGION_ICON = { "Overworld":["grass", "grass"], "Village":["house", "house"], "Pillager Outpost":["tower", "tower"], "The Nether":["grass", "netherrack"], "Nether Fortress":["fortress", "fortress"],
    "Bastion Remnant":["bastion", "bastion"], "The End":["grass", "endstone"], "End City":["endcity", "endcity"], ...Object.fromEntries(FIXED.map(r => [r, null])) };
  const advIcon = (name, region) => { for(const [re, sh, pal] of ADV_ICON) if(re.test(name)) return [sh, pal]; return REGION_ICON[region] || STRUCT[region] || ["grass", "grass"]; };
  const palOf = k => PAL[k] || { iron:TIER.iron, gold:TIER.gold, stonepick:{ ...TIER.stone, ...WOOD } }[k] || {};

  let DATA = { versions:{}, kinds:{} }, REGION = {}, KIND = {};
  // the world's regions differ between releases (the old Archipelago world, NeoForgeAP 2.0, 2.1, 2.2): use the release
  // whose advancement names match this slot's best (ties go to the newest)
  const regionMaps = new Map();
  function regionsFor(t){
    const key = t.locations.length + "|" + (t.locations[0] || {}).name;
    if(regionMaps.has(key)) return regionMaps.get(key);
    let best = null, score = -1;
    for(const [v, regs] of Object.entries(DATA.versions)){
      const map = {}; for(const [r, names] of Object.entries(regs)) for(const n of names) map[n] = r;
      const hit = t.locations.reduce((a, l) => a + (l.name in map), 0);
      if(hit >= score){ best = map; score = hit; }
    }
    regionMaps.set(key, best || REGION); return best || REGION;
  }

  /* ---------- state ---------- */
  const mcache = new Map();
  function model(t){
    const key = t.slot + "|" + t.checked.length + "|" + t.items.length + "|" + (t.inLogic ? t.inLogic.size : -1) + "|" + (t.inLogicMaybe ? t.inLogicMaybe.size : -1);
    if(mcache.has(key)) return mcache.get(key);
    const logic = t.inLogic, maybe = t.inLogicMaybe, R = new Map(ORDER.map(r => [r, { r, all:[], done:0, ready:[], maybe:[] }])), RG = regionsFor(t);
    for(const l of t.locations){
      const s = R.get(RG[l.name]) || R.get("Overworld"); s.all.push(l);
      if(l.done){ s.done++; continue; }
      if(logic && logic.has(l.id)) s.ready.push(l); else if(maybe && maybe.has(l.id)) s.maybe.push(l);
    }
    const structs = (t.slotData || {}).structures || DEFAULT;
    const placed = {}; for(const d of DIMS) placed[d.k] = [];
    for(const [exit, st] of Object.entries(structs)) if(EXITS[exit] && R.has(st)) placed[EXITS[exit]].push(st);
    placed["Far and deep"] = FIXED.filter(r => R.get(r).all.length);
    const ready = [...R.values()].reduce((n, s) => n + s.ready.length, 0), maybeN = [...R.values()].reduce((n, s) => n + s.maybe.length, 0);
    const doneOf = n => { const l = t.locations.find(x => x.name === n); return !!(l && l.done); };
    const m = { R, placed, logic:!!logic, ready, maybe:maybeN, done:t.locations.filter(l => l.done).length, total:t.locations.length,
      dragon:doneOf("Free the End"), wither:doneOf("Withering Heights"), compassOn:"structure_compasses" in (t.slotData || {}) ? !!t.slotData.structure_compasses : t.items.some(i => /^Structure Compass/.test(i.name)) ? true : null };
    mcache.set(key, m); if(mcache.size > 20) mcache.delete(mcache.keys().next().value);
    return m;
  }
  const stateOf = (m, s) => !s.all.length ? "none" : s.done === s.all.length ? "done" : s.ready.length ? "go" : s.maybe.length ? "mb" : m.logic ? "shut" : "plain";
  const goalOf = t => { const sd = t.slotData || {};
    return { adv:sd.advancement_goal || 0, shards:sd.egg_shards_required || 0, avail:sd.egg_shards_available || 0,
      bosses:{ ender_dragon:["dragon"], wither:["wither"], both:["dragon", "wither"], none:[] }[sd.required_bosses] || [] }; };
  // what opens each part of the world (shown when it's still out of reach)
  const ironIngots = t => t.has("Progressive Tools") && t.has("Progressive Resource Crafting");
  function portalNeeds(t, which){
    if(which === "nether") return [["Flint and Steel", t.has("Flint and Steel")], ["Bucket (or diamond tools)", t.has("Bucket") || t.count("Progressive Tools") >= 3, ["Bucket", "Progressive Tools"]],
      ["Iron ingots: tools and resource crafting", ironIngots(t), ["Progressive Tools", "Progressive Resource Crafting"]]];
    return [["Brewing", t.has("Brewing")], [`3 Ender Pearls ×4 (${Math.min(4, t.count("3 Ender Pearls"))}/4)`, t.count("3 Ender Pearls") >= 4, ["3 Ender Pearls"]], ["Blaze rods from a Nether Fortress", null]];
  }

  /* ---------- banner ---------- */
  function banner(t, m){
    const g = goalOf(t), shards = t.count("Dragon Egg Shard"), lvl = m.done, pct = g.adv ? Math.min(100, lvl / g.adv * 100) : 100;
    const clouds = [[4, 18, 1.4], [38, 8, 1], [70, 22, 1.2]].map(([x, y, s], i) => `<i style="left:${x}%;top:${y}px;--s:${s};--d:${i * 23}s"></i>`).join("");
    const parts = [];
    if(g.adv) parts.push(`<b>${g.adv}</b> advancements`);
    if(g.shards) parts.push(`<b>${g.shards}</b> dragon egg shard${g.shards > 1 ? "s" : ""}`);
    for(const b of g.bosses) parts.push(b === "dragon" ? "the <b>Ender Dragon</b>" : "the <b>Wither</b>");
    const eggs = g.shards || g.avail ? `<div class="mc-eggs"${t.hint(["Dragon Egg Shard"], "Dragon egg shards")}>${Array.from({ length:Math.max(g.avail, g.shards, shards) }, (_, i) =>
      `<img class="mc-px${i < shards ? "" : " off"}${g.shards && i === g.shards - 1 ? " need" : ""}" src="${icon("egg", PAL.egg)}" alt="" width="26" height="26">`).join("")}<span>${shards}${g.shards ? `/${g.shards}` : ""} egg shards</span></div>` : "";
    const boss = k => { const req = g.bosses.includes(k), done = k === "dragon" ? m.dragon : m.wither;
      return `<span class="mc-boss${done ? " done" : ""}${req ? " req" : ""}" title="${k === "dragon" ? "Ender Dragon" : "Wither"}${req ? " (part of the goal)" : ""}: ${done ? (k === "dragon" ? "freed the End" : "summoned") : "not yet"}">${big(k, PAL[k], "", 34)}</span>`; };
    return `<header class="mc-sky${t.goal ? " won" : ""}"><div class="mc-clouds" aria-hidden="true">${clouds}</div><div class="mc-sun" aria-hidden="true"></div>
      <div class="mc-hero">${big("grass", PAL.grass, "", 72)}<div><small>Archipelago · Minecraft</small><h2>${t.goal ? "Victory!" : esc(t.name || "Minecraft")}</h2>
        <p>${t.goal ? "Goal complete." : parts.length ? `Goal: ${parts.join(", ")}.` : "Goal: defeat the Ender Dragon."}${!t.goal && t.logicGoal ? ` <em>Everything for the goal is in reach.</em>` : ""}</p>
        ${eggs}${m.logic ? "" : `<p class="mc-note">${t.logicNote ? esc(t.logicNote) : `"Ready now" needs exact logic on the server: run <code>tracker update</code> in the console.`}</p>`}</div></div>
      <div class="mc-stats">${m.logic ? `<div class="go"><b>${m.ready}</b><span>ready now</span></div>` : ""}${m.maybe ? `<div class="mb"><b>${m.maybe}</b><span>maybe</span></div>` : ""}
        <div class="mc-bosses">${boss("dragon")}${boss("wither")}</div></div>
      <div class="mc-xpbar" title="${lvl} of ${g.adv || m.total} advancements"><span class="mc-lvl">${lvl}</span><div><i style="width:${pct}%"></i></div><small>${g.adv ? `${lvl} / ${g.adv} for the goal` : `${lvl} / ${m.total}`}</small></div>
      <div class="mc-ground" aria-hidden="true"></div></header>`;
  }

  /* ---------- World ---------- */
  let openSpot = null;
  function toggle(e){
    if(e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    const hot = e.target.closest && e.target.closest(".mc-spot");
    if(hot && e.target.closest(".mc-pop") && e.type === "click") return;
    if(e.type === "keydown"){ if(!hot) return; e.preventDefault(); }
    const k = hot ? hot.dataset.k : null;
    openSpot = k && openSpot !== k ? k : null;
    for(const h of document.querySelectorAll(".mc-spot")){ const on = h.dataset.k === openSpot; h.classList.toggle("open", on); h.setAttribute("aria-expanded", on); }
  }
  document.addEventListener("click", toggle);
  document.addEventListener("keydown", toggle);

  const how = n => (DATA.how || {})[n] || "";
  const withHow = (l, show) => `${esc(l.name)}${show && how(l.name) ? `<small>${esc(how(l.name))}</small>` : ""}`;
  const advList = (arr, cls) => arr.slice(0, 10).map(l => `<li class="${cls}">${withHow(l, cls !== "todo")}</li>`).join("") + (arr.length > 10 ? `<li class="more">+${arr.length - 10} more</li>` : "");
  const needList = (t, rows) => `<ul class="mc-need">${rows.map(([label, ok, items]) => `<li class="${ok ? "on" : ok === null ? "info" : ""}"${!ok && items ? t.hint(items, label) : ""}>${ok ? "✔" : ok === null ? "•" : "✖"} ${esc(label)}</li>`).join("")}</ul>`;
  function spot(t, m, { k, title, img, s, needs, pos, sub }){
    const st = s ? stateOf(m, s) : sub.st, open = openSpot === k;
    const ready = s ? s.ready.length : 0, mb = s ? s.maybe.length : 0;
    const label = s ? (st === "done" ? "all done" : ready ? `${ready} ready` : mb ? `${mb} maybe` : st === "shut" ? (s.done ? "nothing ready" : "out of reach") : `${s.done}/${s.all.length}`) : sub.text;
    const body = s ? `${ready ? `<ul class="mc-plist">${advList(s.ready, "go")}</ul>` : ""}${mb ? `<ul class="mc-plist">${advList(s.maybe, "mb")}</ul>` : ""}
        ${st === "done" ? `<p class="mc-quiet">Every advancement here is done.</p>` : ""}${st === "shut" || st === "plain" ? `<p class="mc-quiet">${st === "shut" ? (s.done ? "Nothing more in reach here right now. Still to do:" : "Nothing in reach here yet. Still to do:") : "Still to do:"}</p><ul class="mc-plist">${advList(s.all.filter(l => !l.done), "todo")}</ul>` : ""}
        ${(st === "shut" || st === "plain" || (st === "mb" && !ready)) && needs ? `<p class="mc-quiet">To get in:</p>${needs}` : ""}`
      : `${needs || ""}${sub.note ? `<p class="mc-quiet">${sub.note}</p>` : ""}`;
    return `<div class="mc-spot ${st}${open ? " open" : ""}" data-k="${esc(k)}" style="left:${pos}%" tabindex="0" role="button" aria-expanded="${open}" aria-label="${esc(title)}: ${esc(label)}">
      <span class="mc-art">${img}${ready ? `<em class="mc-cnt">${ready}</em>` : ""}</span><span class="mc-sign"><b>${esc(title)}</b><small>${esc(label)}</small></span>
      <div class="mc-pop${pos > 60 ? " l" : pos < 22 ? " r" : ""}"><header><b>${esc(title)}</b>${s ? `<span>${ready ? `<em>${ready} ready</em> · ` : ""}${mb ? `<i>${mb} maybe</i> · ` : ""}${s.done}/${s.all.length} done</span>` : ""}</header>${body}</div></div>`;
  }
  function renderWorld(t){
    const m = model(t);
    const reached = r => { const s = m.R.get(r); return s.done > 0 || s.ready.length > 0; };
    const netherLit = m.logic ? reached("The Nether") : portalNeeds(t, "nether").every(r => r[1]);
    const endLit = m.logic ? reached("The End") : false;
    const compass = st => [`Structure Compass (${st})`, t.has(`Structure Compass (${st})`), [`Structure Compass (${st})`]];
    const scenes = DIMS.map(d => {
      const structs = m.placed[d.k], spots = [];
      if(d.fixed && !structs.length) return "";
      const n = (d.fixed ? 0 : 1) + structs.length + (d.k === "Overworld" ? 2 : 0);
      const at = i => Math.round((i + .5) / n * 100);
      let i = 0;
      const nat = m.R.get(d.k);
      const dimNeeds = d.k === "The Nether" ? needList(t, portalNeeds(t, "nether")) : d.k === "The End" ? needList(t, portalNeeds(t, "end")) : null;
      if(!d.fixed) spots.push(spot(t, m, { k:d.k, title:d.k === "Overworld" ? "The Overworld" : d.k, img:big(...d.ground.map((x, j) => j ? PAL[x] : x), d.k, 64), s:nat, needs:dimNeeds, pos:at(i++) }));
      for(const st of structs){
        const s = m.R.get(st), [sh, pal] = STRUCT[st];
        const rows = m.compassOn === false ? [] : [compass(st)]; if(rows.length && m.compassOn === null) rows[0][0] += " (if Structure Compasses is on)";
        if(d.k !== "Overworld" && !d.fixed) rows.unshift([`Reach ${d.k}`, reached(d.k)]);
        if(!rows.length) rows.push(["Gear to go adventuring", null]);
        spots.push(spot(t, m, { k:st, title:st, img:big(sh, PAL[pal], st, 64), s, needs:needList(t, rows), pos:at(i++) }));
      }
      if(d.k === "Overworld"){
        spots.push(spot(t, m, { k:"portal-nether", title:"Nether Portal", img:`<span class="mc-portal${netherLit ? " lit" : ""}">${big("portal", netherLit ? PAL.portalOn : PAL.portalOff, "Nether portal", 64)}</span>`,
          needs:needList(t, portalNeeds(t, "nether")), pos:at(i++), sub:{ st:netherLit ? "lit" : "cold", text:netherLit ? "lit" : "unlit", note:netherLit ? "The way to the Nether is open." : "" } }));
        spots.push(spot(t, m, { k:"portal-end", title:"End Portal", img:`<span class="mc-portal end${endLit ? " lit" : ""}">${big("endportal", endLit ? PAL.endOn : PAL.endOff, "End portal", 64)}</span>`,
          needs:needList(t, portalNeeds(t, "end")), pos:at(i++), sub:{ st:endLit ? "lit" : "cold", text:endLit ? "open" : "closed", note:endLit ? "The End is in reach." : "Find a stronghold with eyes of ender: blaze powder and ender pearls." } }));
      }
      const fx = d.cls === "ow" ? `<div class="mc-fx clouds">${[8, 46, 78].map((x, j) => `<i style="left:${x}%;--d:${j * 31}s"></i>`).join("")}</div>`
        : d.cls === "fd" ? `<div class="mc-fx bubbles">${Array.from({ length:12 }, (_, j) => `<i style="left:${(j * 43) % 100}%;--d:${(j * 1.3) % 8}s"></i>`).join("")}</div>`
        : d.cls === "ne" ? `<div class="mc-fx ash">${Array.from({ length:16 }, (_, j) => `<i style="left:${(j * 41) % 100}%;--d:${(j * 1.7) % 9}s"></i>`).join("")}</div>`
        : `<div class="mc-fx stars">${Array.from({ length:26 }, (_, j) => `<i style="left:${(j * 37) % 100}%;top:${(j * 53) % 62}%;--d:${(j * .9) % 5}s"></i>`).join("")}</div>`;
      const regs = d.fixed ? structs : [d.k, ...structs], total = regs.reduce((a, r) => a + m.R.get(r).all.length, 0), done = regs.reduce((a, r) => a + m.R.get(r).done, 0);
      return `<section class="mc-dim ${d.cls}${!d.fixed && d.k !== "Overworld" && !reached(d.k) && m.logic ? " far" : ""}"><header><h3>${esc(d.k)}</h3><span>${done}/${total} advancements</span></header>
        <div class="mc-scene">${fx}<div class="mc-row">${spots.join("")}</div><div class="mc-floor"></div></div></section>`;
    }).join("");
    const legend = `<p class="mc-legend"><span class="go">bobbing: advancements ready now</span>${m.maybe ? `<span class="mb">purple: maybe (depends on combat difficulty or Structure Compasses, which seeds from before NeoForgeAP 2.1 don't record)</span>` : ""}<span class="done">gold: all done</span><span>hover or tap anything in the world</span></p>`;
    return `<div class="mc" style="--now:${NOW()}">${banner(t, m)}${scenes}${legend}${readyList(m)}</div>`;
  }
  function readyList(m){
    if(!m.logic) return "";
    const rs = ORDER.map(r => m.R.get(r)).filter(s => s.ready.length || s.maybe.length);
    if(!rs.length) return `<section class="mc-sec"><h3>Ready now</h3><p class="mc-quiet">Nothing in reach right now. Wait for more items, or ask for a hint.</p></section>`;
    return `<section class="mc-sec"><h3>Ready now <small>${m.ready} advancement${m.ready === 1 ? "" : "s"} you can get${m.maybe ? `, ${m.maybe} maybe` : ""}</small></h3><div class="mc-cols">
      ${rs.map(s => { const [sh, pal] = REGION_ICON[s.r] || STRUCT[s.r]; return `<details class="mc-rc"${s.ready.length + s.maybe.length <= 8 ? " open" : ""}><summary>${big(sh, PAL[pal], "", 24)}<b>${esc(s.r)}</b><span>${s.ready.length ? `<em>${s.ready.length}</em>` : ""}${s.maybe.length ? `<i>${s.maybe.length}?</i>` : ""}</span></summary>
        <ul>${s.ready.map(l => `<li>${withHow(l, true)}</li>`).join("")}${s.maybe.map(l => `<li class="mb">${withHow(l, true)}</li>`).join("")}</ul></details>`; }).join("")}</div></section>`;
  }

  /* ---------- Advancements ---------- */
  let filter = "all";
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-mcf]"); if(!b) return; filter = b.dataset.mcf; APTracker.refresh(); });
  // advancement tooltips: hover on desktop, tap (or Enter) to pin one open
  let openAdv = null;
  function toggleAdv(e){
    if(e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    const a = e.target.closest && e.target.closest(".mc-adv");
    if(e.type === "keydown"){ if(!a) return; e.preventDefault(); }
    const k = a ? a.dataset.n : null;
    openAdv = k && openAdv !== k ? k : null;
    for(const x of document.querySelectorAll(".mc-adv")){ const on = x.dataset.n === openAdv; x.classList.toggle("open", on); x.setAttribute("aria-expanded", on); }
  }
  // keep a tooltip inside the window: shift it sideways when it would stick out
  function fitTip(e){
    const a = e.target.closest && e.target.closest(".mc-adv"); if(!a) return;
    const tip = a.querySelector(".mc-tip"); if(!tip || getComputedStyle(tip).position === "fixed") return;
    tip.style.setProperty("--nudge", "0px");
    requestAnimationFrame(() => { const r = tip.getBoundingClientRect(), w = document.documentElement.clientWidth;
      const d = r.left < 8 ? 8 - r.left : r.right > w - 8 ? w - 8 - r.right : 0; if(d) tip.style.setProperty("--nudge", d + "px"); });
  }
  document.addEventListener("mouseover", fitTip);
  document.addEventListener("focusin", fitTip);
  document.addEventListener("click", toggleAdv);
  document.addEventListener("keydown", toggleAdv);
  function renderAdv(t){
    const m = model(t), kinds = goalOf(t);
    const kindOf = n => KIND[n] === "unreasonable" ? "challenge" : KIND[n] === "hard" ? "goal" : (KIND[n] === "dragon" || KIND[n] === "wither") ? "post" : "task";
    const groups = ORDER.map(r => m.R.get(r)).filter(s => s.all.length).map(s => {
      const tiles = s.all.filter(l => filter === "all" || (filter === "ready" ? !l.done && (m.logic ? s.ready.includes(l) || s.maybe.includes(l) : true) : !l.done)).map(l => {
        const st = l.done ? "done" : s.ready.includes(l) ? "go" : s.maybe.includes(l) ? "mb" : m.logic ? "shut" : "";
        const [sh, pal] = advIcon(l.name, s.r), kd = kindOf(l.name);
        const kindTxt = { challenge:"Challenge · unreasonable", goal:"Goal · hard", post:"After a boss", task:"" }[kd];
        const stTxt = { done:"Done", go:"Ready now: everything it needs is in reach", mb:"Maybe: in reach only with looser settings", shut:"Not in reach yet: it needs more items", "":"" }[st];
        const open = openAdv === l.name;
        return `<li class="mc-adv ${kd} ${st}${open ? " open" : ""}" data-n="${esc(l.name)}" tabindex="0" role="button" aria-expanded="${open}" aria-label="${esc(l.name)}${how(l.name) ? ": " + esc(how(l.name)) : ""}">
          <span class="mc-frame"><img class="mc-px" src="${icon(sh, palOf(pal))}" alt="" width="32" height="32"></span><b>${esc(l.name)}</b>
          <span class="mc-tip" role="tooltip"><strong class="${kd}">${esc(l.name)}</strong>${how(l.name) ? `<span>${esc(how(l.name))}</span>` : ""}${kindTxt ? `<em>${kindTxt}</em>` : ""}${stTxt ? `<i class="${st}">${stTxt}</i>` : ""}</span></li>`; }).join("");
      if(!tiles) return "";
      const [sh, pal] = REGION_ICON[s.r] || STRUCT[s.r];
      return `<section class="mc-tree"><header>${big(sh, PAL[pal], "", 28)}<h3>${esc(s.r)}</h3><span>${s.done}/${s.all.length}${s.ready.length ? ` · <em>${s.ready.length} ready</em>` : ""}${s.maybe.length ? ` · <i>${s.maybe.length} maybe</i>` : ""}</span></header><ul>${tiles}</ul></section>`;
    }).join("");
    const chip = (k, label) => `<button type="button" class="${filter === k ? "on" : ""}" data-mcf="${k}">${label}</button>`;
    return `<div class="mc" style="--now:${NOW()}">${banner(t, m)}
      <div class="mc-filter">${chip("all", "All")}${chip("ready", m.logic ? "Ready now" : "To do")}${m.logic ? chip("todo", "To do") : ""}
        <span class="mc-hint">Hover or tap an advancement to see what to do.</span><span class="mc-keys"><i class="task"></i>advancement <i class="goal"></i>hard <i class="challenge"></i>unreasonable <i class="post"></i>after a boss</span></div>
      ${groups || `<p class="mc-quiet">Nothing to show here.</p>`}</div>`;
  }

  /* ---------- Inventory ---------- */
  function renderInv(t){
    const m = model(t), pool = t.itemNames;
    const cell = (inner, { on = true, label = "", count = 0, hint = null, title = "" } = {}) =>
      `<div class="mc-cell"><div class="mc-slot${on ? "" : " off"}"${hint ? t.hint(hint, label) : ""} title="${esc(title || label)}">${inner}${count > 1 ? `<span class="mc-n">${count > 999 ? "999+" : count}</span>` : ""}</div>${label ? `<span class="mc-l">${esc(label)}</span>` : ""}</div>`;
    const ladders = LADDERS.filter(L => pool.includes(L.item)).map(L => { const n = t.count(L.item);
      return `<div class="mc-ladder"><span class="mc-k">${L.label}</span><div class="mc-lrow">${L.tiers.map(([tn, sh, pal], i) => cell(img(sh, pal, tn), { on:i < n, label:tn, hint:L.item, title:`${L.label}: ${tn} ${i < n ? "unlocked" : "locked"}` })).join('<span class="mc-arrow" aria-hidden="true">›</span>')}</div></div>`; }).join("");
    const unlocks = UNLOCKS.map(([re, sh, pal, label]) => { const nm = pool.find(n => re.test(n)); if(!nm) return ""; const on = t.has(nm);
      return cell(img(sh, PAL[pal], label), { on, label, hint:nm, title:`${label}: ${on ? "unlocked" : "locked"}` }); }).join("");
    const comps = pool.filter(n => /compass/i.test(n)).sort().map(n => { const st = (/\(([^)]+)\)/.exec(n) || [])[1] || n; const on = t.has(n);
      return cell(img("compass", PAL.compass, st), { on, label:st, hint:n, title:`${n}: ${on ? "received" : "not yet"}` }); }).join("");
    const books = pool.filter(n => /book$/i.test(n)).sort().map(n => { const on = t.has(n), l = n.replace(/ book$/i, "");
      return cell(img("book", PAL.book, l), { on, label:l, hint:n, title:`${n}: ${on ? "received" : "not yet"}` }); }).join("");
    const res = RES.map(([re, sh, pal, label]) => { if(!pool.some(n => re.test(n))) return ""; const total = stackTotal(t, re);
      return cell(img(sh, PAL[pal], label), { on:total > 0, label, count:total, hint:pool.filter(n => re.test(n)), title:`${label}: ${total} received` }); }).join("");
    const traps = t.count(/trap/i);
    const sec = (title, body, note = "") => body ? `<div class="mc-inv"><div class="mc-h"><h4>${title}</h4>${note ? `<span class="mc-dim">${note}</span>` : ""}</div>${body}</div>` : "";
    return `<div class="mc" style="--now:${NOW()}">${banner(t, m)}<div class="mc-gui">
      ${sec("Gear tiers", ladders && `<div class="mc-ladders">${ladders}</div>`, t.isMine ? "Click any slot for a hint" : "")}
      ${sec("Recipes unlocked", unlocks && `<div class="mc-grid">${unlocks}</div>`)}
      ${sec("Structure compasses", comps && `<div class="mc-grid">${comps}</div>`)}
      ${sec("Enchanted books", books && `<div class="mc-grid">${books}</div>`)}
      ${sec("Resources received", res && `<div class="mc-grid">${res}</div>`, traps ? `<img src="${icon("bee", PAL.bee)}" alt="" width="18" height="18" style="vertical-align:-3px;image-rendering:pixelated"> ${traps} bee trap${traps > 1 ? "s" : ""} received` : "")}
    </div></div>`;
  }
  function stackTotal(t, re){ let total = 0; for(const it of t.items) if(re.test(it.name)){ const m = /^(\d+)\s/.exec(it.name); total += m ? +m[1] : 1; } return total; }

  APTracker.register({
    game:"Minecraft",
    slotData:true,
    async init(api){
      DATA = await api.json("data/minecraft.json");
      for(const regs of Object.values(DATA.versions)) for(const [r, names] of Object.entries(regs)) for(const n of names) REGION[n] = r;   // newest last wins
      for(const k of ["dragon", "wither", "hard", "unreasonable"]) for(const n of DATA.kinds[k] || []) KIND[n] = k;
    },
    tabs:[{ id:"mc-world", label:"World", render:renderWorld }, { id:"mc-adv", label:"Advancements", render:renderAdv }, { id:"mc-inv", label:"Inventory", render:renderInv }],
    checksLabel:"Advancements by place",
    locationGroup:n => REGION[n] || "Overworld",   // (all releases together; the World and Advancements tabs use the slot's own)
    groupOrder:ORDER,
    card(t){
      const m = model(t), g = goalOf(t), parts = [];
      if(m.logic) parts.push(`${m.ready} ready now`);
      parts.push(`Advancements ${m.done}${g.adv ? `/${g.adv}` : ""}`);
      if(g.shards) parts.push(`Egg shards ${t.count("Dragon Egg Shard")}/${g.shards}`);
      return parts.join(" · ");
    }
  });
})();
