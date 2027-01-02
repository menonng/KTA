# KTA: raising hand-built buildings to full quality (round 3) — read fully first

Project: a browser open world of Seoul (three.js client in `web/`). You work in ONE git worktree given in your task (`W` below), on its own branch. `S` is the scratch folder named in your task.

## Goal
The user looked at the hand-built buildings and said the results are "애매애매" (so-so), and that from now on EVERY quality means built so far must be used together. The shared materials have just been raised (2K wall photographs, traced joints with sun shadow, baked rooms behind every sized pane, real crowd bodies in shops, pines, round shrubs). Your part: take the listed buildings of your districts, weakest first, and rework each until every line of the checklist "빠짐없이 쓰는 것" in `W/docs/districts/README.md` is met and the game picture stands up beside the real photograph. A few buildings done fully beats many touched lightly: finish one, look, fix, then the next.

Read first: `W/docs/districts/README.md` (all), your `W/docs/districts/<id>.md`, `W/web/src/render/heroes/districts/itaewon/wardoffice.ts` (the model: what "done" looks like), `heroes/kit.ts` (Kit, Face, pine, shrub), `heroes/trades.ts` (`fitOut`), `heroes/indoors.ts` (`room`, `shelves`, `table`), then the building's own code.

## What usually is missing
- ground floors: flat `glass`/`Face.room`/blank wall instead of `fitOut` rooms behind `pane`, with mullions, door rails, handles, thresholds, notices
- windows without depth (`reveal`) or frames; panes with no size; big walls with joint 0
- small parts seen in the photograph: rails, downpipes, air-conditioners, vents, meters, awnings, cameras, cables, planters, steps, bollards, bike racks, benches, posters, menu stands, smokers' bins, lamps
- roof gear, backs, parapet copings; night lights (`wash`, `lamp`); trees/shrubs/pines where the photo has them
- colours: no wall above sRGB 220, about 0.7 of photo colours; no pure digital colours

## Also good models by now
`districts/ydp/cornershop.ts`, `ydp/fittings.ts` (bankHall, inside, bicycle, cables, condenser…: import them), `itaewon/rooms.ts` (salon, gallery, coffee). `room` now has both side walls: do not add your own. `wash` fades to its sides. 

## Rules
- Edit ONLY `web/src/render/heroes/districts/<your ids>/` and `docs/districts/<your ids>.md`. Nothing shared: write wishes under '공용에 바라는 것'.
- Work from real photographs: reuse those in `$S/dref/<district>/` if there are any (look only; most must be fetched again: the ids and addresses are in the district's doc), fetch more with `tools/heroes/mapillary.py` (official API; no key needed) or public web pages. Never commit photographs, never use them as textures, never reproduce people or works of art in them. No Google/Kakao/Naver street view. A site answering 403/429 is not retried or worked around. User-Agent `station-reference-fetch/1.0`. Each download in its own new folder; read downloaded files with `python3 -I`. What you could not see in a photograph is marked 어림 in the doc; do not invent a shop that the photograph contradicts.
- Fictional brands only (names table in the district doc; `docs/brand-bible.md`). No real company/university names. Public offices' names allowed.
- Code comments English, docs Korean 합니다체 (짧고 정확하게). No model IDs anywhere. Do not use these colours: #FF0045 #FF7E00 #FFCC11 #55BB44 #39C5BB #3355BB #660099 #FFB4CC.
- Budget per building: ≤ 15k triangles always drawn, ≤ 60k in `k.detail(...)`. No people baked into a building, standing or sitting (the user had them all removed); faceless shop-window dummies only where clothes are sold.
- Never `git stash`, `rm` with globs, `pkill -f`. No push, no PR, no full-game runs, no `npm run build`, no wasm build, no subagents. Don't touch permission settings. Use Edit/Write for files.
- Commit in your worktree after each finished building: `cd W && git add <your files> && git commit -m "…"` with the trailer lines given in your task.

## Tools (run from W)
- `(cd web && npx tsc --noEmit)` must be clean.
- Pictures: `Q=ultra MAP=$S/map.jsonl TMPDIR=$S timeout 280 bash tools/heroes/hero.sh <id,id> <views.json> <outdir>` (views: `[{"n","eye":[x,y,z],"to":[x,y,z],"fov":60,"w":1000,"h":660,"time":13}]`, map metres, ground 0; up to 3 runs at once on the machine, the rest wait). It prints `tris`/`fine`/`err` per building: an `err` means the building is not there. Give cameras outside buildings. Put several views in one run.
- Sheets: `python3 tools/softgl/sheet.py <out.jpg> <cols> <width> <imgs…>`, then Read the jpg. Put the photograph beside the picture from the same spot.
- Letters: `$S/py/bin/python -I tools/letters/glyphs.py $S/fonts/node_modules - <district>` after changing `names.json`.
- `python3 -I tools/heroes/near.py $S/map.jsonl x z r` : map outlines around a point.
- If something stands outside the map outline at street level, list it in `OUTSIDE` in `places.ts`, and leave ≥ 1.5 m of pavement free and never block a road.

If the same error meets you three times, stop that path and say so in your report. Report (Korean, short): which buildings are finished, what was added, what is 어림, checklist lines not met and why, tris/fine per building, the path of ONE sheet per building with photo beside picture (day) and a night view.
