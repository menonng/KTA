// Seoul city buses through Hongdae: route numbers, the 2004 colour scheme by route type and
// the LED destination signs. Numbers follow Seoul's system (3-digit 간선 trunk = blue "B",
// 4-digit 지선 feeder = green "G", 9xxx / Gyeonggi 1xxx express = red "R", 2-digit 순환
// circular = yellow "Y", 마포NN 마을버스 village shuttles), with routes that serve
// 홍대입구역 · 양화로 · 동교로. Destinations are shortened to the main stops.
// Each route has its own shade (operators repaint at different times) and fleet details
// (low-floor badge, electric white roof vs CNG grey roof), so two blue buses are not identical.
import * as THREE from 'three';

export type BusKind = 'trunk' | 'feeder' | 'express' | 'circular' | 'village';

export interface BusRoute {
  no: string;
  kind: BusKind;
  /** Main stops for the front sign. */
  via: string;
  /** Paint (sRGB hex). */
  color: number;
  /** Low-floor bus (wheelchair badge by the front door). */
  low: boolean;
  /** Electric (white roof) rather than CNG (grey roof cover). */
  ev: boolean;
  /** Relative frequency within its lane class. */
  w: number;
}

export const BUS_ROUTES: BusRoute[] = [
  { no: '271', kind: 'trunk', via: '용마산 ↔ 홍대·상암', color: 0x224e9e, low: true, ev: true, w: 3 },
  { no: '273', kind: 'trunk', via: '중랑 ↔ 신촌·홍대', color: 0x2552a3, low: true, ev: false, w: 3 },
  { no: '602', kind: 'trunk', via: '양천 ↔ 홍대·시청', color: 0x1f4797, low: false, ev: false, w: 2 },
  { no: '603', kind: 'trunk', via: '신월 ↔ 홍대·시청', color: 0x2753a0, low: true, ev: true, w: 2 },
  { no: '604', kind: 'trunk', via: '신월 ↔ 합정·서울역', color: 0x214b9b, low: true, ev: false, w: 2 },
  { no: '760', kind: 'trunk', via: '은평 ↔ 홍대·영등포', color: 0x244f9c, low: false, ev: false, w: 2 },
  { no: '1000', kind: 'express', via: '일산 ↔ 합정·서울역', color: 0xd3313a, low: false, ev: false, w: 1.5 },
  { no: '9711', kind: 'express', via: '고양 ↔ 홍대·양재', color: 0xc92b33, low: false, ev: false, w: 1 },
  { no: '7011', kind: 'feeder', via: '은평 ↔ 홍대입구역', color: 0x47ae3c, low: true, ev: true, w: 3 },
  { no: '7016', kind: 'feeder', via: '상명대 ↔ 홍대·신촌', color: 0x4fb341, low: true, ev: false, w: 3 },
  { no: '7711', kind: 'feeder', via: '수색 ↔ 홍대·신촌', color: 0x43a838, low: false, ev: false, w: 2 },
  { no: '7737', kind: 'feeder', via: '연남 ↔ 홍대·신촌', color: 0x4cb03f, low: true, ev: true, w: 2 },
  { no: '마포08', kind: 'village', via: '망원 ↔ 홍대입구역', color: 0x8dc63f, low: false, ev: false, w: 2 },
  { no: '마포16', kind: 'village', via: '합정 ↔ 연남동', color: 0x86c03a, low: false, ev: false, w: 1.5 },
  { no: '02', kind: 'circular', via: '도심순환', color: 0xf2b705, low: true, ev: true, w: 0 },
];

const LETTER: Record<BusKind, string> = { trunk: 'B', feeder: 'G', express: 'R', circular: 'Y', village: '' };

/** Route for a new bus: median busways carry trunk and express routes, kerb lanes feeders and village buses. */
export function pickRoute(median: boolean, u: number): number {
  const ok = BUS_ROUTES.map((r, i) => [i, median ? (r.kind === 'trunk' || r.kind === 'express' ? r.w : 0) : r.kind === 'feeder' || r.kind === 'village' ? r.w : 0] as const);
  const sum = ok.reduce((a, [, w]) => a + w, 0);
  let x = u * sum;
  for (const [i, w] of ok) {
    if (x < w) return i;
    x -= w;
  }
  return ok.find(([, w]) => w > 0)![0];
}

/** Atlas layout: one 1024 x 64 row per route. */
export const SIGN_ROW = 64;
export const SIGN_W = 1024;
/** u ranges (0..1) of the cells in each row. */
export const CELL = { front: [0, 0.5], side: [0.5, 0.75], rear: [0.75, 0.875], letter: [0.875, 0.9375], badge: [0.9375, 1] } as const;

let atlas: THREE.CanvasTexture | null = null;

/** LED signs (amber dot-matrix on black), the route-type letter disk and the low-floor badge. */
export function busSignAtlas(): THREE.CanvasTexture {
  if (atlas) return atlas;
  const N = BUS_ROUTES.length;
  const cv = document.createElement('canvas');
  cv.width = SIGN_W;
  cv.height = SIGN_ROW * N;
  const g = cv.getContext('2d')!;
  const font = '"Pretendard", "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  const led = (x0: number, y0: number, w: number, h: number, draw: () => void) => {
    g.save();
    g.fillStyle = '#0b0b0a';
    g.fillRect(x0, y0, w, h);
    g.beginPath();
    g.rect(x0, y0, w, h);
    g.clip();
    g.fillStyle = '#ffb21e';
    draw();
    // Dot-matrix mask: dark grid lines between the LEDs.
    g.fillStyle = 'rgba(11,11,10,0.55)';
    for (let x = x0; x < x0 + w; x += 4) g.fillRect(x, y0, 1.4, h);
    for (let y = y0; y < y0 + h; y += 4) g.fillRect(x0, y, w, 1.4);
    g.restore();
  };
  const draw = () => BUS_ROUTES.forEach((r, i) => {
    const y = i * SIGN_ROW;
    g.textBaseline = 'middle';
    // Front: number on the left, the route's main stops on the right.
    led(0, y, 512, SIGN_ROW, () => {
      g.font = `bold 52px ${font}`;
      g.textAlign = 'left';
      g.fillText(r.no, 10, y + 34);
      const nw = g.measureText(r.no).width;
      g.font = `bold 30px ${font}`;
      g.fillText(r.via, Math.max(150, nw + 34), y + 34, 512 - Math.max(150, nw + 34) - 8);
    });
    // Side (by the front door): number and the first stop pair, smaller.
    led(512, y, 256, SIGN_ROW, () => {
      g.font = `bold 40px ${font}`;
      g.textAlign = 'left';
      g.fillText(r.no, 520, y + 34);
      const nw = g.measureText(r.no).width;
      g.font = `bold 22px ${font}`;
      g.fillText(r.via.split(' ↔ ')[1] ?? r.via, 520 + nw + 12, y + 34, 256 - nw - 26);
    });
    // Rear: number only.
    led(768, y, 128, SIGN_ROW, () => {
      g.font = `bold 50px ${font}`;
      g.textAlign = 'center';
      g.fillText(r.no, 832, y + 34, 120);
    });
    // Route-type letter in a white disk, in the bus's colour (village buses: none).
    const hex = `#${r.color.toString(16).padStart(6, '0')}`;
    g.clearRect(896, y, 64, SIGN_ROW);
    if (LETTER[r.kind]) {
      g.fillStyle = '#f4f4f2';
      g.beginPath();
      g.arc(928, y + 32, 29, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = hex;
      g.font = `900 44px ${font}`;
      g.textAlign = 'center';
      g.fillText(LETTER[r.kind], 928, y + 35);
    }
    // Low-floor badge: blue square with a white wheelchair glyph.
    g.clearRect(960, y, 64, SIGN_ROW);
    if (r.low) {
      g.fillStyle = '#1d4f9c';
      g.fillRect(966, y + 6, 52, 52);
      g.strokeStyle = '#ffffff';
      g.fillStyle = '#ffffff';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(988, y + 40, 11, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(990, y + 15, 4, 0, Math.PI * 2);
      g.fill();
      g.fillRect(988, y + 20, 4, 15);
      g.fillRect(988, y + 31, 16, 4);
      g.fillRect(1001, y + 31, 4, 16);
    }
  });
  draw();
  atlas = new THREE.CanvasTexture(cv);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  // The UI font may still be loading: redraw once it is there.
  document.fonts?.ready.then(() => {
    g.clearRect(0, 0, cv.width, cv.height);
    draw();
    atlas!.needsUpdate = true;
  });
  return atlas;
}
