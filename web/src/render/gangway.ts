// The gangway between two subway cars (render/traininterior.ts builds it at each end of a car):
// the end wall's panels round a narrow through-door, the door leaf (stainless frame, a tall
// window) sliding into the wall beside it, the short passage of rubber bellows over a chequer
// plate between the two cars, and, where no car is drawn beyond, a backing at its far end: the
// next car's inside seen down the line, or the driver's cab door at the train's ends.
//
// As the photographs of Seoul Metro cars (2000, 4000, 5000, 7000 series, 2010s-2020s stock,
// Commons) show them: a single door some 0.9 m wide and as tall as the side doors in the middle
// of the cream end wall, its frame stainless, glazed nearly to the floor, so that one looks down
// the whole train through the doors in line; the car number over it; the extinguisher cabinet and
// the emergency intercom on the panels beside it. All textures are drawn here (no images).
import * as THREE from 'three';
import { canvasTex, interior, rng } from './subwaytrain';

/** Half the clear width of the through-door, its height, the bellows' half length past the end wall. */
export const GANG_HW = 0.45;
export const GANG_H = 1.9;
export const GANG_HALF = 0.4;

const cache = new Map<string, THREE.Texture>();
const once = <T extends THREE.Texture>(k: string, make: () => T): T => (cache.get(k) as T) ?? (cache.set(k, make()), cache.get(k) as T);

/**
 * The end wall, 2.9 m x 1.92 m, as seen from inside: cream panels, the stainless door frame
 * round the opening in the middle (the opening itself is cut out of the mesh), the red
 * extinguisher cabinet on the left, the intercom and a notice on the right.
 */
export function endPanelTex() {
  return once('end', () =>
    canvasTex(512, 340, (g) => {
      const grd = g.createLinearGradient(0, 0, 0, 340);
      grd.addColorStop(0, '#ebe8de');
      grd.addColorStop(1, '#dcd8cb');
      g.fillStyle = grd;
      g.fillRect(0, 0, 512, 340);
      const r = rng(77);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(70,66,55,${r() * 0.05})`;
        g.fillRect(r() * 512, r() * 340, 10 + r() * 50, 1 + r() * 4);
      }
      // panel seams
      g.fillStyle = 'rgba(110,105,92,0.45)';
      for (const x of [60, 452]) g.fillRect(x, 0, 2, 340);
      g.fillRect(0, 300, 512, 2);
      // the door frame: stainless posts either side of the opening (0.355 .. 0.645 of the width)
      const x0 = 512 * (0.5 - 0.45 / 2.9), x1 = 512 * (0.5 + 0.45 / 2.9);
      const steel = g.createLinearGradient(x0 - 16, 0, x0, 0);
      steel.addColorStop(0, '#9da2a6');
      steel.addColorStop(0.5, '#d9dcdf');
      steel.addColorStop(1, '#8d9296');
      g.fillStyle = steel;
      g.fillRect(x0 - 16, 0, 16, 340);
      const steel2 = g.createLinearGradient(x1, 0, x1 + 16, 0);
      steel2.addColorStop(0, '#8d9296');
      steel2.addColorStop(0.5, '#d9dcdf');
      steel2.addColorStop(1, '#9da2a6');
      g.fillStyle = steel2;
      g.fillRect(x1, 0, 16, 340);
      // extinguisher cabinet (left) with its window
      g.fillStyle = '#b8352a';
      g.fillRect(84, 170, 62, 120);
      g.fillStyle = '#7a1f18';
      g.fillRect(92, 182, 46, 70);
      g.fillStyle = '#d84a3a';
      g.fillRect(104, 190, 22, 56);
      g.fillStyle = '#fff';
      g.font = 'bold 15px sans-serif';
      g.fillText('소화기', 92, 278);
      // intercom (right) and the next car's arrow sticker
      g.fillStyle = '#2d3a4a';
      g.fillRect(372, 150, 56, 78);
      g.fillStyle = '#f2c531';
      g.fillRect(380, 158, 40, 13);
      g.fillStyle = '#cfd3d6';
      for (let y = 180; y < 214; y += 6) g.fillRect(384, y, 32, 2);
      g.fillStyle = '#fff';
      g.font = 'bold 10px sans-serif';
      g.fillText('비상인터폰', 375, 244);
      g.fillStyle = '#1d6f45';
      g.fillRect(372, 262, 56, 22);
      g.fillStyle = '#fff';
      g.font = 'bold 11px sans-serif';
      g.fillText('◀ 옆 칸 ▶', 376, 277);
    }),
  );
}

/** The door leaf: brushed stainless frame round a tall window (transparent: alphaTest), the kick plate and the handle recess. */
export function leafTex() {
  return once('leaf', () => {
    const t = canvasTex(128, 256, (g) => {
      g.clearRect(0, 0, 128, 256);
      const grd = g.createLinearGradient(0, 0, 128, 0);
      grd.addColorStop(0, '#a4a9ad');
      grd.addColorStop(0.5, '#d4d7da');
      grd.addColorStop(1, '#a0a5a9');
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 256);
      const r = rng(13);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(255,255,255,${r() * 0.12})`;
        g.fillRect(0, r() * 256, 128, 1);
      }
      // the window (cut out), its rubber edge
      g.fillStyle = '#2a2c2e';
      g.fillRect(14, 14, 100, 176);
      g.clearRect(17, 17, 94, 170);
      // kick plate and handle recess
      g.fillStyle = '#8a8f93';
      g.fillRect(8, 222, 112, 28);
      g.fillStyle = '#5f6468';
      g.fillRect(100, 196, 18, 22);
      g.fillStyle = '#e2b43a';
      g.fillRect(24, 199, 56, 9);
      g.fillStyle = '#222';
      g.font = 'bold 7px sans-serif';
      g.fillText('손끼임 주의', 28, 206);
    });
    t.anisotropy = 4;
    return t;
  });
}

/** Black rubber bellows, folded across (repeats along the passage and round it). */
export function bellowsTex() {
  return once('bellows', () =>
    canvasTex(128, 128, (g) => {
      for (let x = 0; x < 128; x++) {
        const k = 0.5 + 0.5 * Math.cos((x / 16) * Math.PI * 2);
        const v = Math.round(30 + 34 * k);
        g.fillStyle = `rgb(${v},${v},${v + 3})`;
        g.fillRect(x, 0, 1, 128);
      }
      const r = rng(29);
      for (let i = 0; i < 160; i++) {
        g.fillStyle = `rgba(150,150,150,${r() * 0.08})`;
        g.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1);
      }
    }, true),
  );
}

/** The chequer (diamond tread) plate bridging the two cars' floors. */
export function treadTex() {
  return once('tread', () =>
    canvasTex(128, 128, (g) => {
      g.fillStyle = '#8b9095';
      g.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) {
        for (let x = 0; x < 128; x += 16) {
          const o = (y / 16) % 2 ? 8 : 0;
          g.save();
          g.translate(x + o + 4, y + 8);
          g.rotate(((y / 16) % 2 ? 1 : -1) * 0.8);
          g.fillStyle = '#b6bbbf';
          g.fillRect(-5, -1.5, 10, 3);
          g.fillStyle = '#5c6165';
          g.fillRect(-5, 1.5, 10, 1);
          g.restore();
        }
      }
    }, true),
  );
}

/**
 * The far end of a passage where no car is drawn: 'far', the next car's inside down the line
 * (its benches, its own through-door, the cars beyond); 'cab', the driver's cab door.
 */
export function backTex(kind: 'far' | 'cab') {
  return once(`back-${kind}`, () =>
    canvasTex(128, 256, (g) => {
      if (kind === 'far') {
        interior(g, 0, 0, 128, 256, true, rng(9));
        // the next door in line, and the ones beyond it, smaller
        for (const [w, h, c] of [[52, 190, '#b9bdc0'], [26, 96, '#c9ccce'], [13, 48, '#d5d7d8']] as const) {
          g.fillStyle = c;
          g.fillRect(64 - w / 2, 236 - h, w, h);
          g.fillStyle = 'rgba(40,46,50,0.55)';
          g.fillRect(64 - w / 2 + 3, 236 - h + 3, w - 6, h * 0.66);
        }
      } else {
        g.fillStyle = '#3b3f43';
        g.fillRect(0, 0, 128, 256);
        g.fillStyle = '#5a6066';
        g.fillRect(10, 8, 108, 240);
        g.fillStyle = '#20252a';
        g.fillRect(30, 26, 68, 70);
        g.fillStyle = 'rgba(120,180,200,0.25)';
        g.fillRect(34, 30, 60, 62);
        g.fillStyle = '#f2c531';
        g.fillRect(24, 118, 80, 20);
        g.fillStyle = '#222';
        g.font = 'bold 13px sans-serif';
        g.fillText('승무원실', 38, 133);
        g.fillStyle = '#8a8f93';
        g.fillRect(96, 150, 10, 30);
      }
    }),
  );
}

/** The car number over the through-door (one small canvas per car drawn). */
export function plateTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function drawPlate(t: THREE.CanvasTexture, text: string) {
  const c = t.image as HTMLCanvasElement, g = c.getContext('2d')!;
  g.fillStyle = '#26292c';
  g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#e9ecee';
  g.fillRect(3, 3, 122, 26);
  g.fillStyle = '#1d1f21';
  g.font = 'bold 21px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 17);
  t.needsUpdate = true;
}
