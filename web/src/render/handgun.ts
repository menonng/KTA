// The weapon in the protagonist's hand: a snub .38 revolver (blued steel, wooden grip), a black
// gas pistol with an orange muzzle cap, a pocket stun gun with its two prongs. Held out with both
// hands while aiming, at the right hip otherwise. Every part carries its own texture.
import * as THREE from 'three';
import { detail } from './detail';
import { bmMaterial, canvasTexture } from './bmtex';
import { isMelee, isThrown, type WeaponId } from '../play/arsenal';
import { extraModel } from './heldextra';

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Walnut grip with chequering. */
function gripTex() {
  return canvasTex(64, 64, (g) => {
    g.fillStyle = '#5a3420';
    g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 3) {
      g.fillStyle = `rgba(30,15,8,${0.2 + Math.random() * 0.2})`;
      g.fillRect(0, y + Math.random() * 2, 64, 1);
    }
    g.strokeStyle = 'rgba(20,10,5,0.5)';
    for (let i = -64; i < 64; i += 5) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 64, 64);
      g.moveTo(i + 64, 0);
      g.lineTo(i, 64);
      g.stroke();
    }
  });
}

/** Blued steel: dark blue-grey with polish streaks and holster wear. */
function steelTex() {
  return canvasTex(64, 64, (g) => {
    g.fillStyle = '#23262c';
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(150,160,175,${Math.random() * 0.12})`;
      g.fillRect(Math.random() * 64, Math.random() * 64, 10 + Math.random() * 20, 1);
    }
  });
}

/** Polymer body with a moulded grip pattern and a warning label. */
function polyTex(label: string, accent: string) {
  return canvasTex(128, 64, (g) => {
    g.fillStyle = '#18191b';
    g.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
      g.fillRect(Math.random() * 128, Math.random() * 64, 1, 1);
    }
    g.fillStyle = accent;
    g.fillRect(8, 8, 40, 10);
    g.fillStyle = '#111';
    g.font = 'bold 8px sans-serif';
    g.fillText(label, 10, 16);
  });
}

const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, m: THREE.Material) => {
  const me = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
  me.position.set(x, y, z);
  return me;
};
const cyl = (r: number, l: number, x: number, y: number, z: number, m: THREE.Material, seg = 10) => {
  const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg).rotateX(Math.PI / 2), m);
  me.position.set(x, y, z);
  return me;
};

/** Materials shared by every gun model (hand and the black-market rack). */
let MATS: Record<string, THREE.Material> | null = null;
function mats() {
  if (MATS) return MATS;
  const steel = detail(new THREE.MeshStandardMaterial({ map: steelTex(), roughness: 0.3, metalness: 0.85 }), { kind: 'paint', scale: 8, amount: 0.6 });
  // Parkerised / blackened steel on a worn-plate photo: scratches and edge wear come from the image.
  const black = bmMaterial('metal_plate', 0.5, 0.5, 0x2e3034, { metalness: 0.75, roughness: 0.9 });
  const wood = bmMaterial('old_planks_02', 0.35, 0.35, 0x8a5a3a, { roughness: 0.75 });
  const poly = new THREE.MeshStandardMaterial({ map: polyTex('', '#18191b'), roughness: 0.7 });
  const olive = new THREE.MeshStandardMaterial({
    map: canvasTexture(128, 64, (g) => {
      // Olive plastic wrap with a stencilled lot number, black tape bands.
      g.fillStyle = '#5d6043';
      g.fillRect(0, 0, 128, 64);
      for (let i = 0; i < 300; i++) {
        g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,230' : '20,20,10'},${Math.random() * 0.08})`;
        g.fillRect(Math.random() * 128, Math.random() * 64, 2, 1);
      }
      g.fillStyle = '#e8e2c8';
      g.font = 'bold 13px sans-serif';
      g.fillText('복합폭약 4형', 26, 28);
      g.font = '9px monospace';
      g.fillText('LOT 07-112  0.57kg', 30, 42);
      g.fillStyle = '#16161a';
      g.fillRect(8, 0, 10, 64);
      g.fillRect(110, 0, 10, 64);
    }),
    roughness: 0.85,
  });
  const led = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff2010, emissiveIntensity: 3 });
  const grip = new THREE.MeshStandardMaterial({ map: gripTex(), roughness: 0.6 });
  return (MATS = { steel, black, wood, poly, olive, led, grip });
}

/** A gun model (barrel along +z, grip down, origin at the hand). */
export function weaponModel(w: WeaponId): THREE.Group | null {
  const m = mats();
  const g = new THREE.Group();
  const B = m.black, P = m.poly, W = m.wood;
  const rot = (o: THREE.Object3D, rx: number) => ((o.rotation.x = rx), o);
  switch (w) {
    case 'pistol':
      g.add(box(0.028, 0.032, 0.185, 0, 0.05, 0.06, B), box(0.026, 0.022, 0.15, 0, 0.026, 0.055, P), rot(box(0.027, 0.095, 0.045, 0, -0.018, -0.012, P), -0.28), box(0.006, 0.02, 0.03, 0, 0.004, 0.05, P), cyl(0.0055, 0.01, 0, 0.052, 0.154, B, 8));
      break;
    case 'smg':
      g.add(
        box(0.045, 0.062, 0.27, 0, 0.045, 0.07, B),
        cyl(0.011, 0.09, 0, 0.055, 0.25, B),
        box(0.026, 0.15, 0.036, 0, -0.055, 0.085, B),
        rot(box(0.03, 0.09, 0.04, 0, -0.02, -0.025, P), -0.25),
        // Folding wire stock.
        box(0.006, 0.006, 0.22, 0.018, 0.05, -0.16, B),
        box(0.006, 0.006, 0.22, -0.018, 0.05, -0.16, B),
        box(0.042, 0.06, 0.008, 0, 0.03, -0.27, B),
      );
      break;
    case 'shotgun':
      g.add(
        cyl(0.012, 0.5, 0, 0.06, 0.33, B),
        cyl(0.011, 0.38, 0, 0.034, 0.28, B),
        box(0.042, 0.045, 0.16, 0, 0.034, 0.3, W),
        box(0.04, 0.065, 0.17, 0, 0.045, 0.02, B),
        rot(box(0.03, 0.08, 0.04, 0, -0.02, -0.07, W), -0.35),
        rot(box(0.036, 0.085, 0.3, 0, 0.0, -0.24, W), 0.12),
      );
      break;
    case 'rifle':
      g.add(
        box(0.04, 0.07, 0.3, 0, 0.05, 0.05, B),
        box(0.052, 0.054, 0.26, 0, 0.055, 0.32, P),
        cyl(0.008, 0.2, 0, 0.058, 0.54, B),
        box(0.018, 0.016, 0.34, 0, 0.094, 0.12, B),
        rot(box(0.026, 0.17, 0.055, 0, -0.06, 0.13, B), 0.22),
        rot(box(0.03, 0.09, 0.04, 0, -0.02, -0.04, P), -0.3),
        box(0.034, 0.075, 0.26, 0, 0.035, -0.22, P),
      );
      break;
    case 'c4':
      g.add(box(0.055, 0.032, 0.11, 0, 0.0, 0.03, m.olive), box(0.03, 0.016, 0.04, 0, 0.024, 0.03, P), box(0.006, 0.006, 0.006, 0.008, 0.034, 0.03, m.led));
      break;
    default:
      return null;
  }
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  return g;
}

export class HeldWeapon {
  readonly group = new THREE.Group();
  private models: Partial<Record<WeaponId, THREE.Group>> = {};

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    const { steel, grip } = mats();
    const gasBody = new THREE.MeshStandardMaterial({ map: polyTex('GAS', '#d08a2a'), roughness: 0.55 });
    const stunBody = new THREE.MeshStandardMaterial({ map: polyTex('HIGH VOLT', '#d9c23a'), roughness: 0.5 });
    const orange = detail(new THREE.MeshStandardMaterial({ color: 0xd2742a, roughness: 0.5 }), { kind: 'plastic', scale: 10 });
    // Models: barrel along +z, grip down (-y), origin at the grip (the hand).
    const rev = new THREE.Group();
    rev.add(cyl(0.012, 0.07, 0, 0.045, 0.07, steel), cyl(0.021, 0.04, 0, 0.038, 0.02, steel, 6), box(0.022, 0.03, 0.08, 0, 0.03, 0.0, steel), box(0.026, 0.08, 0.035, 0, -0.02, -0.025, grip));
    rev.children[3].rotation.x = -0.35;
    const gas = new THREE.Group();
    gas.add(box(0.03, 0.035, 0.15, 0, 0.04, 0.05, gasBody), cyl(0.012, 0.015, 0, 0.045, 0.13, orange), box(0.028, 0.085, 0.035, 0, -0.01, -0.01, gasBody));
    gas.children[2].rotation.x = -0.3;
    const stun = new THREE.Group();
    stun.add(box(0.035, 0.03, 0.12, 0, 0.0, 0.04, stunBody), box(0.004, 0.004, 0.02, 0.01, 0.0, 0.11, steel), box(0.004, 0.004, 0.02, -0.01, 0.0, 0.11, steel));
    this.models = { revolver: rev, gasgun: gas, stungun: stun };
    for (const w of ['pistol', 'smg', 'shotgun', 'rifle', 'c4'] as const) this.models[w] = weaponModel(w)!;
    for (const m of Object.values(this.models)) {
      m!.visible = false;
      m!.traverse((o) => ((o as THREE.Mesh).castShadow = true));
      this.group.add(m!);
    }
  }

  /**
   * Draw weapon `w` (null or fists: nothing) for a hero at (x, y, z) facing `yaw` (scale `s`):
   * held out ahead of the right shoulder while aiming (pitched with the aim), else at the hip.
   */
  update(w: WeaponId | null, x: number, y: number, z: number, yaw: number, aiming: boolean, pitch: number, s = 1, hidden = false, swing = -1) {
    // Bats, pipes and things to throw: made the first time they are held (render/heldextra.ts).
    if (w && !hidden && !this.models[w] && (isMelee(w) || isThrown(w))) {
      const g = extraModel(w);
      if (g) {
        this.models[w] = g;
        this.group.add(g);
      }
    }
    for (const [k, m] of Object.entries(this.models)) m!.visible = !hidden && k === w;
    if (!w || hidden || !this.models[w]) return;
    const m = this.models[w]!;
    if (isMelee(w) || isThrown(w)) return this.carry(m, w, x, y, z, yaw, aiming, s, swing);
    // Hero frame: +z forward, +x to his left.
    const [lx, ly, lz] = aiming ? [-0.04, 1.37, 0.55] : [-0.22, 0.9, 0.04];
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    m.position.set(x + (lx * c + lz * sn) * s, y + ly * s, z + (-lx * sn + lz * c) * s);
    m.scale.setScalar(1.45 * s);
    m.rotation.set(0, 0, 0);
    m.rotation.y = yaw;
    if (aiming) m.rotateX(-pitch);
    else m.rotateX(1.35);
  }

  /**
   * A bat or pipe on the right shoulder, swung across in front on a blow (`swing` 0..1 through
   * it, -1 none); a thing to throw low in the right hand, raised behind the shoulder ready while
   * aiming and brought over in the throw (`swing`).
   */
  private carry(m: THREE.Group, w: WeaponId, x: number, y: number, z: number, yaw: number, aiming: boolean, s: number, swing: number) {
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    let lx: number, ly: number, lz: number, ry = 0, rx: number;
    if (isMelee(w)) {
      if (swing >= 0) {
        // wind up behind the right shoulder, then a flat sweep right to left at chest height
        const u = swing;
        const a = u < 0.25 ? u / 0.25 : u < 0.6 ? 1 - (u - 0.25) / 0.35 : 0;
        const b = u < 0.25 ? 0 : u < 0.6 ? (u - 0.25) / 0.35 : 1 - (u - 0.6) / 0.4;
        [lx, ly, lz] = [-0.22 + 0.3 * b, 1.25 + 0.15 * a, 0.1 + 0.25 * b];
        ry = 1.1 * (1 - b) - 0.9 * b + 0.6 * a;
        rx = -0.3 - 1.6 * a + 0.1 * b;
      } else {
        // resting on the right shoulder, pointing up and back
        [lx, ly, lz] = [-0.2, 1.12, 0.06];
        rx = -2.25;
      }
    } else if (swing >= 0) {
      const u = Math.min(1, swing);
      [lx, ly, lz] = [-0.24 + 0.1 * u, 1.62 - 0.25 * u, -0.12 + 0.6 * u];
      rx = -1.9 + 2.2 * u;
    } else if (aiming) {
      [lx, ly, lz] = [-0.26, 1.62, -0.14];
      rx = -1.9;
    } else {
      [lx, ly, lz] = [-0.22, 0.88, 0.04];
      rx = 0.4;
    }
    m.position.set(x + (lx * c + lz * sn) * s, y + ly * s, z + (-lx * sn + lz * c) * s);
    m.scale.setScalar(s);
    m.rotation.set(0, 0, 0);
    m.rotation.y = yaw + ry;
    m.rotateX(rx);
  }
}
