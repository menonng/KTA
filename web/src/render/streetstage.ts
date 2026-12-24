// The things of a street performance and of a food cart (sim/gather.ts says where and when):
// two battery amplifiers, a tablet on a stand, an open guitar case with some notes in it; a steel
// cart with a griddle, a striped awning and a price board. One painted atlas for all, made when
// the first is needed; instanced like render/carried.ts, whose shader program they share.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import type { Gather, Stage } from '../sim/gather';

const A = 512;
const R = {
  grille: [0, 0, 128, 160],
  vinyl: [128, 0, 96, 96],
  panel: [224, 0, 128, 64],
  screen: [352, 0, 128, 96],
  metal: [128, 96, 96, 64],
  lining: [224, 96, 128, 64],
  notes: [352, 96, 128, 64],
  steel: [0, 160, 160, 128],
  griddle: [160, 160, 192, 96],
  awning: [0, 288, 256, 128],
  sign: [256, 288, 256, 64],
  prices: [256, 352, 128, 128],
  bulb: [384, 352, 32, 32],
} as const;
type Region = keyof typeof R;

function paint() {
  const make = () => {
    const c = document.createElement('canvas');
    c.width = c.height = A;
    return c;
  };
  const cv = make(), ev = make();
  const g = cv.getContext('2d')!, e = ev.getContext('2d')!;
  e.fillStyle = '#000';
  e.fillRect(0, 0, A, A);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const fill = (r: Region, c: string, grain = 0.2) => {
    const [x, y, w, h] = R[r];
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
    for (let k = 0; k < (w * h) / 5; k++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${grain * rnd()})`;
      g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 1.5, 1);
    }
  };
  // Amplifier front: a woven grille over the cone, a metal frame, corner screws, a badge without a name.
  {
    fill('grille', '#1b1c1e', 0.1);
    const [x, y, w, h] = R.grille;
    g.fillStyle = 'rgba(150,150,150,0.16)';
    for (let i = 0; i < w; i += 3) for (let j = (i / 3) % 2 ? 0 : 1.5; j < h; j += 3) g.fillRect(x + i, y + j, 1.2, 1.2);
    const c = g.createRadialGradient(x + w / 2, y + h * 0.56, 8, x + w / 2, y + h * 0.56, 52);
    c.addColorStop(0, 'rgba(90,90,90,0.4)');
    c.addColorStop(0.3, 'rgba(0,0,0,0.45)');
    c.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
    g.strokeStyle = '#3c3d40';
    g.lineWidth = 6;
    g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle = '#9a9b9d';
    for (const [i, j] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) {
      g.beginPath();
      g.arc(x + i, y + j, 2.4, 0, 7);
      g.fill();
    }
  }
  fill('vinyl', '#202124', 0.28);
  // Its control panel: knobs, sockets, a power lamp.
  {
    fill('panel', '#2a2b2e', 0.08);
    const [x, y, w, h] = R.panel;
    for (let k = 0; k < 7; k++) {
      g.fillStyle = '#0d0d0e';
      g.beginPath();
      g.arc(x + 14 + k * 15, y + 22, 5, 0, 7);
      g.fill();
      g.fillStyle = '#d8d8d4';
      g.fillRect(x + 13 + k * 15, y + 17, 2, 5);
    }
    for (const c of [g, e]) {
      c.fillStyle = '#58c878';
      c.fillRect(x + w - 12, y + h - 16, 4, 4);
    }
    g.fillStyle = '#08080a';
    for (let k = 0; k < 4; k++) g.fillRect(x + 12 + k * 22, y + 42, 10, 10);
  }
  // Tablet: chord lines, lit.
  {
    const [x, y, w, h] = R.screen;
    for (const c of [g, e]) {
      c.fillStyle = c === g ? '#eef0ec' : '#8f928c';
      c.fillRect(x, y, w, h);
      c.fillStyle = '#2b2c30';
      for (let k = 0; k < 9; k++) c.fillRect(x + 8, y + 8 + k * 9, 30 + ((k * 37) % 70), k % 2 ? 3 : 2);
    }
    g.strokeStyle = '#101114';
    g.lineWidth = 6;
    g.strokeRect(x, y, w, h);
  }
  fill('metal', '#77797c', 0.25);
  fill('lining', '#5b2a30', 0.35);
  // The case's lining with notes and coins thrown in.
  {
    fill('notes', '#582a2f', 0.35);
    const [x, y, w, h] = R.notes;
    for (let k = 0; k < 9; k++) {
      g.save();
      g.translate(x + 14 + rnd() * (w - 28), y + 10 + rnd() * (h - 20));
      g.rotate(rnd() * 6);
      g.fillStyle = ['#7f9a77', '#7790a8', '#b8946a'][k % 3];
      g.fillRect(-9, -4, 18, 8);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(-7, -2.5, 5, 5);
      g.restore();
    }
    g.fillStyle = '#c3c1b6';
    for (let k = 0; k < 14; k++) g.fillRect(x + rnd() * w, y + rnd() * h, 2, 2);
  }
  // Cart sides: brushed steel sheets with rivets and grease streaks.
  {
    fill('steel', '#a9acae', 0.1);
    const [x, y, w, h] = R.steel;
    for (let k = 0; k < 130; k++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '60,60,60' : '255,255,255'},${0.1 * rnd()})`;
      g.fillRect(x, y + rnd() * h, w, 1);
    }
    for (let k = 0; k < 14; k++) {
      g.fillStyle = `rgba(90,62,34,${0.1 + 0.15 * rnd()})`;
      g.fillRect(x + rnd() * w, y, 2 + rnd() * 3, h * (0.2 + 0.5 * rnd()));
    }
    g.fillStyle = '#6e7173';
    g.fillRect(x + w / 2 - 1, y, 2, h);
    for (let k = 0; k < 8; k++) for (const j of [6, h - 8]) g.fillRect(x + 8 + k * 20, y + j, 3, 3);
  }
  // Griddle: black iron, rows of round pancakes, a tray of skewers.
  {
    fill('griddle', '#26221f', 0.25);
    const [x, y, w, h] = R.griddle;
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        const q = g.createRadialGradient(x + 18 + i * 21, y + 18 + j * 29, 1, x + 18 + i * 21, y + 18 + j * 29, 9.5);
        q.addColorStop(0, '#b87a37');
        q.addColorStop(0.75, '#cf9a55');
        q.addColorStop(1, '#8a5424');
        g.fillStyle = q;
        g.beginPath();
        g.arc(x + 18 + i * 21, y + 18 + j * 29, 9.5, 0, 7);
        g.fill();
      }
    g.fillStyle = '#c8bda0';
    g.fillRect(x + 140, y + 6, 46, h - 12);
    for (let k = 0; k < 8; k++) {
      g.fillStyle = '#d9c391';
      g.fillRect(x + 143 + k * 5.3, y + 14, 4, h - 34);
      g.fillStyle = '#9c7a48';
      g.fillRect(x + 144.5 + k * 5.3, y + h - 22, 1, 14);
    }
  }
  // Awning: broad stripes, sun-bleached, a scalloped hem.
  {
    const [x, y, w, h] = R.awning;
    for (let k = 0; k < 10; k++) {
      g.fillStyle = k % 2 ? '#e8ddc6' : '#a8462f';
      g.fillRect(x + (k * w) / 10, y, w / 10 + 1, h);
      e.fillStyle = k % 2 ? '#4a3f2c' : '#2c0f08';
      e.fillRect(x + (k * w) / 10, y, w / 10 + 1, h);
    }
    for (let k = 0; k < 2600; k++) {
      g.fillStyle = `rgba(${rnd() < 0.6 ? '60,40,30' : '255,250,235'},${0.14 * rnd()})`;
      g.fillRect(x + rnd() * w, y + rnd() * h, 2 + rnd() * 3, 1);
    }
  }
  {
    const [x, y, w, h] = R.sign;
    for (const c of [g, e]) {
      c.fillStyle = c === g ? '#f0e2b6' : '#8c7c50';
      c.fillRect(x, y, w, h);
      c.fillStyle = c === g ? '#6d2417' : '#1a0805';
      c.font = 'bold 40px "Noto Sans KR", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('호떡 · 어묵', x + w / 2, y + h / 2 + 2);
    }
  }
  {
    const [x, y, w] = R.prices;
    fill('prices', '#f3efe2', 0.06);
    g.fillStyle = '#33291f';
    g.font = 'bold 15.5px "Noto Sans KR", sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    ['씨앗호떡 2,500', '꿀호떡 2,000', '어묵 1,500', '계좌이체 됩니다'].forEach((s, k) => g.fillText(s, x + 8, y + 28 + k * 28, w - 14));
  }
  for (const c of [g, e]) {
    const [x, y, w, h] = R.bulb;
    c.fillStyle = '#ffe2ae';
    c.fillRect(x, y, w, h);
  }
  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { map: tex(cv), glow: tex(ev) };
}

type Part = [THREE.BufferGeometry, Region];

function merged(parts: Part[]) {
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [];
  for (const [q, r] of parts) {
    const g = q.index ? q.toNonIndexed() : q;
    const [x, y, w, h] = R[r];
    const u = g.getAttribute('uv');
    pos.push(...(g.getAttribute('position').array as Float32Array));
    nrm.push(...(g.getAttribute('normal').array as Float32Array));
    for (let i = 0; i < u.count; i++) uv.push((x + 1 + u.getX(i) * (w - 2)) / A, 1 - (y + 1 + (1 - u.getY(i)) * (h - 2)) / A);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z);
const rod = (r: number, a: [number, number, number], b: [number, number, number]) => {
  const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length();
  return new THREE.CylinderGeometry(r, r, l, 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(p.x + (d.x * l) / 2, p.y + (d.y * l) / 2, p.z + (d.z * l) / 2);
};

/** One amplifier: a vinyl box leaning back a little, its grille to +z, knobs on top, a handle. */
function amp(x: number, z: number, ry: number, k = 1): Part[] {
  const at = (g: THREE.BufferGeometry) => g.rotateX(-0.1).scale(k, k, k).rotateY(ry).translate(x, 0.02, z);
  return [
    [at(box(0.44, 0.46, 0.29, 0, 0.25, 0)), 'vinyl'],
    [at(new THREE.PlaneGeometry(0.41, 0.42).translate(0, 0.25, 0.147)), 'grille'],
    [at(new THREE.PlaneGeometry(0.4, 0.12).rotateX(-Math.PI / 2).translate(0, 0.482, -0.03)), 'panel'],
    [at(new THREE.TorusGeometry(0.07, 0.011, 5, 10, Math.PI).translate(0, 0.475, 0.07)), 'metal'],
  ];
}

/** Round the singer at 0, who faces +z. */
function buskGear(): Part[] {
  const p: Part[] = [...amp(-1.05, -0.35, 0.22), ...amp(1.0, -0.45, -0.3, 0.86)];
  // Tablet on a tripod at the singer's left.
  const X = 0.48, Z = 0.42;
  p.push([rod(0.012, [X, 0.32, Z], [X, 1.02, Z]), 'metal']);
  for (let k = 0; k < 3; k++) p.push([rod(0.009, [X, 0.42, Z], [X + Math.sin(k * 2.1) * 0.27, 0.01, Z + Math.cos(k * 2.1) * 0.27]), 'metal']);
  const face = (g: THREE.BufferGeometry) => g.rotateX(-0.45).rotateY(Math.PI + 0.75).translate(X, 1.08, Z);
  p.push([face(box(0.27, 0.2, 0.014, 0, 0, 0)), 'vinyl'], [face(new THREE.PlaneGeometry(0.255, 0.185).translate(0, 0, 0.0085)), 'screen']);
  // The open case before them: a tray, its lid up on the singer's side, waist and headstock narrower.
  const c = (g: THREE.BufferGeometry) => g.rotateY(1.35 - Math.PI).translate(-0.25, 0, 1.25);
  for (const [w, l, z] of [[0.42, 0.46, -0.32], [0.32, 0.34, 0.06], [0.17, 0.42, 0.42]]) {
    p.push([c(box(w, 0.1, l, 0, 0.05, z)), 'vinyl'], [c(new THREE.PlaneGeometry(w - 0.04, l - 0.03).rotateX(-Math.PI / 2).translate(0, 0.102, z)), 'notes']);
    p.push([c(box(w, 0.05, l, 0, 0, 0).rotateZ(1.95).translate(-0.29 - w * 0.13, 0.06 + w * 0.46, z)), 'vinyl']);
  }
  // Leads from the amplifiers.
  p.push([rod(0.006, [-0.95, 0.008, -0.1], [-0.2, 0.008, 0.05]), 'vinyl'], [rod(0.006, [0.92, 0.008, -0.25], [0.1, 0.008, 0.02]), 'vinyl']);
  return p;
}

/** The cart: the vendor at 0 behind it, customers at +z. */
function cartGear(): Part[] {
  const p: Part[] = [
    [box(1.7, 0.62, 0.72, 0, 0.58, 0.42 + 0.02), 'steel'],
    [box(1.78, 0.04, 0.8, 0, 0.91, 0.44), 'metal'],
    [box(1.5, 0.05, 0.6, 0, 0.945, 0.44), 'griddle'],
    [new THREE.PlaneGeometry(1.5, 0.6).rotateX(-Math.PI / 2).translate(0, 0.972, 0.44), 'griddle'],
    [box(1.5, 0.3, 0.02, 0, 0.62, 0.815), 'sign'],
    [box(0.42, 0.42, 0.015, 0.62, 1.22, 0.8, 0, -0.12), 'prices'],
  ];
  for (const x of [-0.82, 0.82]) for (const z of [0.1, 0.78]) p.push([rod(0.017, [x, 0.03, z], [x, z < 0.5 ? 2.24 : 2.06, z]), 'metal']);
  // Awning: two slopes, open below, a hem all round.
  const slope = (d: number, rx: number, y: number, z: number): Part => [new THREE.BoxGeometry(2.1, 0.012, d).rotateX(rx).translate(0, y, z), 'awning'];
  p.push(slope(1.12, 0.26, 2.14, 0.62), slope(0.5, -0.4, 2.2, -0.13));
  p.push([box(2.1, 0.15, 0.012, 0, 1.92, 1.16), 'awning'], [box(2.1, 0.13, 0.012, 0, 2.05, -0.36), 'awning']);
  // Two work lamps under it.
  for (const x of [-0.45, 0.45]) p.push([new THREE.SphereGeometry(0.045, 8, 6).translate(x, 1.92, 0.5), 'bulb'], [rod(0.004, [x, 1.95, 0.5], [x, 2.16, 0.5]), 'vinyl']);
  // Wheels, a gas bottle behind.
  for (const x of [-0.7, 0.7]) p.push([new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14).rotateZ(Math.PI / 2).translate(x, 0.17, 0.44), 'vinyl']);
  p.push([box(1.5, 0.05, 0.5, 0, 0.27, 0.44), 'metal'], [new THREE.CylinderGeometry(0.15, 0.15, 0.5, 12).translate(-1.02, 0.25, 0.2), 'steel']);
  return p;
}

export class StreetStages {
  readonly group = new THREE.Group();
  private meshes = new Map<Stage, THREE.InstancedMesh>();
  private mat: THREE.MeshStandardMaterial | null = null;

  constructor(private game: Game, private gather: Gather) {
    this.group.name = 'surface:stages';
  }

  /** Shows what is on; builds it when first near. */
  update(x: number, z: number) {
    for (const s of this.gather.stages) {
      const near = s.on && Math.hypot(s.x - x, s.z - z) < 150;
      let m = this.meshes.get(s);
      if (near && !m) {
        if (!this.mat) {
          const { map, glow } = paint();
          this.mat = new THREE.MeshStandardMaterial({ map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.6, metalness: 0.05 });
        }
        m = new THREE.InstancedMesh(merged(s.kind === 'busk' ? buskGear() : cartGear()), this.mat, 1);
        m.setMatrixAt(0, new THREE.Matrix4().makeRotationY(s.yaw).setPosition(s.x, s.y, s.z));
        m.frustumCulled = false;
        m.castShadow = true;
        this.meshes.set(s, m);
        this.group.add(m);
        // The cart stays where it is by day and night; the singer's things are packed away.
        if (s.kind === 'queue') {
          const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
          this.game.add_obstacles(new Float32Array([s.x + n * 0.44, s.z + c * 0.44, s.yaw, 0.88, 0.4, 2]));
        }
      }
      if (m) m.visible = Math.hypot(s.x - x, s.z - z) < 170 && (s.on || s.kind === 'queue');
    }
  }
}
