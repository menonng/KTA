// Things in the protagonist's hands (play/use.ts): the bun, the paper cup, the can, the cone and
// what is left of them, each a small model of its own with its own canvas-drawn texture (wrapper
// print, foil, cup sleeve, label), hung on his hands as the pose has them this frame
// (People.heroGrip: grip point, fingers, palm). Loaded on first use (dynamic import), so none of
// this costs anything at the start.
//
// Each model is built about its centre with +Y along its axis (a cup's up, a gimbap roll's
// length, a skewer's point), and placed from the hand frame the motion was designed with
// (tools/asset-pipeline/humans/use.mjs): the object's centre `r` off the palm, its axis along the
// thumb. Rubbish thrown away flies a short arc and lies on the floor for a while.
import * as THREE from 'three';
import type { People } from './humans';
import type { Good, Motion, Trash } from '../play/goods';

const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function shade(hex: string, k: number) {
  const c = new THREE.Color(hex);
  if (k >= 0) c.lerp(new THREE.Color(1, 1, 1), k);
  else c.multiplyScalar(1 + k);
  return `#${c.getHexString()}`;
}
const speck = (g: CanvasRenderingContext2D, w: number, h: number, n: number, col: string, size = 2) => {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) g.fillRect(((i * 7919) % 997) / 997 * w, ((i * 104729) % 991) / 991 * h, size, size);
};
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string, max = 200) => {
  g.fillStyle = col;
  g.font = `800 ${size}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y, max);
};
const std = (map: THREE.Texture | null, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.6, ...o });

// ------------------------------------------------------------------ textures
const T = {
  foil: () => canvas(128, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, '#8d9399');
    gr.addColorStop(0.5, '#f1f3f4');
    gr.addColorStop(1, '#7d8389');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(80,86,92,0.35)';
    for (let i = 0; i < 26; i++) {
      g.beginPath();
      g.moveTo(Math.random() * 128, Math.random() * 128);
      g.lineTo(Math.random() * 128, Math.random() * 128);
      g.stroke();
    }
  }),
  gimbapEnd: () => canvas(64, 64, (g) => {
    g.fillStyle = '#121a0e';
    g.beginPath();
    g.arc(32, 32, 32, 0, 7);
    g.fill();
    g.fillStyle = '#f2f0e8';
    g.beginPath();
    g.arc(32, 32, 27, 0, 7);
    g.fill();
    speck(g, 64, 64, 60, '#dcd8cc', 2);
    const fill: [string, number, number][] = [['#e07a2a', 26, 24], ['#f1d24a', 36, 26], ['#3f8a3a', 30, 37], ['#9a3a2a', 38, 36], ['#e8a0a0', 24, 34]];
    for (const [c, x, y] of fill) {
      g.fillStyle = c;
      g.fillRect(x, y, 7, 6);
    }
  }),
  crust: (a: string, b: string) => canvas(128, 64, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, shade(a, 0.15));
    gr.addColorStop(0.6, a);
    gr.addColorStop(1, shade(a, -0.4));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 64);
    speck(g, 128, 40, 90, shade(a, -0.25), 2);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(0, 6, 128, 8);
    // the bag's film on the lower half, a price sticker
    g.fillStyle = 'rgba(240,244,246,0.55)';
    g.fillRect(0, 38, 128, 26);
    g.fillStyle = b;
    g.fillRect(52, 44, 26, 12);
  }),
  wrapper: (a: string, b: string, label: string) => canvas(256, 128, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = b;
    g.fillRect(0, 84, 256, 22);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    for (let x = 0; x < 256; x += 18) g.fillRect(x, 0, 6, 128);
    text(g, label, 128, 50, 40, shade(b, -0.6), 240);
  }),
  sleeve: (a: string, b: string) => canvas(256, 128, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#b48a5a';
    g.fillRect(0, 40, 256, 46);
    g.fillStyle = 'rgba(90,60,30,0.35)';
    for (let x = 0; x < 256; x += 5) g.fillRect(x, 40, 2, 46);
    g.fillStyle = b;
    g.beginPath();
    g.arc(128, 63, 16, 0, 7);
    g.fill();
    text(g, 'TAKE OUT', 64, 20, 18, '#6b4a2a');
    text(g, 'HOT', 200, 108, 18, '#a33');
  }),
  lid: () => canvas(64, 64, (g) => {
    g.fillStyle = '#2a2a2c';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#3b3b3e';
    g.beginPath();
    g.arc(32, 32, 26, 0, 7);
    g.fill();
    g.fillStyle = '#141416';
    g.fillRect(28, 6, 8, 12);
  }),
  paperCup: (b: string) => canvas(256, 128, (g) => {
    g.fillStyle = '#f7f5ef';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = b;
    for (let x = 0; x < 256; x += 32) g.fillRect(x, 96, 16, 32);
    g.fillStyle = '#d8d2c4';
    g.fillRect(0, 0, 256, 6);
  }),
  liquid: (a: string) => canvas(64, 64, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 64);
    speck(g, 64, 64, 30, 'rgba(255,255,255,0.2)', 4);
  }),
  sauce: (b: string) => canvas(64, 64, (g) => {
    g.fillStyle = b;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = shade(b, 0.25);
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.ellipse(10 + (i % 3) * 20, 18 + Math.floor(i / 3) * 26, 9, 5, i, 0, 7);
      g.fill();
    }
    speck(g, 64, 64, 40, '#e9d26a', 2);
  }),
  cubes: (a: string, b: string) => canvas(128, 64, (g) => {
    g.fillStyle = 'rgba(240,244,240,0.9)';
    g.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = i % 2 ? a : b;
      g.fillRect((i % 9) * 14 + 1, Math.floor(i / 9) * 30 + 2, 12, 26);
    }
  }),
  banana: (a: string, b: string, label: string) => canvas(256, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, shade(a, -0.15));
    gr.addColorStop(0.5, shade(a, 0.25));
    gr.addColorStop(1, shade(a, -0.15));
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(255,255,255,0.3)';
    g.fillRect(0, 20, 256, 6);
    text(g, label, 128, 70, 30, b, 220);
    text(g, '빙글레', 128, 102, 18, '#c0392b');
  }),
  can: (a: string, b: string, label: string) => canvas(256, 128, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = b;
    g.fillRect(0, 48, 256, 34);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(0, 0, 256, 10);
    g.fillRect(0, 118, 256, 10);
    text(g, label, 128, 65, 26, a, 230);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath();
      g.arc(30 + i * 50, 28, 5, 0, 7);
      g.fill();
    }
  }),
  canTop: () => canvas(64, 64, (g) => {
    g.fillStyle = '#c3c7ca';
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#8a8e92';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(32, 32, 28, 0, 7);
    g.stroke();
    g.fillStyle = '#9aa0a4';
    g.beginPath();
    g.ellipse(32, 20, 8, 5, 0, 0, 7);
    g.fill();
    g.fillStyle = '#6a6e72';
    g.fillRect(29, 26, 6, 14);
  }),
  pet: (b: string, label: string) => canvas(256, 128, (g) => {
    g.fillStyle = 'rgba(210,232,244,0.9)';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    for (let y = 8; y < 128; y += 14) g.fillRect(0, y, 256, 2);
    g.fillStyle = '#f6f8fa';
    g.fillRect(0, 50, 256, 30);
    text(g, label, 128, 65, 22, b);
  }),
  brownGlass: (b: string) => canvas(128, 64, (g) => {
    g.fillStyle = '#4a2810';
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = 'rgba(255,200,140,0.25)';
    g.fillRect(10, 0, 8, 64);
    g.fillStyle = b;
    g.fillRect(0, 26, 128, 22);
    text(g, '드링크', 64, 37, 16, '#3a1a08');
  }),
  wafer: () => canvas(64, 64, (g) => {
    g.fillStyle = '#c48a48';
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#9a6430';
    g.lineWidth = 2;
    for (let i = -64; i < 64; i += 10) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 64, 64);
      g.stroke();
      g.beginPath();
      g.moveTo(i + 64, 0);
      g.lineTo(i, 64);
      g.stroke();
    }
  }),
  cream: (a: string, b: string) => canvas(64, 64, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = shade(a, -0.12);
    g.lineWidth = 3;
    for (let y = 4; y < 64; y += 9) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(64, y + 4);
      g.stroke();
    }
    speck(g, 64, 64, 10, b, 3);
  }),
  waffle: (a: string, b: string) => canvas(128, 128, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = shade(a, -0.3);
    for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 4, 128);
    for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 128, 4);
    g.fillStyle = b;
    g.fillRect(0, 56, 128, 14);
  }),
  stick: () => canvas(32, 128, (g) => {
    g.fillStyle = '#d2b07a';
    g.fillRect(0, 0, 32, 128);
    g.fillStyle = 'rgba(120,80,40,0.3)';
    for (let y = 0; y < 128; y += 7) g.fillRect(0, y, 32, 1);
  }),
  fishcake: (a: string) => canvas(64, 64, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 64);
    speck(g, 64, 64, 50, shade(a, -0.2), 3);
    g.fillStyle = 'rgba(255,255,255,0.15)';
    g.fillRect(0, 10, 64, 6);
  }),
  blister: (b: string) => canvas(64, 128, (g) => {
    g.fillStyle = '#d9dcde';
    g.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = '#f7f7f5';
      g.beginPath();
      g.arc(18 + j * 28, 16 + i * 24, 9, 0, 7);
      g.fill();
      g.fillStyle = b;
      g.beginPath();
      g.arc(18 + j * 28, 16 + i * 24, 4, 0, 7);
      g.fill();
    }
  }),
  bento: (b: string) => canvas(128, 128, (g) => {
    g.fillStyle = '#1f1f22';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#f4f2ea';
    g.fillRect(8, 8, 56, 112);
    speck(g, 64, 128, 90, '#dcd8cc', 3);
    g.fillStyle = b;
    g.fillRect(70, 8, 50, 60);
    speck(g, 128, 60, 30, shade(b, -0.3), 4);
    g.fillStyle = '#5a8a3a';
    g.fillRect(70, 74, 50, 20);
    g.fillStyle = '#e9c46a';
    g.fillRect(70, 98, 50, 22);
  }),
  bouquet: (a: string, b: string) => canvas(128, 128, (g) => {
    g.fillStyle = '#efe8dc';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(180,160,130,0.4)';
    for (let x = 0; x < 128; x += 9) g.fillRect(x, 0, 2, 128);
    g.fillStyle = b;
    g.fillRect(0, 96, 128, 12);
    g.fillStyle = a;
    g.fillRect(56, 90, 16, 24);
  }),
  petals: (a: string) => canvas(64, 64, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = shade(a, -0.35);
    g.lineWidth = 2;
    for (let r = 6; r < 40; r += 7) {
      g.beginPath();
      g.arc(32, 32, r, r * 0.3, r * 0.3 + 4.5);
      g.stroke();
    }
  }),
  canopy: (a: string) => canvas(64, 128, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = shade(a, -0.25);
    for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 3, 128);
    g.fillStyle = 'rgba(255,255,255,0.15)';
    g.fillRect(0, 0, 64, 6);
  }),
  ticket: (a: string, b: string, label: string) => canvas(128, 192, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 192);
    g.fillStyle = b;
    g.fillRect(0, 0, 128, 30);
    text(g, label, 64, 15, 18, '#fff', 120);
    g.fillStyle = '#b9bcbe';
    for (let i = 0; i < 6; i++) g.fillRect(12 + (i % 3) * 38, 48 + Math.floor(i / 3) * 50, 30, 38);
    speck(g, 128, 192, 40, 'rgba(0,0,0,0.15)', 2);
  }),
  pack: (a: string, b: string, label: string) => canvas(128, 128, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(0,0,0,0.06)';
    for (let y = 0; y < 128; y += 6) g.fillRect(0, y, 128, 2);
    g.fillStyle = b;
    g.fillRect(14, 50, 100, 34);
    text(g, label, 64, 67, 22, a, 96);
  }),
};

// ------------------------------------------------------------------ models
interface Built { obj: THREE.Object3D; trash: Trash; r: number }

/** A cylinder with its own top / side / bottom materials (CylinderGeometry groups). */
function cyl(rt: number, rb: number, h: number, side: THREE.Material, top: THREE.Material = side, bottom: THREE.Material = side, seg = 20, open = false) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), [side, top, bottom]);
}

function lathe(pts: [number, number][], mat: THREE.Material, seg = 20) {
  return new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
}

/** The thing itself (`trash`: what is left of it). Centre at the origin, +Y its axis. */
function build(g: Good, trash: boolean): THREE.Object3D {
  const a = g.col, b = g.col2 ?? shade(g.col, -0.4), label = g.label ?? g.name;
  const grp = new THREE.Group();
  const add = (m: THREE.Object3D, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), grp.add(m), m);
  if (trash) {
    switch (g.trash) {
      case 'cup':
        if (g.model === 'icecup' || g.model === 'fruitcup') add(cyl(0.045, 0.034, 0.13, std(null, { color: 0xdfe9ee, transparent: true, opacity: 0.55, roughness: 0.15 }), undefined, undefined, 18, true));
        else add(cyl(0.045, 0.034, 0.12, std(T.paperCup(b), { side: THREE.DoubleSide }), undefined, undefined, 18, true));
        return grp;
      case 'can':
        add(cyl(0.033, 0.033, 0.12, std(T.can(a, b, label), { metalness: 0.6, roughness: 0.35 }), std(T.canTop(), { metalness: 0.7, roughness: 0.3 })));
        return grp;
      case 'bottle':
        if (g.model === 'milkjar') add(lathe([[0.001, -0.05], [0.03, -0.05], [0.038, -0.02], [0.034, 0.02], [0.018, 0.045], [0.016, 0.06]], std(T.banana(a, b, label), { transparent: true, opacity: 0.9 })));
        else if (g.model === 'drink') add(lathe([[0.001, -0.055], [0.021, -0.055], [0.021, 0.02], [0.01, 0.045], [0.01, 0.055]], std(T.brownGlass(b), { roughness: 0.2 })));
        else add(lathe([[0.001, -0.1], [0.031, -0.1], [0.032, 0.04], [0.014, 0.085], [0.013, 0.1]], std(T.pet(b, label), { transparent: true, opacity: 0.75, roughness: 0.15 })));
        return grp;
      case 'stick':
        add(cyl(0.003, 0.003, 0.24, std(T.stick())));
        return grp;
      case 'box':
        add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.06), std(T.pack(a, b, label))));
        return grp;
      default: {
        // a crumpled wrapper
        const geo = new THREE.IcosahedronGeometry(0.028, 1);
        const p = geo.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          const k = 0.75 + 0.5 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1);
          p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
        }
        geo.computeVertexNormals();
        const tex = g.model === 'gimbap' || g.model === 'pills' ? T.foil() : T.wrapper(g.model === 'toast' || g.model === 'waffle' ? '#efe6d0' : '#e9eef0', b, '');
        add(new THREE.Mesh(geo, std(tex, { roughness: g.model === 'gimbap' ? 0.3 : 0.6, metalness: g.model === 'gimbap' ? 0.5 : 0 })));
        return grp;
      }
    }
  }
  switch (g.model) {
    case 'bun': {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), std(T.crust(a, b), { roughness: 0.75 }));
      m.scale.set(1.05, 0.72, 0.95);
      add(m);
      break;
    }
    case 'toast': {
      const mats = [std(T.crust('#d9a253', '#f3ecdd')), std(T.crust('#d9a253', '#f3ecdd')), std(T.waffle('#efe6d0', b)), std(T.waffle('#efe6d0', b)), std(T.wrapper('#efe6d0', b, '토스트')), std(T.wrapper('#efe6d0', b, '토스트'))];
      add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.04), mats));
      break;
    }
    case 'waffle':
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.022, 24, 1, false, 0, Math.PI), std(T.waffle(a, b), { roughness: 0.7 }))).rotation.set(Math.PI / 2, 0, Math.PI / 2);
      break;
    case 'hotteok':
      add(cyl(0.05, 0.05, 0.014, std(T.crust(a, b)), std(T.crust(a, b)), std(T.crust(a, b)), 20), 0, 0.03, 0).rotation.x = Math.PI / 2;
      add(cyl(0.045, 0.034, 0.07, std(T.paperCup('#c0392b'), { side: THREE.DoubleSide }), undefined, undefined, 18, true), 0, -0.02, 0);
      break;
    case 'gimbap':
      add(cyl(0.024, 0.024, g.id === 'kkoma' ? 0.12 : 0.18, std(T.foil(), { metalness: 0.6, roughness: 0.3 }), std(T.gimbapEnd(), { roughness: 0.8 }), std(T.foil(), { metalness: 0.6, roughness: 0.3 }), 14));
      break;
    case 'samgak': {
      const m = cyl(0.058, 0.058, 0.032, std(T.wrapper('#f2f2ee', b, label)), std(T.wrapper('#f2f2ee', b, label)), std(T.wrapper('#f2f2ee', b, label)), 3);
      m.rotation.set(Math.PI / 2, 0, 0);
      add(m);
      break;
    }
    case 'skewer': {
      add(cyl(0.003, 0.003, 0.26, std(T.stick())), 0, 0, 0);
      const fm = std(T.fishcake(a), { roughness: 0.55 });
      for (let i = 0; i < 3; i++) add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.012), fm), 0, 0.03 + i * 0.033, 0).rotation.y = i * 0.5;
      break;
    }
    case 'twist': {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.9) * 0.008, -0.075 + i * 0.00625, Math.cos(i * 0.9) * 0.008));
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.016, 8), std(T.crust(a, b), { roughness: 0.8 })));
      break;
    }
    case 'cupcoffee':
      add(cyl(0.045, 0.034, 0.12, std(T.sleeve('#f7f5ef', b)), std(T.lid()), std(T.paperCup(b))));
      add(cyl(0.047, 0.046, 0.012, std(T.lid(), { roughness: 0.4 })), 0, 0.064, 0);
      break;
    case 'icecup': {
      add(cyl(0.045, 0.034, 0.13, std(null, { color: 0xe8f0f4, transparent: true, opacity: 0.45, roughness: 0.1 }), undefined, undefined, 18, true));
      add(cyl(0.042, 0.033, 0.1, std(T.liquid(a), { roughness: 0.2 })), 0, -0.012, 0);
      add(cyl(0.0035, 0.0035, 0.2, std(null, { color: 0x2a2a2c, roughness: 0.4 })), 0.01, 0.06, 0).rotation.z = 0.12;
      break;
    }
    case 'milkjar':
      add(lathe([[0.001, -0.05], [0.03, -0.05], [0.038, -0.02], [0.034, 0.02], [0.018, 0.045], [0.016, 0.06], [0.001, 0.06]], std(T.banana(a, b, '바나나맛우유'), { roughness: 0.35 })));
      add(cyl(0.003, 0.003, 0.11, std(null, { color: 0xd9473a, roughness: 0.4 })), 0.005, 0.1, 0).rotation.z = 0.15;
      break;
    case 'tteok':
    case 'fruitcup':
    case 'lunchbox': {
      if (g.model === 'lunchbox') {
        add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.13), [std(null, { color: 0x1f1f22 }), std(null, { color: 0x1f1f22 }), std(T.bento(b)), std(null, { color: 0x1f1f22 }), std(null, { color: 0x1f1f22 }), std(null, { color: 0x1f1f22 })]));
        break;
      }
      const clear = g.model === 'fruitcup';
      add(cyl(0.045, 0.035, 0.1, clear ? std(T.cubes(a, b), { transparent: true, opacity: 0.85, roughness: 0.2 }) : std(T.paperCup(b), { side: THREE.DoubleSide }), clear ? std(T.cubes(a, b)) : std(T.sauce(b)), std(T.paperCup(b)), 18));
      break;
    }
    case 'cone':
      add(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 16).rotateX(Math.PI), std(T.wafer(), { roughness: 0.8 })), 0, -0.03, 0);
      add(lathe([[0.001, 0.03], [0.034, 0.03], [0.036, 0.05], [0.026, 0.07], [0.022, 0.085], [0.012, 0.1], [0.001, 0.112]], std(T.cream(a, b), { roughness: 0.5 })), 0, 0, 0);
      break;
    case 'can':
      add(cyl(0.033, 0.033, 0.12, std(T.can(a, b, label), { metalness: 0.6, roughness: 0.35 }), std(T.canTop(), { metalness: 0.7, roughness: 0.3 }), std(T.canTop(), { metalness: 0.7 })));
      break;
    case 'bottle':
      add(lathe([[0.001, -0.1], [0.031, -0.1], [0.032, 0.04], [0.014, 0.085], [0.013, 0.1]], std(T.pet(b, label), { transparent: true, opacity: 0.8, roughness: 0.15 })));
      add(cyl(0.014, 0.014, 0.018, std(null, { color: 0x2a7ac0, roughness: 0.5 })), 0, 0.108, 0);
      break;
    case 'drink':
      add(lathe([[0.001, -0.055], [0.021, -0.055], [0.021, 0.02], [0.01, 0.045], [0.01, 0.055]], std(T.brownGlass(b), { roughness: 0.2 })));
      add(cyl(0.011, 0.011, 0.012, std(null, { color: 0xd8b64a, metalness: 0.8, roughness: 0.3 })), 0, 0.061, 0);
      break;
    case 'pills':
      add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.006), std(T.blister(b), { roughness: 0.35, metalness: 0.3 })));
      break;
    case 'bar':
      add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.13, 0.015), std(T.wrapper(a, b, label), { roughness: 0.4 })));
      break;
    case 'bouquet': {
      add(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 14, 1, true).rotateX(Math.PI), std(T.bouquet(a, b), { side: THREE.DoubleSide, roughness: 0.8 })), 0, 0, 0);
      const cols = [a, b, '#f0b83a', '#e78aa6', a];
      for (let i = 0; i < 9; i++) {
        const ang = i * 2.4, r = i ? 0.035 : 0;
        add(new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), std(T.petals(cols[i % cols.length]), { roughness: 0.7 })), Math.cos(ang) * r, 0.12 + (i % 3) * 0.008, Math.sin(ang) * r);
      }
      break;
    }
    case 'rose':
      add(cyl(0.003, 0.003, 0.32, std(T.stick(), { color: 0x4a8a3a })), 0, 0, 0);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), std(T.petals(a))), 0, 0.17, 0).scale.set(1, 1.2, 1);
      break;
    case 'umbrella': {
      add(cyl(0.004, 0.004, 0.75, std(null, { color: 0x6a6e72, metalness: 0.8, roughness: 0.3 })), 0, -0.3, 0);
      add(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.55, 12).rotateX(Math.PI), std(T.canopy(a), { roughness: 0.6 })), 0, -0.35, 0);
      add(new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI), std(null, { color: 0x3a2a1a, roughness: 0.5 })), 0.035, 0.07, 0).rotation.z = Math.PI;
      break;
    }
    case 'ticket':
      add(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.1, 0.002), std(T.ticket(a, b, label), { roughness: 0.8 })));
      break;
    case 'tube':
      add(cyl(0.014, 0.014, 0.11, std(T.wrapper(a, b, label)), std(null, { color: 0x2a2d33 }), std(T.wrapper(a, b, label)), 14));
      break;
    default:
      add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.05), std(T.pack(a, b, label), { roughness: 0.8 })));
  }
  return grp;
}

/** A pick, a fork or chopsticks for eating out of a cup in the other hand. */
function utensil(g: Good) {
  const grp = new THREE.Group();
  if (g.model === 'lunchbox') {
    for (const x of [-0.006, 0.006]) {
      const m = cyl(0.0025, 0.0018, 0.2, std(T.stick()));
      m.position.set(x, 0.07, 0);
      grp.add(m);
    }
  } else if (g.model === 'fruitcup') {
    const m = cyl(0.003, 0.003, 0.13, std(null, { color: 0xf2f2f0, roughness: 0.4 }));
    m.position.y = 0.05;
    grp.add(m);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.025, 0.003), std(null, { color: 0xf2f2f0 }));
    t.position.y = 0.125;
    grp.add(t);
  } else {
    const m = cyl(0.0025, 0.0025, 0.13, std(T.stick()));
    m.position.y = 0.05;
    grp.add(m);
    // a rice cake on the point
    const ck = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.025, 4, 8), std(T.sauce(g.col2 ?? '#c3341f'), { roughness: 0.4 }));
    ck.position.y = 0.11;
    ck.name = 'bite';
    grp.add(ck);
  }
  return grp;
}

/** Radius of the object from the palm for each motion's holds (as in use.mjs). */
const R_OF: Record<string, number> = { eat1: 0.03, sip: 0.042, straw: 0.036, lick: 0.028, swig: 0.033, toss: 0.03, open: 0.035, pick: 0.045 };

const _p = new THREE.Vector3(), _f = new THREE.Vector3(), _palm = new THREE.Vector3(), _t = new THREE.Vector3();
const _p2 = new THREE.Vector3(), _f2 = new THREE.Vector3(), _palm2 = new THREE.Vector3(), _t2 = new THREE.Vector3();
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();

export type HoldMode = Motion | 'open' | 'toss' | 'hold' | 'rest';

export class Handheld {
  private cache = new Map<string, THREE.Object3D>();
  private main: THREE.Object3D | null = null;
  private side: THREE.Object3D | null = null;
  private held: THREE.Object3D | null = null;
  private litter: { o: THREE.Object3D; v: THREE.Vector3; t: number; floor: number; spin: THREE.Vector3 }[] = [];

  constructor(private scene: THREE.Scene) {}

  private get(key: string, make: () => THREE.Object3D) {
    let o = this.cache.get(key);
    if (!o) {
      o = make();
      o.traverse((m) => {
        if ((m as THREE.Mesh).isMesh) (m as THREE.Mesh).castShadow = true;
      });
      o.visible = false;
      this.scene.add(o);
      this.cache.set(key, o);
    }
    return o;
  }

  /**
   * Place this frame: `g` held for `mode` (null: nothing), `trash` once it is used up; `hold`
   * a carried good (flowers, umbrella) in the left hand when the hands are free.
   */
  place(people: People, g: Good | null, mode: HoldMode, trash: boolean, hold: Good | null, bite: number) {
    const main = g ? this.get(`${g.id}|${trash ? 't' : 'f'}`, () => build(g, trash)) : null;
    const side = g && mode === 'pick' && !trash ? this.get(`${g.id}|u`, () => utensil(g)) : null;
    const held = hold && (!g || mode === 'rest') ? this.get(`${hold.id}|f`, () => build(hold, false)) : null;
    for (const o of [this.main, this.side, this.held]) if (o && o !== main && o !== side && o !== held) o.visible = false;
    this.main = main;
    this.side = side;
    this.held = held;
    if (main) main.visible = this.put(people, main, mode, g!);
    if (side) {
      side.visible = people.heroGrip(1, _p, _f, _palm);
      if (side.visible) {
        // Along the fingers from the pinch.
        _y.copy(_f).normalize();
        _x.copy(_palm).addScaledVector(_y, -_palm.dot(_y)).normalize();
        _z.crossVectors(_x, _y);
        _m.makeBasis(_x, _y, _z).setPosition(_p);
        side.matrixAutoUpdate = false;
        side.matrix.copy(_m);
        side.matrixWorldNeedsUpdate = true;
        const ck = side.getObjectByName('bite');
        if (ck) ck.visible = bite < 0.5;
      }
    }
    if (held) {
      held.visible = people.heroGrip(0, _p, _f, _palm);
      if (held.visible) {
        // Carried at the side: flowers upright above the fist, an umbrella hanging from it.
        const up = hold!.model === 'umbrella' ? _y.copy(_f).negate() : _y.set(0, 1, 0).addScaledVector(_f, -0.3).normalize();
        _x.copy(_palm).addScaledVector(up, -_palm.dot(up)).normalize();
        _z.crossVectors(_x, up);
        _p.addScaledVector(_palm, 0.015).addScaledVector(up, hold!.model === 'umbrella' ? 0 : 0.1);
        _m.makeBasis(_x, up, _z).setPosition(_p);
        held.matrixAutoUpdate = false;
        held.matrix.copy(_m);
        held.matrixWorldNeedsUpdate = true;
      }
    }
  }

  /** Set an object's matrix from the hand frame(s) for the motion. */
  private put(people: People, o: THREE.Object3D, mode: HoldMode, g: Good): boolean {
    o.matrixAutoUpdate = false;
    if (mode === 'eat2') {
      if (!people.heroGrip(0, _p, _f, _palm) || !people.heroGrip(1, _p2, _f2, _palm2)) return false;
      // Between the palms; up along both thumbs.
      _x.subVectors(_p, _p2).normalize();
      thumb(_t, _f, _palm, 1);
      thumb(_t2, _f2, _palm2, -1);
      _y.addVectors(_t, _t2).addScaledVector(_x, -_t.add(_t2).dot(_x)).normalize();
      _z.crossVectors(_x, _y);
      _p.add(_p2).multiplyScalar(0.5);
      _m.makeBasis(_x, _y, _z).setPosition(_p);
      o.matrix.copy(_m);
      o.matrixWorldNeedsUpdate = true;
      return true;
    }
    // One hand: the left for a cup eaten from with a pick and for opening, else the right.
    const left = mode === 'pick' || mode === 'open';
    const side = left ? 0 : 1;
    if (!people.heroGrip(side, _p, _f, _palm)) return false;
    thumb(_y, _f, _palm, left ? 1 : -1);
    const r = R_OF[mode] ?? 0.03;
    _x.copy(_palm).addScaledVector(_y, -_palm.dot(_y)).normalize();
    _z.crossVectors(_x, _y);
    _p.addScaledVector(_palm, Math.max(0.006, r - 0.02));
    // Long things sit in the fist a little below their middle.
    if (g.model === 'gimbap' || g.model === 'skewer' || g.model === 'twist' || g.model === 'bar') _p.addScaledVector(_y, 0.03);
    if (g.model === 'cone') _p.addScaledVector(_y, 0.02);
    _m.makeBasis(_x, _y, _z).setPosition(_p);
    o.matrix.copy(_m);
    o.matrixWorldNeedsUpdate = true;
    return true;
  }

  /** Throw the rubbish: from where it is in the hand, forward and down, to lie on the floor. */
  throw(g: Good, yaw: number, floor: number) {
    const src = this.cache.get(`${g.id}|t`);
    if (!src || !src.visible) return;
    const o = src.clone();
    o.matrix.decompose(o.position, o.quaternion, o.scale);
    o.matrixAutoUpdate = true;
    o.visible = true;
    this.scene.add(o);
    this.litter.push({ o, v: new THREE.Vector3(Math.sin(yaw) * 1.6, 1.2, Math.cos(yaw) * 1.6), t: 0, floor, spin: new THREE.Vector3(5, 3, 2) });
    if (this.litter.length > 12) this.scene.remove(this.litter.shift()!.o);
  }

  update(dt: number) {
    for (let i = this.litter.length - 1; i >= 0; i--) {
      const l = this.litter[i];
      l.t += dt;
      if (l.o.position.y > l.floor + 0.03) {
        l.v.y -= 9.8 * dt;
        l.o.position.addScaledVector(l.v, dt);
        l.o.rotation.x += l.spin.x * dt;
        l.o.rotation.y += l.spin.y * dt;
        if (l.o.position.y <= l.floor + 0.03) {
          l.o.position.y = l.floor + 0.03;
          l.v.set(0, 0, 0);
        }
      }
      // A cleaner comes by.
      if (l.t > 120) {
        this.scene.remove(l.o);
        this.litter.splice(i, 1);
      }
    }
  }

  hide() {
    for (const o of [this.main, this.side, this.held]) if (o) o.visible = false;
  }
}

/** The thumb's direction from fingers and palm (palm = side * fingers x thumb). */
function thumb(out: THREE.Vector3, f: THREE.Vector3, palm: THREE.Vector3, side: number) {
  return out.crossVectors(palm, f).multiplyScalar(side).normalize();
}
