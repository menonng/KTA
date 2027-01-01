// Stations at ground level (지상역, kta-core surface_station.rs): platforms beside the real tracks
// and the concourse over them. The core walks them by the rules of every other station, and
// station.ts lays their floors, stairs, screen doors, gates, signs and shops; this draws the
// rest, as photographs of each station show it (Wikimedia Commons, looked at only):
//
// 용산 (surface/photos/yongsan, 2015-2026):
// - the platforms lie under the building: white square columns in a row down each, a panelled
//   soffit with rows of fluorescent lamps, yellow blocks and a white line along the edges, screen
//   doors on the electric ones, a low steel-tube fence on the edge no train uses, open edges on
//   the low ones of the mainline trains; past the building steel posts carry a sheet roof;
// - the concourse (its plan: the operator's guide map, kta-core surface_station.rs): a great hall
//   with grey panels and a lit band over the shop fronts, windows above, a glass roof on white steel
//   tube trusses between two rows of round columns, a flat ceiling outside them; low tiled halls
//   either side with the stairs, escalators and lifts to the platforms;
// - the front: a wide flight of grey granite steps with benches of the same stone, round columns
//   clad in grey stone, a mirror-like rippled metal ceiling over it, the name over the head of it;
// - the west exit: a long covered footbridge on posts, its stair down to the street.
//
// Every part has its own canvas texture. Sizes not on the map (column pitch, truss depth, storey
// heights) are estimates read off the photographs. Built when the player comes within BUILD m.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { Builder, rng } from './station';
import { lazyCanvasTexture } from './bmtex';
import { glass as glazing } from './weathering';
import { dropTreeAfterUpload } from './lean';
import { markSurface } from './viewcull';
import { stationDef } from '../sim/stations';
import { buildDrum, drumBoxes } from './surfacedrum';
import { columnsOf, coverOf, edgesAt, HEAD, HIGH, legsOf, LIFT, onMap, onOpenWay, platformsOf, surfaceRows, underside, wellsOf, type SurfaceRow } from './surfacecols';

const BUILD = 800, DROP = 1100, SLICE_MS = 4;
/** Lower band of the concourse's walls (door heads, shop fronts); the ground over the rails' head. */
const BAND = 3.3, RAIL = 0.46;
/** Contact wire over the rail head. */
const WIRE = 5.2;

/** What stands on the platform edges that are not the trains' own (v of the edge). */
type Face = 'fence' | 'doors' | 'wall' | 'open';
const FACES: Record<string, Record<string, Face>> = { 용산: { '8.9': 'fence', '35.0': 'doors', '44.3': 'doors', '69.4': 'wall' } };

type Ctx = CanvasRenderingContext2D;
const tex = (w: number, h: number, seed: number, draw: (g: Ctx, r: () => number) => void) => {
  const t = lazyCanvasTexture(w, h, (g) => draw(g, rng(seed)));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const speck = (g: Ctx, r: () => number, w: number, h: number, n: number, dark: string, light: string) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? dark : light;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
};

/** Soffit over the platforms, 6 x 6 m: pale metal panels 1.5 m wide with dark joints, a lamp row's trough. */
const soffitTex = () => tex(512, 512, 811, (g, r) => {
  g.fillStyle = '#5c605f';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) {
    const l = 196 + r() * 14;
    g.fillStyle = `rgb(${l},${l + 2},${l})`;
    g.fillRect(i * 128 + 3, j * 64 + 2, 122, 60);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(i * 128 + 3, j * 64 + 2, 122, 2);
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(90,84,70,${0.05 + r() * 0.08})`;
    g.beginPath();
    g.ellipse(r() * 512, r() * 512, 10 + r() * 40, 8 + r() * 20, r() * 3, 0, 7);
    g.fill();
  }
});
/** White painted column cladding, 1.6 m round by 3.2 m: two panels a face, a grey kick plate, scuffs. */
const columnTex = () => tex(256, 512, 821, (g, r) => {
  g.fillStyle = '#e7e8e5';
  g.fillRect(0, 0, 256, 512);
  g.fillStyle = 'rgba(90,94,94,0.7)';
  g.fillRect(0, 0, 3, 512);
  g.fillRect(126, 0, 3, 512);
  g.fillRect(0, 210, 256, 3);
  g.fillStyle = '#8b9090';
  g.fillRect(0, 488, 256, 24);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(80,80,74,${0.04 + r() * 0.1})`;
    g.fillRect(r() * 256, 330 + r() * 160, 4 + r() * 26, 1 + r() * 3);
  }
});
/** Low platforms' paving, 6 x 6 m: 40 cm pale squares, a dark band every 6 m, worn joints. */
const lowFloorTex = () => tex(512, 512, 823, (g, r) => {
  const n = 15, s = 512 / n;
  g.fillStyle = '#8d8f8b';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const dark = j === 0;
    const l = (dark ? 88 : 172) + r() * 18;
    g.fillStyle = `rgb(${l},${l},${l - 4})`;
    g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2);
  }
  speck(g, r, 512, 512, 2600, 'rgba(60,60,56,0.12)', 'rgba(240,240,236,0.12)');
});
/** Platform edge strip, 1.2 m across by 3 m along: coping stone, white line, warning blocks. */
const edgeTex = () => tex(256, 640, 827, (g, r) => {
  const px = 256 / 1.2;
  g.fillStyle = '#b3b4af';
  g.fillRect(0, 0, 256, 640);
  g.fillStyle = 'rgba(70,72,70,0.5)';
  for (let j = 0; j < 640; j += 128) g.fillRect(0, j, 0.55 * px, 2);
  g.fillStyle = '#ecece6';
  g.fillRect(0.45 * px, 0, 0.12 * px, 640);
  const b = 0.3 * px;
  for (let j = 0; j < 10; j++) {
    g.fillStyle = `rgb(${214 + r() * 14},${166 + r() * 12},${38 + r() * 14})`;
    g.fillRect(0.75 * px, j * b + 1, b - 2, b - 2);
    g.fillStyle = 'rgba(120,84,10,0.55)';
    for (let a = 0; a < 6; a++) for (let c = 0; c < 6; c++) {
      g.beginPath();
      g.arc(0.75 * px + (a + 0.5) * (b / 6), (j + (c + 0.5) / 6) * b, 2.6, 0, 7);
      g.fill();
    }
  }
  speck(g, r, 256, 640, 900, 'rgba(50,50,46,0.15)', 'rgba(255,255,255,0.12)');
});
/** Precast platform edge and wall foot, 4 x 1.4 m: concrete with a shadowed lip and rust runs. */
const concreteTex = () => tex(512, 256, 829, (g, r) => {
  g.fillStyle = '#9d9c95';
  g.fillRect(0, 0, 512, 256);
  speck(g, r, 512, 256, 3000, 'rgba(70,68,62,0.2)', 'rgba(210,208,200,0.2)');
  g.fillStyle = 'rgba(60,58,54,0.5)';
  for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 2, 256);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(96,66,44,${0.05 + r() * 0.1})`;
    g.fillRect(r() * 512, r() * 80, 2 + r() * 8, 40 + r() * 150);
  }
});
/** Upper wall of the concourse, 6 m along by 6 m up (v = 0 at the band): lit advert band, grey panels, windows. */
const hallTex = () => tex(1024, 1024, 839, (g, r) => {
  const y = (m: number) => 1024 - (m / 6) * 1024, k = 1024 / 6;
  g.fillStyle = '#c3c7c8';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
    const l = 192 + r() * 10;
    g.fillStyle = `rgb(${l},${l + 4},${l + 6})`;
    g.fillRect(i * 256 + 3, y(1.2 + j) - k + 3, 250, k - 6);
  }
  // the band over the shops: soffit light, then a dark fascia
  g.fillStyle = '#f2f0e6';
  g.fillRect(0, y(0.16), 1024, 0.16 * k);
  g.fillStyle = '#3f474c';
  g.fillRect(0, y(1.15), 1024, 0.98 * k);
  g.fillStyle = '#7f8a90';
  g.fillRect(0, y(1.2), 1024, 0.07 * k);
  // a row of windows, two to a bay
  for (let i = 0; i < 2; i++) {
    const x = i * 512 + 60, w = 392;
    const gr = g.createLinearGradient(0, y(4.4), 0, y(2.4));
    gr.addColorStop(0, '#7e98a6');
    gr.addColorStop(0.6, '#a9bcc4');
    gr.addColorStop(1, '#5d6f78');
    g.fillStyle = '#e4e7e7';
    g.fillRect(x - 8, y(4.4) - 8, w + 16, 2 * k + 16);
    g.fillStyle = gr;
    g.fillRect(x, y(4.4), w, 2 * k);
    g.fillStyle = '#e4e7e7';
    for (const f of [1 / 3, 2 / 3]) g.fillRect(x + w * f - 4, y(4.4), 8, 2 * k);
  }
});
/** Lower band of the concourse's walls, 3 m along by 3.3 m up: pale stone slabs, a dark skirting. */
const bandTex = () => tex(512, 560, 853, (g, r) => {
  g.fillStyle = '#80837f';
  g.fillRect(0, 0, 512, 560);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const l = 202 + r() * 16;
    g.fillStyle = `rgb(${l},${l - 2},${l - 8})`;
    g.fillRect(i * 128 + 1, j * 135 + 1, 126, 133);
  }
  speck(g, r, 512, 540, 3600, 'rgba(110,106,98,0.16)', 'rgba(250,248,240,0.2)');
  g.fillStyle = '#4c4f4e';
  g.fillRect(0, 536, 512, 24);
});
/** White-painted steel tube, 1 m. */
const tubeTex = () => tex(64, 128, 857, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, '#d9dcdb');
  gr.addColorStop(0.5, '#f4f5f3');
  gr.addColorStop(1, '#cfd3d2');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 128);
  speck(g, r, 64, 128, 90, 'rgba(90,90,84,0.12)', 'rgba(255,255,255,0.3)');
});
/** Glass of the roof, 2 x 2 m: pale, white glazing bars, dust. */
const roofGlassTex = () => tex(256, 256, 859, (g, r) => {
  g.fillStyle = '#cfe2ea';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(150,160,158,${0.05 + r() * 0.1})`;
    g.fillRect(r() * 256, r() * 256, 6 + r() * 40, 2 + r() * 14);
  }
  g.fillStyle = '#f3f5f4';
  g.fillRect(0, 0, 9, 256);
  g.fillRect(0, 0, 256, 9);
  g.fillRect(126, 0, 5, 256);
});
/** Roof panels beside the glass and over the aisles, 4 x 4 m: white metal sheet, fine ribs. */
const sheetTex = () => tex(256, 256, 863, (g, r) => {
  g.fillStyle = '#dfe2e1';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = 'rgba(120,128,130,0.35)';
    g.fillRect(i * 16, 0, 2, 256);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(i * 16 + 2, 0, 3, 256);
  }
  g.fillStyle = 'rgba(80,86,88,0.5)';
  g.fillRect(0, 0, 256, 2);
  speck(g, r, 256, 256, 200, 'rgba(90,90,84,0.12)', 'rgba(255,255,255,0.2)');
});
/** Grey-green granite of the steps and columns, 1.2 x 1.2 m: flamed slabs, thin joints. */
const graniteTex = () => tex(512, 512, 877, (g, r) => {
  g.fillStyle = '#8e938c';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = 90 + r() * 120;
    g.fillStyle = `rgba(${v},${v + 4},${v - 3},0.35)`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 2.4, 1 + r() * 2.4);
  }
  g.fillStyle = 'rgba(50,54,50,0.75)';
  g.fillRect(0, 0, 512, 3);
  g.fillRect(0, 256, 512, 2);
  g.fillRect(0, 0, 3, 512);
});
/** The rippled mirror metal over the front steps, 4 x 4 m. */
const rippleTex = () => tex(512, 512, 881, (g, r) => {
  g.fillStyle = '#aeb6b8';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const x = r() * 512, y = r() * 512, w = 20 + r() * 90, h = 3 + r() * 9, l = 120 + r() * 135;
    g.fillStyle = `rgba(${l},${l + 4},${l + 6},0.35)`;
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      g.beginPath();
      g.ellipse(x + ox, y + oy, w, h, 0.25 * Math.sin(i), 0, 7);
      g.fill();
    }
  }
  g.strokeStyle = 'rgba(70,78,80,0.8)';
  g.lineWidth = 3;
  g.strokeRect(0, 0, 512, 512);
  g.beginPath();
  g.moveTo(256, 0);
  g.lineTo(256, 512);
  g.stroke();
});
/** Bridge sides, 3 m by 3.8 m: white parapet panel, glass, a blue fascia. */
const bridgeTex = () => tex(512, 640, 883, (g, r) => {
  const k = 640 / 3.8, y = (m: number) => 640 - m * k;
  g.fillStyle = '#d2d6d5';
  g.fillRect(0, 0, 512, 640);
  const gr = g.createLinearGradient(0, y(3.4), 0, y(1.5));
  gr.addColorStop(0, '#6c828e');
  gr.addColorStop(0.55, '#a7bac2');
  gr.addColorStop(1, '#55666e');
  g.fillStyle = gr;
  g.fillRect(0, y(3.4), 512, 1.9 * k);
  g.fillStyle = '#eceeed';
  for (const x of [0, 171, 341]) g.fillRect(x, y(3.4), 9, 1.9 * k);
  g.fillRect(0, y(1.5) - 5, 512, 10);
  g.fillRect(0, y(3.4) - 5, 512, 10);
  g.fillStyle = '#4c6577';
  g.fillRect(0, y(3.8), 512, 0.32 * k);
  g.fillStyle = 'rgba(90,96,98,0.7)';
  g.fillRect(0, y(1.5), 3, 1.5 * k);
  g.fillRect(256, y(1.5), 3, 1.5 * k);
  for (let i = 0; i < 24; i++) {
    g.fillStyle = 'rgba(70,72,68,0.09)';
    g.fillRect(r() * 512, y(1.5), 2 + r() * 5, 40 + r() * 150);
  }
});
/** Steel posts and fences, 1 m: grey galvanised with drips. */
const steelTex = () => tex(128, 128, 887, (g, r) => {
  g.fillStyle = '#9aa2a4';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(230,236,236,0.12)' : 'rgba(60,66,68,0.12)';
    g.fillRect(r() * 128, r() * 128, 2 + r() * 10, 2 + r() * 10);
  }
});
/** Heads of the fixed screen doors, 4 m by 0.5 m: brushed steel with a door mark each. */
const headTex = () => tex(512, 64, 907, (g, r) => {
  g.fillStyle = '#b9bec0';
  g.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 200; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,96,98'},0.12)`;
    g.fillRect(0, r() * 64, 512, 1);
  }
  g.fillStyle = '#2f3a42';
  g.fillRect(150, 12, 212, 40);
  g.fillStyle = '#e8ebea';
  g.font = '26px "Noto Sans KR", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('발빠짐 주의', 256, 33);
});
const lampTex = () => tex(64, 128, 911, (g) => {
  g.fillStyle = '#c9cdcb';
  g.fillRect(0, 0, 64, 128);
  g.fillStyle = '#fdfcf6';
  g.fillRect(8, 0, 48, 128);
});
const SANS = '"Pretendard", "Noto Sans KR", sans-serif';
/** Shop fronts along the concourse, four of 4 x 3.3 m: fascia with the name, lit shelves behind glass (docs/brand-bible.md). */
const frontTex = () => tex(2048, 422, 929, (g, r) => {
  const shops: [string, string, string, string][] = [['기가커피', '#f2c230', '#3a2418', '#8a6a48'], ['버거퀸', '#5a3a26', '#f4e6cc', '#b08050'], ['GG24', '#1f7f9c', '#ffffff', '#d8dcd8'], ['CUZ', '#6d4f94', '#ffffff', '#d9d6de']];
  shops.forEach(([name, bg, ink, shelf], i) => {
    const x = i * 512;
    g.fillStyle = '#2f3335';
    g.fillRect(x, 0, 512, 422);
    g.fillStyle = bg;
    g.fillRect(x + 10, 12, 492, 84);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `bold 54px ${SANS}`;
    g.fillText(name, x + 256, 56);
    // inside: warm light from above, a back wall of shelves, a counter
    const gr = g.createLinearGradient(0, 104, 0, 410);
    gr.addColorStop(0, '#fbf1da');
    gr.addColorStop(0.5, '#c9b48e');
    gr.addColorStop(1, '#5e5244');
    g.fillStyle = gr;
    g.fillRect(x + 10, 104, 492, 306);
    for (let q = 0; q < 4; q++) {
      const y = 170 + q * 44;
      g.fillStyle = shelf;
      g.fillRect(x + 40, y, 432, 5);
      for (let u = x + 44; u < x + 466;) {
        const w = 6 + r() * 16, h = 14 + r() * 20;
        g.fillStyle = `hsl(${20 + r() * 190} ${25 + r() * 30}% ${38 + r() * 38}%)`;
        g.fillRect(u, y - h, w, h);
        u += w + 2 + r() * 6;
      }
    }
    g.fillStyle = shelf;
    g.fillRect(x + 90, 322, 250, 88);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(x + 90, 322, 250, 6);
    // glazing: mullions, a faint reflection, the open door
    g.fillStyle = 'rgba(225,238,244,0.16)';
    g.beginPath();
    g.moveTo(x + 60, 410); g.lineTo(x + 210, 104); g.lineTo(x + 290, 104); g.lineTo(x + 140, 410);
    g.fill();
    g.fillStyle = '#24282a';
    for (const u of [2, 128, 254, 380, 500]) g.fillRect(x + u, 98, 9, 324);
    g.fillRect(x, 406, 512, 16);
  });
});
/** Light boxes in a row over the shop fronts, eight of 3.2 x 1.9 m: the city's own (fictional) advertisers. */
const boardTex = () => tex(2048, 608, 937, (g, r) => {
  const ads: [string, string, string, string, string][] = [
    ['웅성', '우리 동네 지금', '#2a6f97', '#8fd0e0', '#ffffff'], ['기가커피', '큰 잔이 기본입니다', '#e9b92c', '#f7e3a0', '#3a2418'],
    ['하늘기별', '내일 날씨, 미리 한 줄', '#6fa9cf', '#dcebf3', '#17384c'], ['버거퀸', '새로 나온 두 겹', '#6b3f24', '#d59a58', '#fff3df'],
    ['티마니', '찍고 갈아타기', '#1f8a78', '#b8e2d6', '#ffffff'], ['하늘결', '가을 산, 가벼운 옷', '#7a4b2c', '#d7a86a', '#ffffff'],
    ['SQ에너지', '가까운 주유소', '#a83226', '#e8a58c', '#ffffff'], ['GG24', '새벽에도 따뜻하게', '#1b6e88', '#a9dbe6', '#ffffff'],
  ];
  ads.forEach(([name, line, a, b, ink], i) => {
    const x = (i % 4) * 512, y = Math.floor(i / 4) * 304;
    g.fillStyle = '#23272a';
    g.fillRect(x, y, 512, 304);
    g.save();
    g.beginPath();
    g.rect(x + 12, y + 12, 488, 280);
    g.clip();
    const gr = g.createLinearGradient(x, y, x + 512, y + 304);
    gr.addColorStop(0, a);
    gr.addColorStop(1, b);
    g.fillStyle = gr;
    g.fillRect(x, y, 512, 304);
    for (let k = 0; k < 7; k++) {
      g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.1})`;
      g.beginPath();
      g.arc(x + 280 + r() * 240, y + r() * 304, 20 + r() * 90, 0, 7);
      g.fill();
    }
    g.restore();
    g.fillStyle = ink;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.font = `bold 84px ${SANS}`;
    g.fillText(name, x + 40, y + 128);
    g.font = `36px ${SANS}`;
    g.fillText(line, x + 42, y + 216);
  });
});
/** Walls of the low halls, 4.8 m x their height: polished grey granite slabs 1.2 x 0.6 m, a black skirting. */
const slabTex = () => tex(1024, 1024, 953, (g, r) => {
  g.fillStyle = '#6f6c66';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) {
    const l = 158 + r() * 12;
    g.fillStyle = `rgb(${l + 3},${l},${l - 7})`;
    g.fillRect(i * 256 + 2, j * 146 + 2, 252, 142);
  }
  for (let i = 0; i < 26000; i++) {
    const l = r();
    g.fillStyle = l < 0.45 ? 'rgba(66,62,56,0.34)' : l < 0.85 ? 'rgba(226,222,212,0.34)' : 'rgba(128,112,92,0.35)';
    g.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1 + r() * 3);
  }
  // the lamps' reflection high on the polish
  const gr = g.createLinearGradient(0, 0, 0, 420);
  gr.addColorStop(0, 'rgba(255,252,244,0.2)');
  gr.addColorStop(1, 'rgba(255,252,244,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 1024, 420);
  g.fillStyle = '#1d1e1f';
  g.fillRect(0, 994, 1024, 30);
});
/** Ceiling of the low halls, 3.6 x 3.6 m: white metal tiles 0.6 m square, a square lamp and a grille among them. */
const tileCeilTex = () => tex(768, 768, 967, (g, r) => {
  g.fillStyle = '#9a9c98';
  g.fillRect(0, 0, 768, 768);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const l = 212 + r() * 12;
    g.fillStyle = `rgb(${l},${l},${l - 4})`;
    g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
  }
  g.fillStyle = '#6d716f';
  g.fillRect(4 * 128 + 6, 4 * 128 + 6, 116, 116);
  g.fillStyle = '#a9adaa';
  for (let k = 0; k < 9; k++) g.fillRect(4 * 128 + 10, 4 * 128 + 12 + k * 12, 108, 5);
  speck(g, r, 768, 768, 500, 'rgba(90,86,76,0.18)', 'rgba(255,255,255,0.2)');
});
/** Boards over the stair heads, a row a platform in the order of `v`: track numbers and where the trains go. */
const TRACKS: Record<string, [string, string, string][]> = {
  용산: [
    ['12·13', '서울·행신', 'Seoul·Haengsin'], ['9·10', '고속열차 시발', 'High-speed departures'], ['7·8', '대전·익산·광주송정', 'Daejeon·Iksan·Gwangju-Songjeong'],
    ['6', '서울역·소요산', 'Seoul Stn·Soyosan'], ['4·5', '인천·신창', 'Incheon·Sinchang'], ['2·3', '문산·공덕 / 동인천(급행)', 'Munsan·Gongdeok / Dongincheon(Exp.)'], ['1', '이촌·용문', 'Ichon·Yongmun'],
  ],
};
const trackTex = (name: string) => lazyCanvasTexture(1024, 1024, (g) => {
  const rows = TRACKS[name] ?? [];
  rows.forEach(([no, ko, en], i) => {
    const y = i * 128;
    g.fillStyle = '#1b3f94';
    g.fillRect(0, y, 1024, 128);
    g.fillStyle = '#e8ecf2';
    g.fillRect(0, y + 122, 1024, 6);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(62, y + 22); g.lineTo(62, y + 96); g.moveTo(30, y + 64); g.lineTo(62, y + 98); g.lineTo(94, y + 64);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = `bold 84px ${SANS}`;
    g.fillText(no, 132, y + 64);
    g.font = `bold 50px ${SANS}`;
    g.fillText(ko, 400, y + 44, 600);
    g.font = `30px ${SANS}`;
    g.fillText(en, 402, y + 94, 600);
  });
});
/** The name over the head of the steps: steel letters on a grey panel, two languages. */
const nameTex = (name: string, en: string) => lazyCanvasTexture(1024, 192, (g) => {
  const r = rng(919);
  g.fillStyle = '#4b565d';
  g.fillRect(0, 0, 1024, 192);
  speck(g, r, 1024, 192, 1400, 'rgba(20,24,26,0.12)', 'rgba(200,210,214,0.1)');
  g.fillStyle = 'rgba(20,24,28,0.6)';
  for (const x of [0, 256, 512, 768]) g.fillRect(x, 0, 3, 192);
  g.fillStyle = '#f6f6f1';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 104px "Pretendard", "Noto Sans KR", sans-serif';
  g.fillText(name + '역', 512, 76);
  g.font = '40px "Pretendard", "Noto Sans KR", sans-serif';
  g.fillText(en + ' Station', 512, 158);
});

const KEYS = ['soffit', 'column', 'lowfloor', 'edge', 'concrete', 'hall', 'band', 'tube', 'roofglass', 'sheet', 'granite', 'ripple', 'bridge', 'steel', 'head', 'lamp', 'glass', 'canopy', 'wire', 'front', 'board', 'slab', 'tileceil'] as const;
type Key = (typeof KEYS)[number];
const lit = (t: THREE.Texture, e: number, o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(e, e, e), ...o });
// (what lies under a roof has a little of its own colour as glow: no light is placed there)
const MATS: Record<Key, () => THREE.Material> = {
  soffit: () => lit(soffitTex(), 0.3, { roughness: 0.6 }),
  column: () => lit(columnTex(), 0.2, { roughness: 0.5 }),
  lowfloor: () => lit(lowFloorTex(), 0.12, { roughness: 0.55 }),
  edge: () => lit(edgeTex(), 0.14, { roughness: 0.7 }),
  concrete: () => lit(concreteTex(), 0.1, { roughness: 0.92 }),
  hall: () => lit(hallTex(), 0.32, { roughness: 0.45, metalness: 0.1 }),
  band: () => lit(bandTex(), 0.28, { roughness: 0.35 }),
  tube: () => lit(tubeTex(), 0.25, { roughness: 0.4 }),
  roofglass: () => new THREE.MeshStandardMaterial({ map: roofGlassTex(), roughness: 0.15, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
  sheet: () => lit(sheetTex(), 0.28, { roughness: 0.55 }),
  granite: () => lit(graniteTex(), 0.06, { roughness: 0.75 }),
  ripple: () => lit(rippleTex(), 0.08, { roughness: 0.12, metalness: 0.85, envMapIntensity: 1.3 }),
  bridge: () => lit(bridgeTex(), 0.1, { roughness: 0.45, metalness: 0.15 }),
  steel: () => lit(steelTex(), 0.22, { roughness: 0.45, metalness: 0.25 }),
  head: () => lit(headTex(), 0.2, { roughness: 0.4, metalness: 0.4 }),
  lamp: () => lit(lampTex(), 0.95, { roughness: 0.4 }),
  glass: () => glazing({ key: 'surface-station', tint: 0x60716f, dirt: 0.35 }),
  canopy: () => new THREE.MeshStandardMaterial({ map: roofGlassTex(), roughness: 0.3, transparent: true, opacity: 0.66, depthWrite: false, side: THREE.DoubleSide }),
  front: () => lit(frontTex(), 0.55, { roughness: 0.3 }),
  slab: () => lit(slabTex(), 0.42, { roughness: 0.3, metalness: 0.05 }),
  tileceil: () => lit(tileCeilTex(), 0.55, { roughness: 0.6 }),
  board: () => lit(boardTex(), 0.8, { roughness: 0.35 }),
  wire: () => new THREE.MeshStandardMaterial({ map: steelTex(), color: 0x6a645c, roughness: 0.5, metalness: 0.4 }),
};

interface Site { row: SurfaceRow; x: number; z: number; group: THREE.Group | null }

export class SurfaceStations {
  readonly group = markSurface(new THREE.Group(), 'surfacestations');
  readonly sites: Site[] = [];
  private mats = new Map<string, THREE.Material>();
  private jobs = new Map<Site, Generator<void, THREE.Group, void>>();
  stats = { built: 0, dropped: 0, ms: 0 };

  static load(game: Game, scene: THREE.Scene, compile?: (o: THREE.Object3D) => Promise<unknown>) {
    const a = new SurfaceStations(game, compile);
    scene.add(a.group);
    return a;
  }

  private constructor(private game: Game, private compile?: (o: THREE.Object3D) => Promise<unknown>) {
    this.group.matrixAutoUpdate = false;
    for (const row of surfaceRows(game)) {
      this.sites.push({ row, x: row.at[0], z: row.at[1], group: null });
      const solid = drumBoxes(row);
      if (solid.length) game.add_obstacles(new Float32Array(solid));
    }
  }

  update(x: number, z: number, budget = SLICE_MS) {
    for (const s of this.sites) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (!s.group && d < BUILD) {
        const t = performance.now();
        const job = (this.jobs.get(s) ?? this.jobs.set(s, this.build(s.row)).get(s))!;
        let r = job.next();
        while (!r.done && performance.now() - t < budget) r = job.next();
        this.stats.ms = Math.max(this.stats.ms, performance.now() - t);
        if (!r.done) continue;
        this.jobs.delete(s);
        s.group = r.value;
        this.group.add(s.group);
        this.stats.built++;
      } else if (d > DROP) {
        this.jobs.delete(s);
        if (!s.group) continue;
        s.group.removeFromParent();
        s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
        s.group = null;
        this.stats.dropped++;
      }
    }
  }

  /** Build every station within r now (debug shots). */
  ensure(x: number, z: number, r = BUILD) {
    for (const s of this.sites) if (!s.group && Math.hypot(s.x - x, s.z - z) < r) this.update(s.x, s.z, Infinity);
  }

  private mat(key: string, make: () => THREE.Material) {
    let m = this.mats.get(key);
    if (!m) this.mats.set(key, (m = make()));
    return m;
  }

  private *build(s: SurfaceRow): Generator<void, THREE.Group, void> {
    const g = new THREE.Group();
    g.name = `surface station ${s.name}`;
    const B = Object.fromEntries(KEYS.map((k) => [k, new Builder()])) as Record<Key, Builder>;
    const sn = Math.sin(s.yaw), cs = Math.cos(s.yaw);
    /** Box centred at (u, v) from y0 to y1, du along the tracks, dv across. */
    const box = (k: Key, u: number, v: number, y0: number, y1: number, du: number, dv: number, uv = 1) => {
      const [x, z] = onMap(s, u, v);
      B[k].box(x, (y0 + y1) / 2, z, s.yaw, dv, y1 - y0, du, uv);
    };
    /** The same turned to run along d (du, dv): `along` it, `across` it. */
    const obox = (k: Key, u: number, v: number, d: number[], y0: number, y1: number, along: number, across: number, uv = 1) => {
      const [x, z] = onMap(s, u, v);
      B[k].box(x, (y0 + y1) / 2, z, Math.atan2(sn * d[0] - cs * d[1], cs * d[0] + sn * d[1]), across, y1 - y0, along, uv);
    };
    const P = (u: number, v: number, y: number) => {
      const [x, z] = onMap(s, u, v);
      return [x, y, z];
    };
    /** Quad through four (u, v, y); seen from both sides when `two`. */
    const quad = (k: Key, q: number[][], uv: number[][], two = false) => {
      const [a, b, c, d] = q.map((p) => P(p[0], p[1], p[2]));
      B[k].quad(a, b, c, d, uv[0], uv[1], uv[2], uv[3]);
      if (two) B[k].quad(b, a, d, c, uv[1], uv[0], uv[3], uv[2]);
    };
    /** Upright face from (u0, v0) to (u1, v1), y0..y1, both sides; texture m x mh metres. */
    const face = (k: Key, u0: number, v0: number, u1: number, v1: number, y0: number, y1: number, m: number, mh: number) => {
      const l = Math.hypot(u1 - u0, v1 - v0) / m;
      quad(k, [[u0, v0, y0], [u1, v1, y0], [u1, v1, y1], [u0, v0, y1]], [[0, 0], [l, 0], [l, (y1 - y0) / mh], [0, (y1 - y0) / mh]], true);
    };
    /** Level sheet (seen from both sides). */
    const sheet = (k: Key, u0: number, u1: number, v0: number, v1: number, y: number, m: number) =>
      quad(k, [[u0, v0, y], [u1, v0, y], [u1, v1, y], [u0, v1, y]], [[u0 / m, v0 / m], [u1 / m, v0 / m], [u1 / m, v1 / m], [u0 / m, v1 / m]], true);
    /** A cylinder standing at (u, v), its texture m metres. */
    const pillar = (k: Key, u: number, v: number, r: number, y0: number, y1: number, m: number) => {
      const [x, z] = onMap(s, u, v), h = y1 - y0;
      const c = new THREE.CylinderGeometry(r, r, h, 24, 1).toNonIndexed();
      const t = c.getAttribute('uv') as THREE.BufferAttribute, n = Math.max(1, Math.round((2 * Math.PI * r) / m));
      for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * n, (t.getY(i) * h) / m);
      c.translate(x, y0 + h / 2, z);
      B[k].extra.push(c);
    };
    const tube = (a: number[], b: number[], r: number) => {
      const p = new THREE.Vector3(...(P(a[0], a[1], a[2]) as [number, number, number])), q = new THREE.Vector3(...(P(b[0], b[1], b[2]) as [number, number, number]));
      const d = q.clone().sub(p), l = d.length();
      if (l < 0.05) return;
      const c = new THREE.CylinderGeometry(r, r, l, 8, 1, true).toNonIndexed();
      c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)));
      c.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
      B.tube.extra.push(c);
    };
    const { yc } = s;
    const plats = platformsOf(s), wells = wellsOf(s), [cu0, cu1] = coverOf(s);
    const low = (y: number) => y < HIGH - 0.1;
    const over = s.parts.filter((p) => p[4] > 0);
    const [hu0, hu1, hv0, hv1, clear] = s.rooms[0];
    const y0 = underside(s), top = yc + clear;
    // the rooms under the high roof (the great hall and its porch)
    const great = s.rooms.filter((r) => r[4] > 6);
    const inGreat = (u: number, v: number) => great.some((r) => u > r[0] && u < r[1] && v > r[2] && v < r[3]);

    // --- platforms: their sides, edge strips, what stands on their edges
    const faces = FACES[s.name] ?? {};
    const pairEdge = (v: number) => s.pairs.find((p) => Math.abs(Math.abs(v - p[2]) - 3.8) < 0.05);
    for (const p of plats) {
      if (p.poly) {
        // an outline: its side all round, the warning strip along what runs with the tracks, the floor
        const c = p.poly;
        const area = c.reduce((a, q, i) => a + q[0] * c[(i + 1) % c.length][1] - c[(i + 1) % c.length][0] * q[1], 0);
        c.forEach((a, i) => {
          const b = c[(i + 1) % c.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          face('concrete', a[0], a[1], b[0], b[1], 0, p.y - 0.01, 4, 1.4);
          if (Math.abs(b[0] - a[0]) < l * 0.8) {
            // the end: a fence across it
            const n = Math.ceil(l / 1.6), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], sg = Math.sign(area) * 0.2;
            const o = [a[0] - d[1] * sg, a[1] + d[0] * sg];
            for (let k = 0; k <= n; k++) box('steel', o[0] + (d[0] * l * k) / n, o[1] + (d[1] * l * k) / n, p.y, p.y + 1.15, 0.05, 0.05);
            for (const h of [0.6, 1.13]) obox('steel', o[0] + (d[0] * l) / 2, o[1] + (d[1] * l) / 2, d, p.y + h, p.y + h + 0.045, l, 0.045);
            return;
          }
          // (inwards: 1.2 m across the tracks)
          const w = (edgesAt(p, (a[0] + b[0]) / 2)[0] + edgesAt(p, (a[0] + b[0]) / 2)[1]) / 2 > (a[1] + b[1]) / 2 ? 1.2 : -1.2;
          quad('edge', [[a[0], a[1], p.y + 0.012], [b[0], b[1], p.y + 0.012], [b[0], b[1] + w, p.y + 0.012], [a[0], a[1] + w, p.y + 0.012]], [[0, 0], [0, l / 3], [1, l / 3], [1, 0]], true);
        });
        const us = [...new Set(c.map((q) => q[0]))].sort((a, b) => a - b);
        for (let k = 0; k + 1 < us.length; k++) {
          const [a0, a1] = edgesAt(p, us[k] + 0.02), [b0, b1] = edgesAt(p, us[k + 1] - 0.02), m = 6;
          if (us[k + 1] - us[k] < 0.05) continue;
          quad('lowfloor', [[us[k], a0 + 1.2, p.y + 0.008], [us[k + 1], b0 + 1.2, p.y + 0.008], [us[k + 1], b1 - 1.2, p.y + 0.008], [us[k], a1 - 1.2, p.y + 0.008]], [[us[k] / m, a0 / m], [us[k + 1] / m, b0 / m], [us[k + 1] / m, b1 / m], [us[k] / m, a1 / m]], true);
        }
        yield;
      } else {
        for (const [v, out] of [[p.v0, -1], [p.v1, 1]] as const) {
          face('concrete', p.u0, v, p.u1, v, 0, p.y - 0.01, 4, 1.4);
          const e = v - out * 1.2;
          const L = (p.u1 - p.u0) / 3;
          const kind: Face = faces[v.toFixed(1)] ?? (low(p.y) ? 'open' : 'doors');
          if (kind !== 'wall') quad('edge', [[p.u0, v, p.y + 0.012], [p.u1, v, p.y + 0.012], [p.u1, e, p.y + 0.012], [p.u0, e, p.y + 0.012]], [[0, 0], [0, L], [1, L], [1, 0]], true);
          // (the trains' own doors are station.ts')
          const own = pairEdge(v);
          const runs = own ? [[p.u0, own[1] - own[3]], [own[1] + own[3], p.u1]] : [[p.u0, p.u1]];
          for (const [a, b] of runs) {
            if (b - a < 1) continue;
            const w = v - out * 0.22;
            if (kind === 'fence') {
              for (let u = a; u <= b; u += 2) box('steel', u, w, p.y, p.y + 1.15, 0.06, 0.06);
              for (const h of [0.2, 0.52, 0.84, 1.13]) box('steel', (a + b) / 2, w, p.y + h, p.y + h + 0.045, b - a, 0.045);
            } else if (kind === 'doors') {
              box('glass', (a + b) / 2, w, p.y + 0.12, p.y + 2.2, b - a, 0.03);
              box('steel', (a + b) / 2, w, p.y, p.y + 0.12, b - a, 0.12);
              box('head', (a + b) / 2, w, p.y + 2.2, p.y + 2.65, b - a, 0.22, 4);
              for (let u = a; u <= b; u += 2.5) box('steel', u, w, p.y + 0.1, p.y + 2.3, 0.09, 0.1);
            }
          }
          yield;
        }
        for (const u of [p.u0, p.u1]) {
          face('concrete', u, p.v0, u, p.v1, 0, p.y - 0.01, 4, 1.4);
          const o = u === p.u0 ? 0.2 : -0.2;
          for (let v = p.v0 + 0.2; v < p.v1; v += 1.6) box('steel', u + o, v, p.y, p.y + 1.15, 0.05, 0.05);
          for (const h of [0.6, 1.13]) box('steel', u + o, (p.v0 + p.v1) / 2, p.y + h, p.y + h + 0.045, 0.045, p.v1 - p.v0 - 0.3);
        }
      }
      // a roof of its own past the building: butterfly sheet, low over the middle, up to the edges
      for (const [a, b] of [[p.u0 + 1, Math.min(cu0, p.u1)], [Math.max(cu1, p.u0), p.u1 - 1]]) {
        const cuts = [a, ...(p.poly ?? []).map((q) => q[0]).filter((u) => u > a + 1 && u < b - 1).sort((x, y) => x - y), b];
        const ym = p.y + 4.35, ye = p.y + 4.9;
        for (let k = 0; k + 1 < cuts.length; k++) {
          const [c, e] = [cuts[k], cuts[k + 1]];
          if (e - c < 0.6) continue;
          const [c0, c1] = edgesAt(p, c + 0.02), [e0, e1] = edgesAt(p, e - 0.02), cm = (c0 + c1) / 2, em = (e0 + e1) / 2, d = [e - c, em - cm], l = Math.hypot(d[0], d[1]);
          d[0] /= l; d[1] /= l;
          for (const [q, r] of [[c0 - 0.3, e0 - 0.3], [c1 + 0.3, e1 + 0.3]]) {
            quad('sheet', [[c, cm, ym], [e, em, ym], [e, r, ye], [c, q, ye]], [[c / 4, 0], [e / 4, 0], [e / 4, 1], [c / 4, 1]], true);
            const w = [e - c, r - q], wl = Math.hypot(w[0], w[1]);
            obox('steel', (c + e) / 2, (q + r) / 2, [w[0] / wl, w[1] / wl], ye - 0.16, ye + 0.1, wl, 0.08);
          }
          obox('steel', (c + e) / 2, (cm + em) / 2, d, ym - 0.25, ym, l, 0.2);
          for (const o of [-1.3, 1.3]) obox('lamp', (c + e) / 2, (cm + em) / 2 + o, d, ym - 0.02, ym + 0.05, l - 1, 0.12, 2);
        }
      }
      yield;
    }
    for (const c of columnsOf(s)) {
      if (c.kind === 'slab' || c.kind === 'post') box(c.kind === 'slab' ? 'column' : 'steel', c.u, c.v, c.y0, c.y1, c.half * 2, c.half * 2, c.kind === 'slab' ? 1.6 : 1);
      else if (c.kind === 'desk') {
        // the information desk: a round counter with a dark foot, a lit ring over it on four posts
        const r = c.half / 0.89;
        pillar('granite', c.u, c.v, r - 0.12, c.y0, c.y0 + 0.14, 1.2);
        pillar('band', c.u, c.v, r, c.y0 + 0.14, c.y1, 3.3);
        pillar('steel', c.u, c.v, r + 0.1, c.y1, c.y1 + 0.05, 1);
        pillar('head', c.u, c.v, r + 0.15, c.y0 + 2.9, c.y0 + 3.5, 2);
        pillar('lamp', c.u, c.v, r, c.y0 + 2.84, c.y0 + 2.9, 2);
        for (const [i, j] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) box('steel', c.u + i * (r - 0.3), c.v + j * (r - 0.3), c.y1, c.y0 + 2.9, 0.1, 0.1);
      } else if (c.kind === 'round') pillar('column', c.u, c.v, c.half, c.y0, c.y1, 1.6);
      else {
        // a lift: steel-framed shaft from the platform to the concourse's ceiling, glazed doors on both floors
        for (const [a, b] of [[c.y0, y0], [yc, c.y1]]) {
          box('band', c.u, c.v, a, b, 2 * LIFT[0], 2 * LIFT[1], 3);
          for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box('steel', c.u + i * LIFT[0], c.v + j * LIFT[1], a, b, 0.12, 0.12);
          for (const o of [-1, 1]) {
            const u = c.u + o * (LIFT[0] + 0.03);
            box('head', u, c.v, a, a + 2.35, 0.05, 1.5, 2);
            for (const w of [-0.31, 0.31]) box('glass', u + o * 0.03, c.v + w, a + 0.08, a + 2.12, 0.03, 0.56);
            box('head', u + o * 0.02, c.v, a + 2.4, a + 2.75, 0.06, 1.7, 2);
          }
        }
      }
    }
    yield;

    // --- soffit and lamps over the platforms, under the building and the concourse's slab, open at the wells
    const vMin = Math.min(...plats.map((p) => p.v0)) - 0.6, vMax = Math.max(...plats.map((p) => p.v1)) + 2;
    const cutsV = [...new Set([vMin, vMax, ...wells.flatMap((w) => [w.v0, w.v1])])].sort((a, b) => a - b);
    for (let k = 0; k + 1 < cutsV.length; k++) {
      const [a, b] = [cutsV[k], cutsV[k + 1]], m = (a + b) / 2;
      let u = cu0;
      for (const w of wells.filter((w) => w.v0 < m && w.v1 > m).sort((p, q) => p.u0 - q.u0)) {
        if (w.u0 > u) sheet('soffit', u, w.u0, a, b, y0, 6);
        u = Math.max(u, w.u1);
      }
      if (u < cu1) sheet('soffit', u, cu1, a, b, y0, 6);
    }
    for (const r of great.slice(1)) sheet('soffit', r[0], r[1], vMax, r[3], y0, 6);
    yield;
    for (const p of plats) for (const off of [-0.27, 0.27]) for (let u = Math.max(p.u0, cu0) + 3; u < Math.min(p.u1, cu1) - 2; u += 6) {
      const [a, b] = edgesAt(p, u), v = (a + b) / 2 + off * (b - a);
      if (wells.some((w) => u > w.u0 - 3 && u < w.u1 + 3 && v > w.v0 - 0.2 && v < w.v1 + 0.2)) continue;
      box('lamp', u, v, y0 - 0.14, y0 - 0.05, 4.8, 0.2, 2);
    }
    // the wells: walls from the soffit up to the slope that follows the flight, HEAD over its steps
    const boards = new Builder();
    for (const w of wells) {
      const far = w.side < 0 ? w.u0 : w.u1, h = yc + HEAD, l = w.u1 - w.u0;
      const at = (v: number) => quad('band', [[w.u, v, y0], [far, v, y0], [far, v, y0 + 0.01], [w.u, v, h]], [[0, 0], [l / 3, 0], [l / 3, 0], [0, (h - y0) / 3.3]], true);
      at(w.v0);
      at(w.v1);
      const sl = Math.hypot(l, h - y0) / 4;
      quad('sheet', [[w.u, w.v0, h], [far, w.v0, y0], [far, w.v1, y0], [w.u, w.v1, h]], [[0, 0], [sl, 0], [sl, (w.v1 - w.v0) / 4], [0, (w.v1 - w.v0) / 4]], true);
      // the lintel over its head, up to the hall's ceiling
      const r = s.rooms.find((q) => q[w.side > 0 ? 1 : 0] === w.u && w.v > q[2] && w.v < q[3]);
      if (r) face('band', w.u - w.side * 0.02, w.v0, w.u - w.side * 0.02, w.v1, h, yc + r[4], 3, 3.3);
      const row = plats.findIndex((p) => w.v > p.v0 && w.v < p.v1);
      if (r && row >= 0 && row < (TRACKS[s.name]?.length ?? 0)) {
        // (left to right as seen from the hall: it hangs just before the lintel)
        const u = w.u - w.side * 0.2, m = (w.v0 + w.v1) / 2, h0 = h + 0.1, h1 = h0 + 0.62, a = 1 - row / 8, b = a - 0.125, q = w.side * 2.48;
        const [x0, z0] = onMap(s, u, m - q), [x1, z1] = onMap(s, u, m + q);
        boards.quad([x0, h0, z0], [x1, h0, z1], [x1, h1, z1], [x0, h1, z0], [0, b], [1, b], [1, a], [0, a]);
        box('steel', u + w.side * 0.06, m, h0 - 0.03, h1 + 0.03, 0.1, 5.04);
      }
      const c = 0.35, m = w.u + (far - w.u) * c;
      box('lamp', m, (w.v0 + w.v1) / 2, h + (y0 - h) * c - 0.2, h + (y0 - h) * c - 0.12, 0.22, w.v1 - w.v0 - 1.2, 2);
    }
    yield;
    // outer walls: louvred sheet on a concrete foot
    for (const [u0, u1, v] of s.walls) {
      box('concrete', (u0 + u1) / 2, v, 0, 1.2, u1 - u0, 0.3, 4);
      box('steel', (u0 + u1) / 2, v, 1.2, 1.35, u1 - u0, 0.2);
      face('sheet', u0, v, u1, v, 1.35, 4.6, 4, 4);
      for (let u = u0; u <= u1; u += 6) box('steel', u, v, 0, 4.7, 0.2, 0.36);
    }
    // what closes the concourse's storey under the parts of the building that begin above it
    const base = Math.min(...over.map((p) => p[4]));
    for (const p of over) if (p[4] > base + 1) {
      const v0 = Math.max(p[2], hv0), v1 = Math.min(p[3], hv1);
      for (const v of [v0, v1]) face('sheet', p[0], v, p[1], v, y0, p[4] + 0.05, 4, 4);
    }
    // the wires over the trains' tracks (render/railway.ts draws every other track's)
    for (const [, u, v, l] of s.pairs) for (const o of [-1.95, 1.95]) {
      box('wire', u, v + o, RAIL + WIRE, RAIL + WIRE + 0.03, 2 * l + 56, 0.03);
      box('wire', u, v + o, RAIL + WIRE + 0.8, RAIL + WIRE + 0.83, 2 * l + 56, 0.03);
      for (let q = -l - 26; q <= l + 26; q += 8) box('wire', u + q, v + o, RAIL + WIRE, RAIL + WIRE + 0.8, 0.02, 0.02);
    }
    yield;

    // --- the great hall: lower walls where the core has them (shop fronts, stone at the ends of a
    // run), and the outsides of the ways that stand in the open
    const W = this.game.under_walls();
    const uv = (x: number, z: number) => {
      const dx = x - s.at[0], dz = z - s.at[1];
      return [dx * sn + dz * cs, -dx * cs + dz * sn];
    };
    const legs = legsOf(s), rows = [s];
    for (let i = 0; i < W.length; i += 8) {
      if ((i & 0x3fff) === 0) yield;
      if (Math.abs(W[i + 4] - yc) > 0.05 || Math.abs(W[i + 5] - yc) > 0.05 || Math.abs(W[i] - s.at[0]) > 450 || Math.abs(W[i + 1] - s.at[1]) > 450) continue;
      const a = uv(W[i], W[i + 1]), b = uv(W[i + 2], W[i + 3]), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.02) continue;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const n = inGreat(m[0] - d[1] * 0.1, m[1] + d[0] * 0.1) ? [-d[1], d[0]] : inGreat(m[0] + d[1] * 0.1, m[1] - d[0] * 0.1) ? [d[1], -d[0]] : null;
      if (n) {
        // as many 4 m shop fronts as the run holds, left to right as seen from the hall
        const shut = s.shut.some((q) => Math.hypot(q[1] - m[0], q[2] - m[1]) < l / 2 + 3);
        const k = shut || Math.abs(m[1] - hv1) > 0.2 && m[1] > hv1 ? 0 : Math.floor((l - 0.6) / 4);
        const r = [n[1], -n[0]], o = (t: number): [number, number] => [m[0] + r[0] * t, m[1] + r[1] * t];
        const seg = (t0: number, t1: number) => { const [p, q] = [o(t0), o(t1)]; face('band', p[0], p[1], q[0], q[1], yc, yc + BAND, 3, 3.3); };
        if (!k) { seg(-l / 2, l / 2); continue; }
        seg(-l / 2, -k * 2);
        seg(k * 2, l / 2);
        for (let j = 0; j < k; j++) {
          const t = (j - k / 2) * 4, [p, q] = [o(t), o(t + 4)];
          const c = (((Math.round((p[0] + p[1]) / 4) * 7 + (n[0] > 0.5 ? 0 : 2)) % 4) + 4) % 4;
          quad('front', [[p[0], p[1], yc], [q[0], q[1], yc], [q[0], q[1], yc + BAND], [p[0], p[1], yc + BAND]], [[c / 4, 0], [(c + 1) / 4, 0], [(c + 1) / 4, 1], [c / 4, 1]], true);
        }
        continue;
      }
      if (W[i + 7] !== 0) continue;
      if (!onOpenWay(rows, (W[i] + W[i + 2]) / 2, (W[i + 1] + W[i + 3]) / 2)) {
        // the low halls and passages: granite up to their ceiling
        const r = s.rooms.find((q) => q[4] < 6 && m[0] > q[0] - 0.1 && m[0] < q[1] + 0.1 && m[1] > q[2] - 0.1 && m[1] < q[3] + 0.1);
if (!r) continue;
        // (open where an escalator goes down beside its stair)
        let runs = [[0, l]];
        const e = Math.abs(d[1]) > 0.99 ? wells.filter((w) => w.esc && Math.abs(w.u - m[0]) < 0.1) : [];
        for (const w of e) {
          const q = [w.v + w.hw - 1.15, w.v1].map((v) => (v - a[1]) * d[1]).sort((x, y) => x - y);
          runs = runs.flatMap(([x, y]) => [[x, Math.min(y, q[0])], [Math.max(x, q[1]), y]]).filter(([x, y]) => y - x > 0.02);
        }
        const h = r[4];
        for (const [x, y] of runs) quad('slab', [[a[0] + d[0] * x, a[1] + d[1] * x, yc], [a[0] + d[0] * y, a[1] + d[1] * y, yc], [a[0] + d[0] * y, a[1] + d[1] * y, yc + h], [a[0] + d[0] * x, a[1] + d[1] * x, yc + h]], [[x / 4.8, 0], [y / 4.8, 0], [y / 4.8, 1], [x / 4.8, 1]], true);
        continue;
      }
      // a parapet of sheet, glass over it, a head under the roof, a post every 2 m
      face('sheet', a[0], a[1], b[0], b[1], yc - 0.4, yc + 0.95, 4, 4);
      face('sheet', a[0], a[1], b[0], b[1], yc + 2.75, yc + 3.4, 4, 4);
      obox('glass', m[0], m[1], d, yc + 0.95, yc + 2.75, l, 0.03);
      obox('steel', m[0], m[1], d, yc + 0.93, yc + 1.0, l, 0.12);
      for (let t = 1; t < l; t += 2) obox('steel', a[0] + d[0] * t, a[1] + d[1] * t, d, yc, yc + 2.8, 0.08, 0.1);
    }
    yield;
    // the low halls' ceilings: white tiles with rows of square lamps
    for (const r of s.rooms) {
      if (r[4] > 6 || (!r[6] && r[2] <= hv0)) continue;
      const y = yc + r[4];
      sheet('tileceil', r[0], r[1], r[2], r[3], y, 3.6);
      const nu = Math.max(1, Math.round((r[1] - r[0]) / 3.6)), nv = Math.max(1, Math.round((r[3] - r[2]) / 3.6));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) box('lamp', r[0] + ((i + 0.5) * (r[1] - r[0])) / nu, r[2] + ((j + 0.5) * (r[3] - r[2])) / nv, y - 0.05, y - 0.01, 0.58, 0.58, 2);
    }
    // the walls above the fronts, round the rooms under the high roof; the porch's front is glass
    const rim: { a: number[]; b: number[]; n: number[]; open: boolean }[] = [];
    const front = Math.max(...great.map((r) => r[3]));
    for (const r of great) for (const [a, b, n] of [[[r[0], r[2]], [r[0], r[3]], [1, 0]], [[r[1], r[2]], [r[1], r[3]], [-1, 0]], [[r[0], r[2]], [r[1], r[2]], [0, 1]], [[r[0], r[3]], [r[1], r[3]], [0, -1]]] as [number[], number[], number[]][]) {
      // (less what another of them opens onto)
      const k = n[0] ? 1 : 0;
      let run: number | null = null;
      for (let t = a[k]; t <= b[k] + 0.25; t += 0.5) {
        const p = [0, 0];
        p[k] = Math.min(t + 0.25, b[k] - 0.01);
        p[1 - k] = a[1 - k];
        const wall = t < b[k] - 0.01 && !inGreat(p[0] - n[0] * 0.2, p[1] - n[1] * 0.2);
        if (wall && run === null) run = t;
        else if (!wall && run !== null) {
          const p0 = [...a], p1 = [...a];
          p0[k] = run;
          p1[k] = Math.min(t, b[k]);
          rim.push({ a: p0, b: p1, n, open: n[1] < 0 && Math.abs(a[1] - front) < 0.1 && great.length > 1 });
          run = null;
        }
      }
    }
    for (const { a, b, n, open } of rim) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (open) {
        const h0 = yc + BAND + 0.4;
        obox('tube', mid[0], mid[1], d, h0 - 0.4, h0, l, 0.3);
        quad('roofglass', [[a[0], a[1], h0], [b[0], b[1], h0], [b[0], b[1], top], [a[0], a[1], top]], [[0, 0], [l / 2, 0], [l / 2, (top - h0) / 2], [0, (top - h0) / 2]]);
        for (let t = 0; t <= l + 0.01; t += l / 9) obox('tube', a[0] + d[0] * t, a[1] + d[1] * t, d, h0, top, 0.14, 0.2);
        for (const h of [2.6, 5.2]) obox('tube', mid[0], mid[1], d, h0 + h, h0 + h + 0.1, l, 0.14);
        continue;
      }
      face('hall', a[0], a[1], b[0], b[1], yc + BAND, top, 6, 6);
      obox('lamp', mid[0] + n[0] * 0.12, mid[1] + n[1] * 0.12, d, yc + BAND - 0.05, yc + BAND + 0.06, l - 1, 0.16, 2);
      // light boxes over the shop fronts
      const r = [n[1], -n[0]], c = Math.floor((l - 2) / 4);
      if (l > 12) for (let k = 0; k < c; k++) {
        const t = (k - (c - 1) / 2) * 4, p = [mid[0] + r[0] * t + n[0] * 0.24, mid[1] + r[1] * t + n[1] * 0.24], y = yc + BAND + 0.3;
        const i = (k * 3 + (n[0] > 0 ? 1 : n[1] > 0 ? 4 : 0)) % 8, [ta, tb] = [(i % 4) / 4, 1 - Math.floor(i / 4) / 2];
        const [p0, p1] = [[p[0] - r[0] * 1.6, p[1] - r[1] * 1.6], [p[0] + r[0] * 1.6, p[1] + r[1] * 1.6]];
        quad('board', [[p0[0], p0[1], y], [p1[0], p1[1], y], [p1[0], p1[1], y + 1.9], [p0[0], p0[1], y + 1.9]], [[ta, tb - 0.5], [ta + 0.25, tb - 0.5], [ta + 0.25, tb], [ta, tb]], true);
        obox('steel', p[0] - n[0] * 0.12, p[1] - n[1] * 0.12, d, y - 0.05, y + 1.95, 3.3, 0.2);
      }
    }
    yield;
    // the roof: a flat ceiling with lamps either side of the columns' two rows, between them glass on
    // white tube trusses that span from row to row
    const [va, vb] = s.vault, seg = 16, rise = 4.6, depth = 2.6;
    for (const r of great) for (const [a, b] of [[r[2], Math.min(va, r[3])], [Math.max(vb, r[2]), r[3]]]) {
      if (b - a < 0.5) continue;
      sheet('soffit', r[0], r[1], a, b, top, 6);
      sheet('sheet', r[0], r[1], a, b, top + 0.5, 4);
      for (let v = a + 3; v < b - 1; v += 6) for (let u = r[0] + 4; u < r[1] - 3; u += 7.5) box('lamp', u, v, top - 0.1, top - 0.02, 4.8, 0.3, 2);
    }
    const arc = (k: number, lift = 0): [number, number] => {
      const t = (k / seg) * 2 - 1;
      return [va + (vb - va) * (k / seg), top + 0.7 + rise * (1 - t * t) + lift];
    };
    for (let k = 0; k < seg; k++) {
      const [v, a] = arc(k), [w, b] = arc(k + 1), l = Math.hypot(w - v, b - a) / 2;
      quad('roofglass', [[hu0, v, a], [hu1, v, a], [hu1, w, b], [hu0, w, b]], [[0, 0], [(hu1 - hu0) / 2, 0], [(hu1 - hu0) / 2, l], [0, l]]);
      // both ends, up to the arc
      for (const u of [hu0, hu1]) {
        quad('roofglass', [[u, v, top], [u, w, top], [u, w, b], [u, v, a]], [[v / 2, 0], [w / 2, 0], [w / 2, (b - top) / 2], [v / 2, (a - top) / 2]]);
        box('tube', u, v, top, a, 0.2, 0.14);
      }
    }
    // (lower chord: deepest in the middle, meeting the upper one at the columns)
    const dip = (k: number) => depth * (1 - ((k / seg) * 2 - 1) ** 2) + 0.35;
    const nt = Math.round((hu1 - hu0) / 7.6);
    for (let i = 0; i <= nt; i++) {
      const u = hu0 + 0.5 + ((hu1 - hu0 - 1) * i) / nt;
      for (let k = 0; k < seg; k++) {
        const [v, a] = arc(k, -0.2), [w, b] = arc(k + 1, -0.2), la = a - dip(k), lb = b - dip(k + 1);
        for (const o of [-0.7, 0.7]) tube([u + o, v, a], [u + o, w, b], 0.1);
        tube([u, v, la], [u, w, lb], 0.15);
        for (const o of [-0.7, 0.7]) k % 2 ? tube([u + o, v, a], [u, w, lb], 0.06) : tube([u, v, la], [u + o, w, b], 0.06);
      }
      yield;
    }
    for (let k = 0; k <= seg; k += 2) tube([hu0, arc(k)[0], arc(k)[1] - 0.15], [hu1, arc(k)[0], arc(k)[1] - 0.15], 0.08);
    for (const v of [va, vb]) box('tube', (hu0 + hu1) / 2, v, top - 0.5, top + 0.75, hu1 - hu0, 0.8);
    // the slab's edges where the hall ends in the open
    for (const { a, b, n } of rim) if (n[1]) box('sheet', (a[0] + b[0]) / 2, a[1] - n[1] * 0.13, y0, yc - 0.02, Math.abs(b[0] - a[0]), 0.24, 4);
    yield;

    // --- the shut doors into the building beside, across the end of their passage
    for (const [, u, v] of s.shut) {
      const r = s.rooms.find((q) => v > q[2] && v < q[3] && u > q[0] - 0.5 && u < q[1] + 0.5), sg = r && u > (r[0] + r[1]) / 2 ? -1 : 1;
      box('steel', u + sg * 0.06, v, yc, yc + 2.6, 0.12, 5.4);
      for (const o of [-1.95, -0.65, 0.65, 1.95]) box('glass', u + sg * 0.14, v + o, yc + 0.1, yc + 2.45, 0.05, 1.2);
      for (const o of [-1.4, -1.2, 1.2, 1.4]) box('tube', u + sg * 0.2, v + o, yc + 0.8, yc + 1.5, 0.05, 0.05);
    }

    // --- the street exits
    const def = stationDef(s.name, s.pairs[0][0]);
    for (const e of s.exits) {
      const [du, dv] = e.dir;
      // along the climb (l) and across it (w), from the foot
      const at = (l: number, w: number): [number, number] => [e.foot[0] + du * l - dv * w, e.foot[1] + dv * l + du * w];
      const ob = (k: Key, l: number, w: number, a: number, b: number, dl: number, dw: number, m = 1) => obox(k, ...at(l, w), e.dir, a, b, dl, dw, m);
      const wide = e.hw > 4;
      const up = yc / e.flights;
      const len = e.flights * e.run + (e.flights - 1) * e.landing;
      for (let k = 0; k < e.flights; k++) {
        const l0 = k * (e.run + e.landing), l1 = l0 + e.run, a = k * up, b = a + up;
        const slope = (key: Key, w: number, lo: number, hi: number, m: number) => {
          const [p, q] = [at(l0, w), at(l1, w)];
          const L = e.run / m;
          quad(key, [[p[0], p[1], a + lo], [q[0], q[1], b + lo], [q[0], q[1], b + hi], [p[0], p[1], a + hi]], [[0, 0], [L, 0], [L, (hi - lo) / m], [0, (hi - lo) / m]], true);
        };
        // under and beside the flight: solid stone on the ground (the front), a stringer (the rest)
        for (const w of [-e.hw - 0.02, e.hw + 0.02]) {
          if (wide) {
            const [p, q] = [at(l0, w), at(l1, w)];
            quad('granite', [[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], b + 0.2], [p[0], p[1], a + 0.2]], [[0, 0], [e.run / 1.2, 0], [e.run / 1.2, b / 1.2], [0, a / 1.2]], true);
          } else slope('concrete', w, -0.45, 0.12, 4);
          slope('glass', w, 0.2, 1.05, 1.2);
          slope('steel', w, 1.05, 1.12, 1);
        }
        if (!wide) {
          const [p, q] = [at(l0, 0), at(l1, 0)];
          const n: [number, number] = [-dv * e.hw, du * e.hw];
          quad('concrete', [[p[0] - n[0], p[1] - n[1], a - 0.42], [q[0] - n[0], q[1] - n[1], b - 0.42], [q[0] + n[0], q[1] + n[1], b - 0.42], [p[0] + n[0], p[1] + n[1], a - 0.42]], [[0, 0], [3, 0], [3, 1], [0, 1]], true);
          // canopy over it on posts
          quad('canopy', [[p[0] - n[0] * 1.2, p[1] - n[1] * 1.2, a + 2.8], [q[0] - n[0] * 1.2, q[1] - n[1] * 1.2, b + 2.8], [q[0] + n[0] * 1.2, q[1] + n[1] * 1.2, b + 2.8], [p[0] + n[0] * 1.2, p[1] + n[1] * 1.2, a + 2.8]], [[0, 0], [e.run / 2, 0], [e.run / 2, 2], [0, 2]]);
          for (let l = l0 + 0.4; l < l1; l += 2.6) for (const w of [-e.hw - 0.15, e.hw + 0.15]) ob('steel', l, w, a + ((l - l0) / e.run) * up - 0.3, a + ((l - l0) / e.run) * up + 2.8, 0.09, 0.09);
        } else {
          // handrails that part the wide flight, benches of the same stone up one side
          for (const w of [-2.5, 2.5]) {
            slope('steel', w, 0.86, 0.92, 1);
            slope('steel', w, 0.5, 0.54, 1);
            for (let l = l0 + 0.3; l < l1; l += 2) ob('steel', l, w, a + ((l - l0) / e.run) * up, a + ((l - l0) / e.run) * up + 0.9, 0.05, 0.05);
          }
          for (let l = l0 + 2.2; l < l1 - 1; l += 3.2) {
            const y = a + ((l - l0) / e.run) * up;
            ob('granite', l, e.hw - 1.3, y - 0.3, y + 0.5, 0.5, 1.9, 1.2);
          }
        }
        if (k + 1 < e.flights) {
          const w = e.hw + 0.3;
          ob('concrete', l1 + e.landing / 2, 0, wide ? 0 : b - 0.45, b - 0.02, e.landing, 2 * w, 4);
          for (const q of [-w, w]) {
            ob('glass', l1 + e.landing / 2, q, b + 0.1, b + 1.05, e.landing, 0.03);
            ob('steel', l1 + e.landing / 2, q, b + 1.05, b + 1.12, e.landing, 0.08);
            if (!wide && q > 0) quad('canopy', [[...at(l1, -w), b + 2.8], [...at(l1 + e.landing, -w), b + 2.8], [...at(l1 + e.landing, w), b + 2.8], [...at(l1, w), b + 2.8]], [[0, 0], [1, 0], [1, 2], [0, 2]]);
            if (!wide) for (const o of [0.3, e.landing - 0.3]) ob('steel', l1 + o, q - Math.sign(q) * 0.3, 0, b - 0.4, 0.22, 0.22);
          }
        }
      }
      if (wide) {
        // the portal over the steps: stone-clad round columns, the rippled metal ceiling, the name
        const yt = top - 1.2, w = e.hw + 1.6, l0 = 2.5;
        ob('ripple', (l0 + len) / 2, 0, yt, yt + 0.12, len - l0, 2 * w, 4);
        ob('sheet', (l0 + len) / 2, 0, yt + 0.12, yt + 1.5, len - l0, 2 * w + 0.4, 4);
        for (const q of [-w + 0.7, w - 0.7]) for (const l of [4.5, 13.5, 22.5]) {
          pillar('granite', ...at(l, q), 0.62, 0, yt, 1.2);
        }
        for (let l = l0 + 2; l < len; l += 4) for (const q of [-4, 0, 4]) ob('lamp', l, q, yt - 0.05, yt + 0.01, 0.35, 0.35, 0.4);
        const nm = this.mat(`name|${s.name}`, () => lit(nameTex(s.name, def.en || s.name), 0.5, { roughness: 0.5 }));
        const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.25), nm);
        const [x, z] = onMap(s, ...at(l0 - 0.25, 0));
        m.position.set(x, yt + 0.9, z);
        const f = [-du * sn + dv * cs, -du * cs - dv * sn]; // towards the square
        m.rotation.y = Math.atan2(f[0], f[1]);
        g.add(m);
        ob('steel', l0 - 0.12, 0, yt - 0.3, yt + 2.1, 0.2, 12.4);
      }
      yield;
    }
    // the footbridges: slab, roof, lamps, posts clear of the tracks
    for (const { a, b, h, stair } of legs) {
      if (stair) continue;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const part = (k: Key, y1: number, y2: number, width: number, m = 1) => obox(k, c[0], c[1], d, y1, y2, l + h, width, m);
      part('concrete', yc - 0.55, yc - 0.03, 2 * h + 0.2, 4);
      part('sheet', yc + 3.35, yc + 3.6, 2 * h + 0.7, 4);
      part('lamp', yc + 3.27, yc + 3.34, 0.18, 2);
      const n = Math.max(1, Math.round(l / 22));
      for (let k = 0; k < n; k++) {
        const q = (l * (k + 0.5)) / n, u = a[0] + d[0] * q, v = a[1] + d[1] * q;
        if (v > s.walls[0][2] - 9) continue; // the yard's tracks
        for (const o of [-h + 0.5, h - 0.5]) obox('concrete', u - d[1] * o, v + d[0] * o, d, 0, yc - 0.5, 0.6, 0.6, 4);
        obox('concrete', u, v, d, yc - 1.1, yc - 0.5, 0.8, 2 * h, 4);
      }
      yield;
    }

    const bg = boards.geometry();
    boards.free();
    if (bg) {
      const m = new THREE.Mesh(bg, this.mat(`tracks|${s.name}`, () => { const q = lit(trackTex(s.name), 0.75, { roughness: 0.4 }); q.side = THREE.DoubleSide; return q; }));
      m.name = 'tracks';
      g.add(m);
    }
    yield* buildDrum(s, def.en || s.name, g, (k, make) => this.mat(k, make));
    // --- meshes
    for (const k of KEYS) {
      const geo = B[k].geometry();
      B[k].free();
      if (!geo) continue;
      const m = new THREE.Mesh(geo, this.mat(k, MATS[k]));
      m.name = k;
      const clear = k === 'roofglass' || k === 'canopy' || k === 'glass';
      if (clear) m.renderOrder = 2;
      m.castShadow = !clear && k !== 'wire' && k !== 'lamp' && k !== 'edge' && k !== 'lowfloor';
      m.receiveShadow = true;
      g.add(m);
      yield;
    }
    g.traverse((o) => {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
    dropTreeAfterUpload(g);
    void this.compile?.(g);
    return g;
  }
}
