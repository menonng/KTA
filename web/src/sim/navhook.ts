// Route finding wired to the game (sim/nav.ts): the map's buttons and clicks, the route on both
// maps, the instruction bar at the top of the screen and the markers in the world.

import type * as THREE from 'three';
import { Nav, type NavDeps, type NavMode } from './nav';
import { NavMarks } from '../render/navmarks';
import { LINES } from './stations';
import { level } from '../play/level';
import type { WorldMap } from '../hud/worldmap';

const ROUTE = '#8fd0f5';
/** A bus leg on the maps (the green of Seoul's feeder buses, softened). */
const BUS = '#62b06a';

export interface NavHookDeps extends NavDeps {
  map: WorldMap;
  hud: { setRoute(l: { pts: Float32Array; i0: number; i1: number; color: string; dash: boolean }[]): void; toast(t: string, ms?: number): void };
  scene: THREE.Scene;
  root: HTMLElement;
  groundY: (x: number, z: number) => number;
  /** The bus the player is near or on (sim/busride.ts). */
  bus: () => { c: { lane: number; s: number; path?: number[] } | null; aboard: boolean };
}

export function setupNav(d: NavHookDeps) {
  const inStation = () => level.place === 'station' || level.place === 'aloft';
  const nav = new Nav({ ...d, inStation });
  const marks = new NavMarks();
  d.scene.add(marks.group);
  const bar = document.createElement('div');
  bar.className = 'nav-bar';
  bar.innerHTML = '<span></span><small></small>';
  d.root.appendChild(bar);
  const [say, sum] = [bar.firstElementChild as HTMLElement, bar.lastElementChild as HTMLElement];
  let rev = -1;
  /** A waypoint a phone app set (delivery, market): followed while the player has picked none. */
  let fromApp = false;
  let pos = { x: 0, z: 0, driving: false, hx: 0, hz: 0 };
  let t = 0;
  let shownSay = '', shownSum = '';
  /** The bus already sent along the route's bus leg. */
  let steered: object | null = null;

  const pick = (x: number, z: number, label = '목적지') => {
    fromApp = false;
    nav.setDest(x, z, label);
    nav.find(pos.x, pos.z, pos.driving, pos.hx, pos.hz);
    d.map.hint(nav.route ? `길찾기: ${nav.sum} · ${nav.say}` : nav.say, 3000);
    sync();
  };
  d.map.onNavPick = (x, z) => pick(x, z);
  d.map.onNavMode = (m) => {
    nav.mode = m as NavMode;
    if (nav.dest) {
      if (!nav.find(pos.x, pos.z, pos.driving, pos.hx, pos.hz)) d.map.hint(nav.say, 2600);
      sync();
    }
  };
  d.map.onNavClear = () => {
    nav.clear();
    fromApp = false;
    sync();
  };

  /** Hand the route to both maps (once per change). */
  function sync() {
    if (rev === nav.rev) return;
    rev = nav.rev;
    const r = nav.route;
    const lines = r
      ? r.legs.map((l) => ({ pts: r.pts, i0: l.i0, i1: l.i1, color: l.kind === 'metro' ? (LINES[l.line!]?.color ?? '#9aa3ab') : l.kind === 'bus' ? BUS : ROUTE, dash: l.kind === 'metro' || l.kind === 'bus' }))
      : [];
    d.map.navLines = lines;
    d.map.navDest = nav.dest && !nav.arrived ? nav.dest : null;
    d.map.navSummary(nav.sum);
    d.hud.setRoute(lines);
  }

  return {
    nav,
    marks,
    /** A phone app's waypoint (null: its job is done). */
    follow(p: { x: number; z: number } | null, label = '웨이포인트') {
      if (p) {
        if (nav.dest && !fromApp && !nav.arrived) return;
        fromApp = true;
        nav.setDest(p.x, p.z, label);
        nav.find(pos.x, pos.z, pos.driving, pos.hx, pos.hz);
      } else if (fromApp) {
        nav.clear();
        fromApp = false;
      }
      sync();
    },
    pick,
    /**
     * Each frame: where the player is (driving: heading hx, hz), whether below ground or on a
     * train (`inside`), the camera height for the beacon.
     */
    tick(dt: number, x: number, z: number, driving: boolean, hx: number, hz: number, inside: boolean, camY: number, mapOpen: boolean) {
      pos = { x, z, driving, hx, hz };
      t += dt;
      // On a bus while the route has a bus leg: send this bus that way (as a taxi is sent), once.
      const b = d.bus();
      if (b.aboard && b.c && b.c !== steered && nav.route) {
        const leg = nav.route.legs.find((l) => l.kind === 'bus');
        if (leg?.alight && b.c.lane >= 0) {
          const lp = nav.lanePath({ lane: b.c.lane, s: b.c.s }, leg.alight);
          steered = b.c;
          if (lp) {
            b.c.path = lp.lanes.slice();
            d.hud.toast('이 버스가 내릴 정류장 쪽으로 갑니다', 2400);
          } else d.hud.toast('이 버스는 그쪽으로 가지 않습니다', 2400);
        }
      }
      if (!b.aboard) steered = null;
      inside ||= b.aboard;
      if (t > 0.25 && nav.dest) {
        t = 0;
        const was = nav.arrived;
        // (the place picked is in the street: passing under or over it is not being there)
        nav.update(x, z, driving, hx, hz, inside, level.with(0, 4));
        if (!was && nav.arrived) d.hud.toast(nav.say, 3000);
      }
      sync();
      const r = nav.route;
      const leg = r ? nav.legAt(nav.at) : null;
      const on = !!r && !inside && !!leg && leg.kind !== 'metro';
      const from = r ? r.cum[nav.at] + Math.max(0, projAlong(r.pts, nav.at, x, z)) : 0;
      marks.update(dt, on, r?.pts ?? null, r?.cum ?? null, from, r && leg ? r.cum[leg.i1] : 0, d.groundY, nav.dest && !nav.arrived && !inside ? nav.dest : null, x, z, camY);
      const show = !!nav.dest && !mapOpen && (!nav.arrived || false);
      bar.classList.toggle('on', show);
      if (show) {
        // (in a station, before the way begins: out by which exit)
        const text = nav.exitNo && inStation() && nav.at === 0 && leg?.kind !== 'metro' ? `${nav.exitNo}번 출구로 나갑니다 · ${nav.say}` : nav.say;
        if (shownSay !== text) say.textContent = shownSay = text;
        if (shownSum !== nav.sum) sum.textContent = shownSum = nav.sum;
      }
      if (nav.arrived && nav.dest) {
        // the flag goes once reached; the next pick starts afresh
        nav.dest = null;
        fromApp = false;
        nav.rev++;
      }
    },
  };
}

/** How far past point i (along the segment i → i+1) (x, z) projects, in metres. */
function projAlong(P: Float32Array, i: number, x: number, z: number) {
  if (i * 2 + 3 >= P.length) return 0;
  const ax = P[i * 2], az = P[i * 2 + 1], dx = P[i * 2 + 2] - ax, dz = P[i * 2 + 3] - az;
  const l = Math.hypot(dx, dz) || 1;
  return Math.min(l, ((x - ax) * dx + (z - az) * dz) / l);
}
