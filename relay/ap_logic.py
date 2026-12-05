#!/usr/bin/env python3
"""Exact logic for the tracker: rebuilds a player's world from its slot data, the way Universal Tracker does,
and says which of its locations the items they have received put in logic.

The relay runs this as a separate process (so a slow or broken world never stalls the page) and talks to it
in JSON lines on stdin/stdout:

  in : {"slot": 3, "game": "Stardew Valley", "name": "Abigail", "slot_data": {...}, "items": [item ids]}
  out: {"slot": 3, "logic": [location ids reachable now], "goal": true/false}      or  {"slot": 3, "error": "..."}
       (+ "maybe": [ids reachable only under some of the rolls the seed doesn't record], for worlds rebuilt several times;
        {"slot": 3, "unsupported": "why"} when a seed's settings can't be rebuilt at all)

It needs Archipelago's source next to it (relay/ap: the core modules and the worlds it supports; the egg's
installer fetches the files that match the server's Archipelago version) and a few pure-Python packages
(pyyaml, schema, pathspec, typing_extensions, bsdiff4, orjson). Only games listed in GAMES are rebuilt: their worlds
take every option and their random seed from slot data, so the rebuilt world is the one that was generated.

Worlds that aren't part of Archipelago (EXTERNAL) are downloaded from their own repository the first time a slot
needs them, at the version that generated the seed (read from slot data), into relay/ap/worlds/<folder>. If a
later seed needs a different version, the worker answers {"restart": true} and exits; the relay starts it again.
"""
import hashlib, importlib, json, traceback, logging, os, shutil, subprocess, sys, tarfile, tempfile, time, warnings, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
AP = os.environ.get("AP_SOURCE") or os.path.join(HERE, "ap")
GAMES = {"Stardew Valley", "Borderlands 2", "Spyro 2", "Ocarina of Time", "Pokemon Platinum", "Slay the Spire", "Slay the Spire II", "Satisfactory", "PathOfExile2", "Dark Souls III", "Dark Souls Remastered", "Minecraft",
         "Cyberpunk 2077", "Final Fantasy X"}
EXTERNAL = {
    "Borderlands 2": {"repo": "EdricY/Bouncy-Loot-God", "path": "worlds/borderlands2", "folder": "borderlands2",
                      "version": lambda sd: str(sd.get("version") or "")},
    "Spyro 2": {"repo": "Uroogla/S2AP", "path": "apworld/spyro2", "folder": "spyro2",
                "version": lambda sd: str(sd.get("apworldVersion") or "")},
    "Pokemon Platinum": {"repo": "ljtpetersen/platinum_archipelago", "path": "", "folder": "pokemon_platinum",
                         "version": lambda sd: str(sd.get("version") or ""), "prepare": lambda d: _platinum_prepare(d)},
    # slot data has no world version, only the mod's protocol version: follow the repo's release branch for it
    # slot data has no world version: follow the repo's release branch, refetching when its newest commit changes
    "Slay the Spire": {"repo": "cjmang/StS-AP-World", "path": "worlds/spire", "folder": "spire", "branch": "sts"},
    # slot data names the world's API version, which is also the release tag
    "Dark Souls Remastered": {"repo": "ArsonAssassin/DSAP", "path": "apworld/dsr", "folder": "dsr",
                              "version": lambda sd: str(sd.get("apworld_api_version") or "")},
    # qixils' NeoForgeAP world (released only as an apworld); seeds from the old world that Archipelago shipped up to
    # 0.6.1 come from that release instead. See _mc_version.
    "Minecraft": {"folder": "minecraft", "version": lambda sd, locations=(): _mc_version(sd, locations), "fetch": lambda want, out: _mc_fetch(want, out)},
    # slot data doesn't name the world version (its "world_version" is the client protocol): follow the newest release
    "Cyberpunk 2077": {"folder": "cyberpunk2077", "version": lambda sd: _latest_tag("247Tossing/cyberpunk_archipelago", "cyberpunk2077"),
                       "fetch": lambda want, out: _release_asset("247Tossing/cyberpunk_archipelago", want, "cyberpunk2077.apworld", "cyberpunk2077", out)},
    # slot data has the world version; each release carries ffx.apworld under the tag v<version>
    "Final Fantasy X": {"folder": "ffx", "version": lambda sd: str(sd.get("WorldVersion") or ""),
                        "fetch": lambda want, out: _release_asset("FFX-AP/Archipelago", f"v{want}" if want else "latest", "ffx.apworld", "ffx", out)},
    "PathOfExile2": {"repo": "IhleMa/poe2-apworld", "path": "worlds/PathOfExile2", "folder": "PathOfExile2", "branch": "main"},
    # slot data has the world version, but the repo tags its releases by the mod's version: find the tag that has it
    "Slay the Spire II": {"repo": "dlueben1/Slay-the-Spire-2-Archipelago", "path": "world/spire2", "folder": "spire2",
                          "version": lambda sd: str(sd.get("mod_compat_version") or ""),
                          "refs": lambda want: _tags_with_world_version("dlueben1/Slay-the-Spire-2-Archipelago", "world/spire2/archipelago.json", want)},
}



def _release_asset(repo, tag, asset, folder, out):
    """Download an .apworld attached to a GitHub release and extract its folder into out. True if it worked."""
    tmp = tempfile.mkdtemp(prefix="apasset-")
    try:
        url = f"https://github.com/{repo}/releases/" + ("latest/download/" if tag == "latest" else f"download/{tag}/") + asset
        dst = os.path.join(tmp, "world.zip")
        r = subprocess.run(["curl", "-fsSL", "--max-time", "120", "-o", dst, url], capture_output=True)
        if r.returncode != 0 or not zipfile.is_zipfile(dst):
            return False
        with zipfile.ZipFile(dst) as z:
            got = False
            for m in z.infolist():
                name = m.filename
                if m.is_dir() or not name.startswith(folder + "/") or ".." in name.split("/") or name.startswith("/"):
                    continue
                target = os.path.join(out, name[len(folder) + 1:])
                os.makedirs(os.path.dirname(target), exist_ok=True)
                with z.open(m) as src, open(target, "wb") as f:
                    shutil.copyfileobj(src, f)
                got = True
            return got
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

def _tags_with_world_version(repo, manifest, want, look=30):
    """Release tags (newest first) whose archipelago.json says world_version == want, then main as a last resort."""
    found = []
    try:
        r = subprocess.run(["curl", "-fsSL", "--max-time", "60", f"https://api.github.com/repos/{repo}/tags?per_page=100"], capture_output=True, text=True)
        tags = [t["name"] for t in json.loads(r.stdout or "[]")] if r.returncode == 0 else []
        for tag in tags[:look]:
            r = subprocess.run(["curl", "-fsSL", "--max-time", "30", f"https://raw.githubusercontent.com/{repo}/{tag}/{manifest}"], capture_output=True, text=True)
            if r.returncode == 0 and str(json.loads(r.stdout).get("world_version")) == want:
                found.append(f"refs/tags/{tag}")
                break
    except Exception as e:
        print(f"ap_logic: couldn't look up {repo}'s release tags: {e}", file=sys.stderr)
    return found + ["refs/heads/main"]


_latest = {}   # repo -> (tag, when looked up)


def _latest_tag(repo, folder):
    """A repo's newest release tag (asked at most every 15 minutes); the installed one if GitHub can't be asked."""
    tag, when = _latest.get(repo, (None, 0))
    if tag and time.time() - when < 900:
        return tag
    r = subprocess.run(["curl", "-fsSL", "--max-time", "30", f"https://api.github.com/repos/{repo}/releases/latest"], capture_output=True, text=True)
    try:
        loc = [json.loads(r.stdout)["tag_name"]] if r.returncode == 0 else []
    except (ValueError, KeyError, TypeError):
        loc = []
    if not loc:     # the API's hourly limit: the release page redirects to the tag too
        r = subprocess.run(["curl", "-sSI", "--max-time", "30", f"https://github.com/{repo}/releases/latest"], capture_output=True, text=True)
        loc = [l.split("/tag/", 1)[1].strip() for l in r.stdout.splitlines() if l.lower().startswith("location:") and "/tag/" in l]
    if not loc:
        try:
            return open(os.path.join(AP, "worlds", folder, ".version")).read().strip() or "latest"
        except OSError:
            return "latest"
    _latest[repo] = (loc[-1], time.time())
    return loc[-1]


def _codeload(repo, ref, path, out):
    """Download repo at ref from GitHub and extract its folder `path` ("" for all of it) into out. True if it worked."""
    tmp = tempfile.mkdtemp(prefix="apsrc-")
    try:
        tgz = os.path.join(tmp, "src.tgz")
        r = subprocess.run(["curl", "-fsSL", "--max-time", "120", "-o", tgz, f"https://codeload.github.com/{repo}/tar.gz/{ref}"], capture_output=True)
        if r.returncode != 0:
            return False
        with tarfile.open(tgz) as tf:
            members = []
            for m in tf.getmembers():
                if "/" not in m.name or m.issym() or m.islnk():
                    continue
                rel = m.name.split("/", 1)[1]
                if path and not rel.startswith(path + "/"):
                    continue
                m.name = rel[len(path) + 1:] if path else rel
                if m.name:
                    members.append(m)
            if not members:
                return False
            tf.extractall(out, members=members)
        return True
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def _platinum_prepare(d):
    # the world's data tables are generated from its TOML files when the .apworld is built, and it needs the
    # apnds library next to it: do both, as its Makefile does
    ver = open(os.path.join(d, "apnds_version.txt")).read().strip()
    tmp = tempfile.mkdtemp(prefix="apnds-")
    try:
        if not _codeload("ljtpetersen/apnds", f"refs/tags/v{ver}", "", tmp):
            raise RuntimeError(f"couldn't download apnds {ver}")
        shutil.copytree(os.path.join(tmp, "apnds"), os.path.join(d, "apnds"), dirs_exist_ok=True)
        open(os.path.join(d, "apnds", "__init__.py"), "a").close()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    r = subprocess.run([sys.executable, "data_gen.py"], cwd=d, capture_output=True, text=True)
    if r.returncode != 0 or not os.path.isfile(os.path.join(d, "data", "__init__.py")):
        raise RuntimeError("Pokemon Platinum data_gen.py failed: " + (r.stderr or r.stdout)[-400:])


def _spyro_options(sd):
    return dict(sd.get("options") or {})


def _spyro_after_early(w, sd):
    # the seed's own gemsanity picks (the world would otherwise pick its own at random)
    names = {v: k for k, v in w.location_name_to_id.items()}
    w.chosen_gem_locations = [names[i] for i in sd.get("gemsanity_ids") or [] if i in names]


def _oot_options(sd, locations=()):
    from worlds.oot import OOTWorld
    from worlds.oot.Location import location_name_to_id
    names = set(OOTWorld.options_dataclass.type_hints)
    opts = {k: v for k, v in sd.items() if k in names}
    if str(opts.get("mq_dungeons_mode")) in ("count", "3") and locations:
        # which dungeons are Master Quest was rolled at generation: read it off the slot's own locations
        by_id = {v: k for k, v in location_name_to_id.items()}
        loc_names = [by_id.get(i, "") for i in locations]
        dungeons = ["Deku Tree", "Dodongos Cavern", "Jabu Jabus Belly", "Forest Temple", "Fire Temple", "Water Temple", "Shadow Temple",
                    "Spirit Temple", "Bottom of the Well", "Ice Cavern", "Gerudo Training Ground", "Ganons Castle"]
        opts["mq_dungeons_mode"] = "specific"
        opts["mq_dungeons_list"] = [d for d in dungeons if any(n.startswith(d + " MQ ") for n in loc_names)]
    trials = opts.get("trials")
    if isinstance(trials, int) and 0 < trials < 6:
        opts["trials"] = 6    # which trials are on was rolled at generation; assume all, so nothing shows ready too early
    return opts


_OOT_BOSSES = ("Queen Gohma", "King Dodongo", "Barinade", "Phantom Ganon", "Volvagia", "Morpha", "Bongo Bongo", "Twinrova", "Links Pocket")
_OOT_MAX_PRICE = {"normal": 295, "affordable": 10, "starting_wallet": 95, "adults_wallet": 200, "giants_wallet": 500, "tycoons_wallet": 995}


def _oot_variant(w, k, step):
    """Rebuild k of several: which boss holds which medallion or stone, and the shop prices, were rolled at generation and
    aren't in slot data. Rotate the nine rewards through the nine bosses (so each reward sits on each boss once) and
    alternate the highest and lowest possible shop prices: what every rebuild agrees on is certain, the rest is "maybe"."""
    if step != "create_items":
        return
    mw = w.multiworld
    rewards = sorted(w.item_name_groups["rewards"])
    for i, boss in enumerate(_OOT_BOSSES):
        loc = mw.get_location(boss, w.player)
        loc.item = None
        loc.locked = False
        loc.place_locked_item(w.create_item(rewards[(i + k) % len(rewards)]))
    top = 10 if str(w.shopsanity_prices) == "affordable" else (_OOT_MAX_PRICE.get(str(w.shopsanity_prices), 995) if k % 2 == 0 else 0)
    for name in list(w.shop_prices):
        w.shop_prices[name] = top


def _oot_unsupported(sd):
    """Settings whose result the world rolls itself and slot data doesn't record."""
    off = lambda v: str(v).lower() in ("off", "false", "0", "none", "", "simple") if v is not None else True
    why = []
    for k, label in (("shuffle_interior_entrances", "interior entrances"), ("shuffle_grotto_entrances", "grotto entrances"),
                     ("shuffle_dungeon_entrances", "dungeon entrances"), ("shuffle_overworld_entrances", "overworld entrances"),
                     ("shuffle_bosses", "boss rooms"), ("owl_drops", "owl drops"), ("warp_songs", "warp songs"), ("spawn_positions", "spawn points")):
        v = sd.get(k)
        if v not in (None, False, 0) and not (isinstance(v, (list, tuple)) and not v) and str(v).lower() not in ("off", "false", "0", "none", "[]", "set()"):
            why.append(label)
    for k, label in (("dungeon_shortcuts", "dungeon shortcuts"), ("key_rings", "key rings")):
        if str(sd.get(k, "")).lower() in ("random_dungeons", "random"):
            why.append(label)
    if why:
        return ("This seed shuffles " + ", ".join(why) + ". The world rolls those itself and the server isn't told the result, "
                "so there's no exact \"ready now\" for it.")
    return None


def _absent(world_locs, locations):
    """Location names a world could randomize that this slot doesn't have: the ones its settings left vanilla."""
    have = set(locations)
    return [n for n, i in world_locs if i not in have]


def _ds3_options(sd, locations=()):
    from worlds.dark_souls_3 import DarkSouls3World
    o = dict(sd.get("options") or {})
    o["smooth_soul_items"] = o.pop("smooth_soul_locations", 1)
    o["smooth_upgrade_items"] = o.pop("smooth_upgrade_locations", 1)
    try:
        o["random_enemy_preset"] = json.loads(sd.get("random_enemy_preset") or "{}")
    except ValueError:
        pass
    if locations:
        # Locations left vanilla ("do not randomize") still count as checks and hand out their own item, so they look
        # like any other; only the three that would be missable copies of a key item drop out. Leave those out too.
        # (Any other vanilla location is then taken as randomized: its item counts once it's been picked up and sent,
        # which can only make the tracker a little cautious, never wrong.)
        ids = DarkSouls3World.location_name_to_id
        gone = _absent([(n, ids[n]) for n in DarkSouls3World.missable_dupe_prog_locs if n in ids], locations)
        if gone:
            o["excluded_location_behavior"] = "do_not_randomize"
            o["exclude_locations"] = sorted(gone)
    return o


def _ds3_fix(sd):
    # with enemies randomized, Yhorm left in his own arena is written as null, which the world's tracker support can't read
    if (sd.get("options") or {}).get("randomize_enemies") and not sd.get("yhorm"):
        sd = dict(sd, yhorm="Yhorm the Giant 3900800")
    return sd


def _ds3_variant(w, k, step):
    """Late Basin of Vows and Late DLC only add requirements and slot data doesn't record them: rebuild once with both
    off and once with both at their latest. Checks only the first allows come out as "maybe"."""
    if step == "generate_early":
        w.options.late_basin_of_vows.value = 2 * k
        w.options.late_dlc.value = 2 * k


def _dsr_options(sd, locations=()):
    from worlds.dsr import DSRWorld
    from worlds.dsr.Locations import location_tables, location_skip_categories, location_locked_categories, DSRLocationCategory
    o = dict(sd.get("options") or {})
    if locations:
        cats = {DSRLocationCategory.BOSS, DSRLocationCategory.ITEM_LOT}
        if o.get("fogwall_sanity"):
            cats.add(DSRLocationCategory.FOG_WALL)
        if o.get("boss_fogwall_sanity"):
            cats.add(DSRLocationCategory.BOSS_FOG_WALL)
        ids = DSRWorld.location_name_to_id
        cand = [(l.name, ids[l.name]) for t in location_tables.values() for l in t
                if l.category in cats and l.category not in location_skip_categories and l.category not in location_locked_categories and l.name in ids]
        gone = _absent(cand, locations)
        if gone:
            o["excluded_location_behavior"] = "do_not_randomize"
            o["exclude_locations"] = sorted(gone)
    return o


_CP_BITS = {"westbrook": 0, "city_center": 1, "heywood": 2, "santo_domingo": 3, "pacifica": 4, "badlands": 5, "dogtown": 6}


def _cp_options(sd, locations=()):
    """Cyberpunk 2077: district gating comes from slot data; which content is in the pool (gigs, tarot, side quests,
    vendors, Phantom Liberty, the goal) is read off which locations the slot has."""
    from worlds.cyberpunk2077 import Cyberpunk2077World
    from worlds.cyberpunk2077.locations import location_table, LocationCategory as C
    mask = int(sd.get("district_token_gated_major_mask") or 0)
    o = {"district_restriction_type": 1 if sd.get("restrict_by_major_district") or mask else 0,
         "restrict_by_sub_district": bool(sd.get("restrict_by_sub_district")),
         "weapon_restriction_type": int(sd.get("weapon_restriction_type") or 0),
         "death_link": bool(sd.get("death_link")), "vendor_sanity": bool(sd.get("vendor_sanity"))}
    for k, b in _CP_BITS.items():
        o[f"district_restrict_{k}"] = bool(mask >> b & 1)
    for k in ("pistol", "melee", "rifle", "sniper", "lmg", "shotgun", "smg"):
        o[f"weapon_restrict_{k}"] = bool(sd.get(f"weapon_restrict_{k}"))
    if locations:
        have = set(locations)
        ids = Cyberpunk2077World.location_name_to_id
        rows = [d for d in location_table.values() if d.code is not None and not d.retired and ids.get(d.display_name) in have]
        cats = {d.category for d in rows}
        o["include_gigs"] = C.GIG in cats
        o["include_tarot"] = C.TAROT in cats
        o["include_cyber_psycho_sighting"] = C.CYBERPSYCHO in cats
        o["include_ncpd_hustles"] = C.NCPD_HUSTLE in cats
        o["include_minor_quests"] = C.MINOR_QUEST in cats
        o["include_phantom_liberty_dlc"] = any(d.dlc_only or "Dogtown" in d.regions for d in rows)
        if cats & {C.SIDE_QUEST, C.DLC_SIDE, C.ENDING_SIDE_QUEST}:
            o["completion_goal"] = 1
        elif rows and all(d.dlc_only or d.display_name in ("Lifepath Chosen", "Ending Reached") for d in rows):
            o["completion_goal"] = 2
        else:
            o["completion_goal"] = 0
        subs = {d.vendor_subtype for d in rows if d.category == C.VENDOR}
        for k, sub in (("ripperdocs", "ripperdoc"), ("gunsmiths", "gunsmith"), ("clothing", "clothing"), ("melee", "melee"), ("netrunners", "netrunner")):
            o[f"vendor_{k}"] = sub in subs
    return o


def _ffx_fix(sd):
    # its tracker support reads customization_recipes back, but the world never writes it (it doesn't affect logic)
    return sd if "customization_recipes" in sd else dict(sd, customization_recipes=0)


# NeoForgeAP releases by the client_version their seeds carry (2.1 and later also put every option in slot data)
_MC_RELEASES = {9: "v2.0.1", 10: "v2.1.3", 11: "v2.2.1"}


def _mc_version(sd, locations=()):
    cv = sd.get("client_version")
    if "combat_difficulty" in sd:
        return _MC_RELEASES.get(cv, "latest")
    # client_version 9 is both NeoForgeAP 2.0 and the old world: the old one has 114 advancements, NeoForgeAP more
    return "v2.0.1" if len(locations) > 114 else "ap-0.6.1"


def _mc_fetch(want, out):
    if want == "ap-0.6.1":
        return _codeload("ArchipelagoMW/Archipelago", "refs/tags/0.6.1", "worlds/minecraft", out)
    return _release_asset("qixils/NeoForgeAP", want, "minecraft.apworld", "minecraft", out)


def _mc_options(sd):
    """Minecraft's slot data has its goal settings and where each structure ended up (set back as plando connections)."""
    o = {k: sd[k] for k in ("advancement_goal", "egg_shards_required", "egg_shards_available", "required_bosses") if k in sd}
    o["egg_shards_available"] = max(o.get("egg_shards_available", 0), o.get("egg_shards_required", 0))
    o["death_link"] = bool(sd.get("death_link"))
    o["send_defeated_mobs"] = bool(sd.get("MC35"))
    o["shuffle_structures"] = False
    o["plando_connections"] = [{"entrance": e, "exit": r, "direction": "both"} for e, r in (sd.get("structures") or {}).items()]
    return o


def _mc_variant(w, k, step):
    """Seeds from before NeoForgeAP 2.1 don't record combat difficulty or Structure Compasses, and each only adds
    requirements: rebuild once at the strictest (easy combat, compasses needed) and once at the loosest (hard, no
    compasses). Checks only the second allows come out as "maybe". Newer seeds restore both themselves."""
    if step == "generate_early" and not getattr(w, "using_ut", False):
        w.options.combat_difficulty.value = 2 if k else 0
        w.options.structure_compasses.value = 0 if k else 1


# Worlds whose Universal Tracker support doesn't restore everything by itself (or that have none): options to apply
# from slot data, and a fix-up after generate_early.
ADAPT = {"Spyro 2": {"options": _spyro_options, "after_early": _spyro_after_early},
         # OoT shuffles which boss holds which medallion or stone, and shop prices, and slot data records neither:
         # rebuild it several times covering those rolls; checks that depend on them come out as "maybe"
         "Ocarina of Time": {"options": _oot_options, "unsupported": _oot_unsupported, "variant": _oot_variant, "samples": 9},
         # reads its options and every roll back out of slot data, but only when told this is a tracker's rebuild
         "Pokemon Platinum": {"fake": True},
         # rebuilt the way Universal Tracker shows it: in tracker mode the world opens HUB tiers 1-2 and skips the
         # "early buildings" gates, which depend on placement options that slot data doesn't record
         "Satisfactory": {"fake": True},
         # a Manual world built for Universal Tracker: options, class and starting picks all come back from slot data
         "PathOfExile2": {"fake": True},
         # options from slot data, plus the ones it leaves out read off which locations the slot has
         "Dark Souls III": {"options": _ds3_options, "fix": _ds3_fix, "variant": _ds3_variant, "samples": 2},
         "Dark Souls Remastered": {"options": _dsr_options},
         "Minecraft": {"options": _mc_options, "variant": _mc_variant, "samples": 2},
         # district gates from slot data; content toggles and the goal read off which locations the slot has
         "Cyberpunk 2077": {"options": _cp_options},
         # rebuilds itself from slot data (Universal Tracker support); one key it reads back is missing
         "Final Fantasy X": {"fix": _ffx_fix}}

warnings.filterwarnings("ignore")
os.environ.setdefault("SKIP_REQUIREMENTS_UPDATE", "1")
logging.disable(logging.WARNING)
sys.path.insert(0, AP)
os.chdir(AP)
_out = sys.stdout
sys.stdout = sys.stderr          # anything the worlds print goes to the log, never into the reply stream

from argparse import Namespace                         # noqa: E402
from BaseClasses import CollectionState, MultiWorld    # noqa: E402
from worlds.AutoWorld import AutoWorldRegister, call_all  # noqa: E402

STEPS = ("generate_early", "create_regions", "create_items", "set_rules", "connect_entrances", "generate_basic")
worlds = {}     # slot -> (key, multiworld, world)


def build(game, name, slot_data, locations=(), seed=0):
    wt = AutoWorldRegister.world_types[game]
    mw = MultiWorld(1)
    mw.game = {1: game}
    mw.player_name = {1: name or "Player"}
    mw.set_seed(seed)
    if ADAPT.get(game, {}).get("fake"):
        mw.generation_is_fake = True
    # defaults first, then the world reads its options and its seed back out of slot data
    opt = ADAPT.get(game, {}).get("options")
    given = (opt(slot_data, locations) if opt and opt.__code__.co_argcount > 1 else opt(slot_data)) if opt else {}
    args = Namespace(**{k: {1: v.from_any(given[k] if k in given else v.default)} for k, v in wt.options_dataclass.type_hints.items()})
    probe = MultiWorld(1); probe.game = {1: game}; probe.player_name = dict(mw.player_name); probe.set_seed(seed)
    probe.set_options(args)
    interp = getattr(type(probe.worlds[1]), "interpret_slot_data", None)     # Universal Tracker support is optional
    passthrough = probe.worlds[1].interpret_slot_data(slot_data) if interp else None
    mw.re_gen_passthrough = {game: passthrough} if passthrough is not None else {}
    mw.set_options(args)
    w = mw.worlds[1]
    if interp:
        w.interpret_slot_data(slot_data)
    mw.state = CollectionState(mw)
    for step in STEPS:
        call_all(mw, step)
        if step == "generate_early" and "after_early" in ADAPT.get(game, {}):
            ADAPT[game]["after_early"](w, slot_data)
        if "variant" in ADAPT.get(game, {}):
            ADAPT[game]["variant"](w, seed, step)
    # the server sends starting items like any other, so count them once; events without an id (OoT's Epona, Time
    # Travel...) are never sent, so those stay
    mw.precollected_items[1] = [i for i in mw.precollected_items[1] if i.code is None]
    return mw, w


_heads = {}   # (repo, branch) -> (sha, when looked up)


def _branch_head(repo, branch, fallback):
    """The newest commit on a branch (asked at most every 15 minutes); the installed version if GitHub can't be asked."""
    sha, when = _heads.get((repo, branch), (None, 0))
    if sha and time.time() - when < 900:
        return sha
    r = subprocess.run(["curl", "-fsSL", "--max-time", "30", "-H", "Accept: application/vnd.github.sha",
                        f"https://api.github.com/repos/{repo}/commits/{branch}"], capture_output=True, text=True)
    sha = r.stdout.strip()[:40] if r.returncode == 0 and len(r.stdout.strip()) >= 40 else None
    if not sha:
        return fallback or f"{branch}-head"
    _heads[(repo, branch)] = (sha, time.time())
    return sha


def fetch_world(game, slot_data, locations=()):
    """Make sure an external world is installed at the version the seed was made with. Returns True when the
    worker has to restart to load it (a different version is already imported)."""
    ext = EXTERNAL[game]
    dest = os.path.join(AP, "worlds", ext["folder"])
    have = open(os.path.join(dest, ".version")).read().strip() if os.path.isfile(os.path.join(dest, ".version")) else None
    if "branch" in ext:
        want = _branch_head(ext["repo"], ext["branch"], have)
        ext = dict(ext, refs=([want] if len(want) == 40 else []) + [f"refs/heads/{ext['branch']}"])
    else:
        want = ext["version"](slot_data, locations) if ext["version"].__code__.co_argcount > 1 else ext["version"](slot_data)
    if have == want and game in AutoWorldRegister.world_types:
        return False
    if have != want:
        tmp = tempfile.mkdtemp(prefix="apworld-")
        try:
            got = None
            refs = ext.get("refs") or ([f"refs/tags/v{want}", f"refs/tags/{want}"] if want else []) + ["refs/heads/main", "refs/heads/master"]
            if callable(refs):
                refs = refs(want)
            out = os.path.join(tmp, "world")
            if "fetch" in ext:
                got = (want, out) if ext["fetch"](want, out) else None
                refs = []
            for ref in refs:
                if _codeload(ext["repo"], ref, ext["path"], out):
                    got = (ref, out)
                    break
            if not got:
                raise RuntimeError(f"couldn't download the {game} world from {ext.get('repo', 'its release')} ({want})")
            if "prepare" in ext:
                ext["prepare"](out)
            shutil.rmtree(dest, ignore_errors=True)
            shutil.move(got[1], dest)
            with open(os.path.join(dest, ".version"), "w") as f:
                f.write(want)
            print(f"ap_logic: installed the {game} world {want or '(unversioned)'} from {ext.get('repo', 'its release')} ({got[0]})", file=sys.stderr)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    if game in AutoWorldRegister.world_types:     # an older version is loaded in this process
        return True
    importlib.import_module("worlds." + ext["folder"])
    return False


def solve(req):
    slot, game = req["slot"], req["game"]
    if game not in GAMES:
        return {"slot": slot, "error": f"no logic for {game}"}
    if game in EXTERNAL and fetch_world(game, req["slot_data"], req.get("locations") or ()):
        return {"slot": slot, "restart": True}
    if "fix" in ADAPT.get(game, {}):
        req = dict(req, slot_data=ADAPT[game]["fix"](req["slot_data"]))
    why = ADAPT.get(game, {}).get("unsupported", lambda sd: None)(req["slot_data"])
    if why:
        return {"slot": slot, "unsupported": why}
    samples = ADAPT.get(game, {}).get("samples", 1)
    key = hashlib.sha1(json.dumps([game, req.get("name"), req["slot_data"], samples], sort_keys=True).encode()).hexdigest()
    if slot not in worlds or worlds[slot][0] != key:
        t = time.time()
        built = [build(game, req.get("name"), req["slot_data"], req.get("locations") or (), seed=k) for k in range(samples)]
        worlds[slot] = (key, built)
        print(f"ap_logic: rebuilt {game} for slot {slot} in {time.time() - t:.1f}s", file=sys.stderr)
    _, built = worlds[slot]
    results, goals = [], []
    for mw, w in built:
        state = CollectionState(mw)
        names = w.item_id_to_name
        for i in req.get("items") or []:
            n = names.get(i)
            if n:
                state.collect(w.create_item(n), prevent_sweep=True)
        state.sweep_for_advancements()
        results.append({l.address for l in mw.get_locations(1) if l.address is not None and l.can_reach(state)})
        goals.append(bool(mw.completion_condition[1](state)))
    # with several rebuilds (worlds that roll things slot data doesn't record), "logic" is what every one of them agrees
    # is reachable and "maybe" what only some of them do
    sure = set.intersection(*results)
    out = {"slot": slot, "logic": sorted(sure), "goal": all(goals)}
    if samples > 1:
        out["maybe"] = sorted(set.union(*results) - sure)
        out["goal_maybe"] = any(goals) and not all(goals)
    return out


def main():
    print(json.dumps({"ready": sorted(g for g in GAMES if g in AutoWorldRegister.world_types or g in EXTERNAL)}), file=_out, flush=True)
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        req = {}
        try:
            req = json.loads(line)
            res = solve(req)
        except Exception as e:      # one bad world must not take the others down
            traceback.print_exc(file=sys.stderr)
            res = {"slot": req.get("slot") if isinstance(req, dict) else None, "error": f"{type(e).__name__}: {e}"}
        print(json.dumps(res, separators=(",", ":")), file=_out, flush=True)
        if res.get("restart"):
            sys.exit(0)


if __name__ == "__main__":
    main()
