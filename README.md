# Archipelago Live Tracker

A live web tracker for an [Archipelago](https://archipelago.gg) multiworld, hosted by the same Pterodactyl server as the Archipelago server itself. Everyone opens one page and sees every player's progress update live: checks, items, hints and goals. Players can click anything they haven't unlocked yet to ask the server for a hint.

Games with their own tracker get a custom view. Every other game gets the generic one.

| Game | Folder |
| --- | --- |
| Path of Exile (StuBob's world) | `tracker/games/path-of-exile` ("likely ready" estimate, see below) |
| Cyberpunk 2077 (247Tossing's cyberpunk_archipelago) | `tracker/games/cyberpunk-2077` (exact logic from Archipelago, see below) |
| Final Fantasy X (FFX-AP) | `tracker/games/final-fantasy-x` (exact logic from Archipelago, see below) |
| Path of Exile 2 (IhleMa's PathOfExile2) | `tracker/games/path-of-exile-2` (exact logic from Archipelago, see below) |
| Dark Souls III | `tracker/games/dark-souls-3` (exact logic from Archipelago, see below) |
| Dark Souls Remastered (ArsonAssassin's DSAP) | `tracker/games/dark-souls-remastered` (exact logic from Archipelago, see below) |
| Minecraft (qixils' NeoForgeAP) | `tracker/games/minecraft` (exact logic from Archipelago, see below) |
| Baldur's Gate 3 | `tracker/games/baldurs-gate-3` |
| Satisfactory | `tracker/games/satisfactory` (exact logic from Archipelago, see below) |
| StarCraft II | `tracker/games/starcraft-2` |
| Animal Crossing | `tracker/games/animal-crossing` |
| Stardew Valley | `tracker/games/stardew-valley` (exact logic from Archipelago, see below) |
| Age of Empires II: DE (Ageipelago) | `tracker/games/age-of-empires-2` |
| Borderlands 2 (Bouncy Loot God) | `tracker/games/borderlands-2` (exact logic from Archipelago, see below) |
| Spyro 2: Ripto's Rage (S2AP) | `tracker/games/spyro-2` (exact logic from Archipelago, see below) |
| The Legend of Zelda: Ocarina of Time | `tracker/games/ocarina-of-time` (exact logic from Archipelago, see below) |
| Elden Ring | `tracker/games/elden-ring` |
| Old School RuneScape | `tracker/games/old-school-runescape` |
| Pokémon Platinum | `tracker/games/pokemon-platinum` (exact logic from Archipelago, see below) |
| Slay the Spire (cjmang's StS-AP-World) | `tracker/games/slay-the-spire` (exact logic from Archipelago, see below) |
| Slay the Spire II | `tracker/games/slay-the-spire-2` (exact logic from Archipelago, see below) |
| Resident Evil 4 Remake | `tracker/games/resident-evil-4-remake` |
| Wynncraft | `tracker/games/wynncraft` |

## Setting up the server

1. In the Pterodactyl admin area, import `egg/egg-archipelago-multiworld-tracker.json` (Nests → Import Egg), or update your existing egg with it.
2. Give the server a second port (Network → Allocations) and put it in the **Tracker Port** variable.
3. Check that **Tracker Files** contains this repo (`IhleMa/archipelago-trackers`). The install downloads the tracker and every game tracker from here.
4. Reinstall the server, upload a seed to `seeds/` and start it.
5. Open `http://<server address>:<tracker port>` (or `https://`, see [HTTPS](#https)).

Reinstalling pulls the newest version from this repo. Game folders are merged, not replaced, so files you added on the server stay, like the Old School RuneScape map image or game trackers of your own.

If GitHub can't be reached during install, the egg falls back to a built-in copy of the core tracker, where every game uses the generic view until the next successful install or update.

## HTTPS

Upload a certificate and its private key into the server's `certs` folder (File Manager; create the folder if it isn't there). The tracker then serves `https://<your domain>:<tracker port>` on the same port. A plain `http://` link to that port is redirected to HTTPS. No restart is needed: the relay looks at the folder every 30 seconds and picks up new or renewed files by themselves.

- The file names don't matter. It finds the private key and the certificate itself, and prefers the full chain when there are several (certbot's `fullchain.pem` + `privkey.pem`, or a Cloudflare origin certificate saved as `cert.pem` + `key.pem`, both work).
- The certificate has to be for the domain you open the tracker with, pointing at this server.
- With Cloudflare's proxy (orange cloud) in front, the tracker port has to be one Cloudflare forwards for HTTPS: 443, 2053, 2083, 2087, 2096 or 8443. Set SSL/TLS to "Full (strict)" when you use an origin certificate.
- If you renew with certbot on the host, copy the renewed files into the server's `certs` folder (`/var/lib/pterodactyl/volumes/<server id>/certs/`) after each renewal, for example with a deploy hook.
- Only the relay can do HTTPS. In the fallback mode without the relay (when the portable Python couldn't be installed), the page is plain HTTP.
- This only changes the tracker page. Games still connect to the Archipelago server the same way as before.

## Updating while people are playing

Type `tracker update` in the server console. It downloads the newest tracker from **Tracker Files** and restarts only the tracker relay. The Archipelago server and everyone's games keep running, and open tracker pages reload by themselves. The chat shows each slot's tracker leave and rejoin once.

Everything else you type in the console goes to the Archipelago server as before, including the panel's stop command. A reinstall is still needed for changes to the egg itself (the start script or install script), and the first time to get this command.

## How it connects

The server runs a small relay (`relay/relay.py`, standard-library Python; the install downloads a portable Python for it). The relay logs in once per player as a read-only tracker and shares that live data with every open page. So the Archipelago chat shows one "tracking" message per player when the server starts, no matter how many people open or reload the tracker.

- **Server password:** the relay knows the room's password and asks viewers for it before showing anything. The admin password is never passed to it.
- **Hints:** hint requests go through the relay and are spent from that player's own points. Only `!hint` and `!hint_location` can be sent this way.
- **Unlock history:** the relay records when each item arrived and when each player's game connects and leaves, in `relay/relay-history.json`. Every slot gets a History tab, and when a player has been away from their game, it shows what came in meanwhile at the top. The board shows "new while away" on their card. Join and leave only count for the game client itself, not trackers or text clients. Items that arrived while the relay wasn't running are listed without a time.
- **Death tracker:** for players whose game plays with DeathLink, the board shows every death: a total, a strip per player with a mark for each death in time, the cause the game reported, and a skull counter on their card. Deaths also show up in the live feed, as a pop-up and in the player's History tab. One of the relay's tracker logins carries the DeathLink tag so the server sends it deaths. It only listens and never sends a death, so the tracker can't kill anyone. A player counts as having DeathLink when their game client has the DeathLink tag (also when it turns it on after connecting), when their slot data says so, or once a death of theirs comes in. Path of Exile reports a death under the in-game character's name rather than the slot name; the relay gives such a death to the room's only Path of Exile player (or, failing that, the only player online with DeathLink who hasn't sent deaths under their own name) and remembers the name. Deaths it can't match are still listed under the name they came with; setting `!alias` to that name matches them. Deaths are kept in the same history file as the unlock history.
- **Progress over time:** below the slots, a chart shows each player's share of checks over the session (last 6 h, last 24 h or all), with a table of checks in the last hour and checks per hour while their game was connected. The relay keeps this in the same history file.
- **Exact logic:** for games whose world can rebuild itself from slot data (so far Stardew Valley, Borderlands 2, Spyro 2, Ocarina of Time, Pokémon Platinum, Slay the Spire, Slay the Spire II, Satisfactory, Path of Exile 2, Dark Souls III, Dark Souls Remastered, Minecraft, Cyberpunk 2077 and Final Fantasy X), the relay runs Archipelago's own world code next to it (`relay/ap_logic.py`) and tells every page which checks are in logic right now. `bin/setup-logic.sh` sets this up: it fetches the Archipelago source matching the server's version (only the core modules and those worlds, about 7 MB; worlds that aren't part of Archipelago are downloaded from their own repository at the seed's version) into `relay/ap`, and installs seven small Python packages into the relay's Python. The relay runs it by itself the first time it starts without it, and `tracker update` and the install run it too. If it can't be set up, those trackers still work, just without the "ready now" marks. Ocarina of Time doesn't record which boss holds which medallion or stone, or its shop prices, in slot data, so the relay rebuilds it under every arrangement: checks reachable under only some of them show as "maybe". Seeds with entrance shuffle, random spawns or shuffled warp songs can't be rebuilt, and the tracker says so. Pokémon Platinum's world generates its data tables when it's packaged, so the relay does that step itself after downloading it (and fetches the small apnds library it uses). Slay the Spire's and Path of Exile 2's slot data don't say which world version made the seed, so the relay follows the world's release branch and fetches it again whenever that branch gets a new commit. For Slay the Spire II it finds the release whose world version matches the seed. Dark Souls III doesn't record its Late Basin of Vows and Late DLC settings in slot data, so checks that only one of those settings allows show as "maybe"; for both Dark Souls games, which locations were left vanilla is read off the locations the seed has. Minecraft is qixils' NeoForgeAP world (released only as an .apworld): the relay downloads the release that matches the seed's client version (2.0, 2.1 or 2.2; seeds from the older world Archipelago shipped up to 0.6.1 get that one). From NeoForgeAP 2.1 on, slot data has every setting and the result is exact; older seeds don't record combat difficulty or Structure Compasses, so there "ready" assumes the strictest and anything only looser settings allow shows as "maybe". Cyberpunk 2077's slot data doesn't name the world version, so the relay follows the world's newest release (its check ids stay the same between releases); district gates come from slot data and which content is in the seed (gigs, tarot, side jobs, vendors, Phantom Liberty, the goal) is read off the locations the slot has. Final Fantasy X's world rebuilds itself from slot data, and the relay downloads the release that made the seed. Path of Exile can't be rebuilt (its per-act amounts aren't in slot data), so its tracker works out the world's own act rule in the page with the default per-act amounts and calls the result "likely ready". Its log is `relay-logic.log`.
- **Without the relay:** if Python isn't there, busybox serves the page and each page connects to the server itself, as before. You can force that per page with `?direct`.

## Demo mode

Add `?demo` to the tracker address (`http://<server address>:<tracker port>/?demo`) to see every game tracker without an Archipelago server or a seed. Every installed game tracker that has a `demo.json` in its folder adds one made-up player, and their items are shuffled across everyone's checks, so it plays like a real multiworld: everyone starts part way through, new checks and items keep arriving every few seconds, and hints are answered the way the server would. Nothing is sent to the server, and other people's view of the real tracker isn't affected.

A game tracker without a `demo.json` is simply left out (the demo says so). To make one, run `tools/make_demo.py --game "Exact Game Name"` from an Archipelago source checkout with that world installed. It generates a one-player seed with default options by itself and writes the file into the tracker's folder. `--yaml` uses your own options instead, and passing an existing seed file writes demo files for every game in it.

## Adding a game tracker

Copy `tracker/games/_template`, rename it and set the game name in `game.json`. Then:

- **To share it:** push the folder to this repo and reinstall the server.
- **To use it on one server only:** upload the folder to `tracker/games/` on that server. It shows up after a page reload, with no restart.

`tracker/games/README.md` documents the plugin API.

## Rebuilding the egg

```
python3 tools/build_egg.py IhleMa/archipelago-trackers
```

This writes `egg/egg-archipelago-multiworld-tracker.json` from `tools/egg-base.json`. Pterodactyl limits an egg's install script to 64 KB, which is why the game trackers are downloaded instead of embedded.

## Credits

Some game data was generated from the Archipelago worlds' own source files. Each game folder's `data/NOTICE.txt` names the source and its licence where one applies. The Old School RuneScape map image belongs to Jagex and isn't part of this repo. Upload it to `tracker/games/old-school-runescape/img/` on your own server (see the NOTICE file there). Without it, the tracker draws a simple map instead.
