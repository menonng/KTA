// Small boats on the Han and their landings, built in code the first time the river is up.
//
// What is seen on the river in Seoul (photos of 여의도·망원·뚝섬 한강공원 and the 한강버스
// landings, looked at for the form only): flat grey steel pontoons moored at the foot of the bank
// with railings and mooring cleats; small white fibreglass outboard runabouts (rental and
// rescue boats) with a low windscreen and a console; and the pedal "duck boats" (오리배) of the
// parks' boat hire, a white tub with a yellow duck's head and neck at the bow and a canopy.
//
//   runabout  5.4 m: a V hull lofted from sections (keel, chine, gunwale), a white gelcoat
//             texture with a coloured sheer stripe, a dark boot-top and antifouling below it and
//             the boat's name and number (fictional hire company, docs/brand-bible.md); a deck,
//             seats, a console with a windscreen and an outboard motor.
//   duck      2.8 m: a rounded tub, a duck's neck and head with eyes and beak painted on, a
//             canopy on four posts, two seats.
//   pontoon   14 x 4.4 m steel float: chequer-plate deck, edge rails, cleats, fenders.
//
// Every part has its own canvas texture (no plain colours).
import * as THREE from 'three';
import { DOCK_TOP, Y_WATER, type Dock } from './hanriver';

export type BoatKind = 'runabout' | 'duck';

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Speckle and streaks over what is drawn (gelcoat, plastic, steel): a little wear. */
function grime(g: CanvasRenderingContext2D, w: number, h: number, n: number, rgba: string, seed = 1) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = rgba;
  for (let i = 0; i < n; i++) g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 6);
}

/** The runabout's hull: u along the length (bow at 1), v from the keel (0) to the gunwale (1). */
function hullTexture(name: string, no: string, stripe: string) {
  // (canvas rows top to bottom = v 1 at the gunwale down to v 0 at the keel)
  const [c, g] = canvas(1024, 256);
  // rub rail, sheer stripe and a thin pin line, white gelcoat, a dark boot-top, antifouling
  g.fillStyle = '#f2f2ee';
  g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#3a3d3f';
  g.fillRect(0, 0, 1024, 12);
  g.fillStyle = stripe;
  g.fillRect(0, 24, 1024, 18);
  g.fillRect(0, 49, 1024, 3);
  const grd = g.createLinearGradient(0, 52, 0, 172);
  grd.addColorStop(0, '#f5f5f1');
  grd.addColorStop(1, '#e6e8e5');
  g.fillStyle = grd;
  g.fillRect(0, 52, 1024, 120);
  g.fillStyle = '#26292b';
  g.fillRect(0, 172, 1024, 14);
  g.fillStyle = '#7b3a2c';
  g.fillRect(0, 186, 1024, 70);
  // name and number (u runs stern to bow on both sides: the far side reads mirrored, as painted
  // boats often do not; the name is written once near the bow)
  g.font = 'bold 34px sans-serif';
  g.fillStyle = '#2b3236';
  g.textBaseline = 'middle';
  g.fillText(name, 560, 96);
  g.font = 'bold 30px sans-serif';
  g.fillText(no, 820, 96);
  grime(g, 1024, 256, 900, 'rgba(90,80,60,0.07)', 7);
  grime(g, 1024, 70, 0, 'rgba(0,0,0,0)', 1);
  g.save();
  g.translate(0, 186);
  grime(g, 1024, 70, 500, 'rgba(40,60,40,0.18)', 3);
  g.restore();
  return tex(c);
}

function deckTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#d9d8d0';
  g.fillRect(0, 0, 256, 256);
  // moulded non-skid: a fine diamond pattern
  g.strokeStyle = 'rgba(120,118,108,0.35)';
  g.lineWidth = 1;
  for (let i = -256; i < 512; i += 8) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 256, 256);
    g.moveTo(i, 256);
    g.lineTo(i + 256, 0);
    g.stroke();
  }
  grime(g, 256, 256, 400, 'rgba(70,60,40,0.12)', 11);
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function vinylTexture(col: string) {
  const [c, g] = canvas(128, 128);
  g.fillStyle = col;
  g.fillRect(0, 0, 128, 128);
  // pleats and piping
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 3);
  g.fillStyle = 'rgba(255,255,255,0.12)';
  for (let y = 4; y < 128; y += 32) g.fillRect(0, y, 128, 2);
  grime(g, 128, 128, 150, 'rgba(0,0,0,0.08)', 5);
  return tex(c);
}

function motorTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#2d3033';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#4a4f53';
  g.fillRect(0, 0, 256, 90);
  // cowling badge (a fictional maker) and a vent grille
  g.fillStyle = '#c9cdd0';
  g.font = 'bold 30px sans-serif';
  g.fillText('MULSAL 60', 40, 60);
  g.fillStyle = '#1b1d1f';
  for (let x = 30; x < 230; x += 14) g.fillRect(x, 120, 7, 40);
  grime(g, 256, 256, 300, 'rgba(255,255,255,0.05)', 9);
  return tex(c);
}

function glassTexture() {
  const [c, g] = canvas(64, 64);
  const grd = g.createLinearGradient(0, 0, 0, 64);
  grd.addColorStop(0, 'rgba(60,80,88,0.55)');
  grd.addColorStop(1, 'rgba(120,140,146,0.35)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(30,32,34,0.9)';
  g.fillRect(0, 0, 64, 4);
  return tex(c);
}

function duckTexture() {
  // the tub and the bird in one map: u 0..0.5 the tub (white, yellow band), 0.5..1 the head
  const [c, g] = canvas(512, 256);
  g.fillStyle = '#f2f0e8';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#e9b83a';
  g.fillRect(0, 150, 256, 40);
  g.fillStyle = '#c99a2a';
  g.fillRect(0, 186, 256, 4);
  g.fillStyle = '#3c6f8a';
  g.font = 'bold 26px sans-serif';
  g.fillText('꽥꽥나루', 70, 120);
  // head: yellow, an orange beak band low, a big eye with a highlight on both sides
  g.fillStyle = '#efc23d';
  g.fillRect(256, 0, 256, 256);
  g.fillStyle = '#e07a2a';
  g.fillRect(256, 196, 256, 60);
  for (const ex of [330, 438]) {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(ex, 120, 26, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1d1f22';
    g.beginPath();
    g.arc(ex + 4, 124, 14, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(ex + 8, 118, 4, 0, Math.PI * 2);
    g.fill();
  }
  grime(g, 512, 256, 700, 'rgba(80,70,40,0.07)', 13);
  return tex(c);
}

function canopyTexture() {
  const [c, g] = canvas(128, 128);
  for (let x = 0; x < 128; x += 32) {
    g.fillStyle = (x / 32) % 2 ? '#f3efe6' : '#2f7a8c';
    g.fillRect(x, 0, 32, 128);
  }
  grime(g, 128, 128, 200, 'rgba(0,0,0,0.06)', 17);
  return tex(c);
}

function pontoonTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#7d8286';
  g.fillRect(0, 0, 256, 256);
  // chequer plate: raised bars in alternating directions
  for (let y = 0; y < 256; y += 16)
    for (let x = 0; x < 256; x += 16) {
      g.save();
      g.translate(x + 8, y + 8);
      g.rotate(((x + y) / 16) % 2 ? Math.PI / 4 : -Math.PI / 4);
      g.fillStyle = 'rgba(190,196,200,0.35)';
      g.fillRect(-5, -1.5, 10, 3);
      g.restore();
    }
  grime(g, 256, 256, 900, 'rgba(60,50,35,0.14)', 19);
  // a yellow edge band
  g.fillStyle = '#d2a83c';
  g.fillRect(0, 0, 256, 10);
  g.fillRect(0, 246, 256, 10);
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function steelTexture() {
  const [c, g] = canvas(64, 64);
  g.fillStyle = '#9aa1a5';
  g.fillRect(0, 0, 64, 64);
  grime(g, 64, 64, 120, 'rgba(70,50,30,0.25)', 23);
  return tex(c);
}

function fenderTexture() {
  const [c, g] = canvas(64, 64);
  g.fillStyle = '#20262a';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#3a4248';
  for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 64, 2);
  return tex(c);
}

/** Lofted V hull: n sections along the length L, half-beam B, depth D. */
function hullGeometry(L: number, B: number, D: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const N = 16;
  // per section: keel (0), chine (1), gunwale (2) half-widths and heights
  const sec = (t: number) => {
    // t 0 stern .. 1 bow; the bow narrows to a point and its keel rises
    const bowK = t > 0.62 ? (t - 0.62) / 0.38 : 0;
    const w = B * Math.sqrt(Math.max(0, 1 - bowK * bowK)) * (t < 0.05 ? 0.96 : 1);
    const keel = -D * 0.35 + bowK * bowK * D * 0.55;
    return [
      [0, keel],
      [w * 0.86, -D * 0.12 + bowK * D * 0.2],
      [w, D * 0.65 + bowK * D * 0.12],
    ];
  };
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const z = -L / 2 + t * L;
    const s = sec(t);
    for (const side of [-1, 1])
      for (let k = 0; k < 3; k++) {
        pos.push(side * s[k][0], s[k][1], z);
        uv.push(t, k === 0 ? 0 : k === 1 ? 0.3 : 1);
      }
  }
  const at = (i: number, side: number, k: number) => i * 6 + (side < 0 ? 0 : 3) + k;
  for (let i = 0; i < N; i++)
    for (const side of [-1, 1])
      for (let k = 0; k < 2; k++) {
        const a = at(i, side, k), b = at(i, side, k + 1), c = at(i + 1, side, k), d = at(i + 1, side, k + 1);
        if (side > 0) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
  // transom
  const base = pos.length / 3;
  const s0 = sec(0);
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) (pos.push(side * s0[k][0], s0[k][1], -L / 2), uv.push(0.02, k / 2));
  idx.push(base, base + 3, base + 1, base + 1, base + 3, base + 4, base + 1, base + 4, base + 2, base + 2, base + 4, base + 5);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return { geo, sec };
}

/** A deck plate following the gunwale at height y (for the runabout). */
function deckGeometry(L: number, sec: (t: number) => number[][], y: number) {
  const shape = new THREE.Shape();
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const w = sec(t)[2][0] * 0.97;
    const z = -L / 2 + t * L;
    if (i === 0) shape.moveTo(w, z);
    else shape.lineTo(w, z);
  }
  for (let i = N; i >= 0; i--) {
    const t = i / N;
    shape.lineTo(-sec(t)[2][0] * 0.97, -L / 2 + t * L);
  }
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, y, 0);
  // ShapeGeometry's uv are the shape coordinates: scale them to about 0.5 m a repeat
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * 0.6);
  return geo;
}

export class BoatMeshes {
  readonly group = new THREE.Group();
  private mats = new Map<string, THREE.Material>();

  constructor(scene: THREE.Scene) {
    this.group.name = 'boats';
    scene.add(this.group);
  }

  private mat(key: string, make: () => THREE.Material) {
    let m = this.mats.get(key);
    if (!m) this.mats.set(key, (m = make()));
    return m;
  }

  runabout(name: string, no: string, stripe: string): THREE.Group {
    const g = new THREE.Group();
    const L = 5.4, B = 1.0, D = 0.9;
    const { geo, sec } = hullGeometry(L, B, D);
    const hull = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: hullTexture(name, no, stripe), roughness: 0.35, side: THREE.DoubleSide }));
    g.add(hull);
    const deckM = this.mat('deck', () => new THREE.MeshStandardMaterial({ map: deckTexture(), roughness: 0.8 }));
    g.add(new THREE.Mesh(deckGeometry(L, sec, 0.22), deckM));
    // gunwale cap: a thin box frame is enough at this size; the cockpit sole is the deck
    const vinyl = this.mat('vinyl', () => new THREE.MeshStandardMaterial({ map: vinylTexture('#d8d2c2'), roughness: 0.6 }));
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 0.6), vinyl);
    seat.position.set(0, 0.4, -1.6);
    g.add(seat);
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.5), vinyl);
    helm.position.set(-0.35, 0.4, -0.1);
    g.add(helm);
    // console with the windscreen
    const consoleM = this.mat('console', () => new THREE.MeshStandardMaterial({ map: deckTexture(), color: 0xc9c7bf, roughness: 0.5 }));
    const con = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.55), consoleM);
    con.position.set(-0.35, 0.58, 0.55);
    g.add(con);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), this.mat('glass', () => new THREE.MeshStandardMaterial({ map: glassTexture(), transparent: true, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false })));
    screen.position.set(0, 1.1, 0.95);
    screen.rotation.x = -0.45;
    g.add(screen);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 16), this.mat('motor', () => new THREE.MeshStandardMaterial({ map: motorTexture(), roughness: 0.45, metalness: 0.3 })));
    wheel.position.set(-0.35, 1.0, 0.32);
    wheel.rotation.x = -0.9;
    g.add(wheel);
    // outboard on the transom
    const motorM = this.mat('motor', () => new THREE.MeshStandardMaterial({ map: motorTexture(), roughness: 0.45, metalness: 0.3 }));
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.6), motorM);
    cowl.position.set(0, 0.75, -L / 2 - 0.25);
    g.add(cowl);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.25), motorM);
    leg.position.set(0, 0.05, -L / 2 - 0.3);
    g.add(leg);
    g.userData = { kind: 'runabout', len: L, beam: B * 2, seat: [-0.35, 0.58, -0.1], deck: 0.22 };
    this.group.add(g);
    return g;
  }

  duck(no: string): THREE.Group {
    const g = new THREE.Group();
    const m = this.mat('duck', () => new THREE.MeshStandardMaterial({ map: duckTexture(), roughness: 0.5 }));
    // the tub: a squashed sphere cut flat on top
    const tub = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65);
    tub.scale(0.95, 0.6, 1.45);
    const uv = tub.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i));
    const body = new THREE.Mesh(tub, m);
    body.position.y = 0.35;
    g.add(body);
    // neck and head at the bow, the head's map from the right half
    const neck = new THREE.CylinderGeometry(0.2, 0.28, 1.0, 12);
    const nuv = neck.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < nuv.count; i++) nuv.setXY(i, 0.5 + nuv.getX(i) * 0.5, 0.84 + nuv.getY(i) * 0.14);
    const nk = new THREE.Mesh(neck, m);
    nk.position.set(0, 0.95, 1.15);
    nk.rotation.x = 0.25;
    g.add(nk);
    const head = new THREE.SphereGeometry(0.36, 16, 10);
    const huv = head.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < huv.count; i++) huv.setXY(i, 0.5 + huv.getX(i) * 0.5, huv.getY(i));
    const hd = new THREE.Mesh(head, m);
    hd.position.set(0, 1.55, 1.3);
    hd.rotation.y = -Math.PI / 2;
    g.add(hd);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 10), m);
    beak.geometry.attributes.uv.array.fill(0.97);
    beak.position.set(0, 1.5, 1.68);
    beak.rotation.x = Math.PI / 2;
    g.add(beak);
    // two seats and the canopy on four posts
    const vinyl = this.mat('vinylDuck', () => new THREE.MeshStandardMaterial({ map: vinylTexture('#3b6f86'), roughness: 0.6 }));
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.5), vinyl);
    seat.position.set(0, 0.55, -0.35);
    g.add(seat);
    const post = this.mat('steel', () => new THREE.MeshStandardMaterial({ map: steelTexture(), roughness: 0.4, metalness: 0.6 }));
    for (const [x, z] of [[-0.65, -0.95], [0.65, -0.95], [-0.65, 0.4], [0.65, 0.4]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 6), post);
      p.position.set(x, 1.15, z);
      g.add(p);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 1.55), this.mat('canopy', () => new THREE.MeshStandardMaterial({ map: canopyTexture(), roughness: 0.8 })));
    roof.position.set(0, 1.74, -0.28);
    g.add(roof);
    g.userData = { kind: 'duck', len: 2.9, beam: 1.9, seat: [-0.3, 0.68, -0.35], deck: 0.4, no };
    this.group.add(g);
    return g;
  }

  /** The landing's pontoon: deck, rails on the river side, cleats and fenders. */
  pontoon(d: Dock) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(d.hl * 2, 0.8, d.hw * 2), this.mat('pontoon', () => new THREE.MeshStandardMaterial({ map: pontoonTexture(), roughness: 0.75, metalness: 0.2 })));
    (deck.geometry.attributes.uv as THREE.BufferAttribute).array.forEach((_, i, a) => ((a as Float32Array)[i] *= i % 2 ? 1 : 3));
    deck.position.y = DOCK_TOP - 0.4;
    g.add(deck);
    const steel = this.mat('steel', () => new THREE.MeshStandardMaterial({ map: steelTexture(), roughness: 0.4, metalness: 0.6 }));
    // a rail along the two short ends; the long river side is left open for boarding
    for (const sx of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, d.hw * 2), steel);
      r.position.set(sx * (d.hl - 0.1), DOCK_TOP + 1.0, 0);
      g.add(r);
      for (const z of [-d.hw + 0.1, 0, d.hw - 0.1]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), steel);
        p.position.set(sx * (d.hl - 0.1), DOCK_TOP + 0.5, z);
        g.add(p);
      }
    }
    for (let k = -2; k <= 2; k++) {
      const cl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.1), steel);
      cl.position.set(k * 2.8, DOCK_TOP + 0.06, -(d.hw - 0.25));
      g.add(cl);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 10), this.mat('fender', () => new THREE.MeshStandardMaterial({ map: fenderTexture(), roughness: 0.9 })));
      f.position.set(k * 2.8 + 1.4, DOCK_TOP - 0.25, -(d.hw + 0.12));
      g.add(f);
    }
    g.position.set(d.x, 0, d.z);
    // local x along the bank, local -z into the river
    g.rotation.y = Math.atan2(-d.tz, d.tx);
    this.group.add(g);
    return g;
  }
}

export { Y_WATER };
