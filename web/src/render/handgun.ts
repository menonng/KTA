// The weapon in the protagonist's hand: a snub .38 revolver (blued steel, wooden grip), a black
// gas pistol with an orange muzzle cap, a pocket stun gun with its two prongs. Held out with both
// hands while aiming, at the right hip otherwise. Every part carries its own texture.
import * as THREE from 'three';
import { detail } from './detail';
import type { WeaponId } from '../play/arsenal';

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

export class HeldWeapon {
  readonly group = new THREE.Group();
  private models: Partial<Record<WeaponId, THREE.Group>> = {};

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    const steel = detail(new THREE.MeshStandardMaterial({ map: steelTex(), roughness: 0.3, metalness: 0.85 }), { kind: 'paint', scale: 8, amount: 0.6 });
    const grip = new THREE.MeshStandardMaterial({ map: gripTex(), roughness: 0.6 });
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
  update(w: WeaponId | null, x: number, y: number, z: number, yaw: number, aiming: boolean, pitch: number, s = 1, hidden = false) {
    for (const [k, m] of Object.entries(this.models)) m!.visible = !hidden && k === w;
    if (!w || hidden || !this.models[w]) return;
    const m = this.models[w]!;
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
}
