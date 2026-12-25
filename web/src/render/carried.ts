// Things people carry, placed in their hands as their pose has them (render/humans.ts `holds`):
// phones (read in one or two hands, at the ear, held up for a photo), takeaway coffee, umbrellas,
// books, cigarettes, parcels, shopping bags, earphones and backpacks.
//
// One material and one texture atlas for all of them (a single shader program, drawn only once
// someone close holds something), made on a canvas at first use: nothing is downloaded. Every
// object has its own painted region (glass and bezel, a lit chat screen, a paper cup with a sleeve,
// umbrella panels in three colours, a book cover with page edges, cigarette paper and filter,
// cardboard with tape, kraft paper, white plastic, backpack fabric).
import * as THREE from 'three';
import type { Hold, People } from './humans';

const A = 512;
/** Atlas regions (pixels): x, y, w, h. */
const R = {
  phone: [0, 0, 64, 128],
  screen: [64, 0, 64, 128],
  cup: [128, 0, 128, 128],
  umb0: [256, 0, 128, 64],
  umb1: [256, 64, 128, 64],
  umb2: [384, 0, 128, 64],
  shaft: [384, 64, 32, 64],
  book: [0, 128, 128, 128],
  cig: [128, 128, 64, 32],
  box: [256, 128, 128, 128],
  bag: [384, 128, 128, 128],
  white: [192, 128, 32, 32],
  pack: [0, 256, 128, 128],
  mic: [128, 256, 64, 64],
  mesh: [192, 256, 64, 64],
} as const;
type Region = keyof typeof R;

function paint(): { map: THREE.CanvasTexture; glow: THREE.CanvasTexture } {
  const cv = document.createElement('canvas');
  cv.width = cv.height = A;
  const g = cv.getContext('2d')!;
  const ev = document.createElement('canvas');
  ev.width = ev.height = A;
  const e = ev.getContext('2d')!;
  e.fillStyle = '#000';
  e.fillRect(0, 0, A, A);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const noise = (x: number, y: number, w: number, h: number, a: number) => {
    for (let k = 0; k < (w * h) / 6; k++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${a * rnd()})`;
      g.fillRect(x + rnd() * w, y + rnd() * h, 1, 1);
    }
  };
  // Phone: dark glass with a bezel and a camera dot.
  {
    const [x, y, w, h] = R.phone;
    g.fillStyle = '#16181c';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#2b2f36';
    g.fillRect(x + 2, y + 2, w - 4, h - 4);
    g.fillStyle = '#0c0d10';
    g.fillRect(x + 5, y + 6, w - 10, h - 12);
    g.fillStyle = '#41464f';
    g.beginPath();
    g.arc(x + w / 2, y + 4, 1.5, 0, 7);
    g.fill();
  }
  // Screen: a messenger chat (bubbles left and right), lit.
  {
    const [x, y, w, h] = R.screen;
    for (const c of [g, e]) {
      c.fillStyle = '#e9eef4';
      c.fillRect(x, y, w, h);
      c.fillStyle = '#c9d3df';
      c.fillRect(x, y, w, 12);
      for (let k = 0; k < 7; k++) {
        const right = k % 3 === 1;
        c.fillStyle = right ? '#f2d64b' : '#ffffff';
        const bw = 18 + ((k * 13) % 22);
        c.fillRect(right ? x + w - bw - 4 : x + 4, y + 16 + k * 15, bw, 10);
      }
      c.fillStyle = '#d6dbe2';
      c.fillRect(x, y + h - 12, w, 12);
    }
  }
  // Paper cup: white, a brown sleeve band, a plain lid edge.
  {
    const [x, y, w, h] = R.cup;
    g.fillStyle = '#f3f1ec';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#8a5a36';
    g.fillRect(x, y + h * 0.38, w, h * 0.34);
    noise(x, y + h * 0.38, w, h * 0.34, 0.25);
    g.fillStyle = '#d9d4cb';
    g.fillRect(x, y, w, 8);
    g.fillStyle = '#3d2a1d';
    g.fillRect(x, y + h - 6, w, 6);
  }
  // Umbrella canopies: eight panels with seams, three colours.
  ([['umb0', '#1f2a44', '#283656'], ['umb1', '#5e1f24', '#73292f'], ['umb2', '#2e3a33', '#3a4a40']] as const).forEach(([k, a, b]) => {
    const [x, y, w, h] = R[k];
    for (let p = 0; p < 8; p++) {
      g.fillStyle = p % 2 ? a : b;
      g.fillRect(x + (p * w) / 8, y, w / 8, h);
    }
    g.fillStyle = 'rgba(0,0,0,0.35)';
    for (let p = 0; p <= 8; p++) g.fillRect(x + (p * w) / 8 - 0.5, y, 1, h);
    noise(x, y, w, h, 0.12);
  });
  {
    const [x, y, w, h] = R.shaft;
    g.fillStyle = '#2a2b2e';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#5a3b26';
    g.fillRect(x, y + h - 14, w, 14);
  }
  // Book: a cloth cover with a title block, cream page edges.
  {
    const [x, y, w, h] = R.book;
    g.fillStyle = '#2f4a5c';
    g.fillRect(x, y, w, h / 2);
    g.fillStyle = '#e4dcc2';
    g.fillRect(x + 20, y + 14, w - 40, 18);
    g.fillStyle = '#6b7f8c';
    g.fillRect(x + 30, y + 40, w - 60, 4);
    noise(x, y, w, h / 2, 0.2);
    g.fillStyle = '#f2ead6';
    g.fillRect(x, y + h / 2, w, h / 2);
    g.fillStyle = 'rgba(80,70,50,0.35)';
    for (let k = 0; k < 20; k++) g.fillRect(x + 8, y + h / 2 + 6 + k * 3, w - 16, 1);
  }
  // Cigarette: white paper, a tan filter, the lit end.
  {
    const [x, y, w, h] = R.cig;
    g.fillStyle = '#f4f2ee';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#c99a5b';
    g.fillRect(x, y, w * 0.3, h);
    g.fillStyle = '#5a5551';
    g.fillRect(x + w - 6, y, 6, h);
    e.fillStyle = '#ff6a1a';
    e.fillRect(x + w - 4, y, 4, h);
  }
  // Cardboard box with packing tape and a label.
  {
    const [x, y, w, h] = R.box;
    g.fillStyle = '#b08a5a';
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 0.3);
    g.fillStyle = 'rgba(210,200,170,0.75)';
    g.fillRect(x + w / 2 - 9, y, 18, h);
    g.fillStyle = '#f4f4f0';
    g.fillRect(x + 12, y + 70, 40, 28);
    g.fillStyle = '#333';
    for (let k = 0; k < 4; k++) g.fillRect(x + 16, y + 75 + k * 6, 30 - k * 4, 2);
  }
  // Kraft paper shopping bag with a fold line.
  {
    const [x, y, w, h] = R.bag;
    g.fillStyle = '#a5794e';
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 0.22);
    g.fillStyle = 'rgba(60,40,20,0.35)';
    g.fillRect(x, y + 16, w, 2);
    g.fillStyle = '#efe7da';
    g.fillRect(x + 34, y + 50, 60, 26);
  }
  {
    const [x, y, w, h] = R.white;
    g.fillStyle = '#f2f2f0';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#d0d0cc';
    g.fillRect(x, y + h - 6, w, 6);
  }
  // Backpack: dark nylon weave, a zip line and a front pocket.
  {
    const [x, y, w, h] = R.pack;
    g.fillStyle = '#262a31';
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let k = 0; k < h; k += 2) g.fillRect(x, y + k, w, 1);
    g.fillStyle = '#14161a';
    g.fillRect(x + 10, y + 20, w - 20, 3);
    g.fillStyle = '#30353e';
    g.fillRect(x + 22, y + 60, w - 44, 46);
    g.fillStyle = '#14161a';
    g.fillRect(x + 22, y + 60, w - 44, 2);
  }
  // Microphone: a dark lacquered grip with a switch and a ring, a steel mesh head.
  {
    const [x, y, w, h] = R.mic;
    g.fillStyle = '#1d1e21';
    g.fillRect(x, y, w, h);
    noise(x, y, w, h, 0.12);
    g.fillStyle = '#85878a';
    g.fillRect(x, y, w, 5);
    g.fillRect(x + 28, y + 18, 8, 12);
    const [a, b, c, d] = R.mesh;
    g.fillStyle = '#6d6f72';
    g.fillRect(a, b, c, d);
    g.fillStyle = '#2c2d30';
    for (let i = 0; i < c; i += 3) for (let j = (i / 3) % 2 ? 0 : 1.5; j < d; j += 3) g.fillRect(a + i, b + j, 1.6, 1.6);
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const glow = new THREE.CanvasTexture(ev);
  glow.colorSpace = THREE.SRGBColorSpace;
  return { map, glow };
}

/** A geometry's UVs squeezed into an atlas region. */
function inRegion(geo: THREE.BufferGeometry, r: Region) {
  const [x, y, w, h] = R[r];
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / A, 1 - (y + (1 - uv.getY(i)) * h) / A);
  return geo;
}

/** Several pieces (each in its own region) merged into one geometry. */
function merged(parts: [THREE.BufferGeometry, Region][]) {
  const geos = parts.map(([g, r]) => inRegion(g.index ? g.toNonIndexed() : g, r));
  const n = geos.reduce((s, g) => s + g.getAttribute('position').count, 0);
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of geos) {
    const c = g.getAttribute('position').count;
    pos.set(g.getAttribute('position').array as Float32Array, o * 3);
    nrm.set(g.getAttribute('normal').array as Float32Array, o * 3);
    uv.set(g.getAttribute('uv').array as Float32Array, o * 2);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

type Kind = 'phone' | 'cup' | 'umb0' | 'umb1' | 'umb2' | 'book' | 'cig' | 'box' | 'bag' | 'bud' | 'pack' | 'mic';

export class Carried {
  readonly group = new THREE.Group();
  private meshes = new Map<Kind, THREE.InstancedMesh>();
  private n = new Map<Kind, number>();
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3(1, 1, 1);
  private v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  private b = new THREE.Matrix4();
  private bone = new THREE.Matrix4();
  private cap = 24;

  constructor(private people: People) {
    const { map, glow } = paint();
    const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.6, metalness: 0.05 });
    const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
    const geos: Record<Kind, THREE.BufferGeometry> = {
      // Phone: a slab, its screen just proud of the front (+z).
      phone: merged([[box(0.072, 0.15, 0.009), 'phone'], [new THREE.PlaneGeometry(0.064, 0.135).translate(0, 0, 0.0051), 'screen']]),
      // Cup: axis +y, base at 0.
      cup: merged([[new THREE.CylinderGeometry(0.043, 0.032, 0.12, 12, 1, false).translate(0, 0.06, 0), 'cup'], [new THREE.CylinderGeometry(0.045, 0.045, 0.012, 12).translate(0, 0.125, 0), 'white']]),
      // Umbrella: shaft from the hand (0) down 0.12 and up to a canopy 0.72 above.
      umb0: this.umb('umb0'),
      umb1: this.umb('umb1'),
      umb2: this.umb('umb2'),
      // Book: open, the pages facing +z.
      book: merged([[box(0.29, 0.21, 0.025), 'book']]),
      // Cigarette: along +x from the fingers, lit end at +x.
      cig: merged([[new THREE.CylinderGeometry(0.0045, 0.0045, 0.085, 6).rotateZ(-Math.PI / 2).translate(0.035, 0, 0), 'cig']]),
      box: merged([[box(0.34, 0.24, 0.3), 'box']]),
      // Bag: hanging from its handles at 0, the bag below.
      bag: merged([[box(0.3, 0.34, 0.12).translate(0, -0.27, 0), 'bag'], [new THREE.TorusGeometry(0.06, 0.006, 4, 10, Math.PI).translate(0, -0.1, 0), 'bag']]),
      bud: merged([[new THREE.SphereGeometry(0.009, 6, 4), 'white']]),
      pack: merged([[box(0.3, 0.4, 0.14), 'pack']]),
      // Microphone: axis +y, the hand round its middle, the head at the top.
      mic: merged([[new THREE.CylinderGeometry(0.018, 0.012, 0.16, 10).translate(0, 0.01, 0), 'mic'], [new THREE.SphereGeometry(0.026, 10, 8).scale(1, 1.15, 1).translate(0, 0.112, 0), 'mesh']]),
    };
    for (const [k, g] of Object.entries(geos) as [Kind, THREE.BufferGeometry][]) {
      const im = new THREE.InstancedMesh(g, mat, k === 'bud' ? this.cap * 2 : this.cap);
      im.count = 0;
      im.frustumCulled = false;
      im.castShadow = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.meshes.set(k, im);
      this.group.add(im);
    }
  }

  private umb(r: Region) {
    const canopy = new THREE.ConeGeometry(0.52, 0.2, 8, 1, true).translate(0, 0.62, 0);
    return merged([[new THREE.CylinderGeometry(0.007, 0.007, 0.84, 5).translate(0, 0.3, 0), 'shaft'], [canopy, r]]);
  }

  private put(k: Kind, p: THREE.Vector3, q: THREE.Quaternion) {
    const n = this.n.get(k) ?? 0;
    const im = this.meshes.get(k)!;
    if (n >= im.instanceMatrix.count) return;
    this.m.compose(p, q, this.s);
    im.setMatrixAt(n, this.m);
    this.n.set(k, n + 1);
  }

  /** Orientation from a forward (+z) and an up (+y) direction. */
  private frame(fwd: THREE.Vector3, up: THREE.Vector3) {
    const [, , , x, y, z] = this.v;
    z.copy(fwd).normalize();
    y.copy(up).addScaledVector(z, -up.dot(z)).normalize();
    x.crossVectors(y, z);
    this.b.makeBasis(x, y, z);
    return this.q.setFromRotationMatrix(this.b);
  }

  private dp = new THREE.Vector3();
  private ds = new THREE.Vector3();
  /** The rotation of a (scaled) bone matrix. */
  private rot(M: THREE.Matrix4) {
    M.decompose(this.dp, this.q, this.ds);
    return this.q;
  }

  /** Per frame, after the people are drawn. */
  update() {
    this.n.clear();
    const P = this.people;
    const [g0, f0, p0, , , , g1, f1] = this.v;
    const eye = new THREE.Vector3(), t = new THREE.Vector3();
    for (const h of P.holds) {
      const k = h.kind;
      const eyeAt = () => eye.copy(k.eye.p).applyMatrix4(P.holdBone(h, k.eye.bone, this.bone));
      switch (h.prop) {
        case 'phone':
        case 'book': {
          // Both hands at its lower half; the face (screen, pages) to the eyes.
          P.holdHand(h, 0, g0, f0, p0);
          P.holdHand(h, 1, g1, f1, t);
          const c = g0.add(g1).multiplyScalar(0.5);
          const up = f0.add(f1).normalize();
          c.addScaledVector(up, h.prop === 'book' ? 0.06 : 0.03);
          const to = eyeAt().sub(c);
          this.put(h.prop, c, this.frame(to, up));
          break;
        }
        case 'phone1':
        case 'ear': {
          P.holdHand(h, 1, g0, f0, p0);
          if (h.prop === 'ear') {
            // Against the ear: the screen to the head (the palm's side), long side along the fingers.
            this.put('phone', g0.addScaledVector(p0, 0.012), this.frame(p0.clone().negate(), f0));
          } else {
            const to = eyeAt().sub(g0);
            this.put('phone', g0.addScaledVector(f0, 0.03), this.frame(to, f0));
          }
          break;
        }
        case 'cup':
        case 'mic':
        case 'umb': {
          // Upright in the right fist: the axis along the thumb, centre off the palm.
          P.holdHand(h, 1, g0, f0, p0);
          t.crossVectors(p0.clone().multiplyScalar(-1), f0).normalize();
          if (h.prop === 'mic') this.put('mic', g0.addScaledVector(p0, 0.02), this.frame(f0, t));
          else if (h.prop === 'cup') {
            const c = g0.addScaledVector(p0, 0.024).addScaledVector(t, -0.05);
            this.put('cup', c, this.frame(f0, t));
          } else {
            const kk = (['umb0', 'umb1', 'umb2'] as const)[Math.floor(h.seed * 3) % 3];
            this.put(kk, g0, this.frame(f0, t));
          }
          break;
        }
        case 'cig': {
          P.holdHand(h, 1, g0, f0, p0);
          this.put('cig', g0.addScaledVector(f0, 0.03), this.frame(p0, f0.clone().cross(p0)));
          break;
        }
        case 'box': {
          P.holdHand(h, 0, g0, f0, p0);
          P.holdHand(h, 1, g1, f1, t);
          const c = g0.add(g1).multiplyScalar(0.5);
          const fwd = new THREE.Vector3(0, 0, 1).transformDirection(h.m);
          this.put('box', c, this.frame(fwd, new THREE.Vector3(0, 1, 0)));
          break;
        }
        case 'bag': {
          // From the right hand's grip, hanging plumb.
          P.holdHand(h, 1, g0, f0, p0);
          const fwd = new THREE.Vector3(0, 0, 1).transformDirection(h.m);
          fwd.y = 0;
          this.put('bag', g0, this.frame(fwd.normalize(), new THREE.Vector3(0, 1, 0)));
          break;
        }
        case 'buds': {
          // In both ears.
          const H = P.holdBone(h, 5, this.bone);
          const hp = k.pivot(5);
          const q = this.rot(H);
          for (const sx of [1, -1]) this.put('bud', g0.set(hp.x + sx * 0.074, hp.y + 0.055, hp.z + 0.005).applyMatrix4(H), q);
          break;
        }
        case 'pack': {
          // On the back, hanging from the shoulders.
          const C = P.holdBone(h, 3, this.bone);
          const cp = k.pivot(3);
          const q = this.rot(C);
          this.put('pack', g0.set(cp.x, cp.y - 0.06, cp.z - 0.17).applyMatrix4(C), q);
          break;
        }
      }
    }
    for (const [k, im] of this.meshes) {
      im.count = this.n.get(k) ?? 0;
      im.visible = im.count > 0;
      if (im.count) im.instanceMatrix.needsUpdate = true;
    }
  }
}
