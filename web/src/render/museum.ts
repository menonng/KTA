// The national museum by 이촌 station: one long stone body with an opening in its middle as wide as a
// street, a glass drum beside the opening, the broad stair up to the terrace that looks to the
// hill with the tower, the raised court in front, the curved steps up to it, the pavilion in the
// pond. Outlines are OpenStreetMap's (data/seoul.museum.json, tools/world/museum_osm.py, ODbL);
// heights and what the stone, glass and soffit look like are read off published photographs
// (looked at only): estimates. The hall inside is not built.
//
// Heights here are over PAD, a level of the land's own scale (render/terrain.ts): court C, terrace
// U, underside of the bridge SOFFIT, roof ROOF. People, pots and plants: render/dressing/museum.ts.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { polySurface, type Climb, type Surface } from '../play/climb';
import { forestClear } from './parks';
import { Bag, cutByGrid, type Buf } from './palace';
import { dropAfterUpload } from './lean';
import { face } from './stationsigns';
import { speck, tex } from './surfacetex';
import { terrainT } from './terrain';
import { snowTop } from './topsnow';

type P2 = [number, number];
type V3 = [number, number, number];
interface Doc {
  west: P2[]; low: P2[]; over: P2[]; east: P2[]; back: P2[]; square: P2[]; island: P2[]; lawn: P2[]; cafe: P2[]; pond: P2[]; paths: P2[][];
}

export const PAD = 6, C = 3.6, U = 9.6;
const SOFFIT = 35, ROOF = 43, LOW = 12.6, DRUM: P2 = [4836, 3691], BASE_R = 29, STEPS = { z0: 3684.5, z1: 3671, n: 40 };
const westFace = (z: number) => 4767 - ((z - 3653) / 65) * 5;
const drumEdge = (z: number) => DRUM[0] - Math.sqrt(BASE_R * BASE_R - (z - DRUM[1]) ** 2);
const rad = (d: number) => (d * Math.PI) / 180;
const onDrum = (r: number, d: number): P2 => [DRUM[0] + r * Math.cos(rad(d)), DRUM[1] + r * Math.sin(rad(d))];
const arc = (r: number, a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => onDrum(r, a + ((b - a) * i) / n));

/** Edge of the raised court, from its north-west corner anticlockwise on the map (south side, then back along the building). */
const COURT: P2[] = [[4744.35, 3716.54], [4743.17, 3731.3], [4750, 3731], [4751, 3754], [4745, 3756], [4749, 3768.5], [4809, 3767], [4809, 3755], [5015, 3751], [5015, 3741], [5021, 3741], [5021, 3736], [5003.63, 3733.76], [4966.19, 3731.46], [4860.3, 3724.15], [4819.05, 3721.33], [4825.06, 3716.8], [4836, 3691], [4830, 3684.5], [4764.5, 3684.5], [4761.78, 3717.65]];
/** The steps up from the square: the middle of each flight's foot and head. */
const FRONT: [P2, P2][] = [[[4694.47, 3797.59], [4702.27, 3787.5]], [[4710.32, 3780.67], [4724.15, 3771.87]], [[4731.15, 3769.15], [4747.2, 3762.6]]];
const LEFT = 7.5, RIGHT = 4;
/** The way down from the terrace to the street behind, middle line. */
const DOWN: P2[] = [[4783, 3641.5], [4783, 3638.2], [4857, 3635], [4857, 3625.5], [4809, 3622.5], [4809, 3617.9], [4861, 3617.4], [4861, 3611.5], [4799, 3610]];

// ---------------------------------------------------------------- pictures

/** Big slabs of pale granite, 12.8 x 9.6 m: no two alike, thin joints, rain marks under some. */
const slabs = () => tex(1024, 768, 2301, (g, r) => {
  g.fillStyle = '#8b877d';
  g.fillRect(0, 0, 1024, 768);
  for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) {
    const k = 0.95 + r() * 0.06, w = r() * 4;
    g.fillStyle = `rgb(${188 * k + w},${185 * k + w * 0.8},${177 * k})`;
    g.fillRect(i * 128 + 1.2, j * 64 + 1.2, 125.6, 61.6);
    if (r() < 0.3) { g.fillStyle = `rgba(70,64,54,${0.05 + r() * 0.07})`; const x = i * 128 + r() * 100; g.fillRect(x, j * 64 + 2, 4 + r() * 22, 60); }
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(84,78,68,${0.03 + r() * 0.05})`; g.fillRect(r() * 1024, 0, 2 + r() * 10, 768); }
  speck(g, r, 1024, 768, 9000, 'rgba(60,54,44,0.13)', 'rgba(255,252,240,0.13)');
});
/** The slabs with rows of rough chips standing out, denser to the foot, 12.8 x 9.6 m. */
const chips = () => tex(1024, 768, 2303, (g, r) => {
  g.fillStyle = '#8b877d';
  g.fillRect(0, 0, 1024, 768);
  for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) { const k = 0.95 + r() * 0.06; g.fillStyle = `rgb(${188 * k},${185 * k},${177 * k})`; g.fillRect(i * 128 + 1.2, j * 64 + 1.2, 125.6, 61.6); }
  for (let j = 0; j < 12; j++) for (let i = 0; i < 34; i++) {
    if (r() > 0.1 + 0.075 * j) continue;
    const x = i * 30 + r() * 8, y = j * 64 + 5, w = 9 + r() * 5, h = 50;
    g.fillStyle = 'rgba(46,42,36,0.75)'; g.fillRect(x + w, y + 3, 4, h);
    const k = 0.72 + r() * 0.3; g.fillStyle = `rgb(${158 * k},${152 * k},${140 * k})`; g.fillRect(x, y, w, h);
    for (let n = 0; n < 7; n++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,56,48' : '232,226,212'},0.4)`; g.fillRect(x + r() * w * 0.7, y + r() * h, 3 + r() * 4, 2 + r() * 6); }
  }
  speck(g, r, 1024, 768, 7000, 'rgba(60,54,44,0.13)', 'rgba(255,252,240,0.13)');
});
/** Under the bridge: dark ribs across, plates between, round lamps in every other row, 9.6 x 9.6 m. */
const soffit = () => tex(768, 768, 2305, (g, r) => {
  g.fillStyle = '#45413a';
  g.fillRect(0, 0, 768, 768);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) { const k = 0.86 + r() * 0.24; g.fillStyle = `rgb(${92 * k},${86 * k},${76 * k})`; g.fillRect(i * 64 + 9, j * 128 + 3, 50, 122); g.fillStyle = 'rgba(255,248,230,0.07)'; g.fillRect(i * 64 + 9, j * 128 + 3, 4, 122); }
  for (let i = 0; i < 12; i++) { g.fillStyle = '#26231f'; g.fillRect(i * 64, 0, 8, 768); }
  for (let i = 0; i < 12; i += 2) for (let j = 0; j < 6; j++) { const x = i * 64 + 34, y = j * 128 + 64 + (i % 4) * 16; g.fillStyle = '#2f2c27'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.fillStyle = '#d9d2bd'; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); }
});
/** The drum's glass, 8 panes of 1.5 m by 5 of 2.45: each leans a little its own way, so each shows other sky; floors, posts and hangings behind. */
const glass = () => tex(1024, 1024, 2307, (g, r) => {
  const q = g.createLinearGradient(0, 0, 0, 1024);
  q.addColorStop(0, '#2c3a3a'); q.addColorStop(1, '#4b6260');
  g.fillStyle = q;
  g.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) {
    const x = i * 128, y = j * 204.8, k = r();
    g.fillStyle = `rgba(${150 + 60 * k},${186 + 40 * k},${184 + 36 * k},${0.12 + 0.36 * k * k})`;
    g.fillRect(x, y, 128, 204.8);
    g.fillStyle = 'rgba(14,20,20,0.35)';
    g.fillRect(x + 20 + r() * 30, y, 6, 204.8);
    if (r() < 0.4) { const l = g.createLinearGradient(x, y, x + 128, y + 204); l.addColorStop(0.2, 'rgba(236,244,240,0)'); l.addColorStop(0.5, `rgba(236,244,240,${0.25 * r()})`); l.addColorStop(0.8, 'rgba(236,244,240,0)'); g.fillStyle = l; g.fillRect(x, y, 128, 204.8); }
  }
  g.fillStyle = 'rgba(20,26,25,0.5)';
  for (const y of [390, 800]) g.fillRect(0, y, 1024, 26);
  for (let i = 0; i < 8; i++) { g.fillStyle = '#c3c8c2'; g.fillRect(i * 128 - 3, 0, 7, 1024); g.fillStyle = 'rgba(20,24,24,0.6)'; g.fillRect(i * 128 + 4, 0, 3, 1024); }
  for (let j = 0; j < 5; j++) { g.fillStyle = '#b4bab4'; g.fillRect(0, j * 204.8 - 2, 1024, 5); g.fillStyle = 'rgba(20,24,24,0.5)'; g.fillRect(0, j * 204.8 + 3, 1024, 2); }
});
/** Level courses of the drum's foot and of the walls round the court, 4.8 x 3.6 m. */
const courses = () => tex(512, 384, 2309, (g, r) => {
  g.fillStyle = '#6b6458';
  g.fillRect(0, 0, 512, 384);
  for (let j = 0; j < 6; j++) for (let i = -1; i < 4; i++) { const k = 0.88 + r() * 0.16; g.fillStyle = `rgb(${178 * k},${168 * k},${148 * k})`; g.fillRect(i * 128 + (j % 2) * 64 + 1, j * 64 + 1.5, 126, 61); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(56,50,40,${0.04 + 0.07 * r()})`; g.fillRect(r() * 512, 0, 3 + r() * 16, 384); }
  speck(g, r, 512, 384, 3500, 'rgba(50,44,36,0.18)', 'rgba(255,250,236,0.14)');
});
/** Steps: one tread and riser high, 3 m wide; the edge worn pale, dirt in the corner. */
const treads = () => tex(512, 128, 2311, (g, r) => {
  g.fillStyle = '#8d8474';
  g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 4; i++) { const k = 0.9 + 0.16 * r(); g.fillStyle = `rgb(${154 * k},${145 * k},${128 * k})`; g.fillRect(i * 128 + 1, 0, 126, 128); }
  g.fillStyle = 'rgba(232,224,204,0.5)'; g.fillRect(0, 38, 512, 5);
  g.fillStyle = 'rgba(36,32,26,0.55)'; g.fillRect(0, 0, 512, 7);
  g.fillStyle = 'rgba(40,36,30,0.3)'; g.fillRect(0, 43, 512, 40);
  speck(g, r, 512, 128, 2600, 'rgba(40,34,26,0.24)', 'rgba(255,248,230,0.16)');
});
/** Paving of the court, 12 x 12 m: small granite of three greys laid in bands, long slots of drains between the fields. */
const paving = () => tex(1024, 1024, 2313, (g, r) => {
  g.fillStyle = '#6f6a60';
  g.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 40; j++) {
    let x = -r() * 60;
    while (x < 1024) {
      const w = 26 * (1 + Math.floor(r() * 3)), k = [0.8, 0.94, 1.05, 1][Math.floor(r() * 4)] * (0.96 + 0.08 * r());
      g.fillStyle = `rgb(${170 * k},${163 * k},${150 * k})`;
      g.fillRect(x + 0.8, j * 25.6 + 0.8, w - 1.6, 24);
      x += w;
    }
  }
  for (const x of [6, 26]) { g.fillStyle = '#4b4740'; g.fillRect(x, 0, 6, 1024); }
  for (const y of [510]) { g.fillStyle = '#4b4740'; g.fillRect(0, y, 1024, 5); g.fillStyle = 'rgba(205,198,182,0.8)'; g.fillRect(0, y + 6, 1024, 16); }
  for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(48,42,34,${0.03 + 0.06 * r()})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 14 + r() * 60, 8 + r() * 30, r() * 3, 0, 7); g.fill(); }
  speck(g, r, 1024, 1024, 12000, 'rgba(48,42,34,0.18)', 'rgba(255,250,236,0.14)');
});
/** Lozenges of browned copper with a stud at each crossing, 2.4 m. */
const lozenge = () => tex(512, 512, 2315, (g, r) => {
  g.fillStyle = '#6a5233';
  g.fillRect(0, 0, 512, 512);
  for (let j = -1; j < 9; j++) for (let i = -1; i < 9; i++) {
    const x = i * 64 + (j % 2 ? 32 : 0), y = j * 64, k = 0.9 + 0.2 * r();
    g.fillStyle = `rgb(${112 * k},${96 * k},${70 * k})`;
    g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + 29, y + 64); g.lineTo(x, y + 124); g.lineTo(x - 29, y + 64); g.fill();
    g.fillStyle = '#c0a878'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  }
});
/** Timber doors of the store under it: red-brown boards in frames, iron at the seams, 6 x 4 m. */
const timber = () => tex(512, 384, 2317, (g, r) => {
  g.fillStyle = '#3a1c14';
  g.fillRect(0, 0, 512, 384);
  for (let p = 0; p < 4; p++) for (let i = 0; i < 8; i++) { const k = 0.75 + 0.5 * r(); g.fillStyle = `rgb(${122 * k},${48 * k},${32 * k})`; g.fillRect(p * 128 + 8 + i * 14, 10, 13, 364); }
  g.fillStyle = '#4c241a';
  for (const y of [0, 120, 250, 370]) g.fillRect(0, y, 512, 14);
  g.fillStyle = '#1d1a18';
  for (let p = 0; p < 4; p++) for (const y of [4, 126, 256]) g.fillRect(p * 128 + 50, y, 30, 5);
});
/** Teal curtain wall: bay on the south side, lobby of the west wing, 4.5 x 6 m. */
const teal = () => tex(256, 384, 2319, (g, r) => {
  g.fillStyle = '#23393b';
  g.fillRect(0, 0, 256, 384);
  for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) { const k = r(); g.fillStyle = `rgba(${110 + 70 * k},${156 + 50 * k},${158 + 46 * k},${0.25 + 0.4 * k})`; g.fillRect(i * 85.3 + 3, j * 64 + 3, 80, 58); }
  g.fillStyle = '#8f9a98';
  for (let i = 0; i < 4; i++) g.fillRect(i * 85.3 - 2, 0, 4, 384);
  for (let j = 0; j < 7; j++) g.fillRect(0, j * 64 - 1.5, 256, 3);
});
const gravel = () => tex(256, 256, 2321, (g, r) => { g.fillStyle = '#8b8880'; g.fillRect(0, 0, 256, 256); speck(g, r, 256, 256, 5200, 'rgba(50,48,44,0.32)', 'rgba(236,232,222,0.3)'); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(60,58,54,0.4)'; g.fillRect(i * 64, 0, 2, 256); } });
const lawn = () => tex(512, 512, 2323, (g, r) => {
  g.fillStyle = '#69663f';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? 'rgba(74,84,38,0.14)' : 'rgba(150,132,84,0.16)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 14 + r() * 40, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 9000; i++) { const k = 0.55 + 0.6 * r(); g.strokeStyle = r() < 0.4 ? `rgba(${96 * k},${108 * k},${52 * k},0.7)` : `rgba(${152 * k},${138 * k},${88 * k},0.7)`; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y - 3 - r() * 8); g.stroke(); }
});
const steel = () => tex(64, 256, 2325, (g, r) => { g.fillStyle = '#a4a9a8'; g.fillRect(0, 0, 64, 256); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '50,54,54' : '240,244,242'},0.12)`; g.fillRect(r() * 64, 0, 1 + r() * 2, 256); } });
/** The doors under the drum: glass leaves in dark steel, people behind, a lit hall. */
const doors = () => face(1024, 256, (g, w, h) => {
  g.fillStyle = '#1f2424'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 12; i++) {
    const x = i * (w / 12), q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#5d5a48'); q.addColorStop(0.6, '#39423f'); q.addColorStop(1, '#232827');
    g.fillStyle = q; g.fillRect(x + 5, 10, w / 12 - 10, h - 14);
    g.fillStyle = 'rgba(240,226,186,0.6)'; for (let k = 0; k < 3; k++) g.fillRect(x + 12 + k * 22, 26, 12, 4);
    g.fillStyle = '#b9bdb8'; g.fillRect(x + w / 24 - 1, 110, 3, 70);
    if (i % 5 === 2) { g.fillStyle = 'rgba(12,14,14,0.8)'; g.beginPath(); g.arc(x + 40, 128, 9, 0, 7); g.fill(); g.fillRect(x + 28, 138, 24, 110); }
  }
});
const words = () => face(1024, 192, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#2d2a25'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 104px "Pretendard", "Noto Sans KR", sans-serif'; g.fillText('전시관', w * 0.3, 62);
  g.font = 'bold 50px "Pretendard", "Noto Sans KR", sans-serif'; g.fillText('Exhibition Hall', w * 0.3, 150);
  g.font = 'bold 52px "Pretendard", "Noto Sans KR", sans-serif'; g.fillText('들어가는 곳', w * 0.8, 74);
  g.font = '500 34px "Pretendard", "Noto Sans KR", sans-serif'; g.fillText('Entrance', w * 0.8, 130);
});
/** The great screen by the stair: an exhibition of our own invention ('흙과 불'). */
const screen = () => face(1024, 512, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, w, h);
  q.addColorStop(0, '#5b4a6d'); q.addColorStop(0.55, '#a2788a'); q.addColorStop(1, '#d6b79a');
  g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(40,26,40,0.55)';
  for (let i = 0; i < 5; i++) { const x = 560 + i * 92, s = 40 + (i * 37) % 34; g.beginPath(); g.moveTo(x - s * 0.4, 430); g.bezierCurveTo(x - s * 1.3, 350, x - s, 260, x - s * 0.35, 236); g.lineTo(x + s * 0.35, 236); g.bezierCurveTo(x + s, 260, x + s * 1.3, 350, x + s * 0.4, 430); g.fill(); }
  g.fillStyle = '#f6eee4'; g.textAlign = 'left';
  g.font = 'bold 118px "Pretendard", "Noto Sans KR", sans-serif'; g.fillText('흙과 불', 60, 210);
  g.font = '500 44px "Pretendard", "Noto Sans KR", sans-serif'; g.fillText('질그릇 오백 년', 64, 290); g.fillText('특별전시실 · 2월 28일까지', 64, 440);
});
/** Pavilion: green glazed roof, 2 m a repeat; red painted posts and beams. */
const greenTile = () => tex(256, 256, 2327, (g, r) => { g.fillStyle = '#28473a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const k = 0.8 + 0.4 * r(); g.fillStyle = `rgb(${66 * k},${112 * k},${92 * k})`; g.fillRect(i * 32 + 3, j * 32 + 3, 17, 28); g.fillStyle = `rgb(${42 * k},${76 * k},${62 * k})`; g.fillRect(i * 32 + 21, j * 32 + 3, 9, 28); } });
const painted = () => tex(128, 128, 2329, (g, r) => { g.fillStyle = '#7c3a2a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2f6b57'; g.fillRect(0, 100, 128, 12); g.fillStyle = '#c9a65a'; g.fillRect(0, 96, 128, 3); speck(g, r, 128, 128, 300, 'rgba(30,12,8,0.24)', 'rgba(240,200,170,0.12)'); });

const KINDS = {
  slab: [slabs, 0.03, 0.8], chip: [chips, 0.03, 0.85], soffit: [soffit, 0.1, 0.7], glass: [glass, 0.06, 0.12], course: [courses, 0.03, 0.85], tread: [treads, 0.03, 0.85], pave: [paving, 0.02, 0.85],
  lozenge: [lozenge, 0.04, 0.45], timber: [timber, 0.05, 0.6], teal: [teal, 0.06, 0.15], roof: [gravel, 0.02, 0.95], lawn: [lawn, 0.02, 0.95], steel: [steel, 0.05, 0.35], door: [doors, 0.35, 0.3], word: [words, 0, 0.7], screen: [screen, 0.7, 0.4],
  tile: [greenTile, 0.03, 0.5], red: [painted, 0.05, 0.6],
} as const satisfies Record<string, readonly [() => THREE.Texture, number, number]>;
type Kind = keyof typeof KINDS;
const NIGHT: Partial<Record<Kind, number>> = { soffit: 0.5, glass: 0.55, course: 0.2, slab: 0.08, chip: 0.1, teal: 0.45, door: 0.9, screen: 0.9, tread: 0.1, red: 0.2, timber: 0.15 };

const turn = (r: P2[]) => (r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? [...r].reverse() : r);

export class Museum {
  readonly group = new THREE.Group();
  readonly stats = { tris: 0, ms: 0 };
  private mats = new Map<Kind, THREE.MeshStandardMaterial>();
  private job: Generator<void> | null = null;
  private made = false;
  private night = -1;
  private surf: Surface[] = [];
  /** The way down's legs: ends, half width, heights over PAD. */
  private legs: { a: P2; b: P2; y0: number; y1: number }[] = [];

  constructor(readonly doc: Doc, private d: { game: Game; scene: THREE.Scene; climb?: Climb; compile?: (o: THREE.Object3D) => Promise<unknown> }) {
    this.group.name = 'surface:museum';
    this.group.matrixAutoUpdate = false;
    d.scene.add(this.group);
    const L = DOWN.slice(1).map((p, i) => Math.hypot(p[0] - DOWN[i][0], p[1] - DOWN[i][1])), all = L.reduce((a, b) => a + b, 0), foot = terrainT(...DOWN[DOWN.length - 1]) - PAD;
    let s = 0;
    L.forEach((l, i) => { this.legs.push({ a: DOWN[i], b: DOWN[i + 1], y0: U + ((foot - U) * s) / all, y1: U + ((foot - U) * (s + l)) / all }); s += l; });
    // (no wood of the park's through the court, the steps and the way down)
    for (let x = 4760; x < 5020; x += 12) forestClear.push({ x, z: 3744, r: 13 });
    for (const [a, b] of FRONT) for (const p of [a, b]) forestClear.push({ x: p[0], z: p[1], r: 13 });
    for (let x = 4785; x < 4866; x += 10) for (const z of [3612, 3622, 3632]) forestClear.push({ x, z, r: 7 });
    this.solids();
  }
  static async load(region: string, d: ConstructorParameters<typeof Museum>[1]) {
    const doc = await fetch(`data/${region}.museum.json`).then((r) => (r.ok ? (r.json() as Promise<Doc>) : null)).catch(() => null);
    return doc && new Museum(doc, d);
  }
  /** Outlines for the maps: x, z pairs. */
  outlines() { const d = this.doc; return [d.west, d.low, d.over, d.east, d.back].map((r) => r.flat()); }

  /** Walls to run into, floors to walk on. */
  private solids() {
    const o: number[] = [], { doc } = this;
    const wall = (a: P2, b: P2, top: number, t = 0.3) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12));
      for (let i = 0; i < n; i++) {
        const p = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], q = [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2;
        o.push(x, z, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + t * 0.5, t, top + PAD - terrainT(x, z));
      }
    };
    const run = (r: P2[], top: number, but: (i: number) => boolean = () => false, close = true) => r.forEach((a, i) => { if ((close || i + 1 < r.length) && !but(i)) wall(a, r[(i + 1) % r.length], top); });
    run(doc.west, ROOF);
    run(doc.low, LOW);
    // (the east body without the mapped curve behind the drum's glass)
    const e = this.east();
    run(e, ROOF, (i) => i === e.length - 1);
    run(doc.back, ROOF);
    run(arc(BASE_R, 254, 150, 16), C + 6.6, undefined, false);
    run(arc(28, 150, 113, 6), ROOF, undefined, false);
    wall([4819.05, 3721.33], onDrum(28, 113), ROOF);
    // the court's edges: a parapet wherever there is neither steps, nor the sloping way, nor level ground
    const par = C + 0.95;
    for (const i of [1, 2, 3, 5, 7, 8, 9]) wall(COURT[i], COURT[i + 1], par, 0.22);
    // the terrace: its open sides
    const [n0, n1] = [4767.9, 4850];
    wall([n0, 3652.6], [n0, 3640.5], U + 1.1, 0.15);
    wall([n0, 3640.5], [4781.2, 3640.5], U + 1.1, 0.15);
    wall([4784.8, 3640.5], [n1, 3640.5], U + 1.1, 0.15);
    // the stair's face at its ends is the body and the drum's foot; the way down between its walls
    const surf = (pts: P2[], y: number) => this.surf.push(polySurface('prop', new Float32Array(pts.flat()), y, { pad: PAD }));
    surf(COURT, C);
    surf(this.terrace(), U);
    const slope = (a: P2, b: P2, l: number, r: number, y0: number, y1: number) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 5)), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      for (let i = 0; i < n; i++) {
        const s0 = (L * i) / n - 0.05, s1 = (L * (i + 1)) / n + 0.05, at = (s: number, v: number): P2 => [a[0] + u[0] * s - u[1] * v, a[1] + u[1] * s + u[0] * v], y = (s: number) => y0 + ((y1 - y0) * s) / L + PAD - terrainT(...at(s, 0));
        this.surf.push(polySurface('stair', new Float32Array([at(s0, -l), at(s1, -l), at(s1, r), at(s0, r)].flat()), y(s0), { slope: { ox: at(s0, 0)[0], oz: at(s0, 0)[1], ux: u[0], uz: u[1], len: s1 - s0, rise: y(s1) - y(s0) } }));
      }
    };
    const xm = 4786;
    slope([xm, STEPS.z0], [xm, STEPS.z1], xm - westFace(3678), drumEdge(3678) - xm + 1.5, C, U);
    const h0 = this.foot(), F = FRONT.length;
    FRONT.forEach(([a, b], i) => {
      slope(a, b, LEFT, RIGHT, h0 + ((C - h0) * i) / F, h0 + ((C - h0) * (i + 1)) / F);
      if (i + 1 < F) surf(this.landing(i), h0 + ((C - h0) * (i + 1)) / F);
    });
    for (const s of [-1, 1]) for (const [a, b] of this.flank(s)) wall(a, b, C + 0.6, 0.2);
    slope([4843, 3761], [4809, 3761], 6, 6, terrainT(4843, 3761) - PAD, C);
    wall([4843, 3767.2], [4809, 3767.2], C + 0.9, 0.2);
    wall([4843, 3754.8], [4809, 3754.8], C + 0.9, 0.2);
    this.legs.forEach((q, i) => {
      slope(q.a, q.b, 1.6, 1.6, q.y0, q.y1);
      const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), u: P2 = [(q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L];
      if (i) surf([[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]].map(([x, z]) => [q.a[0] + x, q.a[1] + z] as P2), q.y0);
      for (const s of [-1, 1]) {
        const [c0, c1] = this.trim(i, s), at = (t: number): P2 => [q.a[0] + u[0] * t - u[1] * 1.75 * s, q.a[1] + u[1] * t + u[0] * 1.75 * s];
        for (let t = c0; t < L + c1 - 0.1; t += 6) { const e1 = Math.min(L + c1, t + 6), ym = q.y0 + ((q.y1 - q.y0) * Math.min(L, t)) / L; wall(at(t), at(e1), ym + 1.0, 0.12); }
      }
    });
    // the people of the core and the lamps along its footways: up on the same floors
    const decks: number[] = [], lay = (r: P2[], y: number) => { for (const t of THREE.ShapeUtils.triangulateShape(r.map((p) => new THREE.Vector2(...p)), [])) decks.push(...[t[0], t[1], t[2], t[2]].flatMap((i) => r[i]), y + PAD); };
    const flight = (a: P2, b: P2, l: number, r: number, y0: number, y1: number, n: number) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], at = (t: number, v: number) => [a[0] + u[0] * t * L - u[1] * v, a[1] + u[1] * t * L + u[0] * v];
      for (let i = 0; i < n; i++) decks.push(...at(i / n, -l), ...at((i + 1) / n, -l), ...at((i + 1) / n, r), ...at(i / n, r), y0 + ((y1 - y0) * (i + 1)) / n + PAD);
    };
    lay(COURT, C);
    lay(this.terrace(), U);
    flight([xm, STEPS.z0], [xm, STEPS.z1], xm - westFace(3678), drumEdge(3678) - xm + 1.5, C, U, 20);
    FRONT.forEach(([a, b], i) => { flight(a, b, LEFT, RIGHT, h0 + ((C - h0) * i) / F, h0 + ((C - h0) * (i + 1)) / F, 9); if (i + 1 < F) lay(this.landing(i), h0 + ((C - h0) * (i + 1)) / F); });
    flight([4843, 3761], [4809, 3761], 6, 6, terrainT(4843, 3761) - PAD, C, 14);
    this.d.game.add_decks(new Float32Array(decks));
    // under the sloping things nobody walks: their sides are walls to the ground (above); the café
    run(turn(doc.cafe), 3.9 + terrainT(4850, 3780) - PAD);
    // the pavilion's posts
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.39; o.push(4767 + Math.cos(a) * 3.7, 3849 + Math.sin(a) * 3.7, 0, 0.2, 0.2, 5); }
    this.d.game.add_obstacles(new Float32Array(o));
    this.d.climb?.providers.push((x, z) => (x > 4600 && x < 5060 && z > 3590 && z < 3960 ? this.surf.filter((s) => x > s.x0 - 8 && x < s.x1 + 8 && z > s.z0 - 8 && z < s.z1 + 8) : []));
  }
  private foot() { return terrainT(...FRONT[0][0]) - PAD; }
  /** How the side wall of leg i runs past or short of its corner points (s: which side). */
  private trim(i: number, s: number): [number, number] {
    const side = (j: number) => { const a = this.legs[j], b = this.legs[j + 1]; if (!a || !b) return 0; return Math.sign((a.b[0] - a.a[0]) * (b.b[1] - b.a[1]) - (a.b[1] - a.a[1]) * (b.b[0] - b.a[0])) * s; };
    return [i ? side(i - 1) * 1.75 : 0, i < this.legs.length - 1 ? side(i) * -1.75 : 0];
  }
  private frontSide(i: number, end: 0 | 1, v: number): P2 {
    const [a, b] = FRONT[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), p = end ? b : a;
    return [p[0] - ((b[1] - a[1]) / L) * v, p[1] + ((b[0] - a[0]) / L) * v];
  }
  private landing(i: number): P2[] { return [this.frontSide(i, 1, -LEFT), this.frontSide(i, 1, RIGHT), this.frontSide(i + 1, 0, RIGHT), this.frontSide(i + 1, 0, -LEFT)]; }
  private flank(s: number): [P2, P2][] {
    const v = s < 0 ? -LEFT - 0.2 : RIGHT + 0.2, out: [P2, P2][] = [];
    FRONT.forEach((_, i) => { out.push([this.frontSide(i, 0, v), this.frontSide(i, 1, v)]); if (i + 1 < FRONT.length) out.push([this.frontSide(i, 1, v), this.frontSide(i + 1, 0, v)]); });
    return out;
  }
  private east(): P2[] { return turn(this.doc.east.filter((p) => p[0] > 4826 || p[1] > 3721 || p[1] < 3657)); }
  private terrace(): P2[] { return [[westFace(3671), 3671], ...arc(BASE_R, 223.6, 254, 6), [4825.5, 3656.6], [4850.3, 3658.4], [4850, 3640.5], [4767.9, 3640.5], [4767, 3652.5]]; }

  private *build(): Generator<void> {
    const B = new Bag<Kind>(), { doc } = this;
    B.frame(0, 0, 1, 0, PAD);
    const walls = (r: P2[], y0: number, y1: number, m: Kind, tw: number, th: number, k = 1, but: (a: P2, b: P2, i: number) => boolean = () => false, close = true) => {
      let s = 0;
      r.forEach((a, i) => {
        if (!close && i + 1 >= r.length) return;
        const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (!but(a, b, i) && l > 0.01) B.quad(m, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [s / tw, y0 / th], [(s + l) / tw, y0 / th], [(s + l) / tw, y1 / th], [s / tw, y1 / th], k);
        s += l;
      });
    };
    const flat = (r: P2[], y: number, m: Kind, t: number, k = 1, down = false) => {
      const R = r.map((p) => new THREE.Vector2(p[0], p[1]));
      if (THREE.ShapeUtils.isClockWise(R)) R.reverse();
      for (const [i, j, n] of THREE.ShapeUtils.triangulateShape(R, [])) {
        const [a, b, c] = (down ? [i, j, n] : [i, n, j]).map((q) => [R[q].x, y, R[q].y] as V3), uv = (q: V3) => [q[0] / t, -q[2] / t];
        B.tri(m, a, b, c, uv(a), uv(b), uv(c), k);
      }
    };
    const rail = (a: P2, b: P2, y0: number, y1: number, h = 1.05) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.6));
      B.bar('steel', [a[0], y0 + h, a[1]], [b[0], y1 + h, b[1]], 0.06, 0.05);
      B.bar('steel', [a[0], y0 + h * 0.55, a[1]], [b[0], y1 + h * 0.55, b[1]], 0.03, 0.03);
      for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = y0 + (y1 - y0) * t; B.box('steel', x, z, 0.03, 0.03, y, y + h, 1); }
    };

    // --- the bodies
    const west = turn(doc.west), low = turn(doc.low), east = this.east(), back = turn(doc.back), south = (a: P2, b: P2) => b[0] - a[0] > 20;
    walls(west, -2, ROOF, 'slab', 12.8, 9.6);
    walls(low, -2, LOW, 'slab', 12.8, 9.6, 0.98);
    walls(east, -1, ROOF, 'slab', 12.8, 9.6, 1, (a, b, i) => i === east.length - 1 || (south(a, b) && a[1] > 3700));
    walls(back, -2, ROOF - 6, 'slab', 12.8, 9.6);
    yield;
    // the long south front: rough chips low down, slabs over them, set back a little where the store's doors are
    for (let i = 0; i < east.length - 1; i++) {
      const a = east[i], b = east[i + 1];
      if (!(south(a, b) && a[1] > 3700)) continue;
      walls([a, b], C, C + 19.2, 'chip', 12.8, 19.2, 1, undefined, false);
      walls([a, b], C + 19.2, ROOF, 'slab', 12.8, 9.6, 1, undefined, false);
    }
    yield;
    // under and over the opening
    const [oa, ob, oc, od] = [doc.over[1], [4819.05, 3721.33] as P2, [4825.56, 3656.59] as P2, doc.over[0]];
    walls([oa, ob], SOFFIT, ROOF, 'slab', 12.8, 9.6, 1, undefined, false);
    walls([oc, od], SOFFIT, ROOF, 'slab', 12.8, 9.6, 1, undefined, false);
    flat([od, oa, ob, onDrum(28, 113), DRUM, onDrum(28, 254), oc], SOFFIT, 'soffit', 9.6, 0.62, true);
    // (a dark trough inside its edges, as the ribs stop short of the stone)
    for (const [a, b, s] of [[oa, ob, -1], [od, oc, 1]] as [P2, P2, number][]) B.quad('steel', ...([[a[0], SOFFIT - 0.02, a[1]], [b[0], SOFFIT - 0.02, b[1]], [b[0], SOFFIT - 0.02, b[1] + s * 1.1], [a[0], SOFFIT - 0.02, a[1] + s * 1.1]].slice()[s < 0 ? 'reverse' : 'slice']() as [V3, V3, V3, V3]), [0, 0], [1, 0], [1, 1], [0, 1], 0.3);
    flat(west, ROOF, 'roof', 4);
    flat([od, oa, ob, oc], ROOF, 'roof', 4);
    flat(east, ROOF, 'roof', 4);
    flat(low, LOW, 'roof', 4);
    flat(back, ROOF - 6, 'roof', 4);
    B.box('teal', 4925, 3697, 65, 5, ROOF, ROOF + 1.6, 6, 1, 'glass');
    { const c = arc(22, 0, -360, 40); walls(c, ROOF, ROOF + 2, 'slab', 12.8, 9.6, 0.9, undefined, true); flat(c.slice(0, -1), ROOF + 2, 'roof', 4); }
    yield;

    // --- the drum: leaning glass, dark collar at the soffit, stone foot with its doors
    const ring = (r0: number, r1: number, y0: number, y1: number, a0: number, a1: number, n: number, m: Kind, tw: number, v0: number, v1: number, k = 1) => {
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, p = onDrum(r0, a), q = onDrum(r0, b), s = onDrum(r1, b), t = onDrum(r1, a), u = (d: number) => (Math.abs(d - a0) * Math.PI * r0) / 180 / tw;
        const N = (d: number): V3 => [Math.cos(rad(d)), (r0 - r1) / (y1 - y0 || 1), Math.sin(rad(d))];
        B.quad(m, [p[0], y0, p[1]], [q[0], y0, q[1]], [s[0], y1, s[1]], [t[0], y1, t[1]], [u(a), v0], [u(b), v0], [u(b), v1], [u(a), v1], k, [N(a), N(b), N(b), N(a)]);
      }
    };
    for (let j = 0; j < 4; j++) { const y = (t: number) => C + ((SOFFIT - C) * t) / 4, r = (t: number) => 28 - (3.5 * t) / 4; ring(r(j), r(j + 1), y(j), y(j + 1), 254, 112, 48, 'glass', 12, (j * 7.85) / 12.25, ((j + 1) * 7.85) / 12.25, 1 - 0.09 * j); }
    ring(25.6, 25.6, SOFFIT - 1.1, SOFFIT, 256, 110, 48, 'steel', 1, 0, 1, 0.35);
    for (const y of [C + 9.4, C + 19]) ring(28.05 - ((y - C) / 31.4) * 3.5 + 0.12, 28.05 - ((y - C) / 31.4) * 3.5 + 0.12, y, y + 0.3, 254, 112, 48, 'steel', 1, 0, 1, 0.8);
    ring(BASE_R, BASE_R, C, C + 6.6, 254, 149, 36, 'course', 4.8, 0, 6.6 / 3.6);
    for (let i = 0; i < 36; i++) { const a = 254 - (105 * i) / 36, b = 254 - (105 * (i + 1)) / 36, p = onDrum(BASE_R, a), q = onDrum(BASE_R, b), s = onDrum(27, b), t = onDrum(27, a), y = C + 6.6; B.quad('course', [p[0], y, p[1]], [q[0], y, q[1]], [s[0], y, s[1]], [t[0], y, t[1]], [0, 0], [0.6, 0], [0.6, 0.5], [0, 0.5]); }
    ring(BASE_R + 0.03, BASE_R + 0.03, C, C + 3, 177, 156, 8, 'door', 10.6, 0, 1);
    ring(BASE_R + 0.5, BASE_R + 0.5, C + 3, C + 3.25, 178, 155, 8, 'steel', 1, 0, 1, 0.6);
    ring(BASE_R + 0.04, BASE_R + 0.04, C + 4.05, C + 5.75, 177, 158.4, 8, 'word', 9.4, 0, 1);
    { const [p, q] = [onDrum(BASE_R, 149), onDrum(28, 149)]; walls([p, q], C, C + 6.6, 'course', 4.8, 3.6, 1, undefined, false); }
    walls([[4819.05, 3721.33], onDrum(28, 113)].reverse() as P2[], C, SOFFIT, 'slab', 12.8, 9.6, 0.8, undefined, false);
    walls([[4819.05, 3721.33], onDrum(28, 113)] as P2[], C, SOFFIT, 'slab', 12.8, 9.6, 0.8, undefined, false);
    walls([onDrum(28, 254), oc], U, SOFFIT, 'slab', 12.8, 9.6, 0.8, undefined, false);
    walls([oc, onDrum(28, 254)], U, SOFFIT, 'slab', 12.8, 9.6, 0.8, undefined, false);
    yield;

    // --- the stair, its rails, the terrace
    const { z0, z1, n } = STEPS, dz = (z1 - z0) / n, dy = (U - C) / n;
    for (let i = 0; i < n; i++) {
      const a = z0 + dz * i, b = a + dz, y = C + dy * i, xl = westFace(a) - 0.1, xr = drumEdge(a) + 0.4, k = 0.86 - 0.12 * (i / n), u = (xr - xl) / 3;
      B.quad('tread', [xl, y, a], [xr, y, a], [xr, y + dy, a], [xl, y + dy, a], [0, 0], [u, 0], [u, 0.3], [0, 0.3], k * 0.72);
      B.quad('tread', [xl, y + dy, a], [xr, y + dy, a], [xr, y + dy, b], [xl, y + dy, b], [0, 0.66], [u, 0.66], [u, 0.99], [0, 0.99], k);
    }
    for (const x of [westFace(3678) + 0.6, 4777, 4778.6, drumEdge(3678) - 2.4]) rail([x, z0], [x, z1], C, U, 0.95);
    flat(this.terrace(), U, 'pave', 12, 0.94);
    walls([[4767.9, 3652.6], [4767.9, 3640.5], [4850, 3640.5]].reverse() as P2[], -2, U, 'course', 4.8, 3.6, 0.95, undefined, false);
    rail([4767.9, 3652.6], [4767.9, 3640.7], U, U);
    rail([4767.9, 3640.7], [4781.2, 3640.7], U, U);
    rail([4784.8, 3640.7], [4850, 3640.7], U, U);
    yield;

    // --- the court, its edges and its lawn
    flat(COURT, C, 'pave', 12);
    const edge = (a: P2, b: P2, top: number, t = 0.44) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / L) * t, nz = ((b[0] - a[0]) / L) * t, A: P2 = [a[0] + nx, a[1] + nz], D: P2 = [b[0] + nx, b[1] + nz];
      walls([A, D], -2.5, top, 'course', 4.8, 3.6, 1, undefined, false);
      walls([b, a], -2.5, top, 'course', 4.8, 3.6, 1, undefined, false);
      B.quad('course', [A[0], top, A[1]], [D[0], top, D[1]], [b[0], top, b[1]], [a[0], top, a[1]], [0, 0.05], [L / 4.8, 0.05], [L / 4.8, 0.12], [0, 0.12], 1.08);
      for (const [p, q] of [[a, A], [D, b]] as [P2, P2][]) walls([p, q], -2.5, top, 'course', 4.8, 3.6, 1, undefined, false);
    };
    for (const i of [1, 2, 3, 5, 7, 8, 9]) edge(COURT[i], COURT[i + 1], C + 0.95);
    { const r = turn(doc.lawn); walls(r, C, C + 0.14, 'course', 4.8, 3.6); flat(r, C + 0.14, 'lawn', 3); }
    // the sloping way at the court's east end
    { const y0 = terrainT(4843, 3761) - PAD; B.quad('pave', [4809, C, 3767], [4843, y0, 3767], [4843, y0, 3755], [4809, C, 3755], [0, 0], [34 / 12, 0], [34 / 12, 1], [0, 1]); edge([4809, 3767], [4843, 3767], C + 0.9); edge([4843, 3755], [4809, 3755], C + 0.9); }
    // --- the steps up from the square
    const h0 = this.foot(), rise = (C - h0) / FRONT.length, N = 9;
    FRONT.forEach((_, i) => {
      const at = (t: number, v: number): P2 => { const p = this.frontSide(i, 0, v), q = this.frontSide(i, 1, v); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
      for (let j = 0; j < N; j++) {
        const y = h0 + rise * (i + j / N), y1 = y + rise / N, [a, b, c, d] = [at(j / N, -LEFT), at(j / N, RIGHT), at((j + 1) / N, RIGHT), at((j + 1) / N, -LEFT)], w = (LEFT + RIGHT) / 3;
        B.quad('tread', [a[0], y - (j ? 0 : 0.4), a[1]], [b[0], y - (j ? 0 : 0.4), b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [0, 0], [w, 0], [w, 0.3], [0, 0.3], 0.82);
        B.quad('tread', [a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [0, 0.66], [w, 0.66], [w, 0.99], [0, 0.99], 1.12);
      }
      if (i + 1 < FRONT.length) flat(this.landing(i), h0 + rise * (i + 1), 'pave', 12);
    });
    for (const s of [-1, 1]) for (const [k, [a, b]] of this.flank(s).entries()) { const top = Math.min(C + 0.9, h0 + rise * (Math.floor(k / 2) + 1) + 0.9); s < 0 ? edge(b, a, top) : edge(a, b, top); if (s < 0) rail(b, a, top - 0.1, top - 0.1, 0.5); }
    yield;

    // --- on the south front: the high window, the glass bay, the browned band with the store's doors
    const zs = (x: number) => 3721.33 + ((x - 4819.05) * (3733.76 - 3721.33)) / (5003.63 - 4819.05);
    const panel = (m: Kind, x0: number, x1: number, y0: number, y1: number, out: number, tw: number, th: number, k = 1) => { const a: P2 = [x0, zs(x0) + out], b: P2 = [x1, zs(x1) + out]; walls([a, b], y0, y1, m, tw, th, k, undefined, false); };
    panel('teal', 4830, 4838.5, 22, 27.5, 0.04, 4.5, 6, 0.6);
    for (const [x0, x1, y0, y1, w] of [[4901.6, 4908.4, 14, 40, 2.6]] as number[][]) {
      const a: P2 = [x0, zs(x0)], b: P2 = [x1, zs(x1)], a1: P2 = [x0, a[1] + w], b1: P2 = [x1, b[1] + w];
      walls([a, a1, b1, b], y0, y1, 'teal', 4.5, 6, 1, undefined, false);
      flat([a, a1, b1, b], y1, 'roof', 4); flat([a, a1, b1, b], y0, 'steel', 1, 0.5, true);
    }
    panel('steel', 4924.6, 5000.4, C, C + 9.3, 0.02, 1, 9, 0.35);
    panel('lozenge', 4925, 5000, C + 4, C + 9, 0.35, 2.4, 2.4);
    for (let x = 4926; x < 4998; x += 9) if (x < 4972 || x > 4984) panel('timber', x, x + 8, C, C + 3.9, 0.1, 6, 4);
    { const a: P2 = [4925, zs(4925)], b: P2 = [5000, zs(5000)]; B.quad('steel', [a[0], C + 4, a[1]], [b[0], C + 4, b[1]], [b[0], C + 4, b[1] + 0.35], [a[0], C + 4, a[1] + 0.35], [0, 0], [1, 0], [1, 1], [0, 1], 0.4); }
    // the west wing's lobby and the screen beside the stair (on the wall along the opening)
    const xw = (z: number) => 4761.78 + ((3717.65 - z) * (4766.97 - 4761.78)) / (3717.65 - 3652.52);
    const side = (m: Kind, za: number, zb: number, y0: number, y1: number, out: number, tw: number, th: number, u1?: number) => { const a: P2 = [xw(za) + out, za], b: P2 = [xw(zb) + out, zb], L = za - zb; B.quad(m, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [0, 0], [u1 ?? L / tw, 0], [u1 ?? L / tw, u1 ? 1 : (y1 - y0) / th], [0, u1 ? 1 : (y1 - y0) / th]); };
    side('teal', 3716, 3690, C, C + 4.4, 0.05, 4.5, 6);
    side('door', 3708, 3698, C, C + 2.9, 0.09, 1, 1, 1);
    side('steel', 3716.4, 3688, C + 4.4, C + 5, 0.4, 1, 1);
    side('screen', 3713, 3691.5, C + 5.2, C + 12.4, 0.2, 1, 1, 1);
    side('teal', 3680, 3656, U + 3, U + 12, 0.04, 4.5, 6);
    yield;

    // --- the way down behind
    this.legs.forEach((q, i) => {
      const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), u: P2 = [(q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L], at = (t: number, v: number, y: number): V3 => [q.a[0] + u[0] * t - u[1] * v, y, q.a[1] + u[1] * t + u[0] * v], y = (t: number) => q.y0 + ((q.y1 - q.y0) * Math.max(0, Math.min(L, t))) / L;
      B.quad('roof', at(0, 1.7, q.y0), at(L, 1.7, q.y1), at(L, -1.7, q.y1), at(0, -1.7, q.y0), [0, 0], [L / 4, 0], [L / 4, 0.85], [0, 0.85], 1.2);
      if (i) B.quad('roof', [q.a[0] - 1.7, q.y0, q.a[1] + 1.7], [q.a[0] + 1.7, q.y0, q.a[1] + 1.7], [q.a[0] + 1.7, q.y0, q.a[1] - 1.7], [q.a[0] - 1.7, q.y0, q.a[1] - 1.7], [0, 0], [0.85, 0], [0.85, 0.85], [0, 0.85], 1.2);
      for (const s of [-1, 1]) {
        const [c0, c1] = this.trim(i, s), t0 = c0, t1 = L + c1, P = [at(t0, 1.7 * s, -2), at(t1, 1.7 * s, -2), at(t1, 1.7 * s, y(t1) + 0.12), at(t0, 1.7 * s, y(t0) + 0.12)] as [V3, V3, V3, V3], l = (t1 - t0) / 4.8;
        const T = [[0, 0], [l, 0], [l, (y(t1) + 2) / 3.6], [0, (y(t0) + 2) / 3.6]];
        if (s > 0) B.quad('course', P[0], P[1], P[2], P[3], T[0], T[1], T[2], T[3]); else B.quad('course', P[1], P[0], P[3], P[2], T[1], T[0], T[3], T[2]);
        const a = at(t0, 1.6 * s, 0), b = at(t1, 1.6 * s, 0);
        rail([a[0], a[2]], [b[0], b[2]], y(t0), y(t1));
      }
    });
    yield;
    // --- the restaurant by the pond, low and dark, glass to the water
    { const r = turn(doc.cafe), g = terrainT(4850, 3780) - PAD; walls(r, g - 1.6, g + 3.4, 'teal', 4.5, 6); walls(r, g + 3.4, g + 3.9, 'steel', 1, 1, 0.5); flat(r, g + 3.9, 'roof', 4); }
    // --- the pavilion: eight posts on stone in the water, a green roof with a finial
    {
      const [px, pz] = [4767, 3849], g = terrainT(px, pz) - PAD, P = (r: number, i: number): P2 => { const a = -(i * Math.PI) / 4 - 0.39; return [px + Math.cos(a) * r, pz + Math.sin(a) * r]; }, oct = (r: number) => Array.from({ length: 8 }, (_, i) => P(r, i));
      for (let i = 0; i < 8; i++) { const a = P(3.7, i), b = P(3.7, i + 1); B.post(a[0], a[1], g - 0.6, g + 0.7, 0.24, 'course'); B.post(a[0], a[1], g + 0.7, g + 3.7, 0.15, 'red'); B.bar('red', [a[0], g + 3.4, a[1]], [b[0], g + 3.4, b[1]], 0.18, 0.34); if (i !== 5) rail(a, b, g + 0.72, g + 0.72, 0.55); }
      walls(oct(4), g + 0.45, g + 0.72, 'red', 1.2, 1.2); flat(oct(4), g + 0.72, 'red', 1.2);
      const rf: [number, number][] = [[5.3, 3.75], [3.9, 4.35], [2.2, 5.3], [0.35, 6.9]];
      for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const [r0, y0] = rf[k], [r1, y1] = rf[k + 1], a = P(r0, i), b = P(r0, i + 1), c = P(r1, i + 1), d = P(r1, i), w = r0 * 0.38, v = r1 * 0.38; B.quad('tile', [a[0], g + y0 + (k ? 0 : 0.25), a[1]], [b[0], g + y0 + (k ? 0 : 0.25), b[1]], [c[0], g + y1, c[1]], [d[0], g + y1, d[1]], [-w, k * 0.7], [w, k * 0.7], [v, k * 0.7 + 0.7], [-v, k * 0.7 + 0.7]); if (!k) B.quad('red', [b[0], g + y0 + 0.25, b[1]], [a[0], g + y0 + 0.25, a[1]], [px, g + 3.9, pz], [px, g + 3.9, pz], [0, 0], [2, 0], [1, 1], [1, 1], 0.7); }
      B.post(px, pz, g + 6.8, g + 7.9, 0.2, 'lozenge'); B.post(px, pz, g + 7.9, g + 8.3, 0.32, 'lozenge');
    }
    yield;

    // --- on the land: the square before the steps, the ways round the pond
    const land = new Bag<Kind>();
    land.frame(0, 0, 1, 0, null);
    const lay = function* (r: P2[], y: number, m: Kind, t: number, k: number) {
      const R = r.map((p) => new THREE.Vector2(p[0], p[1]));
      if (THREE.ShapeUtils.isClockWise(R)) R.reverse();
      for (const [i, j, q] of THREE.ShapeUtils.triangulateShape(R, [])) {
        for (const c of cutByGrid([R[i], R[q], R[j]].map((p) => [p.x, p.y]))) for (let e = 1; e + 1 < c.length; e++) { const V = [c[0], c[e], c[e + 1]].map((p) => [p[0], y, p[1]] as V3); land.tri(m, V[0], V[1], V[2], ...(V.map((p) => [p[0] / t, -p[2] / t]) as [number[], number[], number[]]), k); }
        yield;
      }
    };
    yield* lay(doc.square, 0.09, 'pave', 12, 1);
    for (const w of doc.paths) for (let i = 0; i + 1 < w.length; i++) {
      const [a, b] = [w[i], w[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / L) * 1.5, nz = ((b[0] - a[0]) / L) * 1.5;
      if (L > 0.5) yield* lay([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], 0.075, 'roof', 4, 1.15);
    }
    doc.pond.forEach((a, i) => { const b = doc.pond[(i + 1) % doc.pond.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return; land.frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / L, (b[1] - a[1]) / L, null); land.box('course', 0, 0, L / 2 + 0.1, 0.28, -0.4, 0.3, 3.6); });
    yield;
    const g = new THREE.Group();
    for (const bag of [B, land]) for (const [m, b] of bag.b) { g.add(this.mesh(m, b, bag === B)); yield; }
    const add = () => { this.group.add(g); g.traverse((o) => (o as THREE.Mesh).isMesh && dropAfterUpload((o as THREE.Mesh).geometry)); };
    if (this.d.compile) void this.d.compile(g).catch(() => undefined).then(add); else add();
  }

  private mat(k: Kind) {
    let m = this.mats.get(k);
    if (m) return m;
    const [make, e, rough] = KINDS[k], t = make();
    if (t.wrapS !== THREE.RepeatWrapping && k === 'door') t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
    m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: e, roughness: rough, vertexColors: true, envMapIntensity: k === 'glass' || k === 'teal' ? 1.2 : 0.6 });
    if (k === 'word') m.alphaTest = 0.5;
    if (k === 'pave' || k === 'roof' || k === 'lawn') Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    if (!['soffit', 'glass', 'word', 'door', 'screen'].includes(k)) snowTop(m);
    this.mats.set(k, m);
    return m;
  }
  private mesh(k: Kind, b: Buf, cast: boolean) {
    const g = new THREE.BufferGeometry();
    for (const [n, a, s] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.t, 2], ['color', b.c, 3], ['ktaPad', b.pad, 2]] as [string, number[], number][]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mat(k));
    m.name = `museum ${k}`;
    m.castShadow = cast && k !== 'word' && k !== 'pave';
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    this.stats.tris += b.p.length / 9;
    return m;
  }

  update(x: number, z: number, night: number, budget = 1.5) {
    const d = Math.hypot(Math.max(4600 - x, 0, x - 5040), Math.max(3600 - z, 0, z - 3940));
    this.group.visible = d < 1500;
    if (Math.abs(night - this.night) > 0.01) { this.night = night; for (const [k, m] of this.mats) m.emissiveIntensity = KINDS[k][1] * (1 - night) + (NIGHT[k] ?? 0.02) * night; }
    if (!this.made && d < 1100) { this.made = true; this.job = this.build(); }
    const t = performance.now();
    while (this.job && performance.now() - t < budget) if (this.job.next().done) { this.job = null; this.night = -1; }
    this.stats.ms = Math.max(this.stats.ms, performance.now() - t);
  }
  buildNow(x: number, z: number) { this.update(x, z, Math.max(0, this.night), Infinity); return this.stats; }
}

