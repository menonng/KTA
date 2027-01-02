import './platform/fastmath'; // before anything calls it
import './render/singlepass'; // first: patches Material before any module makes one
import './render/dfg'; // and the lit programs' chunks, before any is compiled
import { fallDamage } from './play/durable';
import { splitFreely, checkCulls, cullStats, viewTest, liftDuring, liftWith, loadTerrain, setCorePad, setCoreWallPad, setFocus, setTerrain, terrainDebug, terrainForCore, terrainOn, terrainT, terrainW, wallBase, warpCamera } from './render/terrain'; // also first: patches the shader chunks
import './style.css';
import * as THREE from 'three';
import init, { Game, GameBoot } from './wasm/kta_wasm.js';
import wasmUrl from './wasm/kta_wasm_bg.wasm?url';
import fontUrl from 'pretendard/dist/web/static/woff2-subset/Pretendard-Bold.subset.woff2?url';
import { fetchBinz, isPacked, packed } from './net';
import { BIT, Input } from './platform/input';
import { SpaceAudio } from './audio/space';
import { Environment } from './render/environment';
import { buildWorld, focusGroundHoles, isDowntown, setGroundHoles, setShopPlans } from './render/world';
import { buildEntrances, entranceList, updateEntrances } from './render/entrance';
import { Turns } from './render/turns';
import { loadWild } from './render/wildground';
import { HERO_IN } from './render/heroes/walk';
import { heroClear, heroDoors, heroHoles, openHeroes, walkHeroes } from './play/herowalk';
import { loadPuffs } from './render/skypano';
import { lineUp, programLine } from './render/programline';
import { standInProbes } from './render/standin';
import { drawSkip, newFrame, skipEmptyDraws } from './render/drawskip';
import { installPool, poolStats } from './render/pool';
import { installFarCells } from './render/farcells';
import { checkSceneWalk, installSceneWalk, sceneWalk } from './render/scenewalk';
import { CellCull } from './render/cellcull';
import { SAVING } from './render/savings';
import { Occlusion } from './render/occlusion';
import { installFarShadow } from './render/farshadow';
import { SKY_ON, SkyOpen } from './render/skyopen';
import { PlaceCull, markSurface } from './render/viewcull';
import { startStation } from './render/station';
import type { PlanFile } from './render/stationshape';
import { stationDump } from './render/stationdump';
import { TCard } from './play/tcard';
import { Gates } from './play/gates';
import { setStationRegion } from './render/stationkit';
import { SURVEYED, matchRows } from './render/fronts/data';
import { buildSigns, loadSignTexture, SignView, type SignAtlas, type SignInst } from './render/signs';
import { surveyedLooks } from './render/signfill';
import { onLateStreet, onTradeStreet, streetTrades } from './render/streettrade';
import { loadHumans, loadMoreKinds, People, SALOON } from './render/humans';
import { Hud, placeName, setHudRegion, stationNear } from './hud/hud';
import { Play, DRIVE_BY } from './play/play';
import { level } from './play/level';
import { Ragdolls, RAG, useCarHalf } from './play/ragdoll';
import { Provocations, type ProvokeKind } from './play/provoke';
import { Buzz, postViral } from './phone/buzz';
import { CAR_HL, CAR_HW, SEATS } from './render/traininterior';
import { LINES, MAP_SHOPS, stationDef } from './sim/stations';
import { Moves } from './play/moves';
import { Audio } from './audio/audio';
import { Phone } from './phone/phone';
import { GajiMarket } from './phone/gajimarket';
import { HeldWeapon } from './render/handgun';
import { BlackMarket, siteSearch } from './render/blackmarket';
import { BmGuard } from './play/bmguard';
import { Blasts } from './render/explosion';
import { Debris, type DebrisWorld } from './render/debris';
import { CarJolt } from './render/jolt';
import { chaseYaw, handlingReport, SPEC, KNOCK } from './play/handling';
import { installHeadBeams, updateHeadBeams, beamShare, headBeams } from './render/headbeams';
import { ShopPanel } from './hud/shopPanel';
import { ITEM_NAMES, WEAPONS, type ItemId, type WeaponId } from './play/arsenal';
import { Post } from './render/post';
import { installShadowLookups, installUltraMaterials } from './render/ultramat';
import { installCloudShade } from './render/cloudshade';
import { SnowTracks } from './render/snowtracks';
import { installTopSnow, topSnowState, updateTopSnow } from './render/topsnow';
import { Breath } from './render/breath';
import { Drift, DRIFT_ON, type Crown, type Fall, type Wheel } from './render/drift';
import { vegFall, vegTrees } from './render/seasonveg';
import { installVista, VISTA_START, vistaYaw } from './render/vista';
import { HD_NOW, loadTextures, upgradeTextures } from './render/textures';
import { loadRoomHQ, roomHQ } from './render/interiors-ultra';
import { PropStreamer, buildStreetDetails, updateLampCones } from './render/props';
import { Kit } from './render/kit';
import { bakeMs } from './render/kit/tex';
import { ModelLayer, MODEL, shutterPaint, storefrontFurniture, type ModelInst } from './render/models';
import { CAR_HALF, CarLayer, Traffic, buildLanes, riders, type CarInst } from './render/traffic';
import { twoWheelSpots } from './render/bikes';
import { loadCarModels } from './render/cars';
import { Signals } from './render/signals';
import { FrameStats } from './hud/framestats';
import { FramePacer } from './platform/pacing';
import { WorldMap } from './hud/worldmap';
import { MapLayers } from './hud/maplayers';
import { setupNav } from './sim/navhook';
import { acts as createActs, type Acts } from './play/acts';
import { SURFACE } from './render/surface';
import { mirror } from './render/mirror';
import { packed as packedVerts } from './render/lean';
import { updateVeg, vegState, woodsLeaf, woodsTurn } from './render/seasonveg';
import { areaAt, areaOffset, hasArea, setAreas } from './world/areas';
import { installLampLighting, updateLampGrid } from './render/lampgrid';
import { updateNightMix } from './render/nightlight';
import { carLightsFor } from './render/carlights';
import { fromLatLon, loadWorld, pickRegion, regionAt, routesFrom, toLatLon } from './world/world';
import { loadFacadeTable } from './render/facadetable';
import { Precipitation } from './render/weather';
import { type Weather } from './render/environment';
import type { Mood } from './render/clouds';
import BASELINE from '../../tools/baseline/scenes.json';
import { TestMode, type TestPlace } from './play/testmode';
import { Climate, FORCED, SEASON_DOY, dateOf, describe, doyOf, dustGrade, fairSeed, feelsLike, type ClimateSave, type Forced, type Season } from './sim/climate';
import { shopCategory, hoursFor, isOpen, metroState } from './sim/hours';
import { ACTIONS, Q, QUALITY, autoQuality, keyName, keyOf, lowerTier, onSettings, qualityForced, saveSettings, settings } from './settings';
import { SettingsPanel } from './hud/settingsPanel';
import { installTextureDetail } from './render/texdetail';
import { installSpecularAA } from './render/specaa';
import { dayType, streetActivity, trafficLevel } from './sim/regions';
import { stationCrowd } from './sim/metrotime';
import { Commuters } from './sim/commuters';
import { Ride, RIDE_VIEWS, RIDE_X, RIDE_Z } from './sim/metro';
import { doorX, edgeOf } from './sim/platform';
import { boxToWorld, boxYaw, doorLz } from './sim/boxline';
import { ARRIVE, CLOSE0, LEAVE1, OPEN1 } from './render/subwaytrain';
import { Delivery } from './phone/delivery';
import { WeatherLife } from './sim/weatherlife';
import { weatherApp } from './phone/weather';
import { dongAt, guOf } from './sim/dongs';
import { WeaponWheel, pickClass } from './hud/weaponWheel';
import { CashFx } from './render/cashfx';
import { BulletFx } from './render/bulletfx';
import { clearSave, loadSave, writeSave } from './save';
import { Facilities } from './render/facilities';
import { serviceClock } from './render/vehicleModels';
import { loadStopNames, stopName } from './sim/stopnames';
import { Landmarks } from './render/landmarks';
import { HEROES, OUTSIDE, heroes as heroSet } from './render/heroes/places';
import { FarView } from './render/farview';
import { SkyMap } from './hud/skymap';
import { bankFloor, HanRiver } from './render/hanriver';
import { riverDecks } from './render/riverdecks';
import { Roadside } from './render/roadside';
import { Overpass } from './render/overpass';
import { LaneMarks } from './render/lanemarks';
import { RELIEF, loadReliefHeights } from './render/relief';
import { Railway } from './render/railway';
import { setPlanRings } from './render/surfacecols';
import { setDongRegion } from './sim/dongs';
import { Shopping } from './play/shopping';
import { StreetLife } from './sim/streetlife';
import { Carried } from './render/carried';
import { Resist } from './play/resist';
import { Crossings } from './sim/crossings';
import { Families } from './sim/families';
import { Seats } from './sim/seats';
import { Gather } from './sim/gather';
import { Regard } from './sim/regard';
import { ACT_NAME } from './render/acts';
import { Glass, TRAIN_GLASS, causeOf } from './play/glass';
import { carGlassHook } from './render/damage';
import { GlassAudio } from './audio/glass';
import { BusRide } from './sim/busride';
import { createRenderer, watchContext, showNoWebGL, NoWebGL } from './platform/glcontext';
import { BUS_ROUTES } from './render/busRoutes';
import { freedom } from './play/freedom';
import { StreetKinds, streetCrowd, MOST as CROWD_MOST } from './sim/streetkinds';
import { afterStart, pumpStart } from './render/afterstart';
import { bakedGame, coreBaked } from './corestate';
import { records, restoreRecords } from './play/jobrecords';
import type { Tumble } from './play/tumble';

const params = new URLSearchParams(location.search);
/** The long-distance stations (x, z) and how many of the people on their squares have a suitcase. */
const RAILWAYS: [number, number, number][] = [[4080, 262, 0.3], [3905, 380, 0.26], [3470, 3040, 0.2], [-1560, 4620, 0.12]];
const BENCH = params.has('bench');
// Frame-rate cap (design: 60 on high-refresh screens too); ?fps=0 draws on every refresh.
const FPS_CAP = Number(params.get('fps') ?? 60);
const SCALE = Number(params.get('scale') ?? 1);
const CROWD = Number(params.get('crowd') ?? Q.crowd);
// On top of the street's own numbers: people down in a subway station (the station's walkers are
// street pedestrians gone down the stairs; the street stays as busy meanwhile).
const CROWD_POOL = Math.round(CROWD * CROWD_MOST) + 128;
/** Where the player was when the quality tier was changed (the page reloads): picked up once. */
const RESUME_KEY = 'kta.resume';
/** The hour a new game begins at: broad daylight, the sun over the street (settings.today: 18:36). */
const START_HOUR = 13;
/** The game saved in this browser (?fresh starts over without it; benchmarks never use it). */
const saved = params.has('fresh') || BENCH ? null : loadSave();
const resume = (() => {
  // (y: the deck he stood on; down: where he was in a station, gone back to once it is built)
  type Resume = { x: number; z: number; y?: number; down?: { x: number; y: number; z: number } | null; yaw: number; hours: number; day: number; money: number; weather: Weather; climate?: ClimateSave; car?: { t: number; color: number; v: number; yaw: number } };
  try {
    const raw = sessionStorage.getItem(RESUME_KEY);
    sessionStorage.removeItem(RESUME_KEY);
    if (raw) return JSON.parse(raw) as Resume;
  } catch {
    /* fall through to the saved game */
  }
  return saved ? ({ x: saved.x, y: saved.y, z: saved.z, yaw: saved.yaw, hours: saved.hours, day: saved.day, money: saved.money, weather: saved.weather as Weather, climate: saved.climate } as Resume) : null;
})();

/**
 * A region's map: `data/<name>.tiles.json` lists its 1 km tiles; every tile is fetched and packed
 * into one KTAM container ("KTAM", count, byte lengths, tile files) that the core merges.
 * Falls back to a single `data/<name>.bin`.
 */
async function loadRegion(name: string): Promise<ArrayBuffer> {
  // A build holds the region's tiles joined already (scripts/packfiles.mjs).
  if (!params.has('tiles') && isPacked(`data/${name}.map`)) return fetchBinz(packed(`data/${name}.map`));
  const man = await fetch(`data/${name}.tiles.json`).then((r) => (r.ok ? (r.json() as Promise<{ tiles: { file: string; ix: number; iz: number }[] }>) : null)).catch(() => null);
  if (!man) return fetch(`data/${name}.bin`).then((r) => r.arrayBuffer());
  // ?tiles=N: only the tiles within N of tile ?tc=ix,iz (default 0,0), a lighter map for tests.
  const tr = params.get('tiles');
  if (tr !== null) {
    const [tx, tz] = (params.get('tc') ?? '0,0').split(',').map(Number);
    man.tiles = man.tiles.filter((t) => Math.max(Math.abs(t.ix - tx), Math.abs(t.iz - tz)) <= Number(tr));
  }
  const parts = await Promise.all(man.tiles.map((t) => fetch(`data/${t.file}`).then((r) => r.arrayBuffer())));
  const head = 8 + 4 * parts.length;
  const out = new Uint8Array(head + parts.reduce((a, b) => a + b.byteLength, 0));
  const dv = new DataView(out.buffer);
  out.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, parts.length, true);
  let o = head;
  parts.forEach((b, i) => {
    dv.setUint32(8 + 4 * i, b.byteLength, true);
    out.set(new Uint8Array(b), o);
    o += b.byteLength;
  });
  return out.buffer;
}

async function boot() {
  const t0 = performance.now();
  // Loading text: files done / files asked for so far (three.js loaders report here).
  const loadEl = document.getElementById('loading');
  let regionName = '지도';
  THREE.DefaultLoadingManager.onProgress = (_url, done, total) => {
    if (loadEl && !loadEl.classList.contains('hidden')) loadEl.textContent = `${regionName} 불러오는 중… ${done}/${total}`;
  };
  const font = new FontFace('Pretendard', `url(${fontUrl})`, { weight: '700' });
  // Which region to load comes from the world manifest (?map=<id> picks another open one).
  const manifest = await loadWorld();
  // Without ?map the game opens where it was saved.
  const here = pickRegion(manifest, params.get('map') ?? saved?.map ?? null);
  regionName = here.name;
  // One world, one frame: its areas only tell the tables below which names and figures apply where.
  setAreas(here.origin ?? here.center, here.areas, here.id, here.districts);
  setDongRegion(here.id);
  setHudRegion(here.id);
  setStationRegion(here.id);
  // A position saved in another region means nothing here: money, clock and kit still carry over.
  // (A game saved when the areas were separate maps is moved into the world's frame.)
  const fromSave = !!(resume && saved && resume.x === saved.x && resume.z === saved.z);
  const moved = fromSave && saved!.map !== here.id && hasArea(saved!.map) ? areaOffset(saved!.map) : null;
  const resumeAt = !resume ? null : moved ? { ...resume, x: resume.x + moved[0], z: resume.z + moved[1] } : fromSave && saved!.map !== here.id ? null : resume;
  // Older builds kept the black market's basement 9 km off the map and could save the player
  // there: such a position is dropped (the game starts at the usual spot, the rest carries over).
  const resumeHere = resumeAt && (resumeAt.x > 17000 || resumeAt.x < -6000 || resumeAt.z > 8600 || resumeAt.z < -12500) ? null : resumeAt;
  // Lamp light on every lit surface (기본 이상); the lowest tier keeps painted pools.
  installLampLighting(Q.shader >= 1);
  installHeadBeams(Q.beams); // 높음·최상: low beams as real lights (render/headbeams.ts)
  // Renderer.
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  // No context: a few gentler tries, then a screen that says what to do (platform/glcontext.ts).
  const renderer = await createRenderer(canvas);
  watchContext(canvas, Q.id);
  // Quality tier: sharper than the screen on 최상 (supersampled on 1x displays), never above the tier's cap.
  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio((dpr > 1 ? Math.min(dpr, Q.pixelRatio) : Q.supersample) * SCALE);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.NoToneMapping; // tone mapping + grading happen in Post
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = Q.shadow > 0;
  renderer.info.autoReset = false; // several passes per frame; reset manually
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // The shadow map is redrawn every other frame, or at once after a jump (see frame()).
  renderer.shadowMap.autoUpdate = false;
  installTextureDetail(renderer);
  lineUp(renderer.getContext() as WebGL2RenderingContext);
  skipEmptyDraws(renderer);
  // (asking the driver for each program's log makes the page wait for it: only when looking for a fault)
  renderer.debug.checkShaderErrors = import.meta.env.DEV || params.has('debug');
  if (params.has('noskip')) drawSkip.paused = true;
  installSpecularAA();
  installShadowLookups();
  installCloudShade();
  installUltraMaterials(renderer); // 최상: soft sun shadows, hashed cut-outs under TAA
  installTopSnow(); // snow on cars, benches, awnings (render/topsnow.ts): chunk text only

  const scene = new THREE.Scene();
  installSceneWalk(scene); // matrices of hidden things are left until they show
  installFarCells(scene); // cells of the far-off layers
  const cellCull = new CellCull(scene); // blocks out of sight are passed over at once
  const occlusion = new Occlusion(scene); // so is what walls hide
  installPool(renderer, scene); // the building chunks in the picture go out in one draw
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.3, Q.far);
  const env = new Environment(scene, renderer);
  RELIEF.uSunL.value = env.sunDirection; // surface relief: the sun in the pavement joints (render/relief.ts)

  // (its heavy passes are asked for once the first picture is out: until they are in it makes do, Post.plain)
  const post = new Post(renderer);
  if (!drawSkip.gated || BENCH) void post.warm().catch(() => undefined);

  // Start the big downloads together, before the map is fetched and set up: the network and the
  // texture decoders (workers) run while the core builds the world. Each is awaited where it is
  // first needed.
  let startFilesIn = () => {};
  /** The street is on the screen (or the start goes on without showing it): what is not in that picture is taken up. */
  let onLook = () => {};
  const looked = new Promise<void>((r) => (onLook = r));
  const humansP = loadHumans(renderer, new Promise<void>((r) => (startFilesIn = r)), looked);
  const carModelsP = loadCarModels(renderer, env.night, looked);
  const texP = loadTextures(renderer);
  if (Q.skyHdr) void loadPuffs();

  // What changes buildings after loading (complexes, uses, campuses) and the surveyed facades: the
  // signs are settled for them before the first frame (the files are the ones those layers read).
  // what the buildings really are, before anything reads their shops (kta_core::realuse)
  const realP = params.has('nouses') ? Promise.resolve(null) : fetch(packed(`data/${here.id}.realuse.json`)).then((r) => (r.ok ? (r.json() as Promise<{ flat: number[]; grounds?: number[] }>) : null)).catch(() => null);
  const overlayP = Promise.all(['complexes', 'uses', 'campus', 'facades', 'fronts'].map((f) => fetch(packed(`data/${here.id}.${f}.json`)).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
  const terrainP = loadTerrain(`data/${here.id}.terrain.bin`); // the lie of the land (render/terrain.ts)
  // The plans of the stations that have one, as one JSON text for the core (?noplans: without;
  // one marked `ready: false` in the index keeps its generated station).
  type PlanEntry = { key: string; name: string; ready?: boolean; shops?: number };
  const planShops = (l: PlanEntry[]) => (l.forEach((s) => s.shops !== undefined && MAP_SHOPS.set(stationDef(s.name).name, s.shops)), l);
  const stationPlansP = params.has('noplans')
    ? Promise.resolve('')
    : isPacked('data/stations.txt') && !params.has('allplans') && !params.has('baked')
      ? // (a build holds the ready ones joined: the list on the first line, then the plans, scripts/packfiles.mjs)
        fetch(packed('data/stations.txt'))
          .then((r) => (r.ok ? r.text() : '[]\n[]'))
          .then((t) => {
            const cut = t.indexOf('\n');
            planShops(JSON.parse(t.slice(0, cut)) as PlanEntry[]);
            return t.length > cut + 3 ? t.slice(cut + 1) : '';
          })
          .catch(() => '')
      : fetch('data/stations/index.json')
          .then((r) => (r.ok ? (r.json() as Promise<PlanEntry[]>) : []))
          // (only those someone has looked at: tools/world/stationplan/index.py --ready; ?allplans: every one)
          .then(planShops)
          .then((l) => l.filter((s) => s.ready || params.has('allplans')))
          // (?baked: with the geometry made at build time, where there is a file: render/stationbaked.ts)
          .then((l) => Promise.all(l.map((s) => fetch(`data/stations/${s.key}.json`).then((r) => (r.ok ? r.text() : null)).then((t) => t && (params.has('baked') ? t.replace('{', `{"baked":"data/stations/baked/${s.key}.bin",`) : t)).catch(() => null))))
          .then((t) => { const have = t.filter((x) => x); return have.length ? `[${have.join(',')}]` : ''; })
          .catch(() => '');
  // the streams' channels (kta_core::channel, render/streams.ts; ?nostreams: as before them)
  const streamsP = params.has('nostreams') ? Promise.resolve(null) : fetch(packed(`data/${here.id}.streams.json`)).then((r) => (r.ok ? (r.json() as Promise<{ names: string[]; flat: number[] }>) : null)).catch(() => null);
  const fromBake = coreBaked(CROWD_POOL);
  const [wasm, atlas] = await Promise.all([
    init({ module_or_path: wasmUrl }),
    fetch(packed(`data/${here.signs ?? `${here.id}.signs.json`}`)).then((r) => r.json() as Promise<SignAtlas>),
    font.load().then((f) => document.fonts.add(f)),
    loadStopNames(here.id),
  ]);
  const tFetched = performance.now();
  void Promise.allSettled([texP, carModelsP, terrainP]).then(startFilesIn);
  const memory = wasm.memory as WebAssembly.Memory;
  const yieldNow = () => new Promise<void>((r) => setTimeout(r, 0));
  /** Until what was drawn is on the screen (in a tab behind others no frame ever comes). */
  const shownNow = () => new Promise<void>((r) => (requestAnimationFrame(() => setTimeout(r, 0)), setTimeout(r, 120)));
  // The whole map takes seconds to set up: a stage at a time, yielding between them, so the page
  // keeps answering (one long call made browsers report it as unresponsive).
  const setUp = async (): Promise<Game> => {
    const gb = new GameBoot(new Uint8Array(await loadRegion(here.id)), 20261127, CROWD_POOL);
    {
      // (the road decks are laid over the land: kta_core::roadlevel lay_over_land)
      const land = await terrainP;
      if (land) gb.set_land(...terrainForCore(land));
      // (stations with a plan of their real shape: kta_core::station_shape)
      const plans = await stationPlansP, bad = plans && gb.set_stations(plans);
      if (plans.includes('"surface"')) setPlanRings(JSON.parse(plans));
      if (bad) console.warn('station plans left out:', bad);
      const s = await streamsP;
      if (s) gb.set_streams(new Float32Array(s.flat));
      const u = await realP;
      if (u) (gb.set_real_uses(new Float32Array(u.flat)), gb.set_grounds(new Float32Array(u.grounds ?? [])));
    }
    for (;;) {
      if (loadEl) loadEl.textContent = `${regionName} 짓는 중… ${gb.done()}/${gb.stages()}`;
      await yieldNow();
      if (gb.step()) break;
    }
    return gb.finish();
  };
  // (a build holds the state this leaves, src/corestate.ts)
  const baked = fromBake ? await bakedGame(memory, CROWD_POOL, (n, of) => loadEl && (loadEl.textContent = `${regionName} 펴는 중… ${Math.round((n / of) * 100)}%`)) : null;
  const game: Game = baked ?? (await setUp());
  {
    const plans = baked ? await stationPlansP : '';
    if (plans.includes('"surface"')) setPlanRings(JSON.parse(plans));
  }
  {
    // The land's heights: the screen lifts the world by them; the core gives each building its pad.
    const td = await terrainP;
    if (td) {
      setTerrain(td);
      if (!baked) game.set_terrain(...terrainForCore(td));
      setCorePad((x, z) => game.pad_of(x, z));
      setCoreWallPad((x, z) => game.pad_at(x, z));
    }
    warpCamera(camera);
    liftDuring(renderer);
    liftWith(env.sky);
  }
  // Between the big setup steps below: let the page answer (a resolved await alone does not).
  // (how long each step took is kept in window.__bootTimes: [step, ms] — the step named is the next)
  const bootTimes: [string, number][] = [['코어', Math.round(tFetched - t0)], ['렌더러', Math.round(performance.now() - tFetched)]];
  (window as unknown as { __bootTimes: typeof bootTimes }).__bootTimes = bootTimes;
  let stepT = performance.now();
  /** Draws the street while the rest of the start goes on (set once it stands). */
  let firstLook: (() => void) | null = null;
  const START_PITCH = 0.16;
  const pause = async (what: string) => {
    const now = performance.now();
    bootTimes.push([what, Math.round(now - stepT)]);
    if (loadEl && !loadEl.classList.contains('hidden')) loadEl.textContent = `${regionName} 준비 중… ${what}`;
    firstLook?.();
    await yieldNow();
    stepT = performance.now();
  };

  const tex = await texP;
  if (HD_NOW) void upgradeTextures(renderer, tex); // tests: HD wall/ground set during start-up
  await pause('거리');
  const world = buildWorld(game, memory, scene, env.night, tex, { uTop: env.uniforms.uTop, uHorizon: env.uniforms.uHorizon });
  await pause('역 출입구');
  // Exits of every station in the region; nearest to 홍대입구역 first, so lookups by exit number
  // (spawn, bike docks, missions) find this station's exits.
  const startAt: [number, number] = resumeHere ? [resumeHere.x, resumeHere.z] : [0, 0];
  const entrances = entranceList(game).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  await pause('건물 링');
  const spawnAt = entrances.find((e) => e.no === 9) ?? entrances[0] ?? { x: 0, z: 0, yaw: 0 };
  const startYaw = (at: { x: number; z: number }) => (resumeHere ? resumeHere.yaw : spawnAt.no === 9 ? vistaYaw(at.x, at.z) : spawnAt.yaw + Math.PI * 0.5);
  // Buildings stream in around the camera: the full ring at the start, a few chunks a frame after.
  world.stream.far = Q.far + 150;
  world.stream.near = Math.min(700, Math.max(300, Q.far * 0.4));
  const firstAt = resumeHere ?? (spawnAt.no === 9 ? { x: spawnAt.x + VISTA_START[0], z: spawnAt.z + VISTA_START[1] } : { x: spawnAt.x + Math.cos(spawnAt.yaw) * 4, z: spawnAt.z - Math.sin(spawnAt.yaw) * 4 });
  // The first picture (below) needs what stands before the camera; the rest of the ring goes up right after it.
  const early = !BENCH && drawSkip.gated && !resume?.down && !resume?.car;
  {
    const x = resumeHere ? resumeHere.x : spawnAt.x, z = resumeHere ? resumeHere.z : spawnAt.z, w = startYaw(firstAt), sn = Math.sin(w), cs = Math.cos(w), wide = Math.max(1, (window.innerWidth / window.innerHeight) * 0.6);
    const ahead = (a: number, b: number, r: number) => {
      const on = -(a - firstAt.x) * sn - (b - firstAt.z) * cs;
      return on + r > -40 && Math.abs((a - firstAt.x) * cs - (b - firstAt.z) * sn) < Math.max(0, on + r) * wide + r * 1.5 + 40;
    };
    world.stream.update(x, z, Infinity, early ? ahead : undefined);
    if (early) afterStart((function* () { while (world.stream.update(x, z, 6)) yield; })());
  }
  await pause('셰이더');
  liftDuring(post); // drawn with the camera and the lights lifted by the land (render/terrain.ts)
  post.light = env.sun;
  let hours = Number(params.get('time') ?? resume?.hours ?? (settings.today ? 18.6 : START_HOUR));
  // The calendar and the weather (sim/climate.ts). A new game begins on a clear 5 November (the
  // settings screen can have it begin on today's real date instead); each
  // game day the calendar moves on `pace` days (?pace=, 7 by default: a year in about 52 game
  // days). ?date=MM-DD or ?season= picks the day, ?weather= holds one state (auto = as it comes).
  // A benchmark keeps the fixed late-November noon sky it always had, so its figures compare.
  const climate = (() => {
    const today = new Date();
    const doy0 = settings.today ? doyOf(today.getMonth() + 1, today.getDate()) : doyOf(11, 5);
    const seed = settings.today ? (Math.random() * 1e6) | 0 : fairSeed(doy0, 7, START_HOUR, Math.random());
    const c = new Climate(resume?.climate ?? { doy0, pace: 7, day: 0, seed });
    const pace = Number(params.get('pace'));
    if (pace > 0) c.pace = Math.min(60, pace);
    const date = /^(\d{1,2})-(\d{1,2})$/.exec(params.get('date') ?? '');
    const season = params.get('season') as Season | null;
    if (date) c.setDate(Number(date[1]), Number(date[2]));
    else if (season && season in SEASON_DOY) c.setDoy(SEASON_DOY[season]);
    else if (BENCH) c.setDate(11, 28);
    const w = params.get('weather');
    if (w === 'auto') c.force(null);
    else if (w && (FORCED as string[]).includes(w)) c.force(w as Forced);
    else if (BENCH) c.force('clear');
    return c;
  })();
  // Cinematic fill light around the player at night (one dynamic light, plan 4.8).
  const fill = new THREE.PointLight(0xffd9a8, 0, 14, 1.6);
  scene.add(fill);
  // The street's programs start compiling here, on the browser's own threads, while the rest of the
  // start goes on; what comes later is added to them before the first frame (below). The light must
  // be the first frame's: whether the sky lights the scene (its environment map) and whether the
  // night fill light is on are part of every lit program. (They used to be compiled for a scene with
  // no sky and the fill light on, then once more, waited for, on the first frame.)
  climate.tick(hours, 0);
  env.setAir(climate.air, climate.ground, climate.flash, climate.doyAt(climate.t));
  env.prime(hours);
  fill.visible = env.night.value > 0.01;
  if (world.spill) world.spill.visible = fill.visible;
  // (the first picture's few short ones go first: whatever stands in line before them it would wait for)
  const heavy = () => void post.compileAsync(scene, camera).then(() => undefined, () => undefined);
  if (early) {
    post.plainly = true;
    void post.compileAsync(standInProbes(), camera, scene).catch(() => undefined);
  } else heavy();
  // The street as the first frame will have it, as soon as it stands (walls, ground, sky): the cover goes, and the
  // rest of the start goes on behind this picture, drawn again at every step. Not from a station or a car.
  let lookMs = 0;
  const look = () => {
    if (lookMs > 120) return; // (a slow machine: one picture is enough)
    const a = performance.now();
    newFrame();
    renderer.info.reset();
    post.render(scene, camera, env.grade);
    lookMs = performance.now() - a;
  };
  if (early) {
    const at = firstAt;
    const y = Math.max(resumeHere?.y ?? 0, game.ground_y(at.x, at.z)), yaw = startYaw(at), P = START_PITCH, want = 5.2;
    const o = [Math.sin(yaw) * Math.cos(P), Math.sin(P), Math.cos(yaw) * Math.cos(P)];
    const clear = game.camera_clear(at.x, 1.45 + y, at.z, at.x + o[0] * (want + 0.5), 1.6 + y + o[1] * (want + 0.5), at.z + o[2] * (want + 0.5));
    const d = Math.max(0.6, clear * (want + 0.5) - 0.5);
    camera.position.set(at.x + o[0] * d, 1.6 + y + o[1] * d, at.z + o[2] * d);
    camera.lookAt(at.x, 1.45 + y, at.z);
    setFocus(at.x, 1.45 + y, at.z);
    env.follow(at.x, at.z);
    drawSkip.scene = scene;
    drawSkip.budget = 40;
    renderer.shadowMap.needsUpdate = true;
    look();
    firstLook = look;
    bootTimes.push(['첫 그림(시작부터)', Math.round(performance.now() - t0)]);
    document.getElementById('loading')?.classList.add('hidden');
  }
  if (firstLook) await shownNow();
  if (early) (heavy(), void post.warm().catch(() => undefined));
  onLook();
  afterStart(buildEntrances(game, scene, env.night, startAt));
  await pause('지하철역');
  // The stations under the street, drawn from the core's layout and entered by the canopies.
  // Building every hall takes seconds, so it runs a slice at a time once the game is up
  // (stationPump below); the street stairs open (holes, solid boxes, the core's underground) when
  // it is done. Until then the canopies stand over closed ground.
  const planText = await stationPlansP;
  const stationBuild = startStation(game, scene, planText ? (JSON.parse(planText) as PlanFile[]) : []);
  const station = stationBuild.station;
  // Route finding (sim/navhook.ts), made with the full map; phone apps' waypoints are routed too.
  let navHook: ReturnType<typeof setupNav> | null = null;
  let stationReady = false;
  /** Built, its shader programs compiling before it is drawn. */
  let stationOpening = false;
  /** When the stations were open, ms after the start of boot (0 until then). */
  let stationMs = 0;
  const openStation = () => {
    if (stationReady) return;
    stationReady = true;
    if (!station.group.parent) scene.add(station.group);
    if (station.solids.length && !station.solidsInCore) game.add_under_boxes(new Float32Array(station.solids));
    setGroundHoles([...station.holes, ...heroHoles()]);
    game.set_under_enabled(true);
    stationMs = Math.round(performance.now() - t0);
  };
  /**
   * Build for about `ms`; true once the stations are open. Built a slice at a time, the halls are
   * kept out of the scene until their programs are compiled (compileAsync: off the main thread
   * where the browser has KHR_parallel_shader_compile), or the first frame that saw them stalled
   * on every station material at once. `ms` Infinity (debug, rides) builds and opens at once.
   */
  const stationTick = (ms: number) => {
    if (stationReady) return true;
    if (!stationOpening && !stationBuild.step(ms)) return false;
    if (ms === Infinity) {
      openStation();
      return true;
    }
    if (!stationOpening) {
      stationOpening = true;
      station.group.removeFromParent();
      post.compileAsync(station.group, camera, scene).catch(() => undefined).then(openStation);
    }
    return false;
  };
  // (the wells of hand-built places need no station: open from the start)
  setGroundHoles(heroHoles());
  const placeCull = new PlaceCull(scene, renderer, () => (station.doors.length ? [...station.holes, ...station.doors] : station.holes), () => (stationReady ? station.group : null), () => station.stops);
  if (params.has('nocull')) placeCull.enabled = false;
  markSurface(env.sky);
  let underK = 0; // 0 street light .. 1 station light (eased)
  /** How far the view reaches while deep underground (a platform is 200 m long). */
  const DEEP_FAR = 320;
  const UNDER_SKY = new THREE.Color(0xf4f7fa), UNDER_GROUND = new THREE.Color(0x8a8c8e);
  // In a subway car with its doors shut: two lines of white tubes over cream panels.
  const CAR_SKY = new THREE.Color(0.97, 0.98, 1.0), CAR_GROUND = new THREE.Color(0.5, 0.5, 0.48);
  const BM_SKY = new THREE.Color(0.62, 0.56, 0.44), BM_GROUND = new THREE.Color(0.2, 0.17, 0.13);

  await pause('간판');
  // Signs (shop signs, directories, banners, exit signs) from the map data.
  // The artwork streams in after the first frames (about 15 MB of KTX2).
  const [cxDoc, useDoc, campusDoc, facDoc, frontsDoc] = await overlayP;
  if (!baked) game.settle_signs(new Float32Array(cxDoc?.flat ?? []), new Float32Array((!params.has('nouses') && useDoc?.restyle) || []), new Float32Array((!params.has('nocampus') && campusDoc?.flat) || []));
  // (what the hand-built buildings round 홍대입구 stand in for: render/heroes; ?noheroes: off)
  const heroesOn = (heroSet.on = here.id === 'seoul' && !params.has('noheroes'));
  if (heroesOn) game.clear_buildings(new Float32Array(HEROES.flatMap((h) => h.at.flat()))), game.add_obstacles(new Float32Array(OUTSIDE)), openHeroes(game);
  // (buildings drawn from a survey of their street keep none of the map's signs: render/fronts/)
  if (Q.kit > 0 && !params.has('nofronts')) SURVEYED.set(matchRows(frontsDoc, game));
  const signList = game.signs();
  if (!params.has('notrade')) streetTrades(signList, atlas.signs); // (render/streettrade.ts)
  const signs = SignView.all(signList);
  const notOurs = SURVEYED.list.length ? (g: SignInst) => !SURVEYED.near(g.x, g.z, 0.5) : () => true;
  const signLayer = buildSigns(atlas, signs.filter(notOurs), env.night);
  signLayer.setBuildings(game, surveyedLooks(facDoc, (la, lo) => fromLatLon(here, la, lo)));
  scene.add(markSurface(signLayer.group, 'signs'));
  let signTexBytes = 0;
  // (about 50-70 MB: fetched once loading is over, so it does not share the line with the map,
  // the cars and the people the game cannot start without)
  let loaded = () => {};
  const afterLoad = new Promise<void>((r) => (loaded = r));
  const signsReady = afterLoad.then(() => loadSignTexture(renderer, atlas.pages, atlas.prefix)).then(({ tex, bytes }) => {
    signLayer.setTexture(tex);
    signTexBytes = bytes;
  });
  // the signs next to the camera again at full size, once everything else is in (render/signhd.ts)
  let signHd: import('./render/signhd').SignHd | null = null;
  const signHdReady = Q.signHd > 0
    ? signsReady.then(async () => {
      const { SignHd } = await import('./render/signhd');
      signHd = new SignHd(renderer, atlas, here.id);
      if (signHd.on) signLayer.setHd(signHd);
    })
    : Promise.resolve();
  await pause('거리 소품');
  const street = buildStreetDetails(game, scene, env.night);
  const props = new PropStreamer(game, memory, scene, env.night);
  // CC0 models (Poly Haven): streamed with the prop cells, plus static sets.
  const models = new ModelLayer(renderer);
  scene.add(markSurface(models.group, 'models'));
  props.models = models;
  // Kitbash ring: façade and alley detail as real geometry near the camera (?nokit: off).
  const kit = params.has('nokit') ? null : new Kit(game, 230 * Math.min(1.25, Math.max(0.5, Q.lod)), env.night);
  if (kit) {
    scene.add(kit.group);
    props.kit = kit.sink;
  }
  /** How much higher than the land a shop front hangs (render/terrain.ts): the building is level. */
  const hung = (g: SignInst) => wallBase(g.x - Math.sin(g.yaw) * 0.9, g.z - Math.cos(g.yaw) * 0.9, g.mount === 6 ? 1 : g.y, g.x, g.z) - terrainT(g.x, g.z);
  const shuttersOf = (): ModelInst[] => signs
    .filter((g) => g.mount === 6 && notOurs(g))
    .map((g) => ({ m: MODEL.shutter, x: g.x, y: 0.1 + hung(g), z: g.z, yaw: g.yaw, sx: g.w / 1.08, sy: g.h / 2.4, sz: 1, level: g.w / 2, color: shutterPaint(g.x, g.z) }));
  const cvs = signs
    .map((g, i) => ({ g, i }))
    .filter(({ g }) => g.mount === 0 && !g.vertical && g.y < 5 && /^(GG24|CUZ|SIX-TEN)/.test(atlas.signs[g.label]?.t ?? '') && notOurs(g))
    .map(({ g, i }) => ({ x: g.x, z: g.z, yaw: g.yaw, w: g.w, seed: i * 2654435761, name: atlas.signs[g.label]?.t }));
  // Ground-floor shops with their opening hours (OSM-derived, data/hours.json). Closed ones
  // get their roller shutter down under the fascia sign; nothing stops the player at the door.
  const shops = signs
    .map((g, i) => ({ g, i }))
    .filter(({ g }) => g.mount === 0 && !g.vertical && g.y < 5.5 && g.y - g.h / 2 > 2.0 && g.w >= 1.5 && notOurs(g))
    .map(({ g, i }) => {
      const meta = atlas.signs[g.label];
      const cat = shopCategory(meta?.c ?? 'retail', meta?.t ?? '');
      const seed = i * 2654435761 + g.label;
      let week = hoursFor(cat, seed);
      // (on a street of one trade nobody has the shutter down at midday)
      if (onTradeStreet(g.x, g.z)) for (let k = 1; k < 12 && !(isOpen(week, 12.5, 'weekday', 'weekday') && isOpen(week, 20, 'weekday', 'weekday')); k++) week = hoursFor(k > 8 ? 'clothes' : cat, seed + k * 101);
      // (nor in a lane of bars in the evening, but for one in six)
      else if (seed % 6 && onLateStreet(g.x, g.z)) for (let k = 1; k < 12 && !(isOpen(week, 19, 'weekday', 'weekday') && isOpen(week, 22.8, 'weekday', 'weekday')); k++) week = hoursFor(k > 7 ? 'hof' : cat, seed + k * 101);
      return { g, cat, week, up: NaN, front: undefined as { x: number; z: number; w: number; h: number } | undefined };
    })
    .filter((s) => !['rent', 'church', 'stack', 'exit'].includes(s.cat));
  setShopPlans(shops.map(({ g, cat }) => ({ x: g.x, z: g.z, yaw: g.yaw, w: g.w, cat })));
  // the shop fronts' seats and delivery scooters (render/kit/alley.ts; never handed over before)
  kit?.alley.setShops(shops.map(({ g, cat }) => ({ x: g.x, z: g.z, yaw: g.yaw, w: g.w, cat })));
  let closedKey = '';
  // Shops open now: the street crowd goes in at their doors (sent to the core when it changes).
  let openNow = shops;
  const frontOf = new Map(shops.map((s) => [s, { x: s.g.x, z: s.g.z, yaw: s.g.yaw, w: s.g.w, cat: s.cat as string }]));
  let fronts: { of: typeof shops; list: { x: number; z: number; yaw: number; w: number; cat: string }[] } = { of: [], list: [] };
  const openFronts = () => {
    if (fronts.of !== openNow) fronts = { of: openNow, list: openNow.map((s) => frontOf.get(s)!) };
    return fronts.list;
  };
  // What stands before them (render/frontage.ts, loaded after the first frames).
  let frontage: import('./render/frontage').Frontage | null = null;
  let shutNow: ReadonlySet<object> = new Set();
  let doorsDirty = true;
  const updateShutters = (h: number) => {
    const today = dayType(dayIndex);
    const yesterday = dayType((dayIndex + 6) % 7);
    const closed = shops.filter((s) => !isOpen(s.week, h, today, yesterday));
    {
      const shut = new Set(closed);
      openNow = shops.filter((s) => !shut.has(s));
      frontage?.setClosed(shut);
      shutNow = shut;
      doorsDirty = true;
    }
    let sum = 0;
    for (const s of closed) sum = (sum * 31 + s.g.label) | 0;
    const key = closed.length + ':' + sum;
    if (key === closedKey) return;
    closedKey = key;
    models.set(
      'closed',
      closed.map((s) => {
        const g = s.g, hgt = Math.min(3.2, g.y - g.h / 2 - 0.05), w = Math.min(g.w, 9);
        if (s.up !== s.up) s.up = hung(g); // (asked once: the core looks the building up)
        const f = s.front; // (the shutter of a front that stands there is as wide as its opening)
        if (f) return { m: MODEL.shutter, x: f.x, y: 0.05 + s.up, z: f.z, yaw: g.yaw, sx: f.w / 1.08, sy: f.h / 2.4, sz: 1, level: f.w / 2, color: shutterPaint(g.x, g.z) };
        return { m: MODEL.shutter, x: g.x, y: 0.05 + s.up, z: g.z, yaw: g.yaw, sx: w / 1.08, sy: hgt / 2.4, sz: 1, level: w / 2, color: shutterPaint(g.x, g.z) };
      }),
    );
    models.flush();
  };
  let shuttersAt = -1;
  /** Some buildings in [x0, z0, x1, z1] got other pads (render/hillside.ts): what the street's
   *  layers hung on them goes up again. */
  const rehang = (box: readonly number[]) => {
    props.reload(box);
    signLayer.rehang(box);
    for (const s of shops) if (s.g.x > box[0] - 20 && s.g.x < box[2] + 20 && s.g.z > box[1] - 20 && s.g.z < box[3] + 20) s.up = NaN;
    if (!modelsLoaded) return;
    models.set('shutters', shuttersOf());
    closedKey = '';
    shuttersAt = -1;
  };
  let modelsLoaded = false;
  const modelsReady = models.load().then(() => {
    modelsLoaded = true;
    models.set('shutters', shuttersOf());
    models.set('storefront', storefrontFurniture(cvs));
    models.flush();
  });
  // The big shade between buildings (render/skyopen.ts): its map is drawn round the player, 0.7 ms a frame at most.
  const skyOpen = SKY_ON ? new SkyOpen(game) : null;
  // Vehicles: parked (solid, from the core) and moving traffic on main roads.
  await carModelsP;
  await pause('차량');
  const riverRoads = riverDecks(new Float32Array(game.road_levels()), game.river_decks(), new Float32Array(game.river_piers()));
  const lanes = buildLanes(new Float32Array(game.minimap_roads()), new Float32Array(game.lane_plan()), game.road_ext(), new Float32Array(game.road_levels()), new Float32Array(game.tunnels()), riverRoads, (x, z) => game.stream_void(x, z));
  const carLayer = new CarLayer(env.night, new Float32Array(game.parked_cars()));
  afterStart(() => twoWheelSpots(game, entrances, lanes, scene).forEach((c) => carLayer.addParked(c)));
  scene.add(markSurface(carLayer.group, 'cars'));
  const traffic = new Traffic(lanes);
  // Junction signals (4-aspect vehicle heads, pedestrian heads with countdown, stop lines). The
  // ground under each head was found while the core set up (no walking-surface cells built here).
  const heads = new Float32Array(game.signal_heads());
  const headY = new Map<string, number>();
  {
    const ys = game.signal_head_ys();
    for (let i = 0; i * 7 < heads.length; i++) headY.set(`${heads[i * 7 + 1]},${heads[i * 7 + 2]}`, ys[i]);
  }
  const signals = new Signals(
    new Float32Array(game.signal_sites()),
    new Float32Array(game.signal_points()),
    heads,
    new Float32Array(game.stop_lines()),
    (x, z) => headY.get(`${x},${z}`) ?? game.ground_y(x, z),
    startAt,
  );
  scene.add(markSurface(signals.group, 'signals'));
  traffic.setSignals(signals);
  {
    // Buses on the median busways dwell at the median platforms.
    const st = game.stops();
    const med: [number, number, boolean][] = [];
    for (let i = 0; i < st.length; i += 4) if (st[i + 3] === 3 || st[i + 3] === 4 || st[i + 3] === 6) med.push([st[i], st[i + 1], st[i + 3] === 6]);
    traffic.setBusStops(med);
    // Kerb stops (pole, shelter, smart shelter): kerb buses stop there on request (sim/busride.ts).
    const kerb: [number, number][] = [];
    for (let i = 0; i < st.length; i += 4) if (st[i + 3] <= 2) kerb.push([st[i], st[i + 1]]);
    traffic.setKerbStops(kerb);
  }
  const noTraffic = params.has('notraffic');
  let trafficFrozen = false;
  /** The cars of the last frame, picked again for the camera as it stands (debug pictures). */
  let carsShown = () => {};
  /** Debug: a line-up of every vehicle type (__kta.carShow). */
  const showCars: CarInst[] = [];

  const precip = new Precipitation();
  scene.add(precip.group);
  // Breath in the cold (render/breath.ts): built the first time it is cold enough.
  const breath = new Breath();
  const snowTracks = Q.shader >= 1 ? new SnowTracks(renderer, CROWD_POOL) : null;
  scene.add(breath.group);
  // Leaves, blossom, spray and tyre smoke (render/drift.ts): nothing is built before the first of them.
  const drift = DRIFT_ON ? new Drift() : null;
  if (drift) scene.add(drift.group);
  let driftTrees: Crown[] = [], driftAt = 0;
  const driftWind = new THREE.Vector2(), driftLight = new THREE.Color(), driftWheels: Wheel[] = [], driftWas = new WeakMap<object, [number, number]>();
  const driftFloor = () => 0.02;
  let heroMouthY = 0;
  /** Hold one weather (F7, the console), or give the real one back with `null`. */
  const setWeather = (w: Forced | null) => climate.force(w);
  /** The date and the weather in a few words, for the HUD and the F7 notice. */
  const airLine = () => {
    const d = climate.date;
    return `${d.month}월 ${d.day}일 · ${climate.label} ${Math.round(climate.air.temp)}°`;
  };

  // People: the protagonist and the crowd (render/humans.ts).
  const kinds = await humansP;
  await pause('사람');
  const people = new People(kinds, game.crowd_count());
  // (a packed car, the next one through the gangway, and the lines at every door of the platform)
  const riderBuf = new Float32Array(6 * 1400);
  game.set_crowd_speeds(people.speedOf);
  scene.add(people.group);

  // 최상: the sun's shadows go on past the near square (cars and people cast none out there).
  /** (set when the helicopters come in: play/helifly.ts) */
  let heliGroups = (): THREE.Object3D[] => [];
  const farShadow = installFarShadow(scene, env.sun, () => [people.group, carLayer.group, carried.group, ...heliGroups()]);
  if (farShadow) cellCull.wide = farShadow.due;

  await pause('간판 링');
  signLayer.update(resumeHere ? resumeHere.x : spawnAt.x, resumeHere ? resumeHere.z : spawnAt.z, 12); // (their pictures come after the first frames: the rest of them too)
  if (resumeHere) game.spawn_at(resumeHere.x, resumeHere.z, resumeHere.y ?? 0);
  else if (spawnAt.no === 9) game.spawn(spawnAt.x + VISTA_START[0], spawnAt.z + VISTA_START[1]);
  else game.spawn(spawnAt.x + Math.cos(spawnAt.yaw) * 4, spawnAt.z - Math.sin(spawnAt.yaw) * 4);
  await pause('HUD');

  const hud = new Hud(document.getElementById('hud')!, atlas.attribution);
  // Where the player comes to after wasted (a hospital by exit 3) and busted (a 지구대 by exit 7).
  const near = (no: number, d: number) => {
    const e = entrances.find((q) => q.no === no) ?? spawnAt;
    return { x: e.x + Math.cos(e.yaw) * d, z: e.z - Math.sin(e.yaw) * d };
  };
  const moves = new Moves(game);
  const audio = new Audio();
  let lastStars = 0;
  let streetSound: import('./audio/street').StreetAudio | null = null, streetAsked = false;
  people.heroPose = moves.pose;
  const play = new Play({ game, traffic, cars: carLayer, people, hud, scene, canvas: renderer.domElement, hospital: near(3, 5), station: near(7, 5), facility: (k, x, z) => fac.nearest(k, x, z), safe: (x, z) => fac.safeSpot(x, z) });
  // Falls are ragdolls (play/ragdoll.ts): nothing is made until someone goes down.
  useCarHalf(CAR_HALF);
  const rag = new Ragdolls({ game, pose: (w, out) => people.pose(w, out), cars: () => [...traffic.cars, ...play.movers(), ...play.solids()], eye: () => camera.position });
  play.victims.ragdoll = true;
  play.victims.onBlast = (x, y, z, R) => rag.blast(x, y, z, R);
  // Smartphone (P): home screen and apps; 가지마켓 deals happen at spots in the world.
  const phone = new Phone(document.getElementById('hud')!, (t) => hud.toast(t, 1600));
  const market = new GajiMarket({
    game,
    lanes,
    scene,
    money: () => play.money,
    pay: (n) => (play.money -= n),
    toast: (t, ms) => hud.toast(t, ms),
    setWaypoint: (p) => (hud.setWaypoint(p), navHook?.follow(p)),
    report: (n, why) => play.crime(n, why),
    grant: (g) => play.grant(g),
    reveal: (x, z, n) => bm.reveal(x, z, n),
    event: (k) => audio.event(k),
  });
  // 달려요: delivery and courier runs for honest money.
  // Where the map is built up: 50 m cells holding a building. Roads run on beyond the last
  // houses, and a delivery must not end out there.
  const builtCells = new Set<number>();
  // Footprints by every 50 m cell their bounds touch (start index into bb), to tell whether a
  // point stands inside a building: a pick-up or drop point must be somewhere one can walk to.
  const footCells = new Map<number, number[]>();
  const bb = game.minimap_buildings();
  for (let i = 0; i < bb.length; ) {
    const n = bb[i];
    builtCells.add(Math.floor(bb[i + 1] / 50) * 100003 + Math.floor(bb[i + 2] / 50));
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 0; k < n; k++) {
      const x = bb[i + 1 + k * 2], z = bb[i + 2 + k * 2];
      x0 = Math.min(x0, x), x1 = Math.max(x1, x), z0 = Math.min(z0, z), z1 = Math.max(z1, z);
    }
    for (let cx = Math.floor(x0 / 50); cx <= Math.floor(x1 / 50); cx++)
      for (let cz = Math.floor(z0 / 50); cz <= Math.floor(z1 / 50); cz++) {
        const key = cx * 100003 + cz;
        const list = footCells.get(key);
        if (list) list.push(i);
        else footCells.set(key, [i]);
      }
    i += 1 + n * 2;
  }
  const builtAt = (x: number, z: number) => {
    const cx = Math.floor(x / 50), cz = Math.floor(z / 50);
    let n = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (builtCells.has((cx + a) * 100003 + cz + b)) n++;
    return n >= 4;
  };
  const inBuilding = (x: number, z: number) =>
    (footCells.get(Math.floor(x / 50) * 100003 + Math.floor(z / 50)) ?? []).some((i) => {
      const n = bb[i];
      let c = false;
      for (let k = 0, j = n - 1; k < n; j = k++) {
        const xi = bb[i + 1 + k * 2], zi = bb[i + 2 + k * 2], xj = bb[i + 1 + j * 2], zj = bb[i + 2 + j * 2];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
      }
      return c;
    });
  const delivery = new Delivery({
    game,
    lanes,
    built: builtAt,
    inBuilding,
    scene,
    shops: shops.map(({ g, cat }) => ({ x: g.x, z: g.z, yaw: g.yaw, name: (atlas.signs[g.label]?.t ?? '가게').split('\n')[0], cat })),
    pay: (n) => (play.money -= n),
    toast: (t, ms) => hud.toast(t, ms),
    setWaypoint: (p) => (hud.setWaypoint(p), navHook?.follow(p)),
    event: (k) => audio.event(k),
  });
  const held = new HeldWeapon(scene);
  phone.add(delivery);
  phone.add(market);
  phone.onToggle = (open) => {
    if (open && document.pointerLockElement) document.exitPointerLock();
  };
  const mmData = { buildings: game.minimap_buildings(), roads: game.minimap_roads(), entrances };
  hud.setMinimap(mmData);
  // What else the maps show (hud/maplayers.ts): each layer hands its part over once it is in.
  const mapLayers = new MapLayers();
  hud.layers = mapLayers;
  // The full map is built further down; pins that arrive earlier are handed over there.
  let wmapRef: WorldMap | null = null;
  // Underground black markets: look-alike doors in each 동, one real, a stair down to a basement
  // under the alley (the doors are found once the stations are open: see bm.setup below).
  const bm = new BlackMarket(scene, game);
let bmSearch: ReturnType<typeof siteSearch> | null = null;
  bm.people = people.group;
  // Only the doors the player has been told of, or has found, are on the map.
  bm.onKnown = () => {
    hud.setMarkets([...bm.known]);
    wmapRef?.setMarkets([...bm.known]);
  };
  hud.setMarkets([]);
  bm.onToast = (t) => hud.toast(t, 2200);
  bm.onSound = (k) => audio.event(k === 'door' ? 'bmDoor' : 'knock');
  // Police boxes, fire stations, hospitals, schools and the campus, dressed from the real places.
  const fac = new Facilities(game, mmData.buildings);
  scene.add(fac.group);
  // Landmarks (hand-built models at their real places); both go on the maps as pins.
  const lms = new Landmarks(game);
  scene.add(lms.group);
  const pins = { place: [] as { x: number; z: number; k: string; name: string }[], fac: [] as { x: number; z: number; k: string; name: string }[], lm: [] as { x: number; z: number; k: string; name: string }[], job: [] as { x: number; z: number; k: string; name: string }[] };
  const setPins = () => {
    hud.setFacilities([...pins.fac, ...pins.lm, ...pins.job, ...pins.place]);
    wmapRef?.setPins([...pins.fac, ...pins.lm, ...pins.job, ...pins.place]);
  };
  const facReady = fac.load(here.id).then((list) => {
    pins.fac = list.map((f) => ({ x: f.door.x, z: f.door.z, k: f.k, name: f.name }));
    setPins();
    // Trees on the school and campus lawns and round the campus edge.
    void modelsReady.then(() => {
      models.set('grounds', fac.trees);
      models.flush();
    });
    // Each station keeps its own vehicle outside: a patrol car, an ambulance (2), a fire engine (3).
    for (const f of list) {
      if (!f.bay) continue;
      const seed = (Math.abs(f.x * 7.3 + f.z * 3.1) % 1000) / 1000;
      if (f.k === 'police') play.addFleet({ t: 0, ...f.bay, color: 0xf2f2f0, route: 1, seed });
      else if (f.k === 'hospital') play.addFleet({ t: 4, ...f.bay, color: 0xffffff, route: 2, seed });
      else if (f.k === 'fire') play.addFleet({ t: 4, ...f.bay, color: 0xffffff, route: 3, seed });
    }
  });
  const lmsReady = lms.load(here.id).then((list) => {
    pins.lm = list.map((l) => ({ x: l.x, z: l.z, k: 'landmark', name: l.name }));
    setPins();
    void modelsReady.then(() => (models.set('plazas', lms.trees), models.flush()));
  });
  // Everything that asks for ground heights all over the map has set itself up: from now on the
  // core keeps only the walking-surface cells around the player (plan 3.4.4).
  void Promise.allSettled([facReady, lmsReady]).then(() => game.release_boot());
  await pause('마무리');
  const blasts = new Blasts(scene);
  // Explosion debris (built on the first blast), body heave, headlamp beams' camera direction.
  let debris: Debris | null = null;
  const jolt = new CarJolt();
  const beamFwd = new THREE.Vector3();
  const debrisWorld: DebrisWorld = {
    ground: (x, z) => game.ground_y(x, z),
    clear: (ax, ay, az, bx, by, bz) => game.camera_clear(ax, ay, az, bx, by, bz),
    smoke: (x, y, z, k) => blasts.puff(x, y, z, k),
    player: null,
    hitPlayer: (from, speed) => play.jolt(Math.min(22, speed * 1.4), from, Math.min(1.1, speed * 0.07)),
  };
  let fenceSite = false, fenceCd = 0;
  const cashFx = new CashFx(scene);
  // Rounds in flight and their marks where they land (nothing is built until the first shot).
  const bulletFx = new BulletFx(scene);
  play.onRound = (from, to, hit) => bulletFx.fire(from, to, hit);
  // People using the station: down the stairs, through the gates, on and off the trains.
  const commuters = new Commuters(game.under_spaces(), game.under_space_tags());
  play.commuters = commuters;
  // The transit card (play/tcard.ts) and the stations' fare gates and card machines (play/gates.ts).
  const card = new TCard({ audio, people, scene, camera, root: document.getElementById('hud')! });
  card.clock = () => ({ abs: dayIndex * 1440 + hours * 60, hour: hours });
  const gates = new Gates({ game, card, commuters, money: () => play.money, pay: (n) => (play.money -= n) });
  // The station shops: clerks who live their day, goods into the bag, eating and wearing them.
  let clockWrap = 0, clockLast = 0;
  const shopping = new Shopping({
    people,
    scene,
    hudEl: document.getElementById('hud')!,
    victims: play.victims,
    report: (stars, why) => play.report(stars, why),
    clock: () => {
      // Absolute game minutes, carried on over the week's wrap.
      let abs = dayIndex * 1440 + hours * 60 + clockWrap;
      if (abs < clockLast - 3000) (clockWrap += 7 * 1440), (abs += 7 * 1440);
      clockLast = abs;
      return { hour: hours, today: dayType(dayIndex), yesterday: dayType((dayIndex + 6) % 7), abs };
    },
    voice: (n, o) => audio.voice.clip(n, o),
    money: () => play.money,
    pay: (n) => (play.money -= n),
    heal: (n) => (play.hp = Math.min(100, play.hp + n)),
    toast: (t, ms) => hud.toast(t, ms ?? 2000),
    sound: (n, vol) => audio.play(n, { vol: vol ?? 0.5 }),
    weapons: () => `<ul>${weaponList().join('')}</ul><small>Tab 누르고 있기: 무기 휠 · 숫자 1~8: 종류별 · 방탄복 ${Math.round(play.armor)}</small>`,
    extras: () => ITEMS.map((it) => ({ name: ITEM_NAMES[it], n: play.arsenal.items[it] ?? 0, use: () => play.useItem(it) })),
    keys: () => keyName(keyOf(ACTIONS.find((a) => a.id === 'bag')!)),
    onPanel: (open) => {
      input.enabled = !open;
      if (open && document.pointerLockElement) document.exitPointerLock();
    },
  });
  play.clerks = shopping.clerks;
  // The station's walkers are street pedestrians gone down the stairs, and come back up as them.
  commuters.crowd = {
    borrow: () => game.crowd_borrow(),
    emerge: (i, x, z) => game.crowd_emerge(i, x, z),
    release: (i) => game.crowd_release(i),
    look: (i) => people.lookOf(i),
  };
  const stairTops = commuters.tops();
  const crowdLog = { down: 0, other: 0 };
  // Riding the trains: walked into through an open door, the train runs the real line (its tracks
  // from the map); the player in the car is simulated in the car's own frame, drawn where the
  // train really is (sim/metro.ts).
  const ride = new Ride(scene, station, game.ground_y(RIDE_X, RIDE_Z), (seed) => people.riderLook(seed), () => game.rails(), () => game.rail_tracks());
  // Those getting off walk on as the station's people, up to the street.
  let servedAt = -99;
  commuters.onBoard = (c) => ride.boardFrom(c.x, c.z, c);
  ride.onAlight = (x, y, z, yaw, w) => commuters.alight(x, y, z, yaw, w);
  /** Where the player is on the map, and heading: the train's place while riding. */
  const mapAt = (): [number, number, number] => {
    const r = ride.pos();
    return r ? [r.x, r.z, pv[3] + r.yaw] : [pv[0], pv[2], pv[3]];
  };
  /** Where in a station (under or over the street) or on which train he is, for the HUD; '' outside. */
  const stationPlace = () => {
    if (level.place === 'train') return `${LINES[ride.line]?.ko ?? '지하철'} 열차 안`;
    if (level.place !== 'station' && level.place !== 'aloft') return '';
    let at = '', bd = Infinity;
    for (const s of station.stops) {
      for (const [p, what] of [[s.platform, `${LINES[s.line]?.ko ?? ''} 승강장`], [s.concourse, '대합실']] as const) {
        const on = Math.abs(p.y - pv[1]) < 0.7, d = Math.hypot(p.x - pv[0], p.z - pv[2]) + (on ? 0 : 60);
        if (d < bd) (bd = d), (at = `${s.name.replace(/역$/, '')}역 ${on ? what : '안'}`);
      }
    }
    return at;
  };
  // Somebody else starts it (play/provoke.ts): elders, the 노약자석, a drunk at night. Filmed
  // retaliation goes round on 웅성, the phone's trending-clip app.
  const buzz = new Buzz();
  phone.add(buzz);
  // 하늘기별: the weather app (phone/weather.ts; its screen loads when first opened).
  phone.add(weatherApp({ climate, night: () => env.night.value > 0.5, weekday: () => dayIndex, place: () => `${guOf(dongAt(camera.position.x, camera.position.z))} ${dongAt(camera.position.x, camera.position.z)}` }));
  /** Night-life streets (bars, clubs, 포차) round these stations: where drunks are about at night. */
  const NIGHTLIFE = ['홍대입구역', '합정역', '상수역', '신촌역', '신촌역(경의중앙선)', '이대역', '을지로3가역', '종각역'];
  const provoke = new Provocations({
    game,
    play,
    people,
    scene,
    hudEl: document.getElementById('hud')!,
    voice: (n, o) => audio.voice.clip(n, o),
    place: (x, z) => placeName(x, z),
    hours: () => hours,
    nightlife: (x, z) => {
      const s = stationNear(x, z);
      return s.d < 650 && NIGHTLIFE.includes(s.name);
    },
    train: () => {
      if (!ride.inside) return null;
      const lx = pv[0] - RIDE_X, lz = pv[2] - RIDE_Z;
      const s = ride.heroSeat;
      return {
        cx: RIDE_X,
        cz: RIDE_Z,
        y: ride.floor,
        hw: CAR_HW,
        hl: CAR_HL,
        seat: s >= 0 ? SEATS[s].priority : null,
        // In front of the three-seat priority benches at either end of the car.
        standPriority: s < 0 && Math.abs(lz) > 7.9 && Math.abs(lx) < CAR_HW,
        line: LINES[ride.line]?.ko ?? '지하철',
        map: ride.pos(),
      };
    },
    viral: (c) => postViral(buzz, phone, c, keyName(keyOf(ACTIONS.find((a) => a.id === 'phone')!))),
    passengers: {
      take: (ok, z, maxD) => ride.takePassenger(ok, z, maxD),
      give: (x, z, yaw, seed, seat) => ride.givePassenger(x, z, yaw, seed, seat),
      clear: (x, z) => ride.clearOfStanding(x, z),
      look: (seed) => people.riderLook(seed),
    },
  });
  // Through the gangways to the next car: not in the middle of a quarrel, nor with a charge set in this one.
  // The train taken from its driver (sim/drivecab.ts), loaded on the first ride.
  // Helicopters on their pads (play/helifly.ts), a few seconds in.
  let heli: import('./play/helifly').HeliFly | null = null;
  /** The nearest rotor heard: the police's, or one of those on the pads. */
  const rotorHeard = () => {
    const p = play.heli ? Math.hypot(play.heli.x - pv[0], play.heli.y - pv[1], play.heli.z - pv[2]) : Infinity, h = heli?.heard(pv[0], pv[1], pv[2]);
    return h && h.d < p ? { heli: h.d, heliSpin: h.spin } : { heli: p < Infinity ? p : null };
  };
  let cab: import('./sim/drivecab').DriveCab | null = null, cabLoad = false;
  const loadCab = () => {
    cabLoad = true;
    void Promise.all([import('./sim/drivecab'), import('./audio/water')]).then(([m, w]) => {
      const snd = new w.WaterAudio(audio);
      cab = new m.DriveCab({
        ride, play, people,
        toast: (t, ms) => hud.toast(t, ms),
        horn: () => snd.horn(1),
        sound: (k, v) => audio.event(k as Parameters<typeof audio.event>[0], v),
        look: (yaw, pitch) => ((input.yaw = yaw), (input.pitch = pitch)),
      });
    });
  };
  ride.canPass = () => !cab?.active && !heli?.active && provoke.state().cur === null && play.charges.length === 0;
  /** Debug: walk as the forward key would, in a set direction, for t seconds (tests). */
  // (fx, fz: a direction on the map, turned into the car's frame while the player is in one)
  let debugWalk: { fx: number; fz: number; t: number } | null = null;
  /** Debug: doors just opened at box `name` (line) on track i, the player `back` m out from a door; the way in. */
  const standAt = (name: string, line: number | undefined, i: number, back: number, first = false) => {
    stationTick(Infinity);
    const b = station.boxes.findIndex((q) => q.name === name && (line === undefined || q.line === line));
    if (b < 0) return null;
    const B = station.boxes[b];
    station.ensure(B.cx, B.cz);
    station.trainPhase(b, i, OPEN1 + 2);
    const sd = i === 0 ? 1 : -1, edge = edgeOf(B), IN = B.side ? -1 : 1;
    const lx = sd * (edge - IN * back), lz = doorLz(B, doorX(B, i), B.stopZ - B.ncar * 10 + (first ? (B.run[i] > 0 ? B.ncar - 0.5 : 0.5) : 4.5) * 20 + (first && B.run[i] < 0 ? -2.5 : 2.5));
    const yaw = boxYaw(B, lz), c = Math.cos(yaw), n = Math.sin(yaw);
    game.place_under(...boxToWorld(B, lx, lz), B.y0);
    const ax = sd * IN;
    return { label: ride.label(b, i), fx: ax * c, fz: -ax * n };
  };
  // What people do besides walking (sim/streetlife.ts), the things in their hands
  // (render/carried.ts), and bystanders who step in, call or film (play/resist.ts).
  const memo = (f: (x: number, z: number) => boolean) => {
    const m = new Map<number, boolean>();
    return (x: number, z: number) => {
      const k = Math.floor(x / 40) * 100003 + Math.floor(z / 40);
      let v = m.get(k);
      if (v === undefined) m.set(k, (v = f(x, z)));
      return v;
    };
  };
  const OFFICES = ['시청역', '광화문역', '종각역', '을지로입구역', '을지로3가역', '종로3가역', '서울역', '여의도역', '여의나루역', '공덕역', '충정로역', '서대문역'];
  // What the weather does to the street (sim/weatherlife.ts): road grip, traffic, crowd, umbrellas, dress, sounds, HUD icon.
  const weatherLife = new WeatherLife({ climate, play, traffic, people, audio, sky: (s) => hud.setSky(s) });
  const families = new Families(game, people);
  // People round a street singer, in a queue at a food cart, waiting at an exit (sim/gather.ts).
  const gather = new Gather({ game, people, air: () => climate.air, hour: () => hours, shops: () => openFronts() });
  // People strolling in palace courts and on the plaza (sim/visitors.ts).
  let visitors: import('./sim/visitors').Visitors | null = null;
  let stages: import('./render/streetstage').StreetStages | null = null;
  let atTable: (x: number, z: number) => boolean = () => false;
  const life = new StreetLife({
    atTable: (x, z) => atTable(x, z),
    people,
    families,
    gather,
    info: () => new Uint8Array(memory.buffer, game.crowd_info_ptr(), game.crowd_count()),
    hour: () => hours,
    raining: () => climate.air.rate > 0.25,
    umbrella: () => weatherLife.umbrella,
    feels: () => feelsLike(climate.air),
    nightlife: memo((x, z) => {
      const s = stationNear(x, z);
      return s.d < 650 && NIGHTLIFE.includes(s.name);
    }),
    campus: memo((x, z) => pins.fac.some((f) => (f.k === 'university' || f.k === 'school') && Math.abs(f.x - x) < 350 && Math.abs(f.z - z) < 350 && Math.hypot(f.x - x, f.z - z) < 350)),
    // (서울역, 용산역, 청량리·영등포: about three in ten on the square before it; now and then by the other stations)
    luggage: (x, z) => RAILWAYS.reduce((m, [a, b, k]) => Math.max(m, k * Math.min(1, Math.max(0, (330 - Math.hypot(x - a, z - b)) / 200))), 0.012),
    offices: memo((x, z) => {
      const s = stationNear(x, z);
      return s.d < 550 && OFFICES.includes(s.name);
    }),
  });
  const carried = new Carried(people);
  scene.add(carried.group);
  // Hair, glasses, masks and bags of those near the camera (render/extras.ts), after the first frames.
  let extras: import('./render/extras').Extras | null = null;
  play.train = ride;
  // People cross by the lamps, cars stop for people on the crossings (sim/crossings.ts).
  const crossings = new Crossings(game, memory, signals, traffic, play);
  // Whoever the protagonist stands before, stares at or nearly runs down (sim/regard.ts).
  const regard = new Regard({ people, say: (who, t) => provoke.remark(who, t), busy: () => game.underground() || ride.inside || play.onBus || play.driving || play.state !== 'play' || play.stars > 0 || provoke.active });
  const resist = new Resist({ play, people, game, train: ride, busy: () => provoke.state().cur !== null });
  play.onViolence = (x, z, w) => resist.violence(x, z, w);
  const setYaw = (y: number) => {
    input.yaw = y;
    renderer.shadowMap.needsUpdate = true;
  };
  // City buses: walked into through an open door at a stop, ridden through the real traffic, walked
  // out of at the next one (sim/busride.ts). busRide.onTap is the transit card's hook.
  const busStops = (() => {
    const a = game.stops();
    return Array.from({ length: a.length / 4 }, (_, i) => ({ x: a[i * 4], z: a[i * 4 + 1], name: stopName(game, i, a[i * 4], a[i * 4 + 1]) }));
  })();
  let busCardWarm = false;
  const busRide = new BusRide(scene, env.night, traffic, {
    toast: (t, ms) => hud.toast(t, ms),
    stopName: (x, z) => {
      let best = '', bd = 25;
      for (const s of busStops) {
        const d = Math.hypot(s.x - x, s.z - z);
        if (d < bd) [bd, best] = [d, s.name];
      }
      return best;
    },
    hudEl: document.getElementById('hud')!,
    driving: () => play.driving,
  });
  // Climbing onto things, roofs, street shops, bikes (play/freedom.ts).
  // Throwing, bats on car windows, holding someone, sitting, taxis (play/acts.ts; made once the glass is).
  let acts: Acts | null = null;
  const free = freedom({
    prof: (n: string) => sub(n),
    game, moves, play, traffic, busRide, scene, camera, shopping, cvs, cars: carLayer,
    aiming: () => input.mouseR && !play.driving && play.arsenal.spec.ranged,
    panes: () => glass.list(),
    toast: (t, ms) => hud.toast(t, ms ?? 2000),
    sound: (n, vol) => audio.play(n, { vol: vol ?? 0.5 }),
    busy: () => ride.busy || ride.inside || ride.heroSeat >= 0 || !!bm.inside || shop.open || shopping.open || !!acts?.busy || !!heli?.active,
    fall: (drop) => tumble?.landed(drop) ?? false,
    shops, signText: (l) => atlas.signs[l]?.t ?? '', bits: () => input.bits,
    clock: () => ({ hour: hours, today: dayType(dayIndex), yesterday: dayType((dayIndex + 6) % 7) }),
  });
  if (!params.has('nocampus') && campusDoc?.flat) free.climb.setBare(campusDoc.flat);
  // Entrance steps and portals of the façade kit: stood on, walked round (render/kit/facade.ts).
  kit?.facade?.attach(free.climb);
  free.climb.providers.push((x, z) => lms.surfaces(x, z));
  if (heroesOn) walkHeroes(free.climb);
  if (resumeHere) free.climb.arrive(resumeHere.x, resumeHere.z, resumeHere.y ?? 0);
  // The delivery scooters at the restaurants (render/kit/alley.ts) ridden like the alley bikes.
  if (kit) free.bikes.addSource(kit.alley);
  // The protagonist thrown about as a ragdoll: long falls, cars, blasts, crashes (play/tumble.ts,
  // loaded a moment after the first frames; until then play.ts knocks him down the old way).
  let tumble: Tumble | null = null, tumbleLoad = false;
  const loadTumble = () => {
    tumbleLoad = true;
    void import('./play/tumble').then((m) => {
      tumble = new m.Tumble({ game, play, people, moves, climb: () => free.climb, hurt: (n, soak) => (play as unknown as { damage(n: number, soak: number): void }).damage(n, soak) });
      play.tumble = tumble;
      Object.assign(api, { tumble: tumble.api(() => pv) });
    });
  };
  const storeCounter = () => free.interact();
  // The bus readers charge the transit card: the route's kind sets the fare (express 광역, village
  // 마을; play/tcard.ts baseOf), the reader's screen shows the fare or why the card was refused.
  busRide.onTap = (kind, at) => {
    const r = busRide.bus?.route !== undefined ? BUS_ROUTES[busRide.bus.route] : undefined;
    const line = !r ? '' : r.kind === 'express' ? `광역${r.no}` : r.kind === 'village' ? `마을 ${r.no}` : r.no;
    const res = card.tap(kind, at, { line });
    return { ok: res.ok, note: res.ok ? `${res.fare.toLocaleString('ko-KR')}원` : res.note };
  };
  // The dealer's house rules: warnings (n/3), his fists or his gun, raids (play/bmguard.ts).
  const guard = new BmGuard({
    bm,
    play,
    scene,
    toast: (t, ms) => hud.toast(t, ms),
    sayVoice: (g) => {
      const d = audio.voice.say(g, { delay: 0.3, vol: 0.8, lp: 7000 });
      audio.voice.say('hero_shop', { delay: 0.7 + d, vol: 0.75 });
    },
  });
  play.onMarketOffense = (how) => guard.offense(how);
  const shop = new ShopPanel({
    money: () => play.money,
    owned: () => play.arsenal.owned,
    rounds: (w) => (play.arsenal.loaded[w] ?? 0) + (play.arsenal.reserve[w] ?? 0),
    armor: () => play.armor,
    buy: (b) => play.buy(b, guard.priceK),
    markup: () => guard.priceK,
    refuse: () => guard.refusal(),
    onResult: (ok) => audio.voice.say(ok ? 'dealer_buy' : 'dealer_poor', { vol: 0.8, lp: 7000 }),
    extra: () => free.bmGoods(),
    buyExtra: (id) => free.bmBuy(id),
  });
  shop.onToggle = (open) => {
    input.enabled = !open;
    if (open && document.pointerLockElement) document.exitPointerLock();
  };
  // Full map (M, or click the minimap).
  const wmap = new WorldMap(document.getElementById('hud')!);
  // The world's own areas are labels on the one map; other regions are places not built yet.
  wmap.setPlaces(
    manifest.regions.flatMap((r): Parameters<WorldMap['setPlaces']>[0] =>
      r.id === here.id && r.areas?.length
        ? r.areas.map((a) => ({ here: true, name: a.name, lat: a.center[0], lon: a.center[1], state: r.state }))
        : [{ id: r.id, here: r.id === here.id, name: r.name, lat: r.center[0], lon: r.center[1], state: r.state }],
    ),
  );
  if (here.origin) wmap.setOrigin(here.origin[0], here.origin[1]);
  phone.bind('map', () => {
    phone.toggle(false);
    if (!wmap.open) wmap.toggle(...mapAt());
  });
  wmap.setData(mmData);
  wmap.setLayers(mapLayers);
  const __navState = () => {
    const n = navHook!.nav, r = n.route;
    return { mode: n.mode, dest: n.dest, say: n.say, sum: n.sum, arrived: n.arrived, at: n.at, routeMode: r?.mode, points: r ? r.pts.length / 2 : 0, meters: r ? Math.round(r.cum[r.cum.length - 1]) : 0, legs: r?.legs };
  };
  // (the walks between the lines of the interchanges, measured in the core: station_links.rs)
  const walks = new Map<string, number>();
  const stationKey = (n: string) => n.replace(/\(.*\)/, '').replace(/역$/, '');
  const ulinks = game.under_links();
  for (let i = 0; i < ulinks.length; i += 8) {
    const [n, a, b, , , walk, real] = ulinks.subarray(i, i + 8);
    for (const k of [`${a}|${b}`, `${b}|${a}`]) walks.set(`${stationKey(game.map_name(n))}|${k}`, walk || real);
  }
  // (and those of the stations laid from a plan: walked by examples/linkwalk CHANGES=…)
  void Promise.all([stationPlansP, fetch(`data/${here.id}.changes.json`).then((r) => (r.ok ? (r.json() as Promise<Record<string, [number, number]>>) : {}))])
    .then(([plans, C]) => {
      const laid = new Set(plans ? (JSON.parse(plans) as { name: string }[]).map((p) => stationKey(p.name)) : []);
      for (const [k, [m]] of Object.entries(C as Record<string, [number, number]>)) {
        const [n, a, b] = k.split('|');
        if (laid.has(stationKey(n))) for (const q of [`${a}|${b}`, `${b}|${a}`]) walks.set(`${stationKey(n)}|${q}`, m);
      }
    })
    .catch(() => undefined);
  navHook = setupNav({
    transferWalk: (name, a, b) => walks.get(`${stationKey(name)}|${a}|${b}`) ?? 0,
    roads: mmData.roads,
    ext: game.road_ext(),
    lanes: () => traffic.lanes,
    stops: () => station.stops,
    entrances: mmData.entrances,
    map: wmap,
    hud,
    scene,
    root: document.getElementById('hud')!,
    groundY: (x, z) => game.ground_y(x, z),
    bus: () => ({ c: busRide.bus, aboard: busRide.aboard }),
  });
  // The Han on both maps: its surveyed outline, fetched once the game is up.
  void fetch(`data/${here.id}.river.json`)
    .then((r) => (r.ok ? (r.json() as Promise<{ water: [number, number][]; islands: [number, number][][]; box?: number[] }>) : null))
    .then((d) => {
      if (!d) return;
      const ring = (path: Path2D, pts: [number, number][]) => {
        pts.forEach(([x, z], i) => (i ? path.lineTo(x, z) : path.moveTo(x, z)));
        path.closePath();
      };
      const water = new Path2D(), islands = new Path2D();
      ring(water, d.water);
      for (const i of d.islands) ring(islands, i);
      hud.setRiver(water, islands);
      wmap.setRiver(water, islands, d.box);
    })
    .catch(() => undefined);
  wmapRef = wmap;
  wmap.setPins([...pins.fac, ...pins.lm, ...pins.job, ...pins.place]);
  wmap.setMarkets([...bm.known]);
  let mapFilled = false;
  /** The map's parts that nothing else asks for so early: fetched when it is first opened. */
  const fillMap = () => {
    // (the stations are laid out in slices after the start: taken again until they are there)
    if (!mapLayers.stations.length && station.stops.length) {
      // One badge for the lines that meet; two stations that share only a name (신촌) stay two.
      const by: { name: string; at: [number, number][]; n: Set<number> }[] = [];
      for (const q of station.stops) {
        const { x, z } = q.platform;
        let e = by.find((o) => o.name === q.name && o.at.some((a) => Math.hypot(a[0] - x, a[1] - z) < 320));
        if (!e) by.push((e = { name: q.name, at: [], n: new Set<number>() }));
        e.at.push([x, z]);
        e.n.add(q.line);
      }
      const mean = (a: [number, number][], k: 0 | 1) => a.reduce((t, v) => t + v[k], 0) / a.length;
      mapLayers.stations = by.map((e) => ({ name: e.name, x: mean(e.at, 0), z: mean(e.at, 1), lines: [...e.n].sort((a, b) => a - b).filter((n) => LINES[n]).map((n) => ({ color: LINES[n].color, badge: LINES[n].badge })) }));
    }
    if (mapFilled) return;
    mapFilled = true;
    mapLayers.setLines(game.rails(), (n) => LINES[n]?.color);
    const ringsOf = (k: string[]) => fetch(`data/${here.id}.places.json`).then((r) => r.json() as Promise<{ places: { k: string; poly: number[] }[] }>).then((d) => d.places.filter((q) => k.includes(q.k) && q.poly?.length >= 6).map((q) => q.poly));
    void ringsOf(['school', 'university']).then((r) => mapLayers.addYards(r, 'campus')).catch(() => undefined);
  };
  wmap.onToggle = (open) => {
    if (open) fillMap();
    input.enabled = !open;
    if (open && document.pointerLockElement) document.exitPointerLock();
  };
  document.getElementById('minimap')!.addEventListener('click', () => wmap.toggle(...mapAt()));

  const input = new Input(canvas);
  // (out of exit 9 one looks down the avenue, at what stands at its end: render/vista.ts)
  installVista(scene, game, env.night);
  input.yaw = startYaw(resumeHere ?? { x: spawnAt.x + VISTA_START[0], z: spawnAt.z + VISTA_START[1] });
  input.pitch = START_PITCH;
  input.dist = 5.2;
  {
    const sp = new Float32Array(memory.buffer, game.player_ptr(), 6);
    props.update(sp[0], sp[2], 0, true);
    kit?.flush(new THREE.Vector3(sp[0], sp[1] + 2, sp[2]));
  }
  input.enabled = !BENCH;
  // Compile both light setups (fill light on/off) for every object, including
  // the ones hidden right now (night spill, headlight beams, people layers with
  // no one in view), so dusk, dawn and new arrivals never hitch on shader
  // compilation. Run again once the streamed assets (signs, models) are in.
  let frameCount = 0;
  let shadowWait = 0;
  /** The layers that build what the player nears take turns (render/turns.ts). */
  const turns = new Turns();
  let onFrames: () => void = () => {};
  const framesDrawn = new Promise<void>((r) => (onFrames = r));
  // (one layer after the other, a few frames between them, as soon as the street is on the screen)
  let before: Promise<unknown> = framesDrawn;
  const inTurn = () => (before = before.then(() => nextFrame()).then(() => nextFrame()));
  void framesDrawn.then(() => import('./render/streetstage')).then((m) => scene.add((stages = new m.StreetStages(game, gather)).group));
  // Surface relief's height maps (render/relief.ts), after the first frames (flat until then).
  void framesDrawn.then(() => loadReliefHeights(renderer)).catch((e) => console.warn('relief heights', e));
  // 높음·최상: the HD wall and ground photo arrays replace the small ones (render/textures.ts).
  void framesDrawn.then(() => upgradeTextures(renderer, tex));
  // 최상: rooms behind the windows from baked pictures (render/interiors-ultra.ts).
  void framesDrawn.then(() => loadRoomHQ(renderer));
  // Surveyed building facades (small table, after the first frames).
  void framesDrawn.then(() => loadFacadeTable(game, here.id, (la, lo) => fromLatLon(here, la, lo), () => kit?.facade?.replan()));
  // 한강 in 3D (render/hanriver.ts): banks, water, islands and bridges, after the first frames;
  // the banks' guard rail and the bridges' parapets join the core's obstacles.
  // Guardrails, concrete barriers and noise walls along expressways (render/roadside.ts).
  void framesDrawn.then(() => {
    const rs = new Roadside();
    rs.build(game, scene);
    // Decks, piers, cuttings and tunnels of the roads off the ground (render/overpass.ts).
    overpass = new Overpass();
    afterStart(overpass.building(game, scene));
    mapLayers.setTunnels(game.road_levels(), game.road_count());
    // Painted lanes near the player from the core's lane plan (render/lanemarks.ts).
    laneMarks = new LaneMarks();
    laneMarks.build(game, scene);
    // Street-name plates, speed limits, direction boards, the median rail (render/streetsigns.ts; ?nostreetsigns: off).
    if (!params.has('nostreetsigns')) {
      const marks = laneMarks;
      void import('./render/streetsigns').then((m) => {
        streetSigns = new m.StreetSigns(game, heads, game.signal_head_ys(), (cx, cz) => marks.rails(cx, cz), game.lane_cell_size());
        scene.add(streetSigns.group);
        Object.assign((window as unknown as { __kta: object }).__kta, { streetSigns });
      });
    }
    // Surface and elevated railways, cells built near the player (render/railway.ts).
    railway = new Railway();
    railway.build(game, scene);
    // The streams' channels near the player, cut out of the street through the overpass's mask.
    const op = overpass;
    void streamsP.then(async (d) => {
      if (!d) return;
      const { Streams } = await import('./render/streams');
      const s = new Streams(game, d.flat, d.names, { uTop: env.uniforms.uTop, uHorizon: env.uniforms.uHorizon }, (o) => lms.onModel?.(o as THREE.Group));
      mapLayers.addStreams(s.waterLines());
      s.redraw = op.attach(s);
      scene.add(s.group);
      streams = s;
      meetHan();
      Object.assign((window as unknown as { __kta: object }).__kta, { streams: s });
    });
    mapLayers.setTracks(game.rail_tracks());
    Object.assign((window as unknown as { __kta: object }).__kta, { roadside: rs, overpass, laneMarks, railway });
  });
  // Asphalt wear decals near the player (render/surfacedecals.ts, surface relief on 높음·최상): 7 s
  // after the first frames (their program is not on the first screen), compiled for the four light
  // combinations (lms.onModel) before they are shown.
  let surfDecals: import('./render/surfacedecals').SurfaceDecals | null = null;
  if (Q.relief >= 2)
    void inTurn()
      .then(() => import('./render/surfacedecals'))
      .then(async (m) => {
        const d = new m.SurfaceDecals();
        // (empty until its first update, so nothing is drawn before the programs are in)
        await lms.onModel?.(d.build(game, scene));
        surfDecals = d;
        Object.assign((window as unknown as { __kta: object }).__kta, { surfDecals });
      });
  // Housing-alley props and the villa door lamps (render/alleyprops.ts; 높음·최상, ?noalley: off): 8 s in.
  let alley: import('./render/alleyprops').AlleyProps | null = null;
  if (kit && Q.kit > 0 && !params.has('noalley'))
    void inTurn()
      .then(() => import('./render/alleyprops'))
      .then(async (m) => {
        alley = await m.AlleyProps.load({ game, scene, renderer, kitLayer: kit.layer, kitProps: (fn) => kit.alley.setModels(fn), season: () => climate.season, compile: lms.onModel, addCar: (c) => carLayer.addParked(c) });
        Object.assign((window as unknown as { __kta: object }).__kta, { alley: { stats: () => alley!.info(), flush: () => alley!.flush(camera.position), boxes: () => alley!.boxes(), buildAround: (x: number, z: number, r: number) => alley!.buildAround(x, z, r) } });
      });
  // Menu boards, clothes rails, crates and lit panels before the shops (높음·최상, ?nofront: off): 6 s in.
  if (kit && Q.kit > 0 && Q.relief > 0 && !params.has('nofront'))
    void inTurn()
      .then(() => import('./render/frontage'))
      .then((m) => {
        frontage = new m.Frontage(game, scene, shops, free.climb, { ring: Math.max(60, Q.kit * 1.1), px: Q.interiors ? 512 : 256, shadows: Q.shadow > 0, density: Q.clutter });
        frontage.setClosed(shutNow);
        Object.assign((window as unknown as { __kta: object }).__kta, { frontage: { stats: () => frontage!.info(), flush: () => frontage!.flush(camera.position), stools: () => frontage!.stools } });
      });
  // The surveyed shop fronts (render/fronts/, data/<region>.fronts.json; ?nofronts: off): their
  // code comes after the first frames, and only near one of them is anything built.
  let surveyed: import('./render/fronts').Fronts | null = null;
  if (SURVEYED.list.length)
    void framesDrawn
      .then(() => import('./render/fronts'))
      .then((m) => {
        surveyed = new m.Fronts({ game, scene, climb: free.climb, leave: (l) => world.stream.leave(l), gaps: (g) => free.gaps.set('fronts', g), compile: lms.onModel, px: Q.interiors ? 512 : 256 }, SURVEYED.list);
        Object.assign((window as unknown as { __kta: object }).__kta, { fronts: surveyed });
      });
  // The same parts for every other shop of the map near the player (render/fronts/city.ts;
  // ?nocityfronts: off), on the settings that draw the street close up.
  let cityFronts: import('./render/fronts/city').CityFronts | null = null;
  if (Q.kit > 0 && Q.relief > 0 && !params.has('nocityfronts'))
    void framesDrawn
      .then(() => import('./render/fronts/city'))
      .then((m) => {
        const ultra = Q.relief > 2;
        cityFronts = new m.CityFronts({
          game, scene, climb: free.climb, gaps: (g) => free.gaps.set('cityfronts', g), compile: lms.onModel, px: Q.interiors ? 512 : 256, reach: ultra ? 95 : 70, near: ultra ? 48 : 32,
          changed: () => ((closedKey = ''), (shuttersAt = -1)),
        }, shops);
        Object.assign((window as unknown as { __kta: object }).__kta, { cityFronts });
      });
  // The furniture of the paved back streets (render/streetset.ts: 레드로드; ?nostreetset: off): 8.5 s
  // in; it draws with the kit's program.
  let streetSet: import('./render/streetset').StreetSet | null = null;
  if (kit && Q.kit > 0 && !params.has('nostreetset'))
    void inTurn()
      .then(() => import('./render/streetset'))
      .then((m) => {
        const s = (streetSet = new m.StreetSet(game, scene, () => [models.list(MODEL.shelter), models.list(MODEL.stoppole)], (k, l) => (models.set(k, l), models.flush())));
        free.climb.providers.push((x, z) => s.surfaces(x, z));
        Object.assign((window as unknown as { __kta: object }).__kta, { streetSet: { stats: () => s.info(), flush: () => s.flush(camera.position), boxes: () => s.boxes() } });
      });
  // What the photographs of 어울마당로 show beyond the rules (render/redroad.ts; ?noredroad: off).
  if (kit && Q.kit > 0 && !params.has('noredroad'))
    void inTurn()
      .then(() => import('./render/redroad'))
      .then((m) => {
        const r = new m.RedRoad(game, env.night);
        Object.assign((window as unknown as { __kta: object }).__kta, { redRoad: r });
        return r.build(scene);
      });
  // The ducts, cables, bulbs and painted walls of every lane of shops (render/lanelife.ts;
  // 높음·최상, ?nolanelife: off): 9.5 s in.
  let laneLife: import('./render/lanelife').LaneLife | null = null;
  if (kit && Q.kit > 0 && !params.has('nolanelife'))
    void inTurn()
      .then(() => import('./render/lanelife'))
      .then((m) => {
        laneLife = new m.LaneLife(game, scene, env.night, shops, kit, { ring: Math.max(80, Q.kit * 1.6), shadows: Q.shadow > 0, mural: Q.interiors ? 512 : 256 });
        Object.assign((window as unknown as { __kta: object }).__kta, { laneLife: { spots: laneLife.spots, stats: () => laneLife!.stats, flush: () => laneLife!.flush(camera.position) } });
      });
  // Names on the towers, big panels, masts and decks on the roofs, stalls and sculptures on the
  // pavement (render/cityface.ts; 높음·최상, ?nocityface: off): 10.5 s in.
  let cityFace: import('./render/cityface').CityFace | null = null;
  if (kit && Q.kit > 0 && !params.has('nocityface'))
    void inTurn()
      .then(() => import('./render/cityface'))
      .then((m) => {
        cityFace = new m.CityFace(game, scene, env.night, { near: Math.max(110, Q.kit * 1.8), far: Q.interiors ? 900 : 600, shadows: Q.shadow > 0, px: Q.interiors ? 4096 : 2048 });
        Object.assign((window as unknown as { __kta: object }).__kta, { cityFace: { spots: cityFace.spots, stats: () => cityFace!.stats, flush: () => cityFace!.flush(camera.position) } });
      });
  let overpass: Overpass | null = null;
  let laneMarks: LaneMarks | null = null;
  let streetSigns: import('./render/streetsigns').StreetSigns | null = null;
  let railway: Railway | null = null;
  let streams: import('./render/streams').Streams | null = null;
  let wadeT = 0;
  /** In a stream's channel (its bed is under the street, but in the open). */
  const streamAt = (x: number, z: number) => !Number.isNaN(game.stream_heights(new Float32Array([x, z]), false)[0]);
  let han: HanRiver | null = null;
  // The city and the mountains past the view distance (render/farview.ts).
  const farView = Q.farView && !params.has('nofar') ? new FarView(renderer, env) : null;
  let seenUnder = false; // (below the street, in a room or on a train, as of the last frame)
  // The map from the air is that city, drawn from close by.
  const skyMap = farView && new SkyMap({
    map: wmap,
    layers: mapLayers,
    pins: () => pins.lm,
    areas: () => wmap.areas(),
    height: (x, z) => farView.height(x, z),
    can: () => farView.stats.land > 0 && !seenUnder,
  });
  if (farView) {
    post.before = (cam, w, h) => farView.draw(cam, w, h, post.atmo, woodsLeaf(), woodsTurn());
    void framesDrawn.then(() => farView.load(`data/${here.id}.far.png`, game, new Float32Array(game.minimap_roads()))).catch((e) => console.warn('far view', e));
  }
  /** Streams and river are both there: 안양천 opens into it (render/mouth.ts). */
  function meetHan() {
    const h = han, s = streams;
    if (!h || !s) return;
    s.onMouth = (open) => h.openMouths(open);
    s.setRiver({ sdf: (x, z) => h.sdf(x, z), floor: (x, z) => bankFloor(h.sdf(x, z)) });
  }
  let river: import('./play/swim').River | null = null;
  void framesDrawn
    .then(() => HanRiver.load(here.id))
    .then(async (h) => {
      if (!h) return;
      h.streamAt = (x, z) => game.stream_heights(new Float32Array([x, z]), false)[0];
      await h.build(scene, mmData.roads, game.rails(), mmData.buildings, game.lamps(), env.night, game.rail_tracks(), riverRoads);
      if (h.obstacles.length) game.add_obstacles(new Float32Array(h.obstacles));
      han = h;
      meetHan();
      void Promise.all([
        fetch(`data/${here.id}.riversdf.png`).then((r) => r.blob()).then((b) => createImageBitmap(b)),
        fetch(`data/${here.id}.riverbank.json`).then((r) => r.json() as Promise<{ box: number[] }>),
      ]).then(([im, d]) => (mapLayers.setBankParks(im, d.box), im.close())).catch(() => undefined);
      Object.assign((window as unknown as { __kta: object }).__kta, { han: h });
      // Past the rail and in the water: swimming, diving, a car going in (play/swim.ts).
      const { River } = await import('./play/swim');
      river = new River({ game, han: h, play, moves, people, audio, hud, scene });
      Object.assign((window as unknown as { __kta: object }).__kta, { swim: { state: () => river!.state(), dunk: (x: number, z: number) => river!.dunk(x, z, pv), river }, boat: { list: () => river!.boats.info(), board: (i: number) => river!.boardAt(i, pv), docks: () => h.docks } });
    });
  // Down on the tracks through a broken screen door or a platform's staff door (play/track.ts),
  // loaded the first time the player is down in a station.
  let track: import('./play/track').Track | null = null;
  let trackLoad: Promise<import('./play/track').Track> | null = null;
  const loadTrack = () =>
    (trackLoad ??= import('./play/track').then(({ Track }) => (track = new Track({ game, station, play, moves, people, audio, hud, scene, glass, ride, rails: () => game.rails(), tracks: () => game.rail_tracks(), busy: () => ride.inside || ride.busy || busRide.aboard }))));
  const warmRT = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
  /** The warm-up after the first frames (debug: __kta.warm): programs, waiting and longest block (ms). */
  const warm = { programs: 0, waitMs: 0, compileMax: 0, drawMax: 0, draws: 0, done: false };
  // (a drawn frame, so the driver keeps up; the timer for a page in the background)
  const nextFrame = () =>
    new Promise<void>((r) => {
      const t = setTimeout(r, 250);
      requestAnimationFrame(() => {
        clearTimeout(t);
        setTimeout(r, 0);
      });
    });
  /** Every program made so far linked by the driver. (three's compileAsync looks only at the program
   * each material got last: of several light combinations, one.) */
  const programsReady = async () => {
    const ps = (renderer.info.programs ?? []) as unknown as { isReady(): boolean; program?: WebGLProgram }[];
    const left = new Set(ps);
    while (left.size) {
      const t0 = performance.now();
      for (const q of left) {
        if (!q.program || q.isReady()) left.delete(q); // (or thrown away meanwhile)
        if (performance.now() - t0 > 2) break;
      }
      if (left.size) await nextFrame();
    }
    return ps.length;
  };
  const precompile = async () => {
    // Everything under `roots` visible, only inside a synchronous block (no frame can be drawn in between).
    const reveal = (roots: THREE.Object3D[]) => {
      const hidden: THREE.Object3D[] = [];
      for (const r of roots)
        r.traverse((o) => {
          if (!o.visible) {
            hidden.push(o);
            o.visible = true;
          }
        });
      return () => {
        for (const o of hidden) o.visible = false;
      };
    };
    // Street furniture and trees not in range yet: stand-ins for this pass only (render/models.ts).
    const standIns = models.standIns();
    // One drawable for every kind of program: its material with what the object adds to the choice.
    const kinds = new Map<string, THREE.Object3D>();
    const note = (o: THREE.Object3D) => {
      const m = o as THREE.InstancedMesh & THREE.SkinnedMesh;
      if (!m.material) return;
      const g = m.geometry as THREE.BufferGeometry | undefined;
      const form = `${o.type}|${m.isInstancedMesh ? (m.instanceColor ? 2 : 1) : 0}|${m.isSkinnedMesh ? 1 : 0}|${o.receiveShadow}|${g ? Object.keys(g.attributes).join() + Object.keys(g.morphAttributes).join() : ''}`;
      for (const q of Array.isArray(m.material) ? m.material : [m.material]) if (!kinds.has(`${q.id}|${form}`)) kinds.set(`${q.id}|${form}`, o);
    };
    scene.traverse(note);
    for (const m of standIns) m.traverse(note);
    const list = [...new Set(kinds.values())];
    // Two lights come and go, and each changes every lit program: the night fill light and the
    // police helicopter's searchlight (a shadowed spot). All four combinations are compiled, so
    // neither dusk, dawn nor the helicopter's arrival compiles anything. The driver works on its
    // own threads, but asking takes the main thread a millisecond or more a program: a few at a time.
    const bundle = new THREE.Object3D();
    let part: THREE.Object3D[] = [];
    bundle.traverse = (f) => part.forEach(f);
    bundle.traverseVisible = () => {}; // (its lights: the scene's are counted already)
    for (const heli of [true, false])
      for (const on of [true, false])
        for (let i = 0; i < list.length; i += 12) {
          part = list.slice(i, i + 12);
          const t0 = performance.now();
          const fillWas = fill.visible, heliWas = play.gear.heli.visible;
          const restore = heli ? reveal([play.gear.heli]) : null;
          play.gear.heli.visible = heli;
          fill.visible = on;
          void post.compileAsync(bundle, camera, scene).catch(() => undefined);
          restore?.();
          play.gear.heli.visible = heliWas;
          fill.visible = fillWas;
          warm.compileMax = Math.max(warm.compileMax, performance.now() - t0);
          await nextFrame();
        }
    const tw = performance.now();
    warm.programs = await programsReady();
    warm.waitMs = performance.now() - tw;
    // Drawn once into a tiny off-screen target, what is hidden now is set up on the card and the
    // shadow-map depth programs are built, which compile() does not cover (they do not depend on
    // the lights). Only after the wait above: a draw with a program still linking blocks until the
    // driver is done, many seconds on a first visit. One layer at a time, a frame in between.
    const draw = (roots: THREE.Object3D[]) => {
      const t0 = performance.now();
      const own = new Set<THREE.Object3D>(roots);
      const off: THREE.Object3D[] = [];
      const restore = reveal(roots);
      for (const o of scene.children) if (o.visible && !own.has(o) && !holdsLight(o)) {
        o.visible = false;
        off.push(o);
      }
      renderer.setRenderTarget(warmRT);
      renderer.shadowMap.needsUpdate = true;
      const skipWas = drawSkip.paused;
      drawSkip.paused = true;
      renderer.render(scene, camera);
      drawSkip.paused = skipWas;
      renderer.setRenderTarget(null);
      for (const o of off) o.visible = true;
      restore();
      renderer.shadowMap.needsUpdate = true; // (this one held a single layer)
      farShadow?.stale();
      warm.draws++;
      warm.drawMax = Math.max(warm.drawMax, performance.now() - t0);
    };
    const holdsLight = (o: THREE.Object3D) => {
      let l = false;
      o.traverse((q) => void (l ||= (q as THREE.Light).isLight === true));
      return l;
    };
    let batch: THREE.Object3D[] = [], n = 0;
    for (const o of [...scene.children]) {
      if (o.parent !== scene) continue;
      let k = 0;
      o.traverse(() => void k++);
      batch.push(o);
      if ((n += k) < 400) continue;
      draw(batch);
      batch = [];
      n = 0;
      await nextFrame();
    }
    if (batch.length) draw(batch.filter((o) => o.parent === scene));
    for (const m of standIns) scene.add(m);
    draw(standIns);
    for (const m of standIns) {
      scene.remove(m);
      m.dispose();
    }
    warm.done = true;
  };

  // A model that arrives later (a landmark fetched on approach, render/landmarks.ts): its programs
  // before it is shown, for the lights as they are first, for the other three combinations after.
  // Asking for one takes the page a millisecond or more, so a few are asked for a frame, each kind
  // of material once however many models share it.
  const askedFor = new WeakMap<THREE.Material, Set<string>>();
  const asks: { part: THREE.Object3D[]; heli: boolean; fill: boolean; done?: (p: Promise<unknown>) => void }[] = [];
  const askBundle = new THREE.Object3D();
  let askPart: THREE.Object3D[] = [];
  askBundle.traverse = (f) => askPart.forEach(f);
  askBundle.traverseVisible = () => {}; // (its lights: the scene's are counted already)
  /** Each frame: programs asked for, for about `ms`. */
  const askPrograms = (ms: number) => {
    const t0 = performance.now();
    while (asks.length && performance.now() - t0 < ms) {
      const q = asks.shift()!, fillWas = fill.visible, heliWas = play.gear.heli.visible;
      fill.visible = q.fill;
      play.gear.heli.visible = q.heli;
      askPart = q.part;
      const p = post.compileAsync(askBundle, camera, scene).catch(() => undefined);
      fill.visible = fillWas;
      play.gear.heli.visible = heliWas;
      q.done?.(p);
    }
  };
  lms.onModel = (m) => {
    const list: THREE.Object3D[] = [];
    m.traverse((o) => {
      const q = o as THREE.InstancedMesh & THREE.SkinnedMesh;
      if (!q.material || !(q.isMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints)) return;
      const g = q.geometry as THREE.BufferGeometry | undefined;
      const form = `${o.type}|${q.isInstancedMesh ? (q.instanceColor ? 2 : 1) : 0}|${q.isSkinnedMesh ? 1 : 0}|${o.receiveShadow}|${g ? Object.keys(g.attributes).join() + Object.keys(g.morphAttributes).join() : ''}`;
      let fresh = false;
      for (const w of Array.isArray(q.material) ? q.material : [q.material]) {
        const k = `${form}|${w.version}`;
        let f = askedFor.get(w);
        if (!f) askedFor.set(w, (f = new Set()));
        if (!f.has(k)) f.add(k), (fresh = true);
      }
      if (fresh) list.push(o);
    });
    const jobs: Promise<unknown>[] = [];
    const now = { heli: play.gear.heli.visible, fill: fill.visible };
    const later: typeof asks = [];
    for (let i = 0; i < list.length; i += 3) {
      const part = list.slice(i, i + 3);
      jobs.push(new Promise((r) => asks.unshift({ part, ...now, done: (p) => void p.then(r) })));
      for (const heli of [true, false]) for (const f of [true, false]) if (heli !== now.heli || f !== now.fill) later.push({ part, heli, fill: f });
    }
    asks.push(...later);
    return Promise.all(jobs);
  };
  // A station hall built as the player comes near (render/station.ts): the same, before it is shown.
  station.compile = lms.onModel;

  // 0 = Sunday. Day of week matters: weekends follow their own population and traffic curves.
  let dayIndex = Number(params.get('day') ?? resume?.day ?? 2);
  // Region the player is in (the loaded one; world.json lists the rest and the links to them).
  // Population and traffic figures follow the area the player is in.
  // (while riding, the core has the player in the car's room off the map: the train's place counts)
  const regionAtPlayer = () => (here.areas?.length ? areaAt(...(mapAt().slice(0, 2) as [number, number])).id : here.id);
  let densityAt = -1;
  let crowdHeld: number | null = null;
  /** How crowded the street he is in gets (sim/streetkinds.ts): looked up twice a second. */
  const streetKinds = new StreetKinds((x, z) => game.offices_near(x, z, 45, 25));
  let streetT = 0;
  let busyK = streetCrowd('plain', 12, 'weekday');
  let debugOn = params.has('debug') || BENCH;
  hud.debug.classList.toggle('on', debugOn);
  // GTA-style controls (see the hint in hud.ts). Camera distance steps on foot (V).
  const FOOT_DIST = [5.2, 3.4, 8.0, 3.4];
  const CAR_K = [1, 0.78, 1.45, 0.78];
  /** V's fourth step: from the hero's own eyes. */
  const EYES = 3;
  let camStep = 0;
  /** V in a train goes through the train's own views (RIDE_VIEWS; the last from his own eyes). */
  let rideStep = -1;
  const rideView = (n: number) => {
    rideStep = ((n % RIDE_VIEWS.length) + RIDE_VIEWS.length) % RIDE_VIEWS.length;
    const yaw = ride.startView(rideStep);
    if (yaw !== null) (input.yaw = yaw), (input.pitch = rideStep === 1 ? 0.18 : rideStep === 4 ? 0.12 : 0);
    hud.toast(`시점: ${RIDE_VIEWS[rideStep]} · 마우스로 둘러보기`, 1300);
  };
  let menuOpen = false;
  const ITEMS = Object.keys(ITEM_NAMES) as ItemId[];
  const weaponList = () => {
    const a = play.arsenal;
    return a.owned.map((w) => {
      const sp = WEAPONS[w].name;
      const rounds = w === 'c4' ? ` ${a.c4}개` : WEAPONS[w].mag ? ` ${a.loaded[w] ?? 0} / ${a.reserve[w] ?? 0}` : '';
      return `<li${w === a.cur ? ' class="cur"' : ''}>${sp}${rounds}</li>`;
    });
  };
  const menuHtml = () => {
    const a = play.arsenal;
    const wl = weaponList();
    const il = ITEMS.map((it, i) => `<li><kbd>${i + 1}</kbd> ${ITEM_NAMES[it]} × ${a.items[it] ?? 0}</li>`);
    return `<h3>소지품</h3><b>무기</b> <small>Tab 누르고 있기: 무기 휠 · 숫자 1~8: 종류별</small><ul>${wl.join('')}</ul><b>물건</b> <small>이 창에서 숫자키로 사용</small><ul>${il.join('')}</ul><small>방탄복 ${Math.round(play.armor)} · ${keyName(keyOf(ACTIONS.find((a) => a.id === 'bag')!))} 닫기</small>`;
  };
  const toggleMenu = (on = !menuOpen) => {
    menuOpen = on;
    hud.setMenu(on ? menuHtml() : null);
  };
  // Settings / pause screen (Esc, F10): quality tier, key bindings, mouse, sound.
  if (resume) play.money = resume.money;
  // Driven across from the neighbouring region: still at the wheel of the same car.
  if (resumeHere?.car) {
    play.give(resumeHere.car.t, resumeHere.x, resumeHere.z, resumeHere.car.yaw);
    if (play.car) Object.assign(play.car, { color: resumeHere.car.color, v: resumeHere.car.v });
  }
  // The saved game: health, what is carried, doors found, deals and runs done.
  if (saved) {
    play.hp = Math.max(20, Math.min(100, saved.hp));
    play.armor = Math.max(0, Math.min(100, saved.armor));
    const a = play.arsenal, sa = saved.arsenal;
    const owned = (sa?.owned ?? []).filter((w) => w in WEAPONS);
    if (owned.length) {
      a.owned = owned.includes('fist') ? owned : ['fist', ...owned];
      a.cur = a.owned.includes(sa.cur) ? sa.cur : 'fist';
      a.loaded = { ...sa.loaded };
      a.reserve = { ...sa.reserve };
      a.items = { ...sa.items };
    }
    bm.restoreKnown(saved.doors ?? []);
    if (saved.bm) {
      bm.moves = { ...saved.bm.moves };
      guard.markup = [...saved.bm.markup];
    }
    // Listings are per region: what was sold elsewhere is not marked here.
    market.restore(saved.map === here.id ? saved.market : { ...saved.market, sold: [] });
    delivery.done = saved.runs?.done ?? 0;
    delivery.earned = saved.runs?.earned ?? 0;
    shopping.restore(saved.bag);
    card.restore(saved.card);
    restoreRecords(saved.jobs);
    setTimeout(() => hud.toast('지난 접속에서 이어갑니다 · 이 브라우저에 저장됨', 2600), 1500);
  }
  // Written every few seconds and when the tab is hidden or closed. Underground, in a
  // chase or on the ground, the last quiet spot on the street is kept as the position.
  const safe: { x: number; y?: number; z: number; yaw: number } = { x: resumeHere?.x ?? NaN, y: resumeHere?.y, z: resumeHere?.z ?? NaN, yaw: resumeHere?.yaw ?? 0 };
  let saveT = 0;
  /** Where he last stood in the street (t 0: not yet). */
  const upAt = { x: 0, z: 0, t: 0 };
  /** The station he was in before the page was loaded anew, until it is built or he walks off. */
  let backDown = resumeHere?.down ? { ...resumeHere.down, fx: resumeHere.x, fz: resumeHere.z } : null;
  const space = new SpaceAudio(audio); // echoes, wind and tyres (made, not recorded)
  let roofed = false, roofedT = 0, heroIn = 0;
  const saveNow = () => {
    if (BENCH || params.has('nosave')) return;
    const quiet = pv[1] > -0.3 && play.stars === 0 && play.state === 'play' && !bm.inside && !game.underground();
    if (quiet || !Number.isFinite(safe.x)) Object.assign(safe, bm.inside ? { x: bm.inside.x + bm.inside.nx * 1.2, z: bm.inside.z + bm.inside.nz * 1.2, y: undefined, yaw: input.yaw } : { x: pv[0], y: level.place === 'deck' ? pv[1] : Math.abs(free.climb.floor) > 1.2 ? free.climb.floor : undefined, z: pv[2], yaw: input.yaw });
    const a = play.arsenal;
    writeSave({
      v: 1,
      at: Date.now(),
      map: here.id,
      x: safe.x,
      y: safe.y,
      z: safe.z,
      yaw: safe.yaw,
      hours,
      day: dayIndex,
      weather: env.weather,
      climate: climate.save(),
      money: Math.round(play.money),
      hp: Math.round(play.hp),
      armor: Math.round(play.armor),
      arsenal: { owned: a.owned, cur: a.cur, loaded: a.loaded, reserve: a.reserve, items: a.items },
      // Doors found in other regions stay on the list.
      doors: [...new Set([...[...bm.known].map((s) => s.dong), ...(saved?.doors ?? []).filter((d) => !bm.sites.some((b) => b.dong === d))])],
      market: market.snapshot(),
      runs: { done: delivery.done, earned: delivery.earned },
      bag: shopping.snapshot(),
      bm: { moves: bm.moves, markup: guard.markup },
      card: card.snapshot(),
      jobs: records,
    });
  };
  addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveNow();
  });
  const opts = new SettingsPanel();
  opts.onToggle = (open) => {
    input.suspended = open;
    if (open && document.pointerLockElement) document.exitPointerLock();
    if (audio.ctx) void (open ? audio.ctx.suspend() : audio.ctx.resume());
    last = performance.now();
  };
  opts.onCapture = (fn) => (input.capture = fn);
  opts.onNewGame = () => {
    clearSave();
    const u = new URL(location.href);
    location.replace(u);
  };
  opts.onMap = () => wmap.toggle(...mapAt());
  opts.climate = { pace: () => climate.pace, setPace: (n) => climate.setPace(n), forced: () => climate.forced, force: (f) => climate.force(f as Forced | null), states: FORCED };
  opts.onApplyQuality = (q, pin = true) => {
    // (pin false: a reload for the per-technique switches, the tier stays as it was chosen)
    if (pin) {
      settings.quality = q;
      settings.qualitySet = true;
    }
    saveSettings();
    try {
      // In a train or a station the page comes back up in the street, where he last stood there
      // (the core's own place for him in a train is a room off the map); from a station he is put
      // back down once it is built.
      const below = game.underground() || ride.inside;
      const m = mapAt();
      const at = bm.inside
        ? { x: bm.inside.x + bm.inside.nx * 1.2, z: bm.inside.z + bm.inside.nz * 1.2 }
        : below
          ? { x: upAt.t ? upAt.x : m[0], z: upAt.t ? upAt.z : m[1], down: ride.inside ? null : { x: pv[0], y: pv[1], z: pv[2] } }
          : { x: pv[0], z: pv[2], y: level.place === 'deck' || level.place === 'cutting' ? pv[1] : Math.abs(free.climb.floor) > 1.2 ? free.climb.floor : 0 };
      sessionStorage.setItem(RESUME_KEY, JSON.stringify({ ...at, yaw: input.yaw, hours, day: dayIndex, money: play.money, weather: env.weather, climate: climate.save() }));
    } catch {
      /* no session storage: start from the usual spot */
    }
    const u = new URL(location.href);
    u.searchParams.delete('quality');
    location.replace(u);
  };
  // The test mode ("/", play/testmode.ts): flying, going anywhere, the clock, the crowd.
  const arrive = (x: number, z: number) => {
    renderer.shadowMap.needsUpdate = true;
    post.resetHistory();
    props.update(x, z, 0, true);
    kit?.flush(new THREE.Vector3(x, camera.position.y, z));
    world.stream.update(x, z, Infinity);
    signLayer.update(x, z, Infinity);
  };
  const testPlaces = (): TestPlace[] => [
    ...(BASELINE.views as { note: string; eye: unknown[]; to: unknown[] }[]).filter((v) => typeof v.eye[0] === 'number').map((v) => {
      const e = v.eye as number[], t = v.to as number[];
      return { name: v.note, kind: '기준 장면', x: e[0], z: e[2], yaw: Math.atan2(e[0] - t[0], e[2] - t[2]) };
    }),
    ...station.stops.flatMap((s) => {
      const L = LINES[s.line]?.ko ?? '';
      return [
        { name: s.name, kind: `${L} 승강장`, x: s.platform.x, z: s.platform.z, y: s.platform.y },
        { name: s.name, kind: `${L} 대합실`, x: s.concourse.x, z: s.concourse.z, y: s.concourse.y },
      ];
    }),
    ...entrances.map((e) => ({ name: `${stationNear(e.x, e.z).name} ${e.no}번 출구`, kind: '출구', x: e.x, z: e.z })),
    ...lms.list.map((l) => ({ name: l.name, kind: '명소', x: l.x, z: l.z })),
    ...fac.list.map((f) => ({ name: f.name, kind: '시설', x: f.door?.x ?? f.x, z: f.door?.z ?? f.z })),
  ];
  const test: TestMode = new TestMode({
    root: document.getElementById('hud')!,
    toast: (t, ms) => hud.toast(t, ms),
    camera,
    letGo: () => {
      play.leaveNow();
      cab?.drop();
      heli?.drop();
      if (ride.heroSeat >= 0) ride.stand();
      ride.eject();
      acts?.letGo();
      river?.drop();
      track?.letGo();
      people.heroSeat = null;
      game.set_driving(false);
    },
    put: (x, z, y) => {
      // (busRide lets go by itself of someone gone from its bus)
      play.ghost = false;
      game.set_driving(false);
      if (y !== undefined && y < -1 && stationReady) station.ensure(x, z);
      if (!(y !== undefined && y < -1 && game.place_under(x, z, y))) {
        const roof = y !== undefined && y > 1.2;
        if (roof) game.spawn_at(x, z, y);
        else game.spawn(x, z);
      }
      free.climb.arrive(x, z, y ?? 0);
      arrive(x, z);
    },
    look: (max) => {
      const o = camera.position, d = camera.getWorldDirection(new THREE.Vector3());
      const k = game.underground() ? 1 : game.camera_clear(o.x, o.y, o.z, o.x + d.x * max, o.y + d.y * max, o.z + d.z * max);
      const far = k * max;
      for (let t = 1; t < far; t += t < 60 ? 0.5 : 2) {
        const y = o.y + d.y * t, x = o.x + d.x * t, z = o.z + d.z * t;
        if (y <= game.floor_under(x, z, y + 1.2)) return { x, y, z };
      }
      return k < 1 ? { x: o.x + d.x * (far - 0.6), y: o.y + d.y * far, z: o.z + d.z * (far - 0.6) } : null;
    },
    where: () => {
      const p = test.flying ? test.pos : { x: pv[0], y: pv[1], z: pv[2] };
      return `${placeName(p.x, p.z)} · ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;
    },
    setYaw: (y) => setYaw(y),
    hours: () => hours,
    setHours: (h) => {
      hours = h;
      climate.tick(hours, 0);
      env.snap();
    },
    day: () => dayIndex,
    setDay: (d) => (dayIndex = d),
    weather: () => (climate.forced ? `${climate.label} (고정)` : climate.label) + ` ${Math.round(climate.air.temp)}°`,
    nextWeather: () => input.onKey?.('F7'),
    season: () => ({ spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' })[climate.season],
    nextSeason: () => input.onKey?.('F8'),
    places: testPlaces,
    heal: () => play.heal(),
    counts: () => `거리 ${people.active}명 중 ${people.visible}명 보임 · 차 ${traffic.cars.length}대`,
    freeCursor: () => document.pointerLockElement && document.exitPointerLock(),
  });
  test.onMap = () => wmap.toggle(...mapAt());
  test.onHide = (v) => document.getElementById('hud')!.classList.toggle('bare', v);
  test.onToggle = (on) => {
    wmap.onJump = on
      ? (x, z) => {
          wmap.toggle(...mapAt());
          test.go({ name: '', kind: '', x, z });
        }
      : null;
    if (!on) play.god = play.ghost = false;
  };
  /** Flying: the core's player goes along under the camera, into the stations too. */
  const flyStep = (dt: number) => {
    const b = input.bits;
    const q = test.step(dt, (b & BIT.FWD ? 1 : 0) - (b & BIT.BACK ? 1 : 0), (b & BIT.RIGHT ? 1 : 0) - (b & BIT.LEFT ? 1 : 0), (input.held('Space') ? 1 : 0) - (input.held('ControlLeft') ? 1 : 0), !!(b & BIT.RUN), input.yaw, input.pitch);
    game.set_driving(true);
    let y = q.y;
    if (y < -1.2) {
      if (game.place_under(q.x, q.z, y)) y = pv[1];
    } else if (game.underground()) game.spawn(q.x, q.z);
    game.carry_player(q.x, q.z, y, input.yaw + Math.PI, 0);
  };
  // Controls line at the bottom: follows the key bindings.
  const hintText = () => {
    const k = (id: string) => keyName(keyOf(ACTIONS.find((a) => a.id === id)!));
    return (
      `도보: ${k('fwd')}${k('left')}${k('back')}${k('right')} 이동 · ${k('sprint')} 전력질주 · ${k('jump')} 점프 · ${k('roll')} 구르기 · 좌클릭 공격/사격 · 우클릭 조준 · 휠/${k('weapon')} 무기 · ${k('reload')} 재장전 · ${k('use')} 상호작용·줍기·앉기·택시 (길게: 붙잡기) · ${k('snatch')} 들고 튀기 · ${k('enter')} 차 타기 · ${k('snatch')} C4 기폭 · 1~8 무기 종류` +
      ` &nbsp;|&nbsp; 차량: ${k('gas')}/${k('brake')} 가속·브레이크 · ${k('handbrake')} 핸드브레이크 · ${k('horn')} 경적 · ${k('radio')} 라디오 · ${k('exit')} 내리기` +
      ` &nbsp;|&nbsp; ${k('lookBack')} 뒤돌아보기 · ${k('camera')} 시점 · ${k('test')} 테스트 모드 · ${k('phone')} 휴대폰 · ${k('bag')} 소지품 · ${k('map')} 지도 · Esc 설정`
    );
  };
  const applyHint = () => hud.setHint(settings.hint ? hintText() : null);
  applyHint();
  onSettings(applyHint);
  input.onKey = (code) => {
    if (code === 'Slash') return test.toggle();
    if (test.on && code === 'KeyH' && test.key(code)) return;
    if (shop.open) {
      if (code === 'Escape' || code === 'KeyE') shop.toggle(false);
      return;
    }
    if (shopping.open) {
      shopping.key(code);
      return;
    }
    if (gates.panelOpen) {
      gates.panelKey(code);
      return;
    }
    if (code === 'F10' || (code === 'Escape' && (opts.open || (!phone.open && !wmap.open)))) return opts.toggle();
    if (!wmap.open && !phone.open && test.key(code)) return;
    if (!wmap.open && !phone.open && heli?.key(code, pv)) return;
    // In the river (swimming, a car in the water): its own keys first.
    if (!wmap.open && river?.key(code, pv)) return;
    if (!wmap.open && track?.key(code, pv)) return;
    if (!wmap.open && !phone.open && cab?.key(code, pv)) return;
    if (!wmap.open && !phone.open && acts?.key(code, pv)) return;
    const free = play.state === 'play' && !phone.open && !wmap.open;
    const onFoot = !play.driving && free;
    if (menuOpen && /^Digit[1-9]$/.test(code)) {
      const it = ITEMS[Number(code.slice(5)) - 1];
      if (it) hud.toast(play.useItem(it), 2200);
      toggleMenu(true);
      return;
    }
    // Jumping and rolling stay available with the phone in hand (the phone takes no Space or Ctrl;
    // walking was never blocked by it, so a dead jump key read as a bug).
    const afoot = !play.driving && play.state === 'play' && !wmap.open;
    if ((code === 'Space' || code === 'ControlLeft') && onFoot) shopping.use.cancel('');
    if (code === 'Space' && afoot && !cab?.active && !heli?.active && play.stunT <= 0 && !tumble?.locked) moves.jump(pv[0], pv[1], pv[2], pv[3], pv[4]);
    if (code === 'ControlLeft' && afoot) moves.roll(pv[4], pv[3]);
    // ↑ takes the phone out; Esc / Backspace / ↓ go back and put it away.
    if (code === 'ArrowUp' && !phone.open && !wmap.open) return phone.toggle();
    if ((code === 'Escape' || code === 'Backspace' || code === 'ArrowDown') && phone.open && !wmap.open) return phone.back();
    if (code === 'KeyP' || (code === 'Escape' && wmap.open)) return wmap.toggle(...mapAt());
    if (code === 'KeyM' && play.state === 'play') shopping.toggleBag();
    if (code === 'F6') hours = hours > 6 && hours < 18 ? 21.0 : 13.0;
    if (code === 'F7') {
      // The weather as it comes, then each state held in turn.
      const i = climate.forced ? FORCED.indexOf(climate.forced) + 1 : 0;
      setWeather(i < FORCED.length ? FORCED[i] : null);
      climate.tick(hours, 0);
      hud.toast(climate.forced ? `날씨 고정: ${describe(climate.air)}` : `날씨: 자동 · ${airLine()}`, 2200);
    }
    if (code === 'F8') {
      // On to the middle of the next season.
      const order: Season[] = ['spring', 'summer', 'autumn', 'winter'];
      const next = order[(order.indexOf(climate.season) + 1) % 4];
      climate.setDoy(SEASON_DOY[next]);
      climate.tick(hours, 0);
      env.snap();
      hud.toast(`계절: ${{ spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' }[next]} · ${airLine()}`, 2600);
    }
    if (code === 'F9') {
      audio.muted = !audio.muted;
      hud.toast(audio.muted ? '소리 끔' : '소리 켬', 1200);
    }
    // E: interact (pay a seller, take a downed officer's gun); in a car the horn (held, below).
    if (code === 'KeyE' && onFoot && bm.near) {
      if (bm.key() === 'shop') {
        const no = guard.refusal();
        if (no) hud.toast(no, 1800);
        else shop.toggle(true);
      }
    } else if (code === 'KeyE' && onFoot && busRide.aboard) {
      // In a bus E is for the seats only, as on the train: on and off by walking through a door.
      const hint = busRide.toggleSeat(game, pv);
      if (busRide.seat < 0) people.heroSeat = null;
      if (hint) hud.toast(hint, 1800);
    } else if (code === 'KeyE' && onFoot && ride.inside) {
      // On a train E is for the seats only: on and off is by walking through an open door.
      if (ride.heroSeat >= 0) {
        const q = ride.stand();
        people.heroSeat = null;
        game.place_player(q.x, q.z, q.yaw, 0);
      } else {
        const s = ride.seatNear(pv[0], pv[2]);
        if (s >= 0) ride.sit(s);
        else hud.toast('빈자리 앞에서 E: 앉기 · 문이 열려 있을 때 걸어 나가면 내립니다', 1800);
      }
    } else if (code === 'KeyE' && onFoot) {
      // A card machine beside the gates: the top-up panel.
      if (game.underground() && gates.key()) void 0;
      else if (play.lootable()) play.loot();
      else if (market.key('KeyE')) audio.event('cash');
      // A street store's counter (play/stores.ts), else a station shop's (or a vending machine).
      else if (!storeCounter() && !shopping.counter()) acts?.interact(pv);
    }
    // G (as in GTA): run off with the goods at a deal, else set off the charges.
    if (code === 'KeyG' && onFoot && market.key('KeyG')) audio.event('snatch');
    else if (code === 'KeyG' && free && !(play.driving && fenceSite)) play.detonate();
    // Number keys: weapon classes (1 unarmed, 2 melee, 3 shotgun, 5 explosives, 6 handguns, 7 SMG, 8 rifle).
    if (free && !menuOpen && /^Digit[1-8]$/.test(code)) {
      const w = pickClass(play.arsenal, Number(code.slice(5)));
      if (w) {
        play.arsenal.cur = w;
        play.arsenal.reloadT = 0;
      } else hud.toast('그 종류의 무기는 없습니다', 900);
    }
    // G in a vehicle stopped at a black market's door: the fence takes it off your hands.
    if (code === 'KeyG' && play.driving && fenceSite) {
      const q = play.fenceQuote();
      if (!q) hud.toast('철문 안에서: "그런 건 안 받아. 딴 데 가 봐."', 2200);
      else if (play.stars > 0) hud.toast('철문 안에서: "짭새 달고 왔어? 꺼져."', 2200);
      else if (fenceCd > 0) hud.toast(`철문 안에서: "방금 한 대 받았잖아. ${Math.ceil(fenceCd / 60)}분 뒤에 와."`, 2400);
      else {
        const got = play.fence();
        if (got) {
          fenceCd = 180;
          hud.toast(`장물 처분 · +₩${got.toLocaleString('ko-KR')} · "번호판은 우리가 알아서 해."`, 3200);
        } else hud.toast('차를 완전히 세우세요', 1400);
      }
    }
    if ((code === 'KeyQ' || code === 'Period') && play.driving && audio.radio) hud.toast(`📻 ${audio.radio.cycle()}`, 1800);
    if (code === 'KeyV' && ride.inside) rideView(rideStep + 1);
    else if (code === 'KeyV') {
      camStep = (camStep + 1) % FOOT_DIST.length;
      hud.toast(['시점: 보통', '시점: 가까이', '시점: 멀리', '시점: 1인칭'][camStep], 900);
    }
    if (code === 'KeyF' && !wmap.open && busRide.aboard && !play.driving) {
      // In a bus: F by the cab takes it from the driver (he is pulled out); elsewhere a hint.
      const b = busRide.bus;
      if (b && busRide.seat < 0 && busRide.state(pv).local[1] > 2.9) {
        busRide.hijacked();
        play.jackFrom(b as never, pv[0], pv[2]);
      } else hud.toast('운전석 옆(앞문 쪽)에서 F: 버스 빼앗기', 1600);
    } else if (code === 'KeyF' && !wmap.open) play.use(pv[0], pv[2], cv, pv[1]);
    if (code === 'KeyR' && onFoot) play.reload();
    if (code === 'Tab' && onFoot && !wheel.open) {
      wheel.show(play.arsenal);
      wheelT = 0;
      wheelYaw = input.yaw;
      wheelPitch = input.pitch;
    }
    if (code === 'F3') {
      fstats.reset();
      debugOn = !debugOn;
      hud.debug.classList.toggle('on', debugOn);
    }
  };
  // Left click: punch / shoot along the crosshair (the camera's centre ray). Hip fire turns the
  // hero to the crosshair first, as aiming does.
  const aimDir = new THREE.Vector3();
  const fire = () => {
    if (test.flying) return;
    if (play.state !== 'play' || phone.open || wmap.open || shop.open) return;
    if (cab?.active || heli?.active || river?.blocksWeapon(play.arsenal.cur)) return;
    if (acts?.fire(input.yaw + Math.PI, camera.getWorldDirection(aimDir).clone(), pv)) return;
    const spec = play.arsenal.spec;
    camera.getWorldDirection(aimDir);
    if (play.driving) {
      // From the driver's seat a handgun or submachine gun fires the way the camera looks.
      if (DRIVE_BY.has(play.arsenal.cur)) play.attack({ o: camera.position.clone(), d: aimDir.clone(), hip: true }, input.yaw + Math.PI);
      return;
    }
    // Right mouse held: the round goes to the crosshair. From the hip it goes to whoever stands
    // nearest the way the camera looks (the hero turns to them), else level along that heading.
    const hip = spec.ranged && !input.mouseR;
    let face = input.mouseR || spec.ranged ? input.yaw + Math.PI : pv[3];
    if (hip) {
      const t = play.hipTarget(face, spec.range);
      if (t) face = Math.atan2(t.x - pv[0], t.z - pv[2]);
    }
    if (face !== pv[3]) game.place_player(pv[0], pv[2], face, pv[4]);
    play.attack({ o: camera.position.clone(), d: aimDir.clone(), hip }, face);
  };
  input.onMouse = (b) => {
    if (b === 0) fire();
  };
  // Weapon wheel: open while Tab is held (the view is frozen and the mouse points at a slot).
  const wheel = new WeaponWheel(document.getElementById('hud')!);
  let wheelT = 0, wheelYaw = 0, wheelPitch = 0;
  input.onWheel = (dir) => {
    if (test.wheel(dir)) return;
    if (play.state === 'play') play.arsenal.cycle(dir);
  };
  let aimK = 0;

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    // The window may have moved to a screen with another pixel ratio.
    const dprNow = window.devicePixelRatio || 1;
    renderer.setPixelRatio((dprNow > 1 ? Math.min(dprNow, Q.pixelRatio) : Q.supersample) * SCALE);
    renderer.setSize(window.innerWidth, window.innerHeight);
    const ds = renderer.getDrawingBufferSize(new THREE.Vector2());
    post.setSize(ds.x, ds.y);
  });

  const playerView = () => new Float32Array(memory.buffer, game.player_ptr(), 6);
  const crowdView = () => new Float32Array(memory.buffer, game.crowd_ptr(), game.crowd_count() * 4);
  const pedYView = () => new Float32Array(memory.buffer, game.ped_y_ptr(), game.crowd_count());
  let pv = playerView();
  level.bind(game, () => pv);
  let cv = crowdView();
  let yv = pedYView();

  const camTarget = new THREE.Vector3();
  /** The first-person view: his eyes against his feet, the car's last heading. */
  const eyeAt = new THREE.Vector3(), eyeOff = new THREE.Vector3(), eyeW = new THREE.Vector3(), eyeM = new THREE.Matrix4();
  let eyeRest: THREE.Vector3 | null = null, eyeSeat = false, eyeWas = false, eyeCar = 0;
  const hudBare = () => document.getElementById('hud')!.classList.contains('bare');
  let camDist = 5.2;
  const frameTimes: number[] = [];
  const fstats = new FrameStats();
  // Even frame spacing under the cap: every n-th display refresh (platform/pacing.ts).
  const pacer = new FramePacer(FPS_CAP);
  const moverBuf = new Float32Array(5 * 48);
  const moverQ = new THREE.Quaternion(), moverE = new THREE.Euler(), moverP = new THREE.Vector3(), moverS = new THREE.Vector3(1, 1, 1);
  // ?prof: per-section CPU time (ms, running mean) in __kta.prof.
  const PROF = params.has('prof');
  const prof: Record<string, number> = {};
  let profT = 0;
  /** ?prof: frames in which a CPU section (not the draw) ran long: [section, ms, game hour]. */
  const spikes: [string, number, number][] = [];
  /** ?prof: the last frame's CPU time per section (ms), for frame-by-frame drive tests. */
  const profLast: Record<string, number> = {};
  const mark = (name: string) => {
    if (!PROF) return;
    const t = performance.now();
    if (name !== 'start') {
      const ms = t - profT;
      profLast[name] = ms;
      prof[name] = (prof[name] ?? 0) * 0.97 + ms * 0.03;
      prof[name + '.max'] = Math.max(prof[name + '.max'] ?? 0, ms);
      if (ms > 5 && name !== 'render' && spikes.length < 400) spikes.push([name, +ms.toFixed(1), +hours.toFixed(3)]);
    }
    profT = t;
  };
  // ?prof: a part of a section, timed from the previous mark or part (the section still sums them).
  let subT = 0;
  const sub = (name: string) => {
    if (!PROF) return;
    const t = performance.now();
    const ms = t - Math.max(subT, profT);
    subT = t;
    profLast[name] = ms;
    prof[name] = (prof[name] ?? 0) * 0.97 + ms * 0.03;
    prof[name + '.max'] = Math.max(prof[name + '.max'] ?? 0, ms);
  };
  /** Debug: carry the player along at this velocity (m/s), through anything (streaming tests). */
  let glide: [number, number] | null = null;
  let shadowTick = 0;
  let glCount: import('./render/budget').GlCounter | null = null;
  /** The opaque draw order in use (null: three.js's, material first); __kta.opaqueSort('banded'|'three'). */
  let opaqueSortFn: ((a: THREE.RenderItem, b: THREE.RenderItem) => number) | null = null;
  let lastShadowYaw = 0;
  // Dynamic resolution: hold 60 fps by trading internal resolution (0.6..1.0).
  // Frame times are capped by vsync, so headroom is probed by stepping up after
  // a stretch of on-time frames and stepping back when frames run long.
  // (fixed on a software renderer: every frame is slow there, and the screenshots and comparisons
  // made with one want the tier's full resolution; ?dynres forces it on for tests)
  const softGl = (() => {
    const gl = renderer.getContext();
    const e = gl.getExtension('WEBGL_debug_renderer_info');
    return /swiftshader|llvmpipe|softpipe|software/i.test(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''));
  })();
  // 최상 on a slower graphics chip (a laptop's integrated one): every feature stays on and the
  // cost comes down in steps, each the cheapest loss of picture for what it saves: the scene drawn
  // smaller (the temporal resolve upsamples it back, TAAU), then the sun's shadow map at half size
  // (a quarter of its memory traffic, the largest pass on this tier), then redrawn every other
  // frame. Before any of these the surface relief's parallax steps go (render/relief.ts): halved,
  // then off (the analytic relief shading stays), since a smaller picture also hides the parallax.
  // [render scale, shadow map size, redraw every n frames, relief step factor]
  const LADDER: [number, number, number, number][] | null = Q.id === 'ultra' && Q.shadow
    ? (
        [[1, Q.shadow, 1, 1], [1, Q.shadow, 1, 0.5], [1, Q.shadow, 1, 0], [0.85, Q.shadow, 1, 0], [0.75, Q.shadow / 2, 1, 0], [0.67, Q.shadow / 2, 2, 0], [0.5, Q.shadow / 2, 2, 0]] as [number, number, number, number][]
      )
        // from the chosen render scale, never below the floor ('내부 렌더 해상도', '동적 해상도 하한': the
        // ladder used to start at full size and go to half whatever they said)
        .map(([sc, sz, ev, rl]): [number, number, number, number] => [Math.min(Q.scale, Math.max(sc * Q.scale, Q.minScale)), sz, ev, rl])
        .filter((r, i, a) => i === 0 || r.some((v, k) => v !== a[i - 1][k]))
    : Q.id === 'high' && Q.shadow && Q.minScale < Q.scale
      ? // 높음 on a laptop's own graphics: the same kind of steps, further down (the picture first, then the shadows)
        ([[1, 1, 1, 1], [0.9, 1, 1, 0.5], [0.8, 1, 1, 0], [0.72, 1, 1, 0], [0.65, 0.5, 1, 0], [0.6, 0.5, 1.5, 0], [0.54, 0.5, 2, 0]] as [number, number, number, number][])
          .map(([sc, sz, ev, rl]): [number, number, number, number] => [Math.max(sc * Q.scale, Math.min(Q.minScale, 0.54)), Q.shadow * sz, Math.round(Q.shadowEvery * ev), rl])
      : null;
  let rung = 0;
  let shadowEvery = Q.shadowEvery;
  let shadowSize = Q.shadow;
  const setRung = (i: number) => {
    if (!LADDER) return;
    rung = Math.max(0, Math.min(LADDER.length - 1, i));
    const [sc, size, every, relief] = LADDER[rung];
    post.setScale(sc);
    RELIEF.uRelief.value = relief;
    shadowEvery = every;
    if (size !== shadowSize) {
      shadowSize = size;
      env.sun.shadow.mapSize.set(size, size);
      env.sun.shadow.map?.dispose();
      (env.sun.shadow as { map: THREE.WebGLRenderTarget | null }).map = null;
      renderer.shadowMap.needsUpdate = true;
    }
  };
  const dr = { slow: 0, ok: 0, lastChange: 0, fixed: params.has('scale') || (Q.minScale >= Q.scale && !LADDER) || (softGl && !params.has('dynres')) };
  // A smaller picture only helps when the graphics chip is what is late. Where the browser can time
  // it (GPU timer queries), a late frame the GPU spent less than three quarters of is the CPU's:
  // the picture then stays as it is (and the pacer may even the frames out instead), and a step
  // taken before is given back as soon as the GPU has room for it, on time or not.
  const gpuLoad = { frame: 0, fresh: false, n: 0 };
  const dynRes = (ms: number, now: number) => {
    gpuLoad.frame = gpuLoad.frame ? gpuLoad.frame * 0.95 + Math.min(ms, 400) * 0.05 : ms;
    if (gpuLoad.fresh && now - dr.lastChange >= 1000) {
      // (the times of the step before say nothing about this one)
      post.gpu.reset();
      gpuLoad.fresh = false;
      gpuLoad.n = 0;
    }
    const g = post.gpu.available && !gpuLoad.fresh && ++gpuLoad.n > 12 ? post.gpu.total : 0;
    const cpuBound = g > 0 && g < gpuLoad.frame * 0.75;
    // (the frame pacer may step to fewer frames a second while the resolution is at its floor)
    pacer.hold = !dr.fixed && !cpuBound && (LADDER ? rung < LADDER.length - 1 : post.scale > Q.minScale + 0.01);
    if (dr.fixed || now - dr.lastChange < 1500) return;
    // On time: within half a refresh of the paced interval (60 Hz: 16.7 ms; 144 Hz at 72 fps: 13.9).
    const tgt = pacer.targetMs, slack = pacer.refreshMs * 0.5;
    // What the next step up would take: by the pixels it adds, or a third more for the other steps.
    const up = LADDER ? (LADDER[Math.max(0, rung - 1)][0] / post.scale) ** 2 : ((post.scale + 0.05) / post.scale) ** 2;
    if (ms > Math.max(18.5, tgt + slack)) {
      if (!cpuBound) dr.slow++;
      else if (g * Math.max(up, 1.33) < Math.max(tgt, 16.7) * 0.8) dr.ok++;
    } else if (ms < Math.max(17.6, tgt + slack * 0.5)) dr.ok++;
    if (dr.slow > (g > 0 ? 10 : 20)) {
      // (where the GPU's time is known: straight to the step that is small enough, not one every second and a half)
      if (LADDER) {
        let i = rung + 1;
        if (g > 0) while (i < LADDER.length - 1 && g * (LADDER[i][0] / post.scale) ** 2 > Math.max(tgt, 16.7) * 0.9) i++;
        setRung(i);
      }
      else post.setScale(Math.max(Q.minScale, post.scale - 0.08));
      dr.slow = dr.ok = 0;
      dr.lastChange = now;
      gpuLoad.fresh = true;
    } else if (dr.ok > 360 && (LADDER ? rung > 0 : post.scale < Q.scale)) {
      if (LADDER) setRung(rung - 1);
      else post.setScale(Math.min(Q.scale, post.scale + 0.05));
      dr.slow = dr.ok = 0;
      dr.lastChange = now;
      gpuLoad.fresh = true;
    }
    if (dr.ok > 400) dr.ok = 0;
    if (dr.slow && dr.ok > 60) dr.slow = Math.max(0, dr.slow - 1);
  };
  // Too slow for the tier: frames over 45 ms on average (about 22 fps) for two 10 s stretches in a
  // row with the dynamic resolution already at its floor. An automatic tier starts one lower from
  // the next visit on (and the player is told); a tier the player chose only gets the advice, once.
  let loadEnd = Infinity;
  const slow = { acc: 0, n: 0, bad: 0, done: BENCH || qualityForced || Q.id === 'low' };
  const watchSlow = (ms: number, now: number) => {
    if (slow.done || now - loadEnd < 25000 || document.visibilityState !== 'visible') return;
    if (ms > 250) return; // a tab switch or a one-off stall, not the frame rate
    slow.acc += ms;
    slow.n++;
    if (slow.acc < 10000) return;
    const mean = slow.acc / slow.n;
    slow.acc = slow.n = 0;
    const floor = dr.fixed || (LADDER ? rung === LADDER.length - 1 : post.scale <= Q.minScale + 0.01);
    slow.bad = mean > 45 && floor ? slow.bad + 1 : 0;
    if (slow.bad < 2) return;
    slow.done = true;
    const lower = lowerTier(Q.id);
    if (autoQuality) {
      settings.autoCap = lower;
      saveSettings();
      hud.toast(`화면이 계속 느려 다음 접속부터 「${QUALITY[lower].label}」 품질로 시작합니다 · 지금 바꾸려면 Esc → 그래픽`, 7000);
    } else hud.toast(`화면이 계속 느립니다 (평균 ${Math.round(1000 / mean)} fps) · Esc → 그래픽에서 「${QUALITY[lower].label}」로 낮추면 부드러워집니다`, 7000);
  };
  let benchStart = 0;
  let last = performance.now();
  let lastHud = 0;
  let fpsAcc = 0;
  let fpsN = 0;
  let fps = 0;
  // The shader programs of what is in view, compiled before the first frame needs them: where the
  // browser compiles them on its own threads (KHR_parallel_shader_compile) the page keeps
  // answering meanwhile; without that it costs what the first frame would have.
  if (loadEl) loadEl.textContent = `${regionName} 준비 중… 셰이더`;
  bootTimes.push(['셰이더', Math.round(performance.now() - stepT)]);
  stepT = performance.now();
  // (not waited for where a thing can be left out or stood in for until its program is done, render/drawskip.ts:
  // a Windows driver may be at them for a minute on a first visit)
  const asked = post.compileAsync(scene, camera).catch(() => undefined);
  if (!drawSkip.gated) await asked;
  const loadPrograms = renderer.info.programs?.length ?? 0;
  bootTimes.push(['끝', Math.round(performance.now() - stepT)]);
  const loadMs = performance.now() - t0;
  // (the cover stays over the first frames, until the programs and textures of what is in view are in)
  drawSkip.scene = scene;
  drawSkip.budget = 40;
  let shown = 0;
  const uncover = () => {
    drawSkip.budget = 5;
    splitFreely(false);
    document.getElementById('loading')?.classList.add('hidden');
    loadEnd = performance.now();
  };
  loadEnd = performance.now();
  loaded();
  // The kit's texture, then the stations, a slice at a time between frames from now on: about half
  // as long as the last frame took (6-250 ms), so a slow machine still gets them built soon.
  // (up to 250 ms: where a frame already takes a second, as on a software renderer, 50 ms slices
  // left the stations unbuilt for minutes)
  let lastFrameMs = 16;
  // (?stslice=8: slices as on a 60 Hz machine, to see how long the build's longest step is)
  const sliceCap = Number(params.get('stslice')) || 250;
  const stationPump = () => {
    const ms = Math.min(sliceCap, Math.max(Math.min(6, sliceCap), lastFrameMs * 0.5));
    if (kit && !kit.bake(ms)) setTimeout(stationPump, 0);
    else if (!stationTick(ms) && !stationOpening) setTimeout(stationPump, 0);
  };
  setTimeout(stationPump, 0);
  // The tier was picked from the graphics card: say so once per tier, with where to change it.
  if (autoQuality && Q.id !== 'high') {
    const why = autoQuality.why;
    let told = '';
    try {
      told = localStorage.getItem('kta.autoTold') ?? '';
      localStorage.setItem('kta.autoTold', Q.id);
    } catch {
      /* private window */
    }
    if (told !== Q.id) setTimeout(() => hud.toast(`${why}에 맞춰 「${Q.label}」 품질로 시작합니다 · Esc → 그래픽에서 바꿀 수 있습니다`, 6000), 4500);
  }

  const api = {
    scene,
    /** The test mode (play/testmode.ts), and the camera step of V (3: first person). */
    test,
    rideView,
    view: (n?: number) => (n === undefined ? camStep : (camStep = n)),
    /** Work left out for the same picture, each with its switch (render/savings.ts). */
    saving: SAVING,
    occlusion,
    /** The quality fields this page runs with (preset plus the player's custom fields). */
    Q,
    /** Debug: the facilities (name, kind, door) and where a wake-up at (x, z) would put the player. */
    facs: () => fac.list.map((f) => ({ k: f.k, name: f.name, x: f.x, z: f.z, door: f.door })),
    safeSpot: (x: number, z: number) => fac.safeSpot(x, z),
    /**
     * Debug: somebody starts it right next to the player ('elder', 'drunk'; 'seat' while riding a
     * train). provokeState() shows the incident, viralNow() delivers a pending clip at once.
     */
    provoke: (kind: ProvokeKind = 'elder') => provoke.force(kind, cv, yv),
    provokeState: () => provoke.state(),
    // Station shops: clerks near the player, the bag, using a good, the counter's panel.
    clerks: (r = 40) => shopping.clerks.state(pv[0], pv[2], r),
    bag: () => shopping.snapshot(),
    give: (id: string, n = 1) => shopping.bag.add(id, n),
    useGood: (id: string) => shopping.use.start(id),
    useState: () => shopping.use.state(),
    counter: () => shopping.counter(),
    bagPanel: (on?: boolean) => shopping.toggleBag(on),
    heroYaw: () => pv[3],
    arm: (w: WeaponId = 'pistol') => {
      const a = play.arsenal;
      if (!a.owned.includes(w)) a.owned.push(w);
      a.cur = w;
      a.loaded[w] = WEAPONS[w].mag;
      a.reserve[w] = 60;
    },
    shopPoints: (r = 60) => station.shops.points.filter((q) => Math.hypot(q.x - pv[0], q.z - pv[2]) < r).map((q) => ({ x: q.x, z: q.z, shop: q.shop, trade: q.trade, name: station.shops.list[q.shop]?.name })),
    viralNow: () => provoke.viralNow(),
    setTime: (h: number) => (hours = h),
    /** The light and the sky (render/environment.ts). */
    env,
    skyOpen: () => skyOpen?.info(camera.position.x, camera.position.z),
    /** Hold one weather ('clear', 'cloudy', 'drizzle', 'rain', 'storm', 'sleet', 'snow', 'blizzard', 'fog', 'dust'); no argument or 'auto' gives the real one back. */
    setWeather: (w?: Forced | 'auto' | null) => setWeather(!w || w === 'auto' ? null : w),
    /** The calendar and weather: `climate.state()`, `.date(m, d)`, `.season('summer')`, `.pace(n)`, `.forecast(hours, step)`, `.strike()`; `.raw` is the object itself. */
    /** Trees and grass on the season (render/seasonveg.ts). */
    veg: vegState,
    climate: {
      raw: climate,
      state: () => ({ date: climate.date, season: climate.season, doy: climate.doy, day: climate.day, pace: climate.pace, forced: climate.forced, label: climate.label, feels: feelsLike(climate.air), dust: dustGrade(climate.air.pm10), air: { ...climate.air }, ground: { ...climate.ground }, look: { ...env.now } }),
      date: (month: number, day: number) => (climate.setDate(month, day), climate.tick(hours, 0), env.snap(), climate.date),
      season: (s: Season) => (climate.setDoy(SEASON_DOY[s]), climate.tick(hours, 0), env.snap(), climate.date),
      /** The picture takes the air at once (no easing): for screenshots. */
      snap: () => env.snap(),
      pace: (n: number) => (climate.pace = Math.min(60, Math.max(0.1, n))),
      /** What is coming: one line every `step` game hours for the next `h`. */
      forecast: (h = 24, step = 3) => {
        const out: string[] = [];
        for (let k = 0; k <= h; k += step) {
          const a = climate.ahead(k), d = dateOf(a.doy);
          out.push(`${d.month}/${d.day} ${String(Math.floor(a.hour)).padStart(2, '0')}시 ${describe(a)} ${a.temp.toFixed(0)}° 강수 ${a.rate.toFixed(1)}mm/h 바람 ${a.wind.toFixed(1)}m/s`);
        }
        return out;
      },
      /** A lightning stroke now (for looking at the flash). */
      strike: () => climate.strikeNow(),
    },
    /** What the weather does to the street (sim/weatherlife.ts): `state()`; `brake(kmh, grip?, type?)` stopping distance on this road (or a given grip). */
    handling: { spec: SPEC, knock: KNOCK, report: (types?: number[]) => handlingReport(CAR_HALF, types), brake: (kmh: number, grip?: number, t?: number) => play.brakeTest(kmh, grip, t) },
    /** The street's recordings: what plays how loud, horns, vehicles heard (audio/street.ts). */
    streetSound: () => streetSound?.stats() ?? null,
    seasonLife: { raw: weatherLife, state: () => weatherLife.state(), brake: (kmh: number, grip?: number, t?: number) => play.brakeTest(kmh, grip, t) },
    teleport: (x: number, z: number) => {
      pumpStart(Infinity);
      game.spawn(x, z);
      renderer.shadowMap.needsUpdate = true;
      post.resetHistory();
      props.update(x, z, 0, true);
      kit?.flush(new THREE.Vector3(x, camera.position.y, z));
      world.stream.update(x, z, Infinity);
      signLayer.update(x, z, Infinity);
    },
    setView: (yaw: number, pitch: number, dist: number) => Object.assign(input, { yaw, pitch, dist }),
    /** Debug: put the player in the station ('platform' or 'concourse'). */
    station: (where: 'platform' | 'concourse' = 'platform', dz = 0, dx = 0, name?: string, line?: number) => {
      stationTick(Infinity);
      const stop = name ? station.stops.find((q) => q.name.replace(/역$/, '') === name.replace(/역$/, '') && (line === undefined || q.line === line)) : undefined;
      if (name && !stop) return false;
      const p = stop ? stop[where] : where === 'platform' ? station.platform : station.concourse;
      if (!p) return false;
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      station.ensure(p.x, p.z);
      const ok = game.place_under(p.x + c * dx + s * dz, p.z - s * dx + c * dz, (p as { y?: number }).y ?? (where === 'platform' ? -11.8 : -5.6));
      renderer.shadowMap.needsUpdate = true;
      post.resetHistory();
      return ok;
    },
    /** Debug: the station alone seen from above (data URL). */
    /** Debug: render the whole scene from an arbitrary eye (no post pass). */
    /** Debug: crush the cars of carShow (front, rear, +x side, -x side in metres; dents centred). */
    dmgShow: (f: number, r: number, l: number, rt: number, fx = 0.3, lz = 0.4) => {
      for (const c of showCars) c.dmg = Float32Array.of(f, r, l, rt, fx, -fx, lz, -lz);
    },
    terrain: terrainDebug,
    shot: (ex: number, ey: number, ez: number, tx: number, ty: number, tz: number, fov = 60) => {
      pumpStart(Infinity);
      const cam = new THREE.PerspectiveCamera(fov, renderer.domElement.width / renderer.domElement.height, 0.5, 9000);
      cam.position.set(ex, ey, ez);
      // (aimed at the target as drawn: the eye and the target are each lifted by the land)
      cam.lookAt(tx, ty + terrainW(tx, ty, tz) - terrainW(ex, ey, ez), tz);
      warpCamera(cam);
      setFocus(ex, ey, ez);
      // Debug view from anywhere: bring in the buildings around what it looks at.
      world.stream.update(tx, tz, Infinity);
      signLayer.update(tx, tz, Infinity);
      kit?.flush(cam.position);
      // An eye below the street sees the halls the street view leaves out.
      station.showAll = ey < 0 || ty < 0;
      station.update(0, false, tx, tz);
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(scene, cam);
      station.showAll = false;
      return renderer.domElement.toDataURL();
    },
    /** Debug: the crowd posed for another eye (they are culled to the game's own camera), before `frame` from there. */
    crowdFor: (ex: number, ey: number, ez: number, tx: number, ty: number, tz: number, fov = 55) => {
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.position.set(ex, ey, ez);
      camera.lookAt(tx, ty, tz);
      camera.updateMatrixWorld();
      people.update(0, pv[0], pv[1], pv[2], pv[3], pv[4], cv, yv, camera);
    },
    /** Debug: the far city and mountains: finish(x, z) builds all of it round there now. */
    far: farView, skyMap,
    /** Debug: the places built after photographs (render/photoplaces.ts; tools/softgl/places.js builds them all). */
    photoPlaces: () => places,
    /** Debug: one full frame (scene, sun shadows centred on the target, post chain at full scale)
     * from an arbitrary eye, drawn synchronously so nothing else moves between two calls. Returns
     * the canvas pixels (RGBA, bottom-up) when `read` is set. Used to measure frame-to-frame shimmer. */
    frame: (ex: number, ey: number, ez: number, tx: number, ty: number, tz: number, fov = 55, read = true, scale = Q.scale) => {
      post.setScale(scale);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.position.set(ex, ey, ez);
      camera.lookAt(tx, ty + terrainW(tx, ty, tz) - terrainW(ex, ey, ez), tz);
      camera.updateMatrixWorld();
      // (the crowd and the cars are culled to the camera they were posed for)
      people.update(0, pv[0], pv[1], pv[2], pv[3], pv[4], cv, yv, camera);
      carsShown();
      setFocus(ex, ey, ez);
      env.follow(tx, tz);
      world.stream.update(ex, ez, Infinity);
      props.update(ex, ez, 0, true);
      skyOpen?.update(ex, ez, 0, true);
      kit?.flush(camera.position);
      streetSet?.flush(camera.position);
      // (a road's cutting or ramp lies open to the sky, as a stream's channel does)
      const open = (x: number, y: number, z: number) => streamAt(x, z) || Number.isFinite(game.level_y(x, z, y - 1.4, 1.6));
      station.showAll = (ey < 0 && !open(ex, ey, ez)) || (ty < 0 && !open(tx, ty, tz));
      station.update(0, false, tx, tz);
      renderer.shadowMap.needsUpdate = true;
      renderer.info.reset();
      placeCull.begin(camera, ey < -0.5 && !open(ex, ey, ez), false, !!station.showAll);
      post.render(scene, camera, env.grade);
      placeCull.end();
      station.showAll = false;
      if (!read) return null;
      const gl = renderer.getContext();
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return { w, h, px };
    },
    stationTop: (size = 140, dx = 0, dz = 0) => {
      stationTick(Infinity);
      const P = station.platform;
      if (!P) return '';
      station.ensure(P.x, P.z);
      const cam = new THREE.OrthographicCamera(-size / 2, size / 2, size / 4, -size / 4, 0.1, 100);
      const c = Math.cos(P.yaw), s = Math.sin(P.yaw);
      cam.position.set(P.x + c * dx + s * dz, -2.6, P.z - s * dx + c * dz);
      cam.up.set(s, 0, c);
      cam.lookAt(cam.position.x, -20, cam.position.z);
      const solo = new THREE.Scene();
      solo.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2));
      const parent = station.group.parent;
      solo.add(station.group);
      renderer.setRenderTarget(null);
      renderer.render(solo, cam);
      const url = renderer.domElement.toDataURL();
      parent?.add(station.group);
      return url;
    },
    commuters,
    delivery,
    cab: () => cab,
    /** Debug: the subway ride. */
    ride: {
      /** Where the forward key walks the player in a set direction for t seconds, or null. */
      walking: () => debugWalk,
      boxes: () => (stationTick(Infinity), station.boxes).map((b, i) => ({ i, name: b.name, line: b.line, side: b.side, ncar: b.ncar, run: b.run, x: b.cx, z: b.cz })),
      /**
       * Doors open at box `name` (line) on track i (just opened), the player on the platform
       * `back` m out from a door of the fifth car, the camera turned so that the forward key walks
       * in at it. Returns where the train goes ('신촌 방면').
       */
      stand: (name: string, line?: number, i = 0, back = 1.5) => {
        const r = standAt(name, line, i, back);
        if (!r) return 'no box';
        setYaw(Math.atan2(-r.fx, -r.fz));
        return r.label;
      },
      /** As stand, 1 m out, then walking in as the forward key would (the same way in as on foot). */
      board: (name: string, line?: number, i = 0, first = false) => {
        const r = standAt(name, line, i, 1, first);
        if (!r) return 'no box';
        debugWalk = { fx: r.fx, fz: r.fz, t: 1.8 };
        return r.label;
      },
      /** Debug: walk as the forward key would towards world (x, z) for t seconds. */
      walk: (x: number, z: number, t = 2) => {
        const w = ride.inside ? ride.world(pv[0], pv[2]) : [pv[0], pv[2]];
        const dx = x - w[0], dz = z - w[1], l = Math.hypot(dx, dz) || 1;
        debugWalk = { fx: dx / l, fz: dz / l, t };
      },
      /** Turn the camera so that the forward key walks towards world (x, z) (or room (x, z) while riding). */
      face: (x: number, z: number) => {
        setYaw(Math.atan2(-(x - pv[0]), -(z - pv[2])));
        return input.yaw;
      },
      /** Turn the camera so that the forward key walks towards the nearest door of the car shown (in, or out). */
      faceDoor: () => {
        const t = ride.doorAim(pv[0], pv[2]);
        if (!t) return null;
        setYaw(Math.atan2(-(t[0] - pv[0]), -(t[1] - pv[2])));
        return t;
      },
      /** The car shown with its inside (box, track, car, its doors in the world). */
      shown: () => ride.shown(),
      /** Skip ahead: to the departure, to the end of the run, or to the doors opening. */
      jump: (to: 'leave' | 'arrive' | 'open' | 'close') => {
        const r = ride as unknown as { phase: string; runT: number; runLen: number; box: number; track: number };
        if (to === 'leave' && r.phase === 'station') station.trainPhase(r.box, r.track, LEAVE1 - 0.2);
        if (to === 'arrive' && r.phase === 'run') ride.seek(1);
        if (to === 'open' && r.phase === 'station') station.trainPhase(r.box, r.track, ARRIVE + 1.5);
        // (doors open all the while from here to there: nothing seen jumps)
        if (to === 'close' && r.phase === 'station' && station.train(r.box, r.track).door > 0.99) station.trainPhase(r.box, r.track, CLOSE0 - 3);
        return r.phase;
      },
      /** Sit down in a free seat: a priority (노약자석) one by default. Returns the seat or -1. */
      sit: (priority = true) => {
        if (!ride.inside || ride.heroSeat >= 0) return -1;
        const s = SEATS.findIndex((q, k) => q.priority === priority && ride.seatNear(RIDE_X + q.side * 0.72, RIDE_Z + q.z) === k);
        if (s < 0) return -1;
        game.place_player(RIDE_X + SEATS[s].side * 0.62, RIDE_Z + SEATS[s].z, SEATS[s].side > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
        ride.sit(s);
        return s;
      },
      state: () => ({ cam: camera.position.toArray(), camQ: camera.quaternion.toArray(), inK: ride.inK, inside: ride.inside, phase: ride.phase, box: ride.box, name: station.boxes[ride.box]?.name, track: ride.track, line: ride.line, speed: ride.speed, off: ride.car.platOff, side: ride.car.platSide, pos: ride.pos(), run: ride.runInfo() }),
      /** Mid-run: on to fraction f of the run (1: its end, braking into the platform). */
      seek: (f: number) => ride.seek(f),
      /** Mid-run: a train the other way, `ahead` m in front. */
      pass: (ahead?: number) => ride.passNow(ahead),
      /** The player's place on the map while riding. */
      where: () => (ride.inside ? ride.world(pv[0], pv[2]) : [pv[0], pv[2]]),
      /** Per-frame trace of the hero and camera in the car's frame: trace(true) starts, trace() returns and stops. */
      trace: (on?: boolean) => {
        if (on) return void (ride.traceBuf = []);
        const t = ride.traceBuf;
        ride.traceBuf = null;
        return t;
      },
      /** The core player's room coordinates (x, y, z, heading, speed). */
      player: () => Array.from(pv.slice(0, 5)),
      /** Passengers off and on at each stop of the car shown (planned when the doors opened, and done). */
      stops: () => ride.stops.map((s) => ({ ...s })),
      /** On the platform `back` m out from the doors of box `name`'s track i, its train just stopped (doors about to open): watch who gets off. */
      watchArrive: (name: string, line?: number, i = 0, back = 3) => {
        const b = station.boxes.findIndex((q) => q.name === name && (line === undefined || q.line === line));
        if (b < 0) return 'no box';
        // (the nearest of these spots that is platform floor)
        let r: ReturnType<typeof standAt> = null;
        for (const d of [back, 2.4, 1.8, 1.2]) {
          r = standAt(name, line, i, d);
          if (r && Math.abs(pv[1] - station.boxes[b].y0) < 0.6) break;
        }
        if (!r) return 'no box';
        station.trainPhase(b, i, ARRIVE + 0.2);
        setYaw(Math.atan2(-r.fx, -r.fz));
        return r.label;
      },
      /** The cars through the gangways: the player's car, passes, the next car shown, the through-doors. */
      gang: () => ride.gangInfo(),
      /** Stand the player at end e (+1 front, -1 back) of the car, facing its through-door, `back` m from it. */
      toEnd: (e: number, back = 1.2) => {
        game.place_player(RIDE_X, RIDE_Z + e * (CAR_HL - back), e > 0 ? 0 : Math.PI, 0);
        setYaw(e > 0 ? Math.PI : 0);
        return [RIDE_X, RIDE_Z + e * (CAR_HL - back)];
      },
    },
    stationRaw: () => ({ spaces: Array.from(game.under_spaces()), walls: Array.from(game.under_walls()) }),
    /** Debug: stand at (x, z) on the underground floor nearest height y (stairs, passages). */
    /** The player's level (play/level.ts), and putting him on one: a deck, a hall, the street. */
    level,
    putAt: (x: number, z: number, y: number) => (station.ensure(x, z), game.spawn_at(x, z, y), free.climb.arrive(x, z, y)),
    /** E on foot, as the key does it. */
    use: () => free.interact(),
    placeUnder: (x: number, z: number, y: number) => (station.ensure(x, z), game.place_under(x, z, y)),
    /** Debug: the transfers between lines (core station_links.rs): figures and way (x, z, floor y) of each. */
    links: () => {
      const L = game.under_links(), P = game.under_link_paths();
      let at = 0;
      return Array.from({ length: L.length / 8 }, (_, i) => {
        const [name, a, b, paid, len, walk, real, n] = L.subarray(i * 8, i * 8 + 8);
        const way = Array.from({ length: n }, (_, k) => [P[at + k * 3], P[at + k * 3 + 2], P[at + k * 3 + 1]]);
        at += n * 3;
        return { name: game.map_name(name), a, b, paid: paid > 0, len, walk, real, way };
      });
    },
    /** Debug: is the station built yet (it is built in slices after loading)? Time it took. */
    stationReady: () => (stationReady ? stationMs : 0),
    /** Debug: finish building the station now. */
    stationNow: () => stationTick(Infinity),
    stationInfo: () => ({ platform: station.platform, concourse: station.concourse, holes: station.holes, stops: station.stops, shops: station.shops.list }),
    /** Debug: the stations' data and every hall's meshes (render/stationdump.ts), to compare builds. */
    stationDump: (halls = true) => (stationTick(Infinity), stationDump(station, halls)),
    /** Debug: which halls are built near the player, and how long their builds took. */
    stationLazy: () => station.lazy?.(),
    /** Bus stops: [x, z, yaw, kind, name] (kind: 0 pole, 1 shelter, 2 smart, 3 median, 4 median smart, 5 bare island). */
    stops: () => {
      const a = game.stops();
      return Array.from({ length: a.length / 4 }, (_, i) => [a[i * 4], a[i * 4 + 1], a[i * 4 + 2], a[i * 4 + 3], stopName(game, i, a[i * 4], a[i * 4 + 1])]);
    },
    groundY: (x: number, z: number) => game.ground_y(x, z),
    /** Street crowd out, pedestrians drawn, moving cars, wanted cars, day of week. */
    shops: () => ({ total: shops.length, closed: closedKey.split(':')[0] }),
    shopList: () => shops.map(({ g, cat }) => ({ x: g.x, z: g.z, yaw: g.yaw, w: g.w, cat })),
    signsNear: (r: number) => {
      const x = pv[0], z = pv[2];
      return signs.filter((g) => Math.hypot(g.x - x, g.z - z) < r).map((g) => ({ x: +(g.x - x).toFixed(1), z: +(g.z - z).toFixed(1), y: g.y, h: g.h, w: g.w, m: g.mount, v: g.vertical, t: atlas.signs[g.label]?.t, c: atlas.signs[g.label]?.c, shop: shops.some((s) => s.g === g) }));
    },
    /** Moving buses: on a median busway, standing at a stop, position. */
    buses: () => traffic.cars.filter((c) => c.t === 5).map((c) => ({ way: c.lane >= 0 && traffic.lanes[c.lane].busOnly, dwell: +(c.dwell ?? 0).toFixed(1), v: +c.v.toFixed(1), x: Math.round(c.x), z: Math.round(c.z) })),
    /** Debug: walking into the city buses (sim/busride.ts). */
    bus: (() => {
      let tapSaved: typeof busRide.onTap | null = null;
      const info = (c: (typeof traffic.cars)[number], i: number) => ({ i, d: +Math.hypot(c.x - pv[0], c.z - pv[2]).toFixed(1), x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.yaw.toFixed(4), v: +c.v.toFixed(2), dwell: +(c.dwell ?? 0).toFixed(1), way: c.lane >= 0 && traffic.lanes[c.lane].busOnly, kerb: !!c.kerb, route: c.route, lane: c.lane });
      return {
        /** Buses nearest the player. */
        nearest: (n = 6) => traffic.cars.map((c, i) => [c, i] as const).filter(([c]) => c.t === 5).map(([c, i]) => info(c, i)).sort((a, b) => a.d - b.d).slice(0, n),
        /** Stand `back` m out from bus i's door (0 front, 1 middle), facing it; the bus stays `hold` s. Walk in with the forward key. */
        board: (i: number, door = 0, back = 1.4, hold = 25) => {
          const c = traffic.cars[i];
          if (!c || c.t !== 5) return null;
          c.dwell = Math.max(c.dwell ?? 0, hold);
          const z = door === 0 ? 4.01 : -1.79;
          const [x0, z0] = busRide.worldOf(c, -1.245 - back, z);
          const [x1, z1] = busRide.worldOf(c, 0, z);
          game.spawn(x0, z0);
          setYaw(Math.atan2(-(x1 - x0), -(z1 - z0)));
          return { x: x0, z: z0, bus: info(c, i) };
        },
        /** Bus i stands where it is for s seconds (a test stop; on a lane only). */
        stop: (i: number, s = 15) => {
          const c = traffic.cars[i];
          if (!c || c.lane < 0) return false;
          c.dwell = s;
          c.served = c.s;
          return true;
        },
        /** The bus shown stays with its doors open for s more seconds / closes them and leaves. */
        hold: (s: number) => busRide.bus && (busRide.bus.dwell = Math.max(busRide.bus.dwell ?? 0, s)),
        go: () => busRide.bus && (busRide.bus.dwell = Math.min(busRide.bus.dwell ?? 0, 2.2)),
        /** Face the world point (x, z) / the bus's model point. */
        face: (x: number, z: number) => setYaw(Math.atan2(-(x - pv[0]), -(z - pv[2]))),
        faceModel: (lx: number, lz: number) => {
          const c = busRide.bus;
          if (!c) return;
          // the pose the player is carried with (aboard it trails the traffic's by a frame)
          const { x, z } = busRide.worldPoint(lx, 0, lz);
          setYaw(Math.atan2(-(x - pv[0]), -(z - pv[2])));
        },
        where: () => ({ world: [pv[0], pv[2], pv[1]], ...busRide.state(pv) }),
        state: () => ({ ...busRide.state(pv), cam: camera.position.toArray(), camQ: camera.quaternion.toArray(), player: [pv[0], pv[1], pv[2], pv[3]], heroSeat: !!people.heroSeat }),
        log: () => busRide.log.slice(),
        readers: () => busRide.readerPoints(),
        /** The card: true / false answers every tap so (tests), null back to the wired hook. */
        card: (ok: boolean | null) => {
          if (ok === null) {
            if (tapSaved) busRide.onTap = tapSaved;
            tapSaved = null;
            return;
          }
          tapSaved ??= busRide.onTap;
          busRide.onTap = () => ({ ok, note: ok ? '1,500원' : '잔액 2,000원' });
        },
        shellParts: () => busRide.shell.parts,
        seats: () => busRide.freeSeats(),
      };
    })(),
    fac,
    lms,
    busways: () => traffic.lanes.filter((l) => l.busOnly).map((l) => ({ len: Math.round(l.len), next: l.next.length, halts: l.halts?.map(Math.round) ?? [], x: Math.round(l.pts[0]), z: Math.round(l.pts[1]) })),
    /** Pedestrians per age group (DECADES order). */
    ages: () => Array.from(people.ageOf).reduce((a, d) => ((a[d] += 1), a), new Array(8).fill(0)),
    density: () => ({ active: people.active, drawn: people.visible, cars: traffic.cars.length, target: traffic.target, day: dayIndex, hours }),
    player: () => [pv[0], pv[2], pv[1]],
    prof,
    spikes,
    profLast,
    drawSkip,
    turns,
    /** The per-frame walks: objects visited, spheres kept; check() compares both with three.js's own. */
    walk: { stats: () => ({ ...sceneWalk, ...cullStats, cells: cellCull.stats, farShadow: farShadow?.stats }), check: () => ({ matrices: checkSceneWalk(scene), culls: checkCulls(scene, camera), cells: cellCull.check(viewTest(camera)) }) },
    placeCull,
    poolStats,
    /** Debug (drive tests): the camera, frames drawn, the traffic lanes. */
    cam: camera,
    frameNo: () => frameCount,
    lanes: () => traffic.lanes,
    glide: (vx: number, vz: number) => (glide = vx || vz ? [vx, vz] : null),
    /** Triangles by mesh name/type (instances included, no frustum test). */
    triBreakdown: () => {
      const out: Record<string, number> = {};
      scene.traverseVisible((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const g = m.geometry;
        const n = (g.index ? g.index.count : g.getAttribute('position')?.count ?? 0) / 3;
        const inst = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1;
        const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material;
        const key = `${m.name || m.type}|${Math.round(n)}x${inst}|${mat.type}|${(mat as unknown as { customProgramCacheKey?: () => string }).customProgramCacheKey?.() ?? ''}|sh${m.castShadow ? 1 : 0}`;
        out[key] = (out[key] ?? 0) + Math.round(n * inst);
      });
      return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 30);
    },
    /** Signal sites: [x, z, axis]. */
    signalSites: () => signals.sites.map((s) => [s.x, s.z, s.axis]),
    signalHeads: () => Array.from(game.signal_heads()),
    stats: () => collectStats(),
    /** Debug: the full-screen map. `open()` toggles it; `stats()` counts its raster tiles and redraw times. */
    map: { open: () => wmap.toggle(...mapAt()), stats: () => ({ open: wmap.open, ...wmap.stats(), layers: mapLayers.stats() }) },
    // Route finding: __kta.nav.go(x, z, mode?), .state(), .graph(), .clear()
    nav: {
      go: (x: number, z: number, mode?: string) => {
        if (mode) navHook!.nav.mode = mode as never;
        navHook!.pick(x, z);
        return __navState();
      },
      state: () => __navState(),
      graph: () => navHook!.nav.stats(),
      raw: () => navHook!.nav,
      clear: () => wmap.onNavClear?.(),
    },
    /** Debug: kitbash ring counts, triangles per part LOD, texture bake time. */
    kit: () => (kit ? { ...kit.stats(), lodTris: kit.lodTris(), bakeMs: Math.round(kit.bakeMs), layerMs: bakeMs.join(' ') } : null),
    kitNear: (x: number, z: number, r = 5) => kit?.facade?.near(x, z, r) ?? [],
    kitFind: (zone: number, kind: number, n = 10) => kit?.facade?.find(camera.position.x, camera.position.z, zone, kind, n) ?? [],
    /** Debug: the kit's instances of part type t (render/kit/parts.ts T) within r of (x, z): x y z yaw parts sz. */
    kitRecs: (t: number, x: number, z: number, r = 40) => {
      const [d, n] = kit?.layer.records(t) ?? [new Float32Array(0), 0];
      const out: number[][] = [];
      for (let i = 0; i < n; i++) if (Math.hypot(d[i * 14] - x, d[i * 14 + 2] - z) < r) out.push([d[i * 14], d[i * 14 + 1], d[i * 14 + 2], d[i * 14 + 3], d[i * 14 + 9], d[i * 14 + 8]].map((v) => +v.toFixed(2)));
      return out;
    },
    /** Streaming: ground cells (meshes held / built / dropped), building chunks, core height cells. */
    streamStats: () => {
      const g = world.stream.ground;
      const c = game.stream_stats();
      return { groundCells: g?.cellCount ?? 0, groundMeshes: g?.loaded ?? 0, groundBuilt: g?.built ?? 0, groundDropped: g?.dropped ?? 0, chunks: world.chunks, signCells: signLayer.cellsLoaded, signCellsTotal: signLayer.cellsTotal, signFaces: signLayer.faces, coreGroundCells: c[0], coreGroundMB: +(c[1] / 1048576).toFixed(1), coreGroundBuilds: c[2] };
    },
    /** Debug: hide/show meshes whose name|material type|program key matches (profiling). */
    hide: (re: string, hidden = true) => {
      const rx = new RegExp(re);
      let n = 0;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material;
        const key = `${m.name || m.type}|${mat.type}|${(mat as unknown as { customProgramCacheKey?: () => string }).customProgramCacheKey?.() ?? ''}`;
        if (rx.test(key)) {
          m.visible = !hidden;
          n++;
        }
      });
      return n;
    },
    /** Debug: what a vertical ray at (x, z) hits, top down: [mesh name, y]. */
    rayDown: (x: number, z: number) => {
      const rc = new THREE.Raycaster(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0), 0, 40);
      const hits: THREE.Intersection[] = [];
      scene.traverse((o) => {
        if (!(o as THREE.Mesh).isMesh || !o.visible) return;
        try {
          hits.push(...rc.intersectObject(o, false));
        } catch {
          /* released geometry */
        }
      });
      hits.sort((a, b) => a.distance - b.distance);
      return hits.slice(0, 8).map((h) => {
        const m = (h.object as THREE.Mesh).material as THREE.Material;
        const mm = Array.isArray(m) ? m[0] : m;
        return [h.object.name || h.object.parent?.name || h.object.type, +h.point.y.toFixed(3), mm.type, mm.polygonOffset ? `po${mm.polygonOffsetFactor},${mm.polygonOffsetUnits}` : '', (mm as unknown as { customProgramCacheKey?: () => string }).customProgramCacheKey?.() ?? '', h.object.renderOrder, mm.transparent ? 't' : ''];
      });
    },
    meshKeys: () => {
      const out: Record<string, number> = {};
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material;
        const key = `${m.name || m.type}|${mat.type}|${(mat as unknown as { customProgramCacheKey?: () => string }).customProgramCacheKey?.() ?? ''}`;
        out[key] = (out[key] ?? 0) + 1;
      });
      return out;
    },
    gpuMs: () => ({ ...post.gpu.ms }),
    /** Internal render scale (0.5..tier max): the scene is drawn smaller and upscaled (TAAU on 최상). */
    renderScale: (s?: number) => (s !== undefined && post.setScale(s), post.scale),
    /** 최상's cost ladder (render scale, shadow map size, shadow redraw interval): read or set the step. */
    rung: (i?: number) => (i !== undefined && setRung(i), { rung, step: LADDER?.[rung] ?? null, steps: LADDER?.length ?? 0 }),
    /** Surface relief (render/relief.ts): tier level, ladder factor (set k 0..1), height maps loaded. */
    surfTex: () => ({ state: tex.state, mb: +(tex.bytes / 1048576).toFixed(1), ms: tex.hdMs, ...tex.info }),
    roomHQ: () => ({ ...roomHQ, mb: +(roomHQ.bytes / 1048576).toFixed(1) }),
    relief: (k?: number) => (k !== undefined && (RELIEF.uRelief.value = k),{ level: Q.relief, k: RELIEF.uRelief.value, heights: (RELIEF.tWallH.value.image as { width: number }).width > 1 }),
    /** Debug (relief comparisons): roads within r of (x, z) as the core lists them, and whether the point is downtown. */
    roadsNear: (x: number, z: number, r: number) => ({ downtown: isDowntown(x, z), roads: Array.from(game.roads_near(x, z, r)) }),
    /** The opaque draw order: 'three' (material first), 'banded', or a comparison of render items to try out. */
    opaqueSort: async (mode: 'banded' | 'three' | ((a: THREE.RenderItem, b: THREE.RenderItem) => number)) => {
      const { bandedOpaqueSort } = await import('./render/budget');
      opaqueSortFn = typeof mode === 'function' ? mode : mode === 'banded' ? bandedOpaqueSort(camera) : null;
      renderer.setOpaqueSort(opaqueSortFn);
      return typeof mode === 'function' ? 'custom' : mode;
    },
    post,
    /**
     * Frame budget (render/budget.ts) for the current view: shaded fragments per pixel, the memory
     * the frame must at least move per pass and its time at laptop and desktop memory speeds, GL
     * draws and program switches of one frame, CPU sections (?prof) and the JS heap.
     */
    budget: async (ow = 480, oh = 270) => {
      const { measureOverdraw, trafficSummary, GlCounter, triangleBreakdown } = await import('./render/budget');
      const under = camera.position.y < -0.5;
      placeCull.begin(camera, under, false, false);
      const od = measureOverdraw(renderer, scene, camera, ow, oh, opaqueSortFn);
      placeCull.end();
      glCount ??= new GlCounter(renderer.getContext() as WebGL2RenderingContext);
      glCount.reset();
      renderer.info.reset();
      const t0 = performance.now();
      placeCull.begin(camera, under, false, false);
      post.render(scene, camera, env.grade);
      placeCull.end();
      const submitMs = performance.now() - t0;
      const sh = env.sun.castShadow && Q.shadow ? { size: shadowSize, share: 1 / Math.max(1, shadowEvery), over: 1.5 } : { size: 0, share: 0, over: 0 };
      const tr = trafficSummary(post.traffic(od.game, sh));
      const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
      const gl = renderer.getContext();
      return {
        view: { out: [gl.drawingBufferWidth, gl.drawingBufferHeight], scale: post.scale, quality: Q.id },
        overdraw: od,
        traffic: tr,
        gl: { draws: glCount.draws, programSwitches: glCount.useProgram, submitMs: +submitMs.toFixed(2), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles },
        prof: PROF ? Object.fromEntries(Object.entries(prof).map(([k, v]) => [k, +v.toFixed(3)])) : null,
        heapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null,
        tris: triangleBreakdown(scene, camera, env.sun.castShadow ? env.sun.shadow.camera : undefined),
        textures: renderer.info.memory.textures,
        geometries: renderer.info.memory.geometries,
      };
    },
    /** What each layer of the scene costs in this view: draws, triangles, shaded fragments (render/budget.ts). */
    layerCosts: async (w = 480, h = 270) => {
      const { layerCosts } = await import('./render/budget');
      const begin = () => placeCull.begin(camera, camera.position.y < -0.5, false, false), end = () => placeCull.end();
      return layerCosts(renderer, scene, camera, () => {
        renderer.shadowMap.needsUpdate = true;
        begin();
        post.render(scene, camera, env.grade);
        end();
      }, begin, end, w, h);
    },
    /** Draw calls and triangles of the next frame by object name / material type (all passes). */
    callBreakdown: () =>
      new Promise<Record<string, [number, number]>>((resolve) => {
        const out: Record<string, [number, number]> = {};
        const r = renderer as unknown as { renderBufferDirect: (...a: unknown[]) => void };
        const orig = r.renderBufferDirect;
        r.renderBufferDirect = function (this: unknown, ...a: unknown[]) {
          const geo = a[2] as THREE.BufferGeometry;
          const mat = a[3] as THREE.Material;
          const obj = a[4] as THREE.Mesh;
          const key = `${obj.name || obj.parent?.name || obj.type}|${mat.type}`;
          const n = ((geo.index ? geo.index.count : geo.getAttribute('position')?.count ?? 0) / 3) * ((obj as THREE.InstancedMesh).isInstancedMesh ? (obj as THREE.InstancedMesh).count : 1);
          const e = (out[key] ??= [0, 0]);
          e[0]++;
          e[1] += n;
          return orig.apply(this, a);
        };
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            r.renderBufferDirect = orig;
            resolve(out);
          }),
        );
      }),
    debugBuffers: () => {
      const seen = new Set<unknown>();
      const rows: [string, number][] = [];
      scene.traverse((o) => {
        const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
        if (g && !seen.has(g)) {
          seen.add(g);
          let b = 0;
          for (const a of Object.values(g.attributes)) b += ((a as THREE.BufferAttribute).array?.byteLength ?? 0);
          if (g.index) b += g.index.array?.byteLength ?? 0;
          const im = (o as THREE.InstancedMesh).instanceMatrix;
          if (im) b += im.array.byteLength + ((o as THREE.InstancedMesh).instanceColor?.array.byteLength ?? 0);
          rows.push([`geo ${o.type} ${o.name}`, b]);
        }
        const mats = ([] as THREE.Material[]).concat(((o as THREE.Mesh).material as THREE.Material) ?? []);
        for (const m of mats) {
          for (const v of Object.values(m)) {
            const t = v as THREE.Texture;
            if (t && t.isTexture && !seen.has(t)) {
              seen.add(t);
              const mm = (t.mipmaps ?? []) as { data?: ArrayBufferView }[];
              rows.push([`tex ${t.constructor.name}`, mm.reduce((s2, x) => s2 + (x.data?.byteLength ?? 0), 0) + (((t.image as { data?: ArrayBufferView })?.data?.byteLength) ?? 0)]);
            }
          }
        }
      });
      const agg = new Map<string, number>();
      for (const [k, v] of rows) agg.set(k, (agg.get(k) ?? 0) + v);
      for (const [k, t] of Object.entries(tex)) {
        if (!(t as THREE.Texture).isTexture) continue;
        const mm = ((t as THREE.Texture).mipmaps ?? []) as { data?: ArrayBufferView }[];
        agg.set(`texset ${k} (${mm.length} mips, v${(t as THREE.Texture).version})`, mm.reduce((s2, x) => s2 + (x.data?.byteLength ?? 0), 0));
      }
      return [...agg].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => `${(v / 1048576).toFixed(2)} ${k}`);
    },
    findSign: (text: string) => {
      const hit = (g: SignInst) => atlas.signs[g.label]?.t.includes(text);
      const sg = signs.find((g) => hit(g) && !g.vertical) ?? signs.find(hit);
      return sg ? { x: sg.x, z: sg.z, yaw: sg.yaw, vertical: sg.vertical } : null;
    },
    bench: null as unknown,
    // After two drawn frames (the environment map and every streamed asset exist), compile the
    // night variants too, so the first dusk does not stall.
    signsReady: Promise.all([signsReady, modelsReady, kinds.texturesReady])
      .then(() => framesDrawn)
      .then(() => (params.has('nowarm') ? undefined : precompile())), // (?nowarm: for pictures on a slow machine)
    modelSpots: (m: number) => models.list(m).map((it) => ({ x: it.x, z: it.z, yaw: it.yaw })),
    carShow: (x: number, z: number, yaw: number, gap = 3.2, types = [0, 1, 2, 3, 4, 5]) => {
      showCars.length = 0;
      const colors = [0x1f3556, 0xe9e9e6, 0x6a1e22, 0xe8913a, 0x2a5fb8, 0x3aa34a];
      types.forEach((t, i) => {
        // In a column along the heading, front to back.
        const off = (i - (types.length - 1) / 2) * gap;
        showCars.push({ t, x: x + Math.sin(yaw) * off, z: z + Math.cos(yaw) * off, yaw, color: colors[t % colors.length], seed: 0.37 + i * 0.11 });
      });
    },
    /** Debug: blow up a shown car (carShow) or the nearest traffic car, or a charge; debris and heave state. */
    boom: {
      car: (i = 0) => {
        let c: CarInst | undefined = showCars[i];
        if (!c) c = [...traffic.cars].sort((a, b) => Math.hypot(a.x - pv[0], a.z - pv[2]) - Math.hypot(b.x - pv[0], b.z - pv[2]))[0];
        if (!c) return null;
        (play as unknown as { explodeCar: (c: CarInst) => void }).explodeCar(c);
        return { x: c.x, z: c.z, t: c.t };
      },
      c4: (x: number, z: number) => play.explode(x, game.ground_y(x, z), z, 1, false),
      stats: () => ({ debris: debris?.count ?? 0, moving: debris?.moving ?? 0, thrown: debris?.thrown ?? 0, age: +(debris?.age ?? 0).toFixed(2), jolt: jolt.active }),
      pose: (i = 0) => (showCars[i] ? jolt.offset(showCars[i]) : null),
    },
    precompile: () => precompile(),
    warm,
    /** Landmarks whose model is in the scene now (fetched within 1.5 km). */
    landmarks: () => lms.loaded(),
    landmarkStats: () => lms.procStats(),
    /** A fixed sky: cover of [cumulus, sheet, cirrus, horizon towers] and [thickness, base darkness, sheet kind]; no argument gives the weather's back. */
    /** One of the fair skies held whatever the hour (render/clouds.ts MOODS); nothing: the day's own again. */
    sky: (mood?: Mood) => { env.mood = mood ?? null; env.snap(); },
    clouds: (cover?: [number, number, number, number], k: [number, number, number] = [1, 0.6, 0.5]) => {
      env.cloudOverride = cover ? { cover, k } : null;
    },
    programs: () => (renderer.info.programs ?? []).map((p) => `${p.name}|${p.cacheKey}`),
    /** Debug: the programs that did not link on this graphics card, with what the driver says of each and of its two shaders. */
    broken: () => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      return ((renderer.info.programs ?? []) as unknown as { name: string; program: WebGLProgram; cacheKey: string }[]).filter((p) => !gl.getProgramParameter(p.program, gl.LINK_STATUS)).map((p) => {
        const sh = gl.getAttachedShaders(p.program) ?? [];
        return { name: p.name, key: p.cacheKey.slice(0, 160), link: (gl.getProgramInfoLog(p.program) ?? '').slice(0, 1500), shaders: sh.map((x) => `${gl.getShaderParameter(x, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER ? 'fragment' : 'vertex'} ${gl.getShaderParameter(x, gl.COMPILE_STATUS) ? 'ok' : 'FAILED'}: ${(gl.getShaderInfoLog(x) ?? '').slice(0, 1500)}`), samplers: [...(gl.getShaderSource(sh.find((x) => gl.getShaderParameter(x, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER) ?? sh[0]) ?? '').matchAll(/^\s*uniform\s+(?:lowp |mediump |highp )?\w*sampler\w*\s+(\w+)/gm)].map((m) => m[1]).join(' ') };
      });
    },
    /** Debug: the texture samplers each program really uses (those the linker kept), and how many of them its vertex stage names (a stage takes 16 on most graphics cards). */
    samplers: () => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      return ((renderer.info.programs ?? []) as unknown as { name: string; program: WebGLProgram; vertexShader: WebGLShader; cacheKey: string }[]).map((p) => {
        const vs = gl.getShaderSource(p.vertexShader) ?? ''; let all = 0, vert = 0; const names: string[] = [];
        for (let i = 0, n = gl.getProgramParameter(p.program, gl.ACTIVE_UNIFORMS) as number; i < n; i++) {
          const u = gl.getActiveUniform(p.program, i);
          if (!u || !([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_3D, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D] as number[]).includes(u.type)) continue;
          const base = u.name.replace(/\[0\]$/, '');
          (all += u.size), names.push(`${base}${u.size > 1 ? `x${u.size}` : ''}`);
          if (new RegExp(`\\b${base}\\b`).test(vs.replace(/^\s*uniform[^;]*;/gm, ''))) vert += u.size;
        }
        return [p.name || p.cacheKey.slice(0, 40), all, vert, names.join(' ')] as const;
      });
    },
    nearestPeds: (n = 5) => {
      const out: { i: number; still: boolean; x: number; z: number; yaw: number; d: number }[] = [];
      const inf = life.info();
      for (let i = 0; i < cv.length; i += 4) out.push({ i: i / 4, still: (inf[i / 4] & 7) !== 0, x: cv[i], z: cv[i + 1], yaw: cv[i + 2], d: Math.hypot(cv[i] - pv[0], cv[i + 1] - pv[2]) });
      return out.sort((a, b) => a.d - b.d).slice(0, n);
    },
    freezeTraffic: (on: boolean) => (trafficFrozen = on),
    /** Debug: street pedestrians handed to the station (down) and other crowd events; stair tops. */
    crowdLog: () => ({ ...crowdLog, commuters: commuters.list.length, agents: cv.length / 4, tops: stairTops.length, doors: openNow.length }),
    play,
    input,
    /**
     * Ragdolls: stats(); drop(i, [vx, vy, vz], dead) knocks the i-th nearest street pedestrian
     * flat with that push at the chest ('hero': the protagonist); blast(x, z, r) sets off a blast
     * (r m, 10 = a brick of C4); list(); step(n) extra fixed steps; RAG, the tunable table.
     */
    ragdoll: {
      stats: () => rag.stats(),
      drop: (i: number | 'hero' = 0, imp: number[] = [0, 0, 3], dead = false) => {
        const kick = (x: number, y: number, z: number) => ({ x, y, z, vx: imp[0] ?? 0, vy: imp[1] ?? 0, vz: imp[2] ?? 0, r: 0.45, all: 0.35 });
        if (i === 'hero') {
          play.pin(3);
          (people.heroBody.kicks ??= []).push(kick(pv[0], pv[1] + 1.3, pv[2]));
          return 'hero';
        }
        const near: number[] = [];
        for (let k = 0; k < cv.length; k += 4) if (cv[k] < 1e5) near.push(k / 4);
        near.sort((a, b) => Math.hypot(cv[a * 4] - pv[0], cv[a * 4 + 1] - pv[2]) - Math.hypot(cv[b * 4] - pv[0], cv[b * 4 + 1] - pv[2]));
        const v = near[i] !== undefined ? play.dropPed(near[i], dead) : null;
        if (!v) return null;
        (v.kicks ??= []).push(kick(v.x, v.y + 1.3, v.z));
        return { x: v.x, z: v.z };
      },
      blast: (x = pv[0], z = pv[2], r = 10) => play.explode(x, game.underground() ? pv[1] : game.ground_y(x, z), z, r / 10, false, '시험'),
      list: () => rag.list.map((r) => ({ x: +r.px.toFixed(2), z: +r.pz.toFixed(2), mode: r.mode, awake: r.awake, still: r.still, rise: +r.rise.toFixed(2), t: +r.t.toFixed(2), hero: !!r.w.hero, clear: +r.clearance().toFixed(3), err: +r.linkError().toFixed(3) })),
      step: (n = 1) => rag.step(n),
      /** Street-stair tops (x, z), to drop someone down a flight. */
      tops: () => stairTops,
      set paused(b: boolean) {
        rag.paused = b;
      },
      RAG,
      rag,
    },
    fire: () => fire(),
    rounds: () => bulletFx.stats(),
    bulletFx,
    hipTarget: () => play.hipTarget(input.yaw + Math.PI, play.arsenal.spec.range),
    /** What the `n` pedestrians nearest the player are doing (sim/streetlife.ts tally). */
    npcTally: (n = 100) => life.tally(cv, pv[0], pv[2], n),
    /** Where the `n` pedestrians nearest the player stand ([x, z, drawn by the crowd pass last frame 0/1: those close by walk as walkers and read 0], nearest first): for close-up shots. */
    npcNear: (n = 8) => Array.from({ length: Math.min(people.count, cv.length / 4) }, (_, i) => [cv[i * 4], cv[i * 4 + 1], people.crowdDrawn(i) ? 1 : 0]).filter((p) => p[0] < 1e5).sort((a, b) => Math.hypot(a[0] - pv[0], a[1] - pv[2]) - Math.hypot(b[0] - pv[0], b[1] - pv[2])).slice(0, n),
    /** The train car's passengers: how many, what they do, how close any two stand. */
    carFolk: () => ride.folkInfo(ACT_NAME),
    /** Bystanders' roles in the current / last scene (play/resist.ts). */
    resist: () => resist.state(),
    /** People and signals (sim/crossings.ts): tally(), clock(), waiting(), near(x, z). */
    crossings,
    /** Children and who they are out with (sim/families.ts); benches (sim/seats.ts, set below). */
    playerAt: () => Array.from(pv),
    kids: families.pairs.length,
    families: () => families.state(new Float32Array(memory.buffer, game.crowd_ptr(), game.crowd_count() * 4), life.info(), people.active),
    seats: () => seats.state(),
    /** What kind of street a place is, and how crowded it is now (sim/streetkinds.ts). */
    streetKind: (x: number, z: number) => ({ kind: streetKinds.at(x, z), now: busyK, active: people.active, pool: CROWD_POOL }),
    /** Street singers, food carts, people waiting (sim/gather.ts). */
    gather: () => gather.state(),
    /** The crowd's renderer (bodies, layers), for tools. */
    crowd: () => people,
    /** Let `sec` seconds of the street go by at once, the player standing still (for pictures). */
    crowdRun: (sec: number) => {
      for (let t = 0; t < sec; t += 0.05) {
        game.step(0.05, 0, 0, 1);
        const p = playerView();
        gather.update(0.05, p[0], p[2]);
        people.spread(crowdView());
      }
    },
    /** Bodies and faces among those within r m (render/humans.ts `spread`). */
    likeness: (x: number, z: number, r?: number) => people.likeness(crowdView(), x, z, r),
    regard,
    /**
     * Debug: the player attacks the nearest passenger in the car (fists, or a pistol when `gun`),
     * repeated `n` times half a second apart. Returns the bystanders' roles after `wait` s.
     */
    carAttack: async (gun = false, n = 3, wait = 6) => {
      if (!ride.inside) return null;
      if (gun) play.arsenal.give('pistol', 60);
      else play.arsenal.cur = 'fist';
      for (let k = 0; k < n; k++) {
        const t = ride.targets().sort((a, b) => Math.hypot(a.x - pv[0], a.z - pv[2]) - Math.hypot(b.x - pv[0], b.z - pv[2]))[0];
        if (!t) break;
        const face = Math.atan2(t.x - pv[0], t.z - pv[2]);
        setYaw(face);
        if (gun) {
          const o = new THREE.Vector3(pv[0], pv[1] + 1.5, pv[2]);
          const d = new THREE.Vector3(t.x - o.x, t.y + 1.0 - o.y, t.z - o.z).normalize();
          play.attack({ o, d }, face);
        } else {
          // Step up to them first (fists reach 1.4 m).
          const dd = Math.hypot(t.x - pv[0], t.z - pv[2]);
          if (dd > 1.1) game.place_player(t.x - Math.sin(face) * 0.9, t.z - Math.cos(face) * 0.9, face, 0);
          play.attack(null, face);
        }
        await new Promise((r) => setTimeout(r, 650));
      }
      await new Promise((r) => setTimeout(r, wait * 1000));
      return resist.state();
    },
    trainTime: (t: number) => station.setTrainTime(t),
    entrances,
    /** World manifest: loaded region, the region at a local point, routes out by subway. */
    manifest: () => ({ here: here.id, regions: manifest.regions.map((r) => [r.id, r.state]), routes: routesFrom(manifest, here.id).map((r) => `${r.line}: ${r.via.join('→')} → ${r.to.name}`) }),
    regionAt: (x: number, z: number) => regionAt(manifest, ...toLatLon(here, x, z))?.id ?? null,
    moves,
    audio,
    phone,
    market,
    /** Debug: wanted level / damage / force the death or arrest screen. */
    wanted: (n: number) => ((play.stars = n), hud.setWanted(n, true)),
    hurt: (n: number) => (play.hp -= n),
    laneSpot: () => {
      const L = traffic.lanes.reduce((a, b) => (b.len > a.len ? b : a));
      const i = (L.pts.length >> 2) << 1;
      return { x: L.pts[i], z: L.pts[i + 1], yaw: Math.atan2(L.pts[i + 2] - L.pts[i], L.pts[i + 3] - L.pts[i + 1]) };
    },
    parkedSpots: () => carLayer.parkedCars.map((c) => ({ x: c.x, z: c.z, yaw: c.yaw, t: c.t })),
    movingCars: () => traffic.cars.map((c) => ({ x: c.x, y: c.y, z: c.z, yaw: c.yaw, t: c.t, v: c.v, lane: c.lane })),
    signList: () => signs.map((g) => ({ x: g.x, z: g.z, yaw: g.yaw, v: g.vertical, st: atlas.signs[g.label]?.st })),
    get signHd() {
      return signHd;
    }, // .info
    signHdSettle: async () => (await signHdReady, signHd?.settle((r) => signLayer.near(camera.position.x, camera.position.y, camera.position.z, r))),
    signLayer, // .fill, .cover(x, z, r): upper-floor and rooftop signs (render/signfill.ts)
  };
  Object.assign(api, { scene, game, bm, guard, play, shop, fac });
  // Transit card and fare gates (the bus hook calls card.tap('bus-in' | 'bus-out', readerPos, info)).
  Object.assign(api, {
    card: {
      tap: (kind: 'gate-in' | 'gate-out' | 'bus-in' | 'bus-out', at: { x: number; y: number; z: number }, info?: { station?: string; line?: string }) => card.tap(kind, at, info),
      balance: () => card.balance,
      set: (n: number) => (card.balance = n),
      state: () => card.state(),
      card,
    },
    gates: {
      near: () => gates.nearInfo(pv[0], pv[2]),
      stats: () => ({ ...gates.stats, lanes: gates.lanes.length, lines: gates.lines.length, machines: gates.machines.length, evasion: gates.lastEvasion }),
      paid: () => gates.paidLine(pv[0], pv[1], pv[2])?.station ?? null,
      topUp: (n: number) => gates.topUp(n),
      reader: (i: number, dir: number) => {
        const L = gates.lanes.find((l) => l.i === i);
        return L ? gates.reader(L, dir) : null;
      },
      lanes: () => gates.lanes.map((l) => ({ i: l.i, x: l.x, y: l.y, z: l.z, yaw: l.yaw, w: l.w, paid: l.paid, station: l.line.station })),
      machines: () => gates.machines,
      gates,
    },
  });
  Object.assign(api, free.api);
  // Winter details (render/topsnow.ts, render/breath.ts).
  Object.assign(api, { drift, mirror, packed: () => packedVerts });
  Object.assign(api, { winter: () => ({ topSnow: topSnowState(), tracks: snowTracks?.made ?? 0, breath: { k: +breath.k.toFixed(3), puffs: breath.puffs } }) });
  (window as unknown as { __kta: typeof api }).__kta = api;
  // ---- The crowd's clothes (render/garment/crowd.ts, play/clothes.ts): built after the start.
  // More faces and bodies first (not on the tier for weak machines), so their clothes are made too.
  const moreKinds = Q.minLod >= 2 || params.has('nomorekinds') ? Promise.resolve() : api.signsReady.then(() => loadMoreKinds(renderer, (k) => people.addKind(k))).catch((e) => console.warn('people_b', e));
  if (Q.minLod < 2 && !params.has('noextras'))
    void moreKinds.then(() => import('./render/extras')).then((m) => {
      extras = new m.Extras(people, { temp: () => weatherLife.dress.temp, dust: () => Math.max(climate.air.yellow, (climate.air.pm10 - 80) / 100), hour: () => hours });
      extras.group.traverse((o) => (o.castShadow = false));
      scene.add(extras.group);
      people.nearMax = Q.minLod >= 1 ? 24 : 72;
      Object.assign(api, { extras });
    });
  void Promise.all([api.signsReady, moreKinds]).then(() => import('./render/garment/crowd')).then((m) => Object.assign(api, { crowdWear: m.dressCrowd(people, renderer, scene, camera, { hour: () => hours, dress: () => weatherLife.dress, palace: () => streetKinds.hanbok(mapAt()[0], mapAt()[1], 12) > 0 }) }));

  // ---- Breakable glass (play/glass.ts, render/glassfx.ts, audio/glass.ts): rounds, blows and the
  // car meet building panes, station glass and the subway car's windows; bystanders hear it.
  const glassSnd = new GlassAudio(audio, camera);
  const glass = new Glass({
    game,
    scene,
    onNoise: (x, y, z, shop, loud) => play.glassBroken(x, y, z, shop, loud),
    sound: (n, x, y, z, v, r) => glassSnd.play(n, x, y, z, v, r),
    alarm: (x, y, z) => glassSnd.alarm(x, y, z),
  });
  glass.setShops(shops.map(({ g, cat }) => ({ x: g.x, z: g.z, w: g.w, cat })));
  TRAIN_GLASS.toLocal = (p, o) => ride.carPoint(p, o);
  TRAIN_GLASS.toWorld = (p, o) => o.copy(p).applyMatrix4(ride.car.group.matrixWorld);
  TRAIN_GLASS.live = () => !!ride.car.group.parent && ride.car.group.visible;
  play.onGlassShot = (o, end, w, wall, car) => (car ? glass.carShot(car, o, end, causeOf(w)) : glass.shot(o, end, causeOf(w), wall));
  carGlassHook.crash = (c, face, along, dv, hard) => glass.carCrash(c as CarInst, face, along, dv, hard);
  play.onGlassBlow = (x, y, z, face, w, reach) => void glass.blow(x, y, z, face, causeOf(w), reach);
  play.onGlassRam = (x, z, nx, nz, dv) => glass.ram(x, game.ground_y(x, z), z, nx, nz, dv);
  const glassCam = new THREE.Vector3();
  const glassCar = (x: number, z: number) => carLayer.parkedCars.reduce<CarInst | null>((m, c) => (c.t < 10 && (!m || Math.hypot(c.x - x, c.z - z) < Math.hypot(m.x - x, m.z - z)) ? c : m), null);
  Object.assign(api, { glass, glassSnd, glassCar }); // glassCar: nearest parked car (debug)
  acts = createActs({
    game, play, scene, camera, traffic, cars: carLayer, people, glass,
    glassSound: (n, x, y, z, v) => glassSnd.play(n, x, y, z, v),
    climb: free.climb, parks: () => parks, models, map: wmap, card,
    hours: () => hours,
    addTime: (s) => void (hours = (hours + s / 120) % 24),
    input, toast: (t, ms) => hud.toast(t, ms),
    busy: () => ride.busy || ride.inside || ride.heroSeat >= 0 || busRide.aboard || busRide.seat >= 0 || !!bm.inside || shop.open || shopping.open || (river !== null && river.mode !== 'off') || !!heli?.active,
    side: { waypoint: (p) => (hud.setWaypoint(p), navHook?.follow(p)), mark: (p) => hud.setWaypoint(p), pins: (l) => ((pins.job = l), setPins()), app: (a) => phone.add(a), places: () => [...pins.fac, ...pins.lm] },
  });
  Object.assign(api, acts.api);
  // Apartment complexes (render/complexes.ts): repaint their blocks, then dress the sites near the player.
  let complexes: import('./render/complexes').Complexes | null = null;
  let fuel: import('./render/fuel').FuelStations | null = null;
  let uses: import('./render/uses').Uses | null = null;
  let parks: import('./render/parks').Parks | null = null;
  let plains: import('./render/plains').Plains | null = null;
  const seats = new Seats({ game, people, models, parks: () => parks, air: () => climate.air, stools: () => frontage?.stools ?? [] });
  atTable = (x, z) => seats.atTable(x, z);
  let hillside: import('./render/hillside').Hillside | null = null;
  // Foundation walls under buildings lifted on sloping ground (render/plinths.ts).
  let plinths: import('./render/plinths').Plinths | null = null;
  const plinthsIn = framesDrawn.then(async () => {
    if (!terrainOn()) return null;
    const { Plinths } = await import('./render/plinths');
    const p = Plinths.load(game, scene, lms.onModel);
    plinths = p;
    Object.assign(api, { plinths: p });
    return p;
  });

  let heroes: import('./render/heroes').Heroes | null = null;
  if (heroesOn)
    void framesDrawn
      .then(() => import('./render/heroes'))
      .then((m) => {
        heroes = m.Heroes.load({ game, scene, tex: tex.u, compile: lms.onModel, refresh: (ids) => world.stream.refresh(ids), reload: () => (kit?.facade?.reload(), glass.reloadFacades()) }, camera.position.x, camera.position.z);
        Object.assign(api, { heroes });
      })
      .catch((e) => console.warn('heroes', e));
  let campus: import('./render/campus').Campuses | null = null;
  let palace: import('./render/palace').Palace | null = null;
  let places: import('./render/photoplaces').PhotoPlaces | null = null;
  let assembly: import('./render/assembly').AssemblyGrounds | null = null;
  void framesDrawn.then(async () => {
    // These go in one after another (each looks at what the one before changed), but their code and
    // data are asked for at once: waiting for them in turn kept the campuses off the map longest.
    void Promise.all([import('./render/fuel'), import('./render/uses'), import('./render/campus'), import('./render/parks'), import('./render/hillside')]).catch(() => undefined);
    for (const f of ['uses', 'campus', 'parks', 'hillside']) void fetch(packed(`data/${here.id}.${f}.json`)).then((r) => r.arrayBuffer()).catch(() => undefined);
    const { Complexes } = await import('./render/complexes');
    complexes = await Complexes.load(here.id, {
      game, scene, models, cars: carLayer,
      refresh: (ids) => world.stream.refresh(ids),
      reload: () => (kit?.facade?.reload(), glass.reloadFacades()),
    });
    Object.assign(api, { complexes });
    if (complexes) {
      mapLayers.addYards(complexes.sites.map((q) => q.outline), 'homes');
      mapLayers.labels.push(...complexes.list(0, 0, Infinity).map((q) => ({ name: q.name, x: q.x, z: q.z, r: q.r })));
    }
    // Gas stations beside the streets (render/fuel.ts).
    const { FuelStations } = await import('./render/fuel');
    fuel = await FuelStations.load(here.id, game, scene);
    Object.assign(api, { fuel });
    // Churches, hospitals, offices, markets, hotels by their real places (render/uses.ts; ?nouses: off).
    const { Uses } = await import('./render/uses');
    if (!params.has('nouses')) uses = await Uses.load(here.id, { game, scene, compile: lms.onModel, refresh: (ids) => world.stream.refresh(ids), reload: () => (kit?.facade?.reload(), glass.reloadFacades()) });
    Object.assign(api, { uses });
    for (const a of uses?.arcades ?? []) streetKinds.addMarket(a.pts);
    const gas = new Set<string>();
    const gasName = (x: number, z: number) => {
      const at = `SQ에너지 ${dongAt(x, z).replace(/동$/, '')}`;
      let n = `${at}주유소`;
      for (let k = 2; gas.has(n); k++) n = `${at} 제${k}주유소`;
      gas.add(n);
      return n;
    };
    pins.place = [...(fuel?.list ?? []).map((q) => ({ x: q.x, z: q.z, k: 'fuel', name: gasName(q.x, q.z) })), ...(uses?.pins() ?? [])];
    setPins();
    if (!params.has('noheli')) {
      const { HeliFly } = await import('./play/helifly');
      const B = game.minimap_buildings(), lim: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < B.length; i += 1 + B[i] * 2) (lim[0] = Math.min(lim[0], B[i + 1])), (lim[1] = Math.min(lim[1], B[i + 2])), (lim[2] = Math.max(lim[2], B[i + 1])), (lim[3] = Math.max(lim[3], B[i + 2]));
      const h = new HeliFly({
        game, play, people, moves, climb: free.climb, scene, compile: lms.onModel,
        sdf: (x, z) => han?.sdf(x, z) ?? -99,
        onDeck: (x, z, y) => !!han?.onDeck(x, z, 0, undefined, y),
        splash: (x, y, z, k) => (river?.fx.splash(x, y, z, k), river?.snd.splash(k)),
        toast: (t, ms) => hud.toast(t, ms),
        sound: (k, v) => audio.event(k, v),
        look: (yaw, pitch) => ((input.yaw = yaw), (input.pitch = pitch)),
        free: () => !play.driving && !play.boarding && play.stunT <= 0 && !tumble?.locked && !game.underground() && !ride.busy && !ride.inside && !busRide.aboard && !bm.inside && !shop.open && !shopping.open && !moves.busy && !test.flying && (!river || river.mode === 'off'),
      }, lim);
      h.dunk = (x, z) => river?.dunk(x, z, pv);
      heli = h;
      pins.place.push(...h.pins());
      setPins();
      Object.assign(api, { heli: h });
    }
    // University campuses: 무악대학교's halls, the valley, the spire, name stones (render/campus.ts; ?nocampus: off; before the parks: it keeps clearings in their woods).
    const { Campuses } = await import('./render/campus');
    if (!params.has('nocampus')) campus = await Campuses.load(here.id, { game, scene, models, climb: free.climb, compile: lms.onModel, refresh: (ids) => world.stream.refresh(ids), reload: () => (kit?.facade?.reload(), glass.reloadFacades()) });
    Object.assign(api, { campus });
    if (campus) {
      mapLayers.addYards(campus.outlines, 'campus');
      mapLayers.labels.push(...campus.sites.map((q) => ({ name: [q.name, q.campus].filter(Boolean).join(' '), x: q.c[0], z: q.c[1] + 30, r: 1e4 })));
      const at = campus.pins();
      pins.place = [...pins.place, ...at.map((q) => ({ x: q.x, z: q.z, k: 'university', name: q.name }))];
      setPins();
    }
    // Places built after street photographs (render/photoplaces.ts; ?noplaces: off).
    if (!params.has('noplaces')) places = await (await import('./render/photoplaces')).PhotoPlaces.load(here.id, { game, scene, climb: free.climb, compile: lms.onModel, cold: () => climate.air.temp < -3 });
    Object.assign(api, { places });
    // 경복궁 behind its wall: halls, corridors, courts (render/palace.ts; ?nopalace: off).
    const { Palace } = await import('./render/palace');
    if (!params.has('nopalace')) palace = await Palace.load(here.id, { game, scene, climb: free.climb, compile: lms.onModel });
    Object.assign(api, { palace });
    if (!params.has('novisitors')) {
      const v = await import('./sim/visitors'), { GWH_PLAZA, SEOUL_RING } = await import('./render/plazas');
      visitors = new v.Visitors({
        game, people, hour: () => hours, rate: () => climate.air.rate, feels: () => feelsLike(climate.air),
        raised: (x, z) => free.climb.support(x, z, 0, 40).top > 0.06,
      });
      if (palace) visitors.places.push({ id: 'palace', ring: palace.doc.park as [number, number][], hours: v.PALACE_HOURS, sights: palace.doc.names.map(([x, z]) => [x, z] as const), hanbok: 0.24 });
      visitors.places.push({ id: 'plaza', ring: GWH_PLAZA as [number, number][], hours: v.PLAZA_HOURS, sights: [[4540, -1540], [4528, -1700], [4530, -2060]], hanbok: 0.04 });
      // 서울광장: over the lawn too, the old city hall and the towers round it to look at.
      visitors.places.push({ id: 'cityhall', ring: SEOUL_RING as [number, number][], hours: v.PLAZA_HOURS, sights: [[4628, -1010], [4700, -900], [4560, -960]], hanbok: 0.01 });
      Object.assign(api, { visitors });
    }
    if (palace) {
      mapLayers.addYards([palace.doc.park.flat()], 'palace');
      streetKinds.addPalace(palace.doc.park.flat());
      mapLayers.addYards(palace.outlines(), 'roofs');
      mapLayers.labels.push(...palace.doc.names.map(([x, z, name]) => ({ name, x, z, r: 8 })));
    }
    // the National Assembly's wall, walks, fountain and lions (render/assembly.ts; ?noassembly: off).
    const { AssemblyGrounds } = await import('./render/assembly');
    if (!params.has('noassembly')) assembly = await AssemblyGrounds.load(here.id, { game, scene, compile: lms.onModel });
    if (assembly) free.bikes.keepOff.push((x, z) => assembly!.forecourt(x, z));
    // (nor on the open squares: 서울광장, 광화문광장)
    if (here.id === 'seoul') free.bikes.keepOff.push((x, z) => (x > 4574 && x < 4690 && z > -970 && z < -855) || (x > 4489 && x < 4553 && z > -1945 && z < -1451) || (x > 4336 && x < 4426 && z > -329 && z < -186));
    Object.assign(api, { assembly });
    // Parks and green areas all over the map (render/parks.ts).
    const { Parks } = await import('./render/parks');
    parks = await Parks.load(here.id, { game, scene, models, compile: lms.onModel });
    Object.assign(api, { parks });
    if (parks) mapLayers.setParks(parks.blocks);
    // The open areas the map left empty: construction sites, car parks, verges, yards (render/plains.ts; ?noplains: off).
    const { Plains } = await import('./render/plains');
    void loadWild(here.id);
    if (!params.has('noplains')) plains = await Plains.load(here.id, { game, scene, cars: carLayer, compile: lms.onModel });
    Object.assign(api, { plains });
    if (plains) mapLayers.setPlains(plains.blocks);
    // The hillside pilot: houses on their platforms, retaining walls, stair walks (render/hillside.ts; ?nohill: off).
    const { Hillside } = await import('./render/hillside');
    if (!params.has('nohill')) hillside = await Hillside.load(here.id, { game, scene, climb: free.climb, refresh: (ids) => world.stream.refresh(ids), reload: () => (kit?.facade?.reload(), glass.reloadFacades()), rehang, cars: carLayer });
    Object.assign(api, { hill: hillside });
    // The pilot's houses now stand on their own platforms: lay the plinths again without them.
    if (hillside) void plinthsIn.then((p) => p?.build(game));
  });
  // Elevated stations' shells (render/aboveground.ts): roofs, walls, the storey under the
  // platforms, the climbing exits' canopies and bridges; loaded only where the map has one.
  let aboveG: import('./render/aboveground').AboveGround | null = null;
  void framesDrawn.then(async () => {
    if (!game.up_exits().length && !Array.from(game.under_features()).some((v, i) => i % 7 === 0 && v === 7)) return;
    const { AboveGround } = await import('./render/aboveground');
    aboveG = AboveGround.load(game, scene, lms.onModel);
    Object.assign(api, { above: aboveG });
  });
  // Planned stations at ground level: what stands in the open round their platforms (render/surfaceplan.ts).
  let surfacePl: import('./render/surfaceplan').SurfacePlans | null = null;
  // Planned stations over the street: their roofs, walls and cladding (render/aloftplan.ts).
  let aloftPl: import('./render/aloftplan').AloftPlans | null = null;
  void framesDrawn.then(async () => {
    const plans = JSON.parse((await stationPlansP) || '[]') as { surface?: unknown; floors: { role: string; y: number }[] }[];
    if (!plans.some((p) => !p.surface && p.floors.some((f) => f.role === 'platform' && f.y > 3))) return;
    const { AloftPlans } = await import('./render/aloftplan');
    aloftPl = new AloftPlans(plans, scene, lms.onModel);
    Object.assign(api, { aloftPlans: aloftPl });
  });
  void framesDrawn.then(async () => {
    const text = await stationPlansP;
    if (!text.includes('"surface"')) return;
    const { SurfacePlans } = await import('./render/surfaceplan');
    surfacePl = new SurfacePlans(JSON.parse(text) as unknown[], scene, game);
    Object.assign(api, { surfacePlans: surfacePl });
  });
  Object.assign(api, { track: { drop: async () => (await loadTrack()).drop(pv), state: () => track?.state() ?? null, hike: (m: number, side?: number) => track?.hike(m, pv, side), hikeTo: (s: number) => track?.hikeTo(s, pv), train: (dir: 1 | -1, dist?: number) => track?.spawnTrain(dir, undefined, undefined, dist) ?? null, breakPane: async () => (await loadTrack()).breakPane(pv), boxes: () => station.boxes, track: () => track, cam: () => camera.position.toArray() } });

  function collectStats() {
    const info = renderer.info;
    const perfMem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return {
      coverMs: bootTimes.find((b) => b[0] === '첫 그림(시작부터)')?.[1] ?? 0, // (the street on the screen, from the start)
      loadMs: Math.round(loadMs),
      /** Shader programs in line, with the driver, asked for so far; whether the picture still makes do without its own passes. */
      programs: [programLine.waiting, programLine.out, programLine.asked, post.plainly],
      firstFrameMs,
      loadPrograms,
      stationMs,
      stationSlowestMs: Math.round(stationBuild.slowest),
      fps: Math.round(fps),
      calls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      wasmMB: +(memory.buffer.byteLength / 1048576).toFixed(1),
      jsHeapMB: perfMem ? +(perfMem.usedJSHeapSize / 1048576).toFixed(1) : null,
      meshGpuMB: +(world.gpuBytes / 1048576).toFixed(2),
      signAtlasMB: +(signTexBytes / 1048576).toFixed(2),
      buildings: world.buildings,
      chunks: world.chunks,
      signs: signLayer.count,
      propPrims: game.prop_count(),
      propCells: props.cellCount,
      propMB: +(props.bytes / 1048576).toFixed(2),
      modelInstances: models.instances,
      cars: carLayer.visible,
      modelTexMB: +(models.texBytes / 1048576).toFixed(2),
      wires: street.wireSegments,
      crosswalks: street.crosswalks,
      lamps: street.lamps,
      postMB: +(post.bytes / 1048576).toFixed(1),
      texMB: +(tex.bytes / 1048576).toFixed(1),
      crowd: CROWD,
      people: people.visible,
      pixelRatio: renderer.getPixelRatio(),
      ...(kit ? (({ calls, tris, wireTris, buildings }) => ({ kitCalls: calls, kitTris: tris + wireTris, kitBuildings: buildings }))(kit.stats()) : {}),
    };
  }

  /** From the page's start to the end of the first frame drawn after loading (ms). */
  let firstFrameMs = 0;
  let mapFrames = 0;
  function frame(now: number) {
    requestAnimationFrame(frame);
    const elapsed = now - last;
    if (!pacer.tick(now, elapsed)) return;
    lastFrameMs = elapsed;
    if (now - saveT > 5000) {
      saveT = now;
      saveNow();
    }
    if (wheel.open) {
      wheelT += elapsed / 1000;
      // The mouse turned the view: undo it and point the wheel with the same movement.
      wheel.move(-(input.yaw - wheelYaw) / (0.0035 * settings.sens), (input.pitch - wheelPitch) / (0.0028 * settings.sens * (settings.invertY ? -1 : 1)));
      input.yaw = wheelYaw;
      input.pitch = wheelPitch;
      if (!input.held('Tab') || play.driving || play.state !== 'play') {
        const w = wheel.hide();
        if (w) {
          play.arsenal.cur = w;
          play.arsenal.reloadT = 0;
        } else if (wheelT < 0.22) play.arsenal.cycle(1); // a tap: the next weapon
      }
    }
    const realDt = Math.min(elapsed / 1000, 0.1);
    const dt = realDt * play.timeScale * (wheel.open ? 0.2 : 1) * (test.frozen ? 0 : 1);
    last = now;
    if (opts.open) {
      // Paused: the world stands still behind the settings screen.
      renderer.info.reset();
      post.render(scene, camera, env.grade);
      return;
    }
    fstats.push(elapsed);
    dynRes(elapsed, now);
    watchSlow(elapsed, now);
    fpsAcc += elapsed;
    fpsN++;
    if (fpsAcc > 500) {
      fps = (fpsN * 1000) / fpsAcc;
      fpsAcc = 0;
      fpsN = 0;
    }

    renderer.info.reset();
    input.mode = play.driving ? 'car' : 'foot';
    if (BENCH) {
      input.yaw += dt * 0.35;
      input.pitch = 0.55;
      input.dist = 38;
    }
    mark('start');
    input.update();
    let [fx, fz] = input.forward();
    let walkBits = 0;
    if (debugWalk) {
      // on the map's heading; in the car's frame (headings there are the map's less its own)
      const y = Math.atan2(-debugWalk.fx, -debugWalk.fz) - ride.yawOff;
      fx = -Math.sin(y);
      fz = -Math.cos(y);
      walkBits = BIT.FWD;
      if ((debugWalk.t -= dt) <= 0) debugWalk = null;
    }
    // The core's memory grows while ground cells stream in (last frame's stream update): views
    // into it go stale and must be taken again.
    if (pv.buffer !== memory.buffer || yv.byteOffset !== game.ped_y_ptr()) {
      pv = playerView();
      cv = crowdView();
      yv = pedYView();
    }
    if (backDown) {
      const b = backDown;
      if (Math.hypot(pv[0] - b.fx, pv[2] - b.fz) > 6 || play.driving) backDown = null;
      else if (stationReady) {
        backDown = null;
        station.ensure(b.x, b.z);
        game.place_under(b.x, b.z, b.y);
      }
    }
    // Which level he is on, height included: what everything near him asks (play/level.ts).
    level.update(ride.inside, !!bm.inside);
    if (level.place === 'street' && !play.driving && play.state === 'play') (upAt.x = pv[0]), (upAt.z = pv[2]), (upAt.t = 1);
    // Driving, police, wanted level, health (before the core step: it places the player).
    play.god = test.god;
    play.ghost = test.flying;
    play.update(dt, input.bits, { brake: input.held('Space') }, pv, cv, yv);
    mark('play');
    if (!test.flying) {
      provoke.update(dt, pv, cv, yv);
      resist.update(dt, pv);
    }
    mark('provoke');
    // Moving cars near the player are solid (pedestrians are handled in the core).
    {
      let n = 0;
      for (const c of play.driving ? play.solids() : [...traffic.cars, ...play.solids()]) {
        if (n >= moverBuf.length / 5 || Math.abs(c.x - pv[0]) > 25 || Math.abs(c.z - pv[2]) > 25) continue;
        // (the bus that can be walked into keeps the player out, or in, itself: sim/busride.ts)
        if (c === busRide.bus && !play.driving) continue;
        // (nor one the player stands on or is climbing onto: play/climb.ts)
        if (!play.driving && free.above(c)) continue;
        if (acts?.ignoreCar(c)) continue;
        // On a deck overhead or in a tunnel below: another road (or the street, from up there).
        if (!level.same(c.y, pv[1])) continue;
        // Street vehicles do not block a player below ground (only a bike taken down the stair does).
        if (pv[1] < -1.5 && !(c as { under?: boolean }).under) continue;
        const h = CAR_HALF[c.t];
        moverBuf.set([c.x, c.z, c.yaw, h[0], h[1]], n * 5);
        n++;
      }
      game.set_movers(moverBuf.subarray(0, n * 5));
    }
    // Aiming (right mouse held): the hero stands, faces the crosshair and raises the gun; a punch
    // roots him for its 0.6 s. Tased: flat on the ground, no control until it wears off.
    const aiming = !play.driving && !cab?.active && !heli?.active && !test.flying && !play.boarding && play.state === 'play' && play.stunT <= 0 && !tumble?.locked && input.mouseR && !phone.open && !wmap.open;
    aimK += ((aiming ? 1 : 0) - aimK) * Math.min(1, dt * 10);
    const bits = test.flying || play.stunT > 0 || tumble?.locked || play.heldT > 0 || aiming || play.punchT >= 0 || ride.busy || cab?.active || heli?.active || ride.heroSeat >= 0 || busRide.seat >= 0 || shop.open || shopping.open ? 0 : shopping.use.bits(input.bits | walkBits);
    // Automatic weapons keep firing while the button is held.
    if (input.mouseL && play.arsenal.spec.auto) fire();
    sub('pre.start');
    if (heroesOn && !play.driving && !ride.inside && !test.flying) heroDoors(game, free.climb, pv);
    if (!test.flying) free.pre(dt, pv);
    sub('pre.free');
    if (!test.flying) acts?.pre(dt, pv, input.bits);
    sub('pre.acts');
    moves.update(dt, pv[4], game.player_boost(), people.heroPhase, !play.driving && play.state === 'play' && play.stunT <= 0, pv[3]);
    if (glide) game.spawn(pv[0] + glide[0] * dt, pv[2] + glide[1] * dt);
    if (test.flying) flyStep(realDt);
    // In a bus: carried with it since the last frame (the view turns with it) before walking.
    if (!play.driving && !test.flying && play.state === 'play') busRide.pre(dt, pv, game, (a) => setYaw(input.yaw + a));
    mark('pre');
    crossings.pre();
    game.step(dt, bits, fx, fz);
    crossings.post();
    seats.update(dt);
    gather.update(dt, pv[0], pv[2]);
    people.spread(crowdView());
    stages?.update(pv[0], pv[2]);
    mark('core');
    if (!play.driving && !test.flying && play.state === 'play') busRide.post(dt, pv, game);
    if (!test.flying) free.post(dt, pv);
    play.onBus = busRide.aboard || !!heli?.active;
    play.aloft = heli?.seated ?? false;
    if (!test.flying) acts?.post(dt, pv, aiming);
    // the card's clips before the first tap on a bus (stations warm them at the gates)
    if (!busCardWarm && busRide.door[0] > 0.5) {
      busCardWarm = true;
      card.warm();
    }
    // Flown (or being boarded): the player goes where the helicopter is.
    if (heli && !test.flying) {
      const idle = wheel.open || phone.open || wmap.open;
      heli.update(dt, pv, idle ? 0 : input.bits, !idle && input.held('Space'), !idle && (input.held('ControlLeft') || input.held('ControlRight')), input.yaw);
    }
    // Past the Han's rail or off a bridge: the bank, the water, a car going in (play/swim.ts).
    if (!test.flying) river?.update(dt, pv, wheel.open ? 0 : input.bits, fx, fz, input.held('ControlLeft') || input.held('KeyC'), input.held('Space'), ride.busy || busRide.aboard || !!heli?.active, camera);
    if (!track && stationReady && game.underground()) void loadTrack();
    if (!test.flying) track?.update(dt, pv, wheel.open ? 0 : input.bits, fx, fz);
    if (doorsDirty) {
      // Doors the crowd goes in at: open shops (just in front of the fascia sign) and stair tops.
      doorsDirty = false;
      const d: number[] = [];
      for (const { g } of openNow) d.push(g.x + Math.sin(g.yaw) * 0.6, g.z + Math.cos(g.yaw) * 0.6, 0);
      for (const [x, z] of stairTops) d.push(x, z, 1);
      game.crowd_set_doors(new Float32Array(d));
      streetKinds.setDoors(d);
    }
    {
      // Pedestrians who went down a subway stair: the station's walkers carry on as them.
      const ev = game.crowd_events();
      for (let k = 0; k + 3 < ev.length; k += 4)
        if (ev[k + 1] === 1) commuters.enter(ev[k], ev[k + 2], ev[k + 3]), crowdLog.down++;
        else if (ev[k + 1] === 2) regard.aside(ev[k], cv, yv);
        else crowdLog.other++;
    }
    {
      const cl = ride.clamp(pv[0], pv[2]);
      if (cl) game.place_player(cl[0], cl[1], pv[3], pv[4]);
      // In and out of a train through its open doors: only the frame the player is simulated in
      // changes (the car's room or the station), nothing on screen moves.
      if (!play.driving && !test.flying && play.state === 'play') ride.handover(game, pv, input.yaw, setYaw, dt);
    }
    mark('step');
    // Sound: drain the game's events, then the continuous voices (engine, siren, steps, radio).
    for (const e of play.events) audio.event(e.k, e.v);
    play.events.length = 0;
    for (const e of moves.events) audio.event(e);
    moves.events.length = 0;
    if (lastStars > 0 && play.stars === 0 && play.state === 'play') audio.event('lost');
    lastStars = play.stars;
    {
      const c = play.car;
      let siren: { d: number; pan: number } | null = null;
      for (const p of play.police) {
        const d = Math.hypot(p.x - pv[0], ((p as { y?: number }).y ?? 0) - pv[1], p.z - pv[2]);
        if (d < 160 && (!siren || d < siren.d)) {
          // Pan: the car's bearing against the camera's right-hand side.
          const ang = Math.atan2(p.x - camera.position.x, p.z - camera.position.z) - (input.yaw + Math.PI);
          siren = { d, pan: -Math.sin(ang) };
        }
      }
      audio.update(dt, {
        car: c ? { t: c.t, v: c.v, throttle: play.throttle, brake: play.brakeHeld, steer: play.steerIn, slip: (c as { slip?: number }).slip ?? 0 } : null,
        // (an elevated station stands in the open: the city is heard there)
        onFoot: !c && play.state === 'play' ? { speed: pv[4], phase: people.heroPhase, under: (game.underground() && pv[1] < 0.5) || !!bm.inside } : null,
        siren: play.stars > 0 ? siren : null,
        traffic: traffic.cars.length / 72,
        under: (game.underground() && pv[1] < 0.5) || !!bm.inside,
        horn: !!c && input.held('KeyE'),
        ...rotorHeard(),
      });
      // The street's recordings (audio/street.ts): fetched once the sound runs and the effects are in.
      if (audio.ctx && !streetAsked && audio.clip('eng_bus') && !params.has('nostreetsound')) {
        streetAsked = true;
        void import('./audio/street').then((m) => (streetSound = new m.StreetAudio(audio, { traffic, wall: (x, z, r) => game.contact_at(x, z, r)[0] === 1, weather: () => weatherLife.sound }))).catch((e) => console.warn('[street sound]', e));
      }
      streetSound?.update(dt, {
        x: pv[0], y: pv[1], z: pv[2], cam: input.yaw + Math.PI, hour: hours, doy: climate.doyAt(climate.t), temp: climate.air.temp,
        rain: climate.air.rate * (1 - climate.air.snowShare), roofed, under: (game.underground() && pv[1] < 0.5) || ride.inside || !!bm.inside,
        car: !!c || !!busRide.bus, room: free.room(), crowd: cv, people: people.active,
      });
      const h = play.heli;
      let aim = null;
      if (h) {
        // The beam stops at the first roof or wall between the helicopter and where it points.
        const ax = play.heliAim.x, az = play.heliAim.z, ay = game.ground_y(ax, az);
        const k = game.underground() ? 1 : game.camera_clear(h.x, h.y - 1, h.z, ax, ay, az);
        aim = { x: h.x, y: h.y, z: h.z, yaw: h.yaw, tx: h.x + (ax - h.x) * k, ty: h.y + (ay - h.y) * k, tz: h.z + (az - h.z) * k };
      }
      play.gear.update(dt, now / 1000, aim, env.night.value);
      const car = play.car, below = game.underground() && pv[1] < 0.5;
      space.update(dt, {
        place: ride.inside || busRide.bus ? 'cabin' : below || bm.inside ? 'hall' : roofed ? 'tunnel' : car && car.t < 10 ? 'cabin' : 'open',
        walls: skyOpen?.walls(pv[0], pv[2], camera.position.y) ?? 0.4,
        speed: car ? Math.abs(car.v) : 0, open: !!car && car.t >= 10, wet: climate.ground.wet,
      });
    }
    if (pv.buffer !== memory.buffer || yv.byteOffset !== game.ped_y_ptr()) {
      pv = playerView();
      cv = crowdView();
      yv = pedYView();
    }
    level.update(ride.inside, !!bm.inside); // (he has moved: down a stair, off a train)
    const px = pv[0];
    // (in a bus the hero and the camera stand on its floor; the core keeps him on the road)
    const py = pv[1] + busRide.lift;
    const pz = pv[2];
    // The stations' trains and the ride move before anything is drawn round them (the player in a
    // car is drawn where the car is now). In the station: no sun or sky, cool white even light
    // from the ceiling lines.
    const riding = ride.inside;
    // (in an elevated station the core walks its spaces as it does a station's under the street,
    // but it stands in the open: the sky, the sun and the weather stay)
    const aloft = game.underground() && !riding && py > 0.5;
    // (flying in the ground between the stations: the tunnels' light, and the stations drawn)
    const sunk = test.flying && test.pos.y < -1.5;
    const under = (game.underground() && !aloft) || riding || sunk;
    const inside = !!bm.inside;
    // Streaming and traffic follow the door while the player is down in a black market, and the
    // train's place on the line while riding.
    const rp = ride.pos();
    const sx = bm.inside ? bm.inside.x : rp ? rp.x : px, sz = bm.inside ? bm.inside.z : rp ? rp.z : pz;
    // Down a street stair (still open to the sky) the station's light already takes over: the
    // flight is lit by its own fittings, not left in the night.
    // (the Han's banks and the streams' channels lie as deep, in the open: the day stays as it is there)
    const lowland = py < -0.2 && ((han?.sdf(px, pz) ?? -1) > 0 || streamAt(px, pz));
    const stairK = lowland ? 0 : Math.min(1, Math.max(0, -py / 2.5));
    if (ride.inside && !cabLoad) loadCab();
    cab?.pre(dt, pv, input.held('KeyW') && !phone.open && !wmap.open, input.held('KeyS') && !phone.open && !wmap.open);
    station.update(dt, under, sx, sz, free.up);
    ride.hour = hours;
    {
      // The service day: trains until the last one, none till the first (sim/metrotime.ts).
      const today = dayType(dayIndex), before = dayType((dayIndex + 6) % 7);
      const run = metroState(hours, today, before).trains, gap = Math.abs(hours - servedAt), flow = Math.min(gap, 24 - gap) < 0.35;
      ride.day = hours < 4 ? before : today;
      if (run !== ride.serving) {
        if (run) commuters.clear();
        else if (flow) commuters.sendHome();
        else commuters.clear();
      }
      // (the clock set by hand: the station as it is at that hour, not the old hour's crowd)
      else if (!flow) commuters.clear();
      ride.serving = run;
      station.serve(run, flow);
      servedAt = hours;
    }
    ride.update(dt, px, py, pz);
    cab?.update(dt);
    for (const t of ride.toasts) hud.toast(t, 3400);
    ride.toasts.length = 0;
    for (const k of ride.sounds) audio.event(k, 0.75);
    ride.sounds.length = 0;
    for (const c of ride.cues) audio.announce.cue(c);
    ride.cues.length = 0;
    // Where the player is drawn and what the world round them follows: in a train car the core
    // has them in the car's own room, drawn at the car's real place.
    const wpv = ride.worldOf(px, py, pz, pv[3]);
    const wpx = wpv.x, wpy = wpv.y, wpz = wpv.z, wyaw = wpv.yaw;
    if (aiming) game.place_player(px, pz, input.yaw + Math.PI, 0);
    const wspec = play.arsenal.spec;
    people.heroAction =
      play.punchT >= 0
        ? { clip: 'punch', u: play.punchT / 0.6, w: 1 }
        : aimK > 0.01 && wspec.ranged
          ? { clip: 'aim', u: (now / 2000) % 1, w: aimK }
          : play.staggerT > 0
            ? // Knocked off balance by a jab or a shove: arms thrown out for a moment.
              { clip: 'flail', u: 0.3 + (0.45 - play.staggerT), w: 0.45 * Math.sin((play.staggerT / 0.45) * Math.PI) }
            : null;
    river?.pose();
    acts?.pose();
    // What draws the eyes of passers-by: landmarks, flashing lamps, anything burning.
    people.interests.length = 0;
    for (const l of lms.list) if (Math.abs(l.x - px) < 220 && Math.abs(l.z - pz) < 220) people.interests.push({ x: l.x, z: l.z, r: 75, up: true, duty: 0.3 });
    if (play.stars > 0) for (const c of play.police) people.interests.push({ x: c.x, z: c.z, r: 32, duty: 0.85 });
    for (const c of play.wrecks) if ((c.fireT ?? 0) > 0 && !c.burnt) people.interests.push({ x: c.x, z: c.z, r: 40, duty: 0.95 });
    shopping.clerks.scene = provoke.scene;
    shopping.update(dt, station.shops, wpx, wpy, wpz, { free: !play.driving && !play.boarding && play.state === 'play' && play.stunT <= 0 && play.heldT <= 0 && !aiming && play.punchT < 0 && ride.heroSeat < 0 && !moves.busy, yaw: pv[3], floor: py });
    // The card's reach and reader line; the fare gates (taps, flaps, evasion, machines).
    if (stationReady && !gates.ready) gates.init(station);
    station.showAll = sunk;
    card.frame(dt);
    if (!test.flying) gates.update(dt, px, py, pz, game.underground(), riding);
    game.set_crowd_hour(hours);
    life.update(dt, cv);
    regard.update(dt, pv, input.yaw + Math.PI, cv, yv);
    {
      // Ragdolls: everyone lying this frame, the protagonist's stand-in included (it follows him
      // until he goes down, then he follows it: the camera stays on the body).
      const hb = people.heroBody;
      if (!hb.rag) Object.assign(hb, { x: wpx, y: wpy, z: wpz, yaw: wyaw, v: pv[4] });
      if (!riding) tumble?.frame(dt, hb, pv);
      hb.down = people.heroDown && !riding;
      (hb as { under?: boolean }).under = game.underground();
      rag.update(dt, [...play.walkers(), hb]);
      for (const t of rag.thuds) play.victims.events.push({ k: 'thud', x: t.x, z: t.z, v: t.v });
      if (hb.rag && hb.rag.rise < 0 && !riding) game.place_player(hb.x, hb.z, hb.yaw, 0);
      mark('ragdoll');
    }
    // (seen from his own eyes he faces where he looks: only his legs know he steps aside)
    if (ride.inside !== rideStep >= 0) rideStep = ride.inside ? (camStep === EYES ? RIDE_VIEWS.length - 1 : 0) : -1;
    const viewStep = cab?.mode ?? rideStep; // (5, 6: from the train's cab)
    const eyes = !cab?.driving && (rideStep >= 0 ? rideStep === RIDE_VIEWS.length - 1 : camStep === EYES) && !BENCH && !test.flying && play.state === 'play' && !people.heroDown && !tumble?.onBody && (!river || river.mode === 'off');
    people.update(dt, wpx, wpy, wpz, eyes && !play.car ? input.yaw + Math.PI + ride.yawOff : wyaw, pv[4], cv, yv, camera);
    {
      // (the mouth a little under the eye of the rest pose)
      if (!heroMouthY) heroMouthY = people.heroRest().eye.y - 0.08;
      breath.setView(renderer.domElement.height * post.scale, camera.fov);
      const hero = play.car || busRide.bus || test.flying || play.state !== 'play' ? null : { x: wpx, y: wpy + heroMouthY, z: wpz, yaw: wyaw, speed: pv[4] };
      breath.update(dt, climate.air, under || inside || riding, camera.position, env.night.value, cv, yv, Math.min(people.active, cv.length >> 2), hero);
    }
    if (drift && !under && !inside && !riding) {
      const cx = camera.position.x, cz = camera.position.z;
      if ((driftAt -= dt) <= 0) {
        driftAt = 1.5;
        driftTrees = vegTrees(cx, cz, 24);
      }
      const w = Math.min(9, climate.air.wind * 0.7);
      driftWind.set(Math.cos(climate.air.windTo) * w, Math.sin(climate.air.windTo) * w);
      driftWheels.length = 0;
      const wet = env.surface.uWet.value * (1 - Math.min(1, env.surface.uSnow.value));
      const at = (c: { x: number; y?: number; z: number; yaw: number; t: number }, vx: number, vz: number, slide: number) => {
        const h = CAR_HALF[c.t];
        driftWheels.push({ x: c.x, y: c.y ?? 0, z: c.z, vx, vz, half: h[0], long: h[1], yaw: c.yaw, slide });
      };
      if (play.car) {
        const c = play.car as typeof play.car & { vx?: number; vz?: number; slip?: number };
        const s = Math.sin(c.yaw), k = Math.cos(c.yaw);
        at(c, c.vx ?? s * c.v, c.vz ?? k * c.v, THREE.MathUtils.smoothstep(c.slip ?? 0, 2.5, 7));
      }
      if (wet > 0.15)
        for (const c of traffic.cars) {
          if (Math.abs(c.x - cx) > 55 || Math.abs(c.z - cz) > 55 || dt <= 0) continue;
          // (traffic keeps no velocity: from where it stood a frame ago)
          const p = driftWas.get(c), vx = p ? (c.x - p[0]) / dt : 0, vz = p ? (c.z - p[1]) / dt : 0;
          if (p) (p[0] = c.x), (p[1] = c.z);
          else driftWas.set(c, [c.x, c.z]);
          if (vx * vx + vz * vz < 2500) at(c, vx, vz, 0);
        }
      driftLight.copy(env.sun.color).multiplyScalar(0.16 + 0.42 * (1 - env.night.value));
      drift.update(dt, camera.position, driftTrees, vegFall, driftWind, driftWheels, wet, driftLight, driftFloor);
    }
    snowTracks?.update(!under && !inside && !riding, climate.ground.snow, pv[0], pv[1], pv[2], cv, yv, people.active, [traffic.cars, play.movers(), play.car ? [play.car] : []], play.car || busRide.bus ? null : { yaw: pv[3], phase: people.heroPhase, v: pv[4] });
    card.afterPeople();
    {
      camera.getWorldDirection(aimDir);
      const show = !play.driving && !play.boarding && play.state === 'play' && play.stunT <= 0 && !test.flying;
      const w = play.arsenal.cur;
      held.update(w === 'fist' ? null : w, wpx, wpy, wpz, wyaw, aimK > 0.6 && wspec.ranged, Math.asin(THREE.MathUtils.clamp(aimDir.y, -1, 1)), 1, !show || !!acts?.hideHeld, acts?.swing(w) ?? -1);
    }
    mark('people');

    const nextHours = (hours + (dt / 120) * (acts?.clockK ?? 1) * test.rate) % 24; // 2 real seconds = 1 game minute (48-minute day, as in the GTA series)
    if (nextHours < hours - 12) {
      dayIndex = (dayIndex + 1) % 7;
      climate.nextDay();
    }
    hours = nextHours;
    // The air and the ground for this moment, handed to the sky, the precipitation and the surfaces.
    climate.tick(hours, dt);
    env.setAir(climate.air, climate.ground, climate.flash, climate.doyAt(climate.t));
    updateVeg(climate.doy);
    precip.setAir(climate.air.rate, climate.air.snowShare, climate.air.wind, climate.air.windTo);
    updateTopSnow(under);
    // (under a deck or a viaduct station: out of the rain, still hearing it)
    if ((roofedT -= dt) < 0) (roofedT = 0.25), (roofed = level.covered || !!free.climb.on?.shiny);
    weatherLife.update(dt, hours, { cover: game.underground() || ride.inside || bm.inside ? 1 : roofed ? 0.5 : 0, car: !!play.car || !!busRide.bus, walk: play.car ? 0 : pv[4], night: env.night.value > 0.5 });
    // Street crowd and traffic follow the hour (living population and traffic survey data).
    // A benchmark keeps them full so frame times stay comparable.
    if ((streetT -= dt) <= 0) {
      streetT = 0.5;
      const [mx, mz] = mapAt();
      people.costumeAt = (x, z) => streetKinds.hanbok(x, z, hours);
      const k = streetCrowd(streetKinds.at(mx, mz), hours, dayType(dayIndex));
      if (k.crowd !== busyK.crowd || k.press !== busyK.press) {
        if (Math.abs(k.crowd - busyK.crowd) > 0.05) densityAt = -1;
        busyK = k;
        game.set_crowd_press(k.press);
      }
    }
    if (Math.abs(hours - densityAt) > 0.05 || densityAt < 0 || test.crowd !== crowdHeld) {
      densityAt = hours;
      crowdHeld = test.crowd;
      const dtp = dayType(dayIndex);
      const active = BENCH ? CROWD : test.crowd !== null ? Math.min(CROWD_POOL, Math.round(CROWD * test.crowd)) : Math.round(CROWD * busyK.crowd * streetActivity(regionAtPlayer(), hours, dtp) * weatherLife.crowdK);
      game.set_crowd_active(active);
      people.active = active;
      traffic.target = BENCH ? Infinity : 120 * Q.traffic * trafficLevel(regionAtPlayer(), hours, dtp);
    }
    // Shop shutters every 10 game minutes (a flush rebuilds the instance buffers).
    if (modelsLoaded && (Math.abs(hours - shuttersAt) > 1 / 6 || shuttersAt < 0)) {
      shuttersAt = hours;
      updateShutters(hours);
    }
    mark('misc');
    env.setTime(hours);
    updateNightMix(hours); // lit windows and open shops by the hour (render/nightlight.ts)
    if (rp) env.follow(rp.x, rp.z); // (the car's room is off the map: the sky and the shadows go with the train)
    else env.follow(px, pz);
    mark('env');
    play.sheltered = riding;
    play.inMarket = !!bm.inside;
    play.riding = riding;
    {
      // seated on the train: the hero sits (his body stays where the core has him, in front of the seat)
      const sp = ride.seatPose();
      if (sp) {
        const q = ride.worldOf(sp.x, sp.y, sp.z, sp.yaw);
        people.heroSeat = { x: q.x, y: q.y, z: q.z, yaw: q.yaw, sit: true, lean: sp.lean };
      }
      else if (busRide.seatPose()) people.heroSeat = { ...busRide.seatPose()!, sit: true };
      else if (free.seatPose()) people.heroSeat = { ...free.seatPose()!, sit: true };
      else if (acts?.seatPose()) people.heroSeat = { ...acts.seatPose()!, sit: true };
      else if (people.heroSeat && (people.heroSeat as { sit?: boolean }).sit) people.heroSeat = null;
    }
    focusGroundHoles(px, pz);
    overpass?.focus(px, pz);
    laneMarks?.update(px, pz, camera.fov, renderer.domElement.height);
    streetSigns?.update(px, pz);
    surfDecals?.update(px, pz);
    railway?.update(px, pz);
    streams?.update(dt, px, pz, elapsed);
    if (streams) {
      // over a parapet into a stream's bed, and wading there
      const fell = game.take_fall();
      if (fell > 0 && play.state === 'play') {
        const dmg = fallDamage(fell);
        if (dmg > 0) (play as unknown as { damage(n: number, soak: number): void }).damage(dmg, 0);
      }
      const wet = py < -1 ? game.stream_wade(px, pz) : 0;
      if (wet > 0.05 && river) {
        const v = pv[4];
        if (fell > 1) {
          river.fx.splash(px, py + wet, pz, 0.9);
          river.snd.splash(0.5);
        }
        wadeT -= dt * Math.max(0, v);
        if (v > 0.4 && wadeT <= 0) {
          wadeT = 0.75;
          river.fx.splash(px, py + wet, pz, 0.1 + 0.03 * v);
          river.snd.splash(0.08);
        }
      }
    }
    // Rain: ripple clock for the wet ground, and water on the lens (exposed to the sky only;
    // in a car it builds with speed, on foot a light drizzle of beads; dries off under cover).
    SURFACE.uTime.value = (performance.now() / 1000) % 1000;
    serviceClock.value = SURFACE.uTime.value;
    const lampCones = scene.userData.lampCones as THREE.Object3D | undefined;
    if (lampCones) {
      lampCones.visible = env.night.value > 0.05 && !under;
      if (lampCones.visible) updateLampCones(camera.position.x, camera.position.z);
    }
    {
      // (drops on the lens by how hard it rains; snow does not wet it)
      const fall = climate.air.rate * (1 - climate.air.snowShare);
      const raining = fall > 0.2 && !roofed && !under && !inside && !riding && py > -1;
      const hard = 0.35 + 0.65 * THREE.MathUtils.smoothstep(fall, 0.2, 6);
      const kmh = play.car ? Math.abs(play.car.v) * 3.6 : 0;
      const speedMix = Math.min(1, Math.max(0, (kmh - 20) / 100));
      const target = raining ? (play.car ? 0.35 + 0.65 * speedMix : 0.22) * hard : 0;
      const rate = target > post.lens.wet ? 1.2 : 0.35;
      post.lens.wet += (target - post.lens.wet) * -Math.expm1(-rate * Math.min(dt, 0.25));
      if (target === 0 && post.lens.wet < 0.002) post.lens.wet = 0;
      post.lens.phase = (post.lens.phase + dt * (0.9 + 2.4 * post.lens.wet)) % 1000;
    }
    // Train sounds: heard on the platform, faintly from the concourse, not from the street.
    for (const e of station.events) {
      if (e.k === 'trainIn' && e.last && e.x !== undefined && under && !ride.inside && Math.hypot(e.x - px, (e.z ?? 0) - pz) < 110) hud.toast('지금 들어오는 열차가 마지막 열차입니다', 4200);
      // the other hall's trains are 300 m away down the transfer passage: not heard
      const far = e.x === undefined ? 0 : Math.hypot(e.x - px, (e.z ?? 0) - pz);
      const k = (py < -9 || aloft ? 1 : under ? 0.3 : 0) * Math.max(0, Math.min(1, 1.6 - far / 120));
      if (k > 0) audio.event(e.k, k);
      if (e.k === 'doorOpen' && e.x !== undefined) commuters.doors(e.x, e.z ?? 0, e.i);
    }
    station.events.length = 0;
    audio.announce.update({ station, ride, px: wpx, py: wpy, pz: wpz });
    commuters.maxAgents = Math.round(CROWD * 0.4);
    commuters.target = BENCH ? 0 : Math.min(1000, stationCrowd(hours, dayType(dayIndex), dayType((dayIndex + 6) % 7), Math.max(0.3, Math.min(1.5, CROWD / 700)) * (test.crowd ?? 1)));
    // (not before the gate lines are known: a route made without them goes through the barriers)
    if (gates.ready) commuters.update(dt, wpx, wpy, wpz);
    mark('commuters');
    // (down a black market's stair the light follows the depth: the street stays lit at the door)
    // (a train out over the street, from an elevated station: daylight)
    const openRide = riding && (rp?.y ?? -10) > -1.5;
    underK = riding && !openRide ? 1 : underK + ((bm.here ? bm.underK : under && !openRide ? 1 : stairK) - underK) * Math.min(1, dt * 3);
    if (underK > 0.002) {
      const k = underK;
      env.sun.intensity *= 1 - k;
      env.hemi.color.lerp(UNDER_SKY, k);
      env.hemi.groundColor.lerp(UNDER_GROUND, k);
      env.hemi.intensity = THREE.MathUtils.lerp(env.hemi.intensity, 1.28, k);
      // (little of the sky's light: these rooms were lit while it came from straight above alone)
      scene.environmentIntensity = THREE.MathUtils.lerp(scene.environmentIntensity, 0.12, k);
    }
    if (riding && ride.inK > 0.001) {
      // In the car with its doors shut: two lines of white tubes over cream panels, an even bright
      // light (eased in from the station's as the doors close, and back as they open).
      // (out over the street the day outside its windows keeps its light, all of it for a view from outside)
      const k = ride.inK * (openRide ? (viewStep === 3 || viewStep === 4 ? 0 : 0.45) : 1);
      env.sun.intensity *= 1 - k;
      env.hemi.color.lerp(CAR_SKY, k);
      env.hemi.groundColor.lerp(CAR_GROUND, k);
      env.hemi.intensity = THREE.MathUtils.lerp(env.hemi.intensity, 1.35, k);
      scene.environmentIntensity = THREE.MathUtils.lerp(scene.environmentIntensity, 0.11, k);
    }
    if (bm.here && bm.underK > 0.001) {
      // The basement (lit in its own shaders): the people down there get a murky warm bounce.
      const k = bm.underK;
      env.hemi.color.lerp(BM_SKY, k);
      env.hemi.groundColor.lerp(BM_GROUND, k);
      env.hemi.intensity = THREE.MathUtils.lerp(env.hemi.intensity, 0.95, k);
      scene.environmentIntensity = THREE.MathUtils.lerp(scene.environmentIntensity, 0.035, k);
    }
    fill.position.set(px + Math.sin(input.yaw) * 2.0, Math.max(0, py) + 3.2,pz + Math.cos(input.yaw) * 2.0);
    fill.intensity = env.night.value * 5;
    // A zero-intensity light still costs every lit pixel: drop it in daylight.
    fill.visible = env.night.value > 0.01;
    if (world.spill) world.spill.visible = fill.visible;

    // A fence at every black-market door: stop a stolen vehicle there and he names a price.
    fenceCd = Math.max(0, fenceCd - dt);
    {
      const s = play.driving && level.street ? bm.siteNear(px, pz, 13) : null;
      if (s && !fenceSite) {
        const q = play.fenceQuote();
        hud.toast(q ? `철문 안에서: "그 차, ₩${q.toLocaleString('ko-KR')} 쳐 줄게." · 세우고 G` : '철문 안에서: "그런 건 안 받아."', 3000);
      }
      fenceSite = !!s;
    }
    market.update(dt, px, pz);
    delivery.update(dt, px, pz, py);
    mark('apps');
    // The black markets' doors are found once the stations are open (their basements must miss
    // the stations' spaces, and the station build reads the core's spaces before that).
    if (stationReady && !bm.ready && !bmSearch) {
      // The door search runs in ~4 ms slices between frames (one pass stalls a frame on the full
      // map); not tied to the frame rate, so a slow frame does not hold it up.
      const g = (bmSearch = siteSearch(game, mmData.buildings, traffic.lanes, entrances));
      const step = () => {
        const t0 = performance.now();
        let r = g.next();
        while (!r.done && performance.now() - t0 < 4) r = g.next();
        if (r.done) bm.setup(r.value);
        const d = performance.now() - t0;
        bm.setupMs += d;
        bm.setupMaxMs = Math.max(bm.setupMaxMs, d);
        if (!r.done) setTimeout(step, 0);
      };
      step();
    }
    bm.update(dt, px, py, pz, now, game.underground(), 1 - env.night.value, camera);
    mark('bm');
    guard.pp = { x: px, y: py, z: pz };
    guard.update(dt, aiming, camera, window.innerWidth, window.innerHeight);
    fac.update(px, pz, env.night.value, now / 1000);
    turns.begin();
    askPrograms(3);
    sub('sites.fac');
    if (plinths) turns.run('plinths', dt, () => plinths!.update(px, pz));
    if (complexes) turns.run('complexes', dt, (d) => complexes!.update(d, px, pz));
    sub('sites.complexes');
    if (aboveG) turns.run('aboveG', dt, () => aboveG!.update(rp ? rp.x : px, rp ? rp.z : pz));
    if (surfacePl) turns.run('surfacePl', dt, () => surfacePl!.update(rp ? rp.x : px, rp ? rp.z : pz));
    if (aloftPl) turns.run('aloftPl', dt, () => aloftPl!.update(rp ? rp.x : px, rp ? rp.z : pz));
    sub('sites.aboveground');
    if (fuel) turns.run('fuel', dt, (d) => fuel!.update(d, px, pz));
    if (uses) turns.run('uses', dt, (d) => uses!.update(d, px, pz, env.night.value));
    sub('sites.uses');
    if (parks) turns.run('parks', dt, (d) => parks!.update(d, px, pz));
    if (plains) turns.run('plains', dt, (d) => plains!.update(d, px, pz));
    sub('sites.parks');
    if (hillside) turns.run('hillside', dt, (d) => hillside!.update(d, px, pz));
    if (campus) turns.run('campus', dt, (d) => campus!.update(d, px, pz, env.night.value));
    if (palace) turns.run('palace', dt, () => palace!.update(px, pz, env.night.value));
    if (places) turns.run('places', dt, (d) => places!.update(px, pz, env.night.value, d));
    if (assembly) turns.run('assembly', dt, () => assembly!.update(px, pz, env.night.value));
    sub('sites.campus');
    turns.run('lms', dt, () => lms.update(px, pz, env.night.value));
    if (heroes) turns.run('heroes', dt, () => heroes!.update(px, pz, env.night.value, py));
    mark('sites');
    // Breakable glass: blasts break panes, debris falls, the marks follow the camera; the clips load
    // some time after the start (never with the first screen).
    for (const b of play.blasts) glass.blast(b.x, b.y, b.z, b.r);
    glass.update(dt, camera.getWorldPosition(glassCam), pv[0], pv[2]);
    glassSnd.update(dt);
    if (now > 20000) glassSnd.load();
    blasts.update(dt);
    // (a blast aboard a train is in the car's room: drawn where the car is; the train stops at the next station)
    if (play.blasts.length && riding) track?.blastAboard();
    for (const b of play.blasts) {
      const w = ride.worldOf(b.x, b.y, b.z, 0);
      blasts.spawn(w.x, w.y, w.z, b.r);
      // Pieces torn off what blew up, and the heave of the bodies (render/debris.ts, jolt.ts).
      const src = b.car ? { half: CAR_HALF[b.car.t], yaw: b.car.yaw, paint: b.paint ?? b.car.color, big: b.car.t === 5 || b.car.t === 4 } : undefined;
      (debris ??= new Debris(scene)).burst(w.x, w.y, w.z, b.r, src);
      jolt.blast(w.x, w.z, b.r, b.car);
    }
    if (debris) {
      debrisWorld.player = !play.car && !game.underground() ? { x: pv[0], y: pv[1], z: pv[2] } : null;
      debris.update(dt, debrisWorld);
    }
    play.blasts.length = 0;
    for (const f of play.smoke) blasts.puff(f.x, f.y, f.z, f.k);
    play.smoke.length = 0;
    blasts.setCharges(riding ? play.charges.map((c) => ({ ...ride.worldOf(c.x, c.y, c.z, c.yaw) })) : play.charges, now);
    cashFx.update(play.victims.cash, now);
    bulletFx.update(dt, camera);
    phone.setTime(hours);
    mark('light');
    props.update(sx, sz, dt);
    mark('props');
    models.update(sx, sz);
    mark('models');
    models.setNight(env.night.value);
    signals.update(dt);
    if (!noTraffic && !trafficFrozen && !test.held) traffic.update(dt, sx, sz, cv, py);
    overpass?.liftCars(game, traffic.cars);
    busRide.taken = play.busTaken;
    const drawn = busRide.view([...(noTraffic ? showCars : showCars.length ? [...traffic.cars, ...showCars] : traffic.cars), ...play.movers()], dt);
    jolt.apply(drawn, dt); // blast heave, for drawing only (undone after the cars are drawn)
    // Drivers and passengers follow the cars' new positions.
    visitors?.update(dt, wpx, wpy, wpz, [-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]]);
    const walkersNow = [...ride.view(play.walkers()), ...market.walkers(), ...bm.walkers(), ...ride.walkers(), ...commuters.walkers(wpx, wpy, wpz), ...(wpy < -0.3 || aloft ? shopping.clerks.walkers(wpx, wpy, wpz) : free.walkers()), ...gather.walkers(wpx, wpy, wpz), ...(visitors?.walkers() ?? []), ...(acts?.walkers() ?? [])];
    people.addWalkers(dt, walkersNow, camera);
    SALOON.value = env.night.value;
    const ridersOf = (d: number) => people.addRiders(d, riderBuf, free.riders(riderBuf, ride.riders(riderBuf, riders(drawn, camera.position.x, camera.position.z, riderBuf))), camera);
    ridersOf(dt);
    carried.update();
    extras?.update();
    mark('traffic');
    const carsNow = people.pushers.length ? [...drawn, ...life.pushed()] : drawn;
    carsShown = () => (carLayer.update(px, pz, carsNow, env.night.value, camera), people.addWalkers(0, walkersNow, camera), ridersOf(0), carried.update(), extras?.update());
    carLayer.update(px, pz, carsNow, env.night.value, camera);
    jolt.restore();
    // Headlamp beams and tail glow on the road by night (made after the first frames: no new first-frame program).
    // 높음·최상: the nearest cars' low beams are real lights; their painted pools give way.
    if (headBeams()) {
      updateHeadBeams(drawn, camera.position, camera.getWorldDirection(beamFwd), env.night.value, under, dt);
      const tb = (carLayer as unknown as { beam?: THREE.Object3D }).beam;
      if (tb) tb.visible = false; // the layer's own pool sprite (the painted pools stand in for the far cars)
    }
    if (frameCount > 60 && !tumbleLoad) loadTumble();
    if (frameCount > 30) carLightsFor(scene, env.night).update(drawn, camera.position.x, camera.position.z, undefined, headBeams() ? beamShare : undefined);
    mark('cars');
    // In a car the camera sits higher and further back, and swings round behind it when moving.
    const pc = play.car;
    if (pc) {
      // (behind the way the car is going: a slide or a spin does not whip the view round)
      if (eyes) input.yaw += Math.atan2(Math.sin(pc.yaw - eyeCar), Math.cos(pc.yaw - eyeCar));
      else input.yaw = chaseYaw(pc, input.yaw, dt);
      eyeCar = pc.yaw;
      input.dist = (7.5 + Math.min(Math.abs(pc.v), 30) * 0.08 + (pc.t === 5 ? 4 : pc.t === 4 ? 1.5 : 0)) * CAR_K[camStep];
    } else if (heli?.flying) {
      if (eyes) input.yaw += heli.dyaw;
      else input.yaw = heli.chase(input.yaw, dt);
      input.dist = (heli.now!.kind === 'fire' ? 21 : 15.5) * CAR_K[camStep];
    } else if (!BENCH) input.dist = FOOT_DIST[camStep] * (bm.inside ? 0.7 : riding ? 1 - 0.5 * ride.inK : busRide.camK);
    // On foot: the camera follows a jump part of the way, bobs with a sprint and dips on landing.
    // (a fall from high up: all the way, the camera with it)
    const high = pc ? 0 : Math.max(0, moves.lift - 3);
    const lift = pc ? 0 : Math.max(0, moves.lift - high) * 0.6 + high + moves.bob - moves.kick;
    camTarget.set(px, 1.45 + py + (pc ? 0.3 : 0) + lift + aimK * 0.12, pz);
    if (!pc) tumble?.camera(camTarget.x, camTarget.y, camTarget.z, dt, camTarget);
    // (thrown about: the camera goes round the body, wherever the core has the player)
    const [cpx, cpy, cpz] = tumble?.onBody ? [camTarget.x, camTarget.y - 1.45, camTarget.z] : [px, py + high, pz];
    const fov = (eyes || cab?.driving || heli?.flying || (rideStep > 0 && rideStep < 4) ? 68 : test.flying ? 60 : 55) + (pc ? 0 : moves.fov) - aimK * (eyes ? 24 : 13);
    // (his own chest and hands, or the dashboard, are nearer than anything round the hero)
    const posted = viewStep > 0 && !eyes; // (a view in the train that does not go round him)
    const nearAt = eyes || posted ? 0.12 : 0.3;
    if (camera.near !== nearAt) {
      camera.near = nearAt;
      camera.updateProjectionMatrix();
    }
    input.pitchMin = eyes || posted || test.flying ? -1.5 : -1.0;
    input.pitchMax = eyes || posted || test.flying ? 1.5 : 1.25;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    // Third-person camera with wall collision: pull in at once when a wall
    // is in the way, ease back out (no camera inside buildings in alleys).
    // C (held): look behind.
    const camYaw = input.yaw + (input.held('KeyC') ? Math.PI : 0);
    // The orbit stops just under level (the camera would sink into the road); past that the view
    // itself tilts up, so the sky, roofs and the helicopter can be looked at and aimed at.
    const orbit = Math.max(input.pitch, -0.15), tilt = eyes || test.flying ? 0 : Math.max(0, -0.15 - input.pitch);
    const cp = Math.cos(orbit);
    const ox = Math.sin(camYaw) * cp;
    const oy = Math.sin(orbit);
    const oz = Math.cos(camYaw) * cp;
    const want = input.dist + (2.3 - input.dist) * aimK;
    let clear = game.camera_clear(cpx, 1.45 + cpy, cpz, cpx + ox * (want + 0.5), 1.6 + cpy + oy * (want + 0.5), cpz + oz * (want + 0.5));
    {
      // On a platform, looking in at a train's open door: the station's walls up to the screen
      // doors' line count, the car beyond is the ride's (ride.cameraClamp).
      const f = ride.camThrough(px, 1.45 + py, pz, px + ox * (want + 0.5), 1.6 + py + oy * (want + 0.5), pz + oz * (want + 0.5));
      if (f > 0 && clear < 1) {
        const k = f * 0.97;
        if (game.camera_clear(px, 1.45 + py, pz, px + ox * (want + 0.5) * k, 1.45 + py + (0.15 + oy * (want + 0.5)) * k, pz + oz * (want + 0.5) * k) > 0.999) clear = 1;
      }
    }
    if (heroesOn && clear > 0.1) clear = Math.min(clear, heroClear(cpx, 1.45 + cpy, cpz, cpx + ox * (want + 0.5), 1.6 + cpy + oy * (want + 0.5), cpz + oz * (want + 0.5)));
    const allowed = Math.max(0.6, clear * (want + 0.5) - 0.5);
    camDist = allowed < camDist ? allowed : camDist + (allowed - camDist) * Math.min(1, dt * 2.5);
    camera.position.set(cpx + ox * camDist, Math.max(cpy + 0.35, 1.6 + cpy + oy * camDist), cpz + oz * camDist);
    if (eyes) {
      // From his own eyes: the head bone as posed this frame (its place against the body, eased a
      // little so the gait does not shake the picture), a hand's breadth out in front of the face.
      const seat = people.heroSeat, vy = camYaw + ride.yawOff;
      const e = eyeAt;
      if (seat) e.set(seat.x - wpx, seat.y + 0.72 - wpy, seat.z - wpz);
      else if (people.heroBone(5, eyeM)) e.copy((eyeRest ??= people.heroRest().eye)).applyMatrix4(eyeM).sub(eyeW.set(wpx, wpy, wpz));
      else e.set(0, 1.6, 0);
      const flat = Math.hypot(e.x, e.z);
      if (!seat && flat > 0.24) (e.x *= 0.24 / flat), (e.z *= 0.24 / flat);
      if (eyeSeat !== !!seat || !eyeWas) eyeOff.copy(e);
      else {
        const k = seat ? 1 : 1 - Math.exp(-dt * 16);
        eyeOff.lerp(e, k);
      }
      eyeSeat = !!seat;
      const out = seat ? 0.06 : 0.1;
      // (into the frame the camera is worked out in: the train car's room while riding)
      const cs = Math.cos(ride.yawOff), sn = Math.sin(ride.yawOff);
      const lx = eyeOff.x - Math.sin(vy) * out, lz = eyeOff.z - Math.cos(vy) * out;
      camera.position.set(px + lx * cs - lz * sn, py + eyeOff.y, pz + lx * sn + lz * cs);
    } else if (test.flying) camera.position.copy(test.pos);
    eyeWas = eyes;
    const ownEye = eyes || test.flying;
    if (ownEye) {
      const cq = Math.cos(input.pitch), k = 0.05;
      camTarget.set(camera.position.x - Math.sin(camYaw) * cq * k, camera.position.y - Math.sin(input.pitch) * k, camera.position.z - Math.cos(camYaw) * cq * k);
    }
    mark('cam');
    world.stream.update(rp ? rp.x : camera.position.x, rp ? rp.z : camera.position.z, 3);
    mark('ground');
    signLayer.update(rp ? rp.x : camera.position.x, rp ? rp.z : camera.position.z, 2);
    signHd?.update(now, (r) => signLayer.near(camera.position.x, camera.position.y, camera.position.z, r));
    mark('signs');
    kit?.alley.setHour(hours);
    if (kit) turns.run('kit', dt, (d) => kit!.update(camera.position, d));
    if (alley) turns.run('alley', dt, () => alley!.update(camera.position));
    if (frontage) turns.run('frontage', dt, () => frontage!.update(camera.position));
    if (laneLife) turns.run('laneLife', dt, () => laneLife!.update(camera.position));
    if (cityFace) turns.run('cityFace', dt, () => cityFace!.update(camera.position));
    if (surveyed) turns.run('surveyed', dt, () => surveyed!.update(camera.position, env.night.value, hours));
    if (cityFronts) turns.run('cityFronts', dt, () => cityFronts!.update(camera.position));
    if (streetSet) turns.run('streetSet', dt, () => streetSet!.update(camera.position));
    mark('kit');
    updateLampGrid(camera.position.x, camera.position.z, under ? 0 : env.night.value);
    if (under && !riding && !ownEye) {
      // Entering a street stair: the camera must not trail behind into the ground; pull it in
      // until it is inside the stair opening or low enough to stay under the street.
      let d = camDist;
      for (; d > 0.6; d -= 0.25) {
        const qy = Math.max(py + 0.35, 1.6 + py + oy * d);
        if (qy <= -0.15 || station.openAt(px + ox * d, pz + oz * d) || bm.openAt(px + ox * d, pz + oz * d)) break;
      }
      if (d < camDist) {
        camDist = d;
        camera.position.set(px + ox * d, Math.max(py + 0.35, 1.6 + py + oy * d), pz + oz * d);
      }
      // Keep the camera under the station ceiling (and below the street outside the stair openings).
      const c = game.under_ceiling(px, pz, py); // 0: none found
      let top = (c !== 0 ? c : py + 2.6) - 0.25;
      if (!station.openAt(camera.position.x, camera.position.z) && !bm.openAt(camera.position.x, camera.position.z)) top = Math.min(top, -0.15);
      camera.position.y = Math.max(Math.min(camera.position.y, top), py + 0.35);
    }
    if (aimK > 0.01 && !ownEye) {
      // Over the right shoulder while aiming: camera and target slide right together, the hero
      // stands left of the crosshair.
      const sh = 0.55 * aimK;
      const rx = Math.cos(camYaw) * sh, rz = -Math.sin(camYaw) * sh;
      const k = game.camera_clear(camera.position.x, camera.position.y, camera.position.z, camera.position.x + rx, camera.position.y, camera.position.z + rz);
      camera.position.x += rx * k;
      camera.position.z += rz * k;
      camTarget.x += rx * k;
      camTarget.z += rz * k;
    }
    if (ownEye) people.heroHidden = test.flying || Math.abs(Math.atan2(Math.sin(camYaw + Math.PI + ride.yawOff - (people.heroSeat?.yaw ?? camYaw + Math.PI + ride.yawOff)), Math.cos(camYaw + Math.PI + ride.yawOff - (people.heroSeat?.yaw ?? camYaw + Math.PI + ride.yawOff)))) > 1.1;
    else {
      const d = Math.min(bm.cameraFix(camera.position, camTarget), track?.active ? track.cameraClamp(camera.position, camTarget) : ride.cameraClamp(camera.position, camTarget), play.driving ? Infinity : busRide.cameraClamp(camera.position, camTarget), play.driving ? Infinity : free.cameraClamp(camera.position, camTarget));
      people.heroHidden = d < 0.7;
    }
    if (!ownEye) free.ceiling(camera.position, camTarget); // under a piloti car park's soffit or a street's through a building
    camera.lookAt(camTarget);
    setFocus(camTarget.x, camTarget.y, camTarget.z);
    if (tilt > 0) camera.rotateX(tilt);
    if (riding && ride.sway) camera.rotateZ(ride.sway);
    if (busRide.sway) camera.rotateZ(busRide.sway);
    if (!pc && moves.camRoll) camera.rotateZ(moves.camRoll);
    if (play.shake > 0.001) {
      // Blasts and heavy guns: a short shudder of the view.
      const k = play.shake * play.shake * 0.06;
      camera.rotateX((Math.random() - 0.5) * k);
      camera.rotateY((Math.random() - 0.5) * k);
    }
    // In a train car: the camera, placed in the car's room, carried to where the car really is.
    ride.viewCamera(camera);
    if (ride.placeView(test.flying || eyes ? 0 : Math.max(0, viewStep), camYaw, input.pitch, camera)) people.heroHidden = viewStep === 5 && !!cab?.driving;
    if (ride.traceBuf) ride.traceFrame(people.heroSeat?.x ?? wpx, people.heroSeat?.y ?? wpy, people.heroSeat?.z ?? wpz, camera);
    // Deep in a station, a tunnel or a cellar nothing of the street shows but a sliver up a stair
    // well: the view ends at 320 m there, so the city overhead (out to Q.far, 1.6 km on 높음) is
    // not handed to the renderer, and the sun, dimmed to nothing down there, gets no shadow map
    // drawn of that city either.
    updateEntrances(camera.position.x, camera.position.z);
    const deep = (under || inside) && camera.position.y < -5;
    const viewFar = deep ? Math.min(Q.far, DEEP_FAR) : Q.far;
    // (in a tunnel, on a train or on foot, the far end past the view is dark, not a patch of sky)
    env.sky.visible = !(deep && (riding || !!track?.active));
    if (camera.far !== viewFar) {
      camera.far = viewFar;
      camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
    }
    seenUnder = under || inside || riding;
    const aloftMap = !!skyMap?.on && wmap.open && !seenUnder;
    if (aloftMap) {
      skyMap!.place(camera, dt, terrainW);
      env.sky.visible = true;
    }
    // 최상 TAA: history carried with the train car, dropped on a cut between kinds of place.
    post.carry = ride.carryMatrix ?? busRide.carryMatrix;
    {
      // 최상 TAA: the player's vehicle reprojected with its own motion (render/post-ultra.ts).
      const mc = play.car, mv = post.mover;
      mv.on = !!mc && !riding;
      if (mc) {
        moverQ.setFromEuler(moverE.set(-(mc.pitch ?? 0), mc.yaw, -(mc.lean ?? 0), 'YXZ'));
        mv.m.compose(moverP.set(mc.x, mc.y ?? 0, mc.z), moverQ, moverS);
        const h = CAR_HALF[mc.t];
        mv.half.set(h[0] + 0.35, mc.t === 5 ? 3.8 : 2.6, h[1] + 0.35);
      }
    }
    post.cut((eyes ? 8 : 0) | (test.flying ? 16 : 0) | (aloftMap ? 32 : 0) | (riding ? 1 : 0) | (inside ? 2 : 0) | (under ? 4 : 0));

    post.open = !under && !inside && !riding;
    // (stations and cellars keep the grade they were lit for)
    env.grade.tone *= 1 - underK;
    skyOpen?.update(camera.position.x, camera.position.z);
    han?.detail(camera.position.x, camera.position.z);
    post.skyOpen = skyOpen ? (1 - env.night.value) * (1 - underK) : 0;
    // on a polished floor indoors (a hand-built place one walks into)
    {
      const on = !game.underground() && !play.car && free.climb.on?.shiny ? 1 : 0;
      heroIn += (on - heroIn) * Math.min(1, dt * 3);
      if (heroIn < 0.003) heroIn = 0;
      HERO_IN.value = heroIn;
      { const fy = wpy - Math.max(0, moves.lift); post.polish.set(fy + terrainW(wpx, fy, wpz), heroIn * 0.6); }
    }
    post.atmo.lut = env.lut.texture;
    post.atmo.density = env.fog.density * (1 - underK);
    post.atmo.falloff = env.fog.falloff;
    post.atmo.blue = env.own * (1 - env.night.value) * (1 - underK);
    post.atmo.wet = env.surface.uWet.value * (1 - 0.88 * Math.min(1, env.surface.uSnow.value)); // (snow is no mirror)
    // At night the haze is lit only by the street, far dimmer than the glowing horizon in the sky LUT.
    post.atmo.fogScale = 1 - 0.7 * env.night.value;
    // City-lit haze after dark; wet or overcast air carries more of it.
    post.atmo.glow.setRGB(0.016, 0.0105, 0.007).multiplyScalar(env.night.value * (1 + 0.5 * Math.max(env.now.cloud, env.now.fall, env.now.fog)));
    river?.atmo(post.atmo, camera);
    if (!under && !inside && !riding) precip.update(dt, camera.position, env.night.value);
    precip.group.visible = !inside;
    mark('camera');
    // Sun shadows: redrawn every Nth frame (every frame on 최상), and at once when the view swings
    // round or the player has moved on, so nothing new comes into view unshadowed.
    if (Q.shadow > 0 && !(deep && underK > 0.9)) {
      const swing = Math.abs(Math.atan2(Math.sin(input.yaw - lastShadowYaw), Math.cos(input.yaw - lastShadowYaw)));
      if (++shadowTick >= shadowEvery || swing > 0.5) {
        shadowTick = 0;
        lastShadowYaw = input.yaw;
        renderer.shadowMap.needsUpdate = true;
      }
    }
    if (Q.shafts) {
      post.sun.dir.copy(env.sunDirection);
      post.sun.at.copy(env.sunAt);
      post.sun.color.copy(env.sun.color);
      post.sun.strength = under ? 0 : (1 - env.night.value) * env.fog.beams * 0.5;
      post.sun.glare = under ? 0 : (1 - env.night.value) * env.own;
    }
    if (farView) {
      farView.on = env.sky.visible && !deep && underK < 0.5 && !inside && post.atmo.density < 0.006;
      if (aloftMap) farView.on = true;
      farView.step(aloftMap ? 6 : 1.5, camera.position.x, camera.position.z);
    }
    provoke.draw(camera, window.innerWidth, window.innerHeight);
    busRide.drawSay(dt, camera, window.innerWidth, window.innerHeight);
    shopping.draw(dt, camera, window.innerWidth, window.innerHeight);
    // Behind the full-screen map the 3D view is all but hidden (a 92 % veil): one frame in eight
    // keeps streaming, uploads and the temporal passes alive and leaves the GPU to the map; none
    // at all while the map is being dragged, zoomed or painted.
    if (!wmap.open || aloftMap || (!wmap.busy() && mapFrames++ % 8 === 0)) {
      // Street and stations hide each other when no stair opening is in view (render/viewcull.ts).
      newFrame();
      if (drawSkip.shadow && shadowWait++ % 20 === 0) {
        // (a shadow left out for want of its program: the shadow maps again, now and then until it is in)
        drawSkip.shadow = false;
        renderer.shadowMap.needsUpdate = true;
        farShadow?.stale();
      }
      placeCull.begin(camera, under || !!track?.active, inside, !!station.showAll);
      post.render(scene, camera, env.grade);
      drawSkip.live = params.has('gateshot'); // (tests: pictures as the game's own frame has them)
      placeCull.end();
      if (aloftMap) skyMap!.draw();
    }
    if (!wmap.open) mapFrames = 0;
    if (!firstFrameMs) firstFrameMs = Math.round(performance.now() - t0);
    // The phone camera rolls on the punch: a still of this very frame for the clip.
    if (provoke.wantSnap) provoke.takeSnap(renderer.domElement);
    mark('render');
    frameCount++;
    if (shown) {
      pumpStart(shown < 200 ? 6 : 3);
      if (++shown === 4) onFrames();
    } else if (frameCount >= 2 && (drawSkip.waiting === 0 || performance.now() - loadEnd > (drawSkip.gated ? 700 : 6000))) {
      shown = 1;
      uncover();
    }

    if (navHook) {
      const c = play.car;
      navHook.tick(dt, sx, sz, !!c, c ? Math.sin(c.yaw) : 0, c ? Math.cos(c.yaw) : 0, under || inside, camera.position.y, wmap.open);
    }
    test.draw(now);
    if (now - lastHud > 100) {
      lastHud = now;
      hud.update(hours, dayIndex, play.money, riding ? wpx : sx, riding ? wpz : sz, pv[3] + ride.yawOff, input.yaw + ride.yawOff, airLine(), stationPlace());
      hud.setReticle((aimK > 0.5 && wspec.ranged) || (test.flying && !hudBare()));
      // From the hip (and from the driver's seat): a mark on whoever the next round would go to.
      const hipGun = wspec.ranged && play.state === 'play' && !phone.open && !wmap.open && (play.driving ? DRIVE_BY.has(play.arsenal.cur) : aimK < 0.5);
      const lockAt = hipGun ? play.hipTarget(input.yaw + Math.PI, wspec.range) : null;
      if (lockAt) {
        lockAt.project(camera);
        hud.setLock(lockAt.z < 1 ? { x: (lockAt.x * 0.5 + 0.5) * window.innerWidth, y: (0.5 - lockAt.y * 0.5) * window.innerHeight } : null);
      } else hud.setLock(null);
      const showGun = play.state === 'play' && (!play.driving || DRIVE_BY.has(play.arsenal.cur));
      hud.setWeapon(!showGun ? '' : play.arsenal.label(play.charges.length) + (!play.driving && play.lootable() ? ' · E 총 빼앗기' : ''));
      if (menuOpen) hud.setMenu(menuHtml());
      if (debugOn) {
        const st = collectStats();
        const f = fstats.summary();
        const pm = (performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } }).memory;
        const gpuMB = st.meshGpuMB + st.signAtlasMB + st.propMB + st.modelTexMB + st.postMB + st.texMB;
        const head = [
          `FPS avg    ${f.avg.toFixed(1)}   (${f.frames} frames)`,
          `1% low     ${f.low1.toFixed(1)}`,
          `0.1% low   ${f.low01.toFixed(1)}`,
          `worst      ${f.worstMs.toFixed(1)} ms`,
          `pacing     ${pacer.summary()}`,
          `RAM JS     ${pm ? (pm.usedJSHeapSize / 1048576).toFixed(0) + ' / ' + (pm.totalJSHeapSize / 1048576).toFixed(0) + ' MB' : 'n/a (Chrome only)'}`,
          `RAM wasm   ${st.wasmMB} MB`,
          `GPU est.   ${gpuMB.toFixed(0)} MB`,
          `draw calls ${st.calls}   tris ${(st.triangles / 1000).toFixed(0)}k`,
          `res scale  ${post.scale.toFixed(2)} (dynamic) · 품질 ${Q.label}`,
          post.gpu.available ? `GPU time   ${post.gpu.summary().total.toFixed(1)} ms (${post.gpu.summary().parts})` : 'GPU time   n/a (no timer query)',
          '',
        ];
        hud.debug.textContent =
          head.join('\n') +
          Object.entries(st)
            .map(([k, v]) => `${k.padEnd(11)} ${v}`)
            .join('\n');
      }
    }

    mark('hud');
    if (BENCH) {
      if (!benchStart) benchStart = now + 2000;
      if (now > benchStart) frameTimes.push(elapsed);
      if (now > benchStart + 10000 && !api.bench) {
        const sorted = [...frameTimes].sort((a, b) => a - b);
        const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
        api.bench = { avgMs: +avg.toFixed(2), p95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2), frames: frameTimes.length, ...collectStats() };
        console.log('BENCH ' + JSON.stringify(api.bench));
      }
    }
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
  });
  void dayIndex;
}

boot().catch((e) => {
  console.error(e);
  if (e instanceof NoWebGL) {
    showNoWebGL(e);
    return;
  }
  const el = document.getElementById('loading');
  if (el) el.textContent = `불러오기 실패: ${e?.message ?? e}`;
});
