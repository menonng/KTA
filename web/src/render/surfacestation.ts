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
// - the concourse is one long hall: grey panels and a lit band over the shop fronts, windows
//   above, a curved roof of white steel tube trusses with glass down the middle;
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
import { columnsOf, onMap, platformsOf, slabAt, surfaceRows, HIGH, type SurfaceRow } from './surfacecols';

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

const KEYS = ['soffit', 'column', 'lowfloor', 'edge', 'concrete', 'hall', 'band', 'tube', 'roofglass', 'sheet', 'granite', 'ripple', 'bridge', 'steel', 'head', 'lamp', 'glass', 'canopy', 'wire', 'front', 'board'] as const;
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
    for (const row of surfaceRows(game)) this.sites.push({ row, x: row.at[0], z: row.at[1], group: null });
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
    /** Box centred at (u, v) from y0 to y1, du along the tracks, dv across. */
    const box = (k: Key, u: number, v: number, y0: number, y1: number, du: number, dv: number, uv = 1) => {
      const [x, z] = onMap(s, u, v);
      B[k].box(x, (y0 + y1) / 2, z, s.yaw, dv, y1 - y0, du, uv);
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
    const [hu, hx, hv0, hv1] = s.hall;
    const { yc, clear } = s;
    const plats = platformsOf(s);
    const low = (y: number) => y < HIGH - 0.1;
    // the building's ends over the tracks either side of the concourse
    const over = s.parts.filter((p) => p[4] > 0);
    const base = over[0]?.[4] ?? yc - 1.3;
    const gap0 = Math.max(...over.filter((p) => p[1] <= hu).map((p) => p[1]), -1e9), gap1 = Math.min(...over.filter((p) => p[0] >= hu).map((p) => p[0]), 1e9);

    // --- platforms: their sides, edge strips, what stands on their edges
    const faces = FACES[s.name] ?? {};
    const pairEdge = (v: number) => s.pairs.find((p) => Math.abs(Math.abs(v - p[2]) - 3.8) < 0.05);
    for (const p of plats) {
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
      if (low(p.y)) sheet('lowfloor', p.u0, p.u1, p.v0 + 1.2, p.v1 - 1.2, p.y + 0.008, 6);
      // a roof of its own past the building
      const mid = (p.v0 + p.v1) / 2, w = (p.v1 - p.v0) / 2 + 0.3;
      let a = p.u0 + 1;
      for (let u = p.u0 + 1; u <= p.u1; u += 1) {
        const covered = !!slabAt(s, u) || (u > gap0 && u < gap1);
        if (covered || u + 1 > p.u1) {
          if (u - a > 3) {
            // butterfly sheet: low over the middle, up to the edges
            const ym = p.y + 4.35, ye = p.y + 4.9;
            for (const sg of [-1, 1]) quad('sheet', [[a, mid, ym], [u, mid, ym], [u, mid + sg * w, ye], [a, mid + sg * w, ye]], [[a / 4, 0], [u / 4, 0], [u / 4, w / 4], [a / 4, w / 4]], true);
            box('steel', (a + u) / 2, mid, ym - 0.25, ym, u - a, 0.2);
            for (const sg of [-1, 1]) {
              box('steel', (a + u) / 2, mid + sg * w, ye - 0.16, ye + 0.1, u - a, 0.08);
              box('lamp', (a + u) / 2, mid + sg * 1.6, ym - 0.02, ym + 0.05, u - a - 2, 0.12, 2);
            }
          }
          a = u + 1;
          if (covered) a = u + 1;
        }
      }
      yield;
    }
    for (const c of columnsOf(s)) box(c.slab ? 'column' : 'steel', c.u, c.v, c.y0, c.y1, c.half * 2, c.half * 2, c.slab ? 1.6 : 1);
    yield;

    // --- soffit and lamps over the platforms, under the building and the aisles beside the concourse
    const y0 = base - 0.06;
    const wells = s.flights.map(([v, side, , hw, esc, run]) => ({ v0: v - hw - (esc ? 1.3 : 0) - 0.12, v1: v + hw + (esc ? 1.25 : 0) + 0.12, u0: side < 0 ? hu - hx - Math.min(run, 9) : hu + hx, u1: side < 0 ? hu - hx : hu + hx + Math.min(run, 9), side }));
    const ends = [...new Set([...over.flatMap((p) => [p[2], p[3]]), hv0, hv1])];
    const vMin = Math.min(...plats.map((p) => p.v0), ...ends.filter((e) => e > -80)) - 1, vMax = Math.max(...plats.map((p) => p.v1)) + 2;
    for (const p of over) {
      const u0 = Math.max(p[0], -138), u1 = Math.min(p[1], 194);
      sheet('soffit', u0, u1, vMin, vMax, y0, 6);
    }
    // beside the concourse: the soffit in strips round the stair wells
    for (const side of [-1, 1]) {
      const a = side < 0 ? gap0 : hu + hx, b = side < 0 ? hu - hx : gap1;
      const mine = wells.filter((w) => w.side === side).sort((p, q) => p.v0 - q.v0);
      let v = vMin;
      for (const w of mine) {
        sheet('soffit', a, b, v, w.v0, y0, 6);
        sheet('soffit', side < 0 ? a : w.u1, side < 0 ? w.u0 : b, w.v0, w.v1, y0, 6);
        v = w.v1;
        // the well's walls up to the aisle's roof
        const top = yc + BAND + 0.5;
        for (const q of [w.v0, w.v1]) face('band', w.u0, q, w.u1, q, y0, top, 3, 3.3);
        const far = side < 0 ? w.u0 : w.u1;
        face('band', far, w.v0, far, w.v1, y0, top, 3, 3.3);
        sheet('sheet', w.u0, w.u1, w.v0, w.v1, top, 4);
        box('lamp', (w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2, top - 0.12, top - 0.04, 5, 0.18, 2);
      }
      sheet('soffit', a, b, v, vMax, y0, 6);
      // the aisles' roofs and the ends of the block over the tracks
      sheet('sheet', a, b, hv0, vMax, yc + BAND + 0.9, 4);
      for (const q of [vMin, vMax]) face('sheet', a, q, b, q, y0, yc + BAND + 0.9, 4, 4);
      yield;
    }
    // under the concourse itself
    sheet('soffit', hu - hx, hu + hx, vMin, hv1, y0, 6);
    for (const p of plats) for (const off of [-0.27, 0.27]) {
      const v = (p.v0 + p.v1) / 2 + off * (p.v1 - p.v0);
      for (let u = Math.max(p.u0, -136) + 3; u < Math.min(p.u1, 193) - 2; u += 6) {
        if (wells.some((w) => u > w.u0 - 3 && u < w.u1 + 3 && v > w.v0 - 0.2 && v < w.v1 + 0.2)) continue;
        box('lamp', u, v, y0 - 0.14, y0 - 0.05, 4.8, 0.2, 2);
      }
    }
    // outer walls: louvred sheet on a concrete foot
    for (const [u0, u1, v] of s.walls) {
      box('concrete', (u0 + u1) / 2, v, 0, 1.2, u1 - u0, 0.3, 4);
      box('steel', (u0 + u1) / 2, v, 1.2, 1.35, u1 - u0, 0.2);
      face('sheet', u0, v, u1, v, 1.35, 4.6, 4, 4);
      for (let u = u0; u <= u1; u += 6) box('steel', u, v, 0, 4.7, 0.2, 0.36);
    }
    // the wires over the trains' tracks (render/railway.ts draws every other track's)
    for (const [, u, v, l] of s.pairs) for (const o of [-1.95, 1.95]) {
      box('wire', u, v + o, RAIL + WIRE, RAIL + WIRE + 0.03, 2 * l + 56, 0.03);
      box('wire', u, v + o, RAIL + WIRE + 0.8, RAIL + WIRE + 0.83, 2 * l + 56, 0.03);
      for (let q = -l - 26; q <= l + 26; q += 8) box('wire', u + q, v + o, RAIL + WIRE, RAIL + WIRE + 0.8, 0.02, 0.02);
    }
    yield;

    // --- the concourse: lower walls where the core has them, the band and windows above, the roof
    const W = this.game.under_walls();
    const sn = Math.sin(s.yaw), cs = Math.cos(s.yaw);
    const uv = (x: number, z: number) => {
      const dx = x - s.at[0], dz = z - s.at[1];
      return [dx * sn + dz * cs, -dx * cs + dz * sn];
    };
    for (let i = 0; i < W.length; i += 8) {
      if ((i & 0x3fff) === 0) yield;
      if (Math.abs(W[i + 4] - yc) > 0.05 || Math.abs(W[i + 5] - yc) > 0.05 || Math.abs(W[i] - s.at[0]) > 400 || Math.abs(W[i + 1] - s.at[1]) > 400) continue;
      const [a, b] = [uv(W[i], W[i + 1]), uv(W[i + 2], W[i + 3])];
      const on = (q: number[]) => q[0] > hu - hx - 0.05 && q[0] < hu + hx + 0.05 && q[1] > hv0 - 0.05 && q[1] < hv1 + 0.05;
      if (on(a) && on(b)) {
        // shop fronts along the long side walls, as many 4 m bays as the run holds; stone for the rest
        const sg = Math.abs(a[0] - (hu + hx)) < 0.05 ? 1 : -1;
        const long = Math.abs(a[0] - b[0]) < 0.05 && Math.abs(Math.abs(a[0] - hu) - hx) < 0.05;
        const v0 = Math.min(a[1], b[1]), v1 = Math.max(a[1], b[1]);
        const n = long && !s.shut.some((d) => Math.abs(d[1] - hu) > hx - 1 && d[2] > v0 - 3 && d[2] < v1 + 3) ? Math.floor((v1 - v0 - 0.6) / 4) : 0;
        if (!n) {
          face('band', a[0], a[1], b[0], b[1], yc, yc + BAND, 3, 3.3);
          continue;
        }
        const f0 = (v0 + v1) / 2 - n * 2, f1 = f0 + n * 4, u = a[0];
        face('band', u, v0, u, f0, yc, yc + BAND, 3, 3.3);
        face('band', u, f1, u, v1, yc, yc + BAND, 3, 3.3);
        for (let k = 0; k < n; k++) {
          const c = f0 + k * 4 + 2, i = ((Math.round(c / 4) * 7 + (sg > 0 ? 2 : 0)) % 4 + 4) % 4;
          // (left to right as seen from the hall)
          quad('front', [[u, c - sg * 2, yc], [u, c + sg * 2, yc], [u, c + sg * 2, yc + BAND], [u, c - sg * 2, yc + BAND]], [[i / 4, 0], [(i + 1) / 4, 0], [(i + 1) / 4, 1], [i / 4, 1]], true);
        }
        continue;
      }
      // the footbridges' walls (glazed both sides) and the edges of what is open to the street
      if (W[i + 7] !== 0) continue;
      const bay = Math.abs(a[0] - hu) < hx + 12 && a[1] > hv0 && a[1] < hv1 && !s.exits.some((x) => x.way.some((w) => Math.abs(w[1] - a[1]) < 3));
      if (bay) continue;
      // (station.ts draws the inside: this face 0.14 m out from it, away from the leg's middle)
      const [mu, mv] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], alongU = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]);
      let o = 0;
      for (const x of s.exits) x.way.forEach((w, k) => {
        const q = k ? x.way[k - 1] : null;
        if (!q) return;
        const lu = Math.abs(w[0] - q[0]) > Math.abs(w[1] - q[1]);
        const off = lu ? mv - w[1] : mu - w[0];
        if (lu === alongU && Math.abs(Math.abs(off) - x.bridge) < 0.1) o = Math.sign(off) * 0.14;
        if (lu !== alongU && !o) o = Math.sign(alongU ? mv - (w[1] + q[1]) / 2 : mu - (w[0] + q[0]) / 2) * 0.14;
      });
      const [du, dv] = alongU ? [0, o] : [o, 0];
      face('bridge', a[0] + du, a[1] + dv, b[0] + du, b[1] + dv, yc - 0.4, yc + 3.4, 3, 3.8);
    }
    const top = yc + clear;
    const seg = 10, rise = 3.2;
    for (const sg of [-1, 1]) {
      const u = hu + sg * hx;
      face('hall', u, hv0, u, hv1, yc + BAND, top, 6, 6);
      box('lamp', u - sg * 0.12, (hv0 + hv1) / 2, yc + BAND - 0.05, yc + BAND + 0.06, 0.16, hv1 - hv0 - 1, 2);
      // light boxes over the shop fronts, two between columns
      for (let v = hv0 + 4, k = 0; v + 8 < hv1; v += 8) for (const o of [2.2, 5.8]) {
        const c = v + o, i = (k++ * 3 + (sg > 0 ? 1 : 0)) % 8, w = u - sg * 0.24, y = yc + BAND + 0.3;
        const [a, b] = [(i % 4) / 4, 1 - Math.floor(i / 4) / 2];
        quad('board', [[w, c - sg * 1.6, y], [w, c + sg * 1.6, y], [w, c + sg * 1.6, y + 1.9], [w, c - sg * 1.6, y + 1.9]], [[a, b - 0.5], [a + 0.25, b - 0.5], [a + 0.25, b], [a, b]], true);
        box('steel', u - sg * 0.12, c, y - 0.05, y + 1.95, 0.2, 3.3);
      }
      // round white columns along the walls
      for (let v = hv0 + 4; v < hv1; v += 8) {
        const [x, z] = onMap(s, u - sg * 0.1, v);
        if (wells.some((w) => w.side === sg && v > w.v0 - 0.6 && v < w.v1 + 0.6) || s.exits.some((e) => e.way.length && sg > 0 && Math.abs(e.way[e.way.length - 1][1] - v) < e.bridge + 0.8)) continue;
        const c = new THREE.CylinderGeometry(0.42, 0.42, clear, 16, 1).toNonIndexed();
        c.translate(x, yc + clear / 2, z);
        B.column.extra.push(c);
      }
    }
    // the roof: an arc in `seg` facets, glass over all but the outermost, trusses every 8 m
    const arc = (k: number, lift = 0): [number, number] => {
      const t = (k / seg) * 2 - 1;
      return [hu + t * (hx + 0.3), top + rise * (1 - t * t) + lift];
    };
    for (let k = 0; k < seg; k++) {
      const [ua, ya] = arc(k), [ub, yb] = arc(k + 1);
      const mid = k >= 1 && k < seg - 1;
      const l = Math.hypot(ub - ua, yb - ya), m = mid ? 2 : 4;
      quad(mid ? 'roofglass' : 'sheet', [[ua, hv0, ya], [ub, hv0, yb], [ub, hv1, yb], [ua, hv1, ya]], [[0, 0], [l / m, 0], [l / m, (hv1 - hv0) / m], [0, (hv1 - hv0) / m]], !mid);
    }
    const tube = (a: number[], b: number[], r: number) => {
      const p = new THREE.Vector3(...(P(a[0], a[1], a[2]) as [number, number, number])), q = new THREE.Vector3(...(P(b[0], b[1], b[2]) as [number, number, number]));
      const d = q.clone().sub(p), l = d.length();
      const c = new THREE.CylinderGeometry(r, r, l, 8, 1, true).toNonIndexed();
      c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)));
      c.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
      B.tube.extra.push(c);
    };
    for (let v = hv0 + 4; v < hv1; v += 8) {
      for (let k = 0; k < seg; k++) {
        const [ua, ya] = arc(k, -0.25), [ub, yb] = arc(k + 1, -0.25);
        // the lower chord hangs deepest at the middle and meets the upper one at the walls
        const dip = (q: number) => 1.5 * (1 - ((q / seg) * 2 - 1) ** 2);
        const la = ya - dip(k) - 0.1, lb = yb - dip(k + 1) - 0.1;
        tube([ua, v - 0.5, ya], [ub, v - 0.5, yb], 0.09);
        tube([ua, v + 0.5, ya], [ub, v + 0.5, yb], 0.09);
        tube([ua, v, la], [ub, v, lb], 0.12);
        const [a, b] = k % 2 ? [ya, lb] : [la, yb];
        for (const o of [-0.5, 0.5]) tube([ua, v + (k % 2 ? o : 0), a], [ub, v + (k % 2 ? 0 : o), b], 0.05);
      }
      yield;
    }
    for (let k = 2; k <= seg - 2; k += 2) tube([arc(k)[0], hv0, arc(k)[1] - 0.2], [arc(k)[0], hv1, arc(k)[1] - 0.2], 0.07);
    // both ends: glass between white mullions, up to the arc
    for (const v of [hv0, hv1]) {
      const y1 = yc + BAND + 0.4;
      box('tube', hu, v, y1 - 0.4, y1, 2 * hx, 0.3, 1);
      for (let k = 0; k < seg; k++) {
        const [ua, ya] = arc(k), [ub, yb] = arc(k + 1);
        quad('roofglass', [[ua, v, y1], [ub, v, y1], [ub, v, yb], [ua, v, ya]], [[ua / 2, 0], [ub / 2, 0], [ub / 2, (yb - y1) / 2], [ua / 2, (ya - y1) / 2]]);
        box('tube', ua, v, y1, ya, 0.14, 0.2, 1);
      }
      for (const h of [2.6, 5.2, 7.8]) box('tube', hu, v, y1 + h, y1 + h + 0.1, 2 * hx, 0.14, 1);
    }
    // the slab's edge at both ends
    for (const v of [hv0 - 0.15, hv1 + 0.02]) box('sheet', hu, v, y0, yc - 0.02, 2 * hx, 0.24, 4);
    yield;

    // --- the shut doors into the building beside
    for (const [, u, v] of s.shut) {
      const sg = u > hu ? -1 : 1;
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
      const ob = (k: Key, l: number, w: number, a: number, b: number, dl: number, dw: number, m = 1) => {
        const [u, v] = at(l, w);
        if (Math.abs(du) > 0.5) box(k, u, v, a, b, dl, dw, m);
        else box(k, u, v, a, b, dw, dl, m);
      };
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
          const [x, z] = onMap(s, ...at(l, q));
          const c = new THREE.CylinderGeometry(0.62, 0.62, yt, 24, 1).toNonIndexed();
          const t = c.getAttribute('uv') as THREE.BufferAttribute;
          for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * 3, (t.getY(i) * yt) / 1.2);
          c.translate(x, yt / 2, z);
          B.granite.extra.push(c);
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
      // the footbridge: slab, roof, lamps, posts clear of the tracks
      let p = at(len, 0);
      e.way.forEach((w, i) => {
        const l = Math.hypot(w[0] - p[0], w[1] - p[1]) || 1, d = [(w[0] - p[0]) / l, (w[1] - p[1]) / l];
        const h = e.bridge;
        const a = i ? -h : 0, b = i + 1 < e.way.length ? h : 0;
        const c = [(p[0] + w[0]) / 2 + (d[0] * (a + b)) / 2, (p[1] + w[1]) / 2 + (d[1] * (a + b)) / 2];
        const L = l + b - a, along = Math.abs(d[0]) > 0.5;
        const seg2 = (k: Key, y1: number, y2: number, width: number, m = 1, off = 0) => box(k, c[0] + (along ? 0 : off), c[1] + (along ? off : 0), y1, y2, along ? L : width, along ? width : L, m);
        seg2('concrete', yc - 0.55, yc - 0.03, 2 * h + 0.2, 4);
        seg2('sheet', yc + 3.35, yc + 3.6, 2 * h + 0.7, 4);
        seg2('lamp', yc + 3.27, yc + 3.34, 0.18, 2);
        for (let q = 12; q < l - 6; q += 22) {
          const [u, v] = [p[0] + d[0] * q, p[1] + d[1] * q];
          if (v > s.walls[0][2] - 9) continue; // the yard's tracks
          for (const o of [-h + 0.5, h - 0.5]) box('concrete', along ? u : u + o, along ? v + o : v, 0, yc - 0.5, 0.6, 0.6, 4);
          box('concrete', u, v, yc - 1.1, yc - 0.5, along ? 0.8 : 2 * h, along ? 2 * h : 0.8, 4);
        }
        p = [w[0], w[1]];
      });
      yield;
    }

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
