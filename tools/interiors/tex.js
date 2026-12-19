// Procedural textures for the baked rooms (tools/interiors/rooms.js). Every surface kind has its
// own canvas texture drawn here (no photos): wallpaper, 장판 vinyl, floorboards, tiles, carpet
// tiles, ceiling boards, fabric, leather, wood, goods on shelves, books, screens, boards.
// Textures are made per metre (the room builder gives every face UVs in metres) unless noted.
import * as THREE from 'three';

let seed = 1;
export function reseed(s) {
  seed = s >>> 0 || 1;
}
export function rnd() {
  // mulberry32
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = (a) => a[Math.floor(rnd() * a.length)];
const rgb = (c, k = 1) => `rgb(${Math.round(Math.min(255, c[0] * k))},${Math.round(Math.min(255, c[1] * k))},${Math.round(Math.min(255, c[2] * k))})`;
const jit = (c, a) => c.map((v) => v * (1 + (rnd() - 0.5) * a));

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}
function done(c, metres = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.repeat.set(1 / metres, 1 / metres);
  t.userData.metres = metres;
  return t;
}
// Fine grain over the whole canvas (paper, plaster, vinyl).
function grain(g, w, h, amt, size = 1) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y += size)
    for (let x = 0; x < w; x += size) {
      const n = (rnd() - 0.5) * amt;
      for (let yy = 0; yy < size; yy++)
        for (let xx = 0; xx < size; xx++) {
          const i = ((y + yy) * w + x + xx) * 4;
          d[i] += n;
          d[i + 1] += n;
          d[i + 2] += n;
        }
    }
  g.putImageData(img, 0, 0);
}

/** Wallpaper (실크 벽지): off-white with a faint woven texture and, on some, a small motif. */
export function wallpaper(base = [232, 226, 214], motif = 0) {
  const [c, g] = canvas(256);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) {
    g.fillStyle = `rgba(0,0,0,${0.012 + rnd() * 0.012})`;
    g.fillRect(0, i, 256, 1);
  }
  if (motif === 1) {
    // small damask dots
    g.fillStyle = 'rgba(160,140,110,0.10)';
    for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 256; x += 32) {
      g.beginPath();
      g.ellipse(x, y, 5, 8, 0, 0, Math.PI * 2);
      g.fill();
    }
  } else if (motif === 2) {
    // fine vertical stripes
    for (let x = 0; x < 256; x += 16) {
      g.fillStyle = 'rgba(120,110,90,0.06)';
      g.fillRect(x, 0, 5, 256);
    }
  }
  grain(g, 256, 256, 10);
  return done(c, 0.6);
}

/** 장판 (vinyl floor sheet printed as wood, glossy): warm yellow-brown strips. */
export function jangpan(base = [196, 150, 92]) {
  const [c, g] = canvas(512);
  const pw = 512 / 6;
  for (let i = 0; i < 6; i++) {
    const col = jit(base, 0.12);
    g.fillStyle = rgb(col);
    g.fillRect(i * pw, 0, pw, 512);
    for (let k = 0; k < 40; k++) {
      g.strokeStyle = `rgba(90,55,20,${0.05 + rnd() * 0.1})`;
      g.lineWidth = 0.6 + rnd() * 1.6;
      g.beginPath();
      const x = i * pw + rnd() * pw;
      g.moveTo(x, 0);
      for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * 0.02 + k) * 3, y);
      g.stroke();
    }
    g.fillStyle = 'rgba(70,40,15,0.25)';
    g.fillRect(i * pw, 0, 1, 512);
  }
  grain(g, 512, 512, 8);
  return done(c, 0.9);
}

/** Floorboards / laminate (cafes, newer flats): planks with staggered ends. */
export function boards(base = [150, 104, 66], plankW = 0.18) {
  const [c, g] = canvas(512);
  const n = Math.round(1 / plankW);
  const pw = 512 / n;
  for (let i = 0; i < n; i++) {
    let y0 = -rnd() * 512;
    while (y0 < 512) {
      const len = 200 + rnd() * 300;
      const col = jit(base, 0.22);
      g.fillStyle = rgb(col);
      g.fillRect(i * pw, y0, pw, len);
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = `rgba(50,28,10,${0.05 + rnd() * 0.12})`;
        g.lineWidth = 0.5 + rnd() * 1.5;
        g.beginPath();
        const x = i * pw + rnd() * pw;
        g.moveTo(x, y0);
        g.bezierCurveTo(x + 4, y0 + len * 0.3, x - 4, y0 + len * 0.6, x + 2, y0 + len);
        g.stroke();
      }
      g.fillStyle = 'rgba(30,18,8,0.5)';
      g.fillRect(i * pw, y0, pw, 1.5);
      y0 += len;
    }
    g.fillStyle = 'rgba(30,18,8,0.45)';
    g.fillRect(i * pw, 0, 1.5, 512);
  }
  grain(g, 512, 512, 6);
  return done(c, 1);
}

/** Square tiles with grout (shops, clinics, kitchens). size in metres per tile. */
export function tiles(base = [210, 208, 202], size = 0.6, grout = [150, 148, 142], speck = 0.15) {
  const [c, g] = canvas(512);
  const n = Math.max(1, Math.round(1.2 / size));
  const tw = 512 / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      g.fillStyle = rgb(jit(base, 0.06));
      g.fillRect(x * tw, y * tw, tw, tw);
      for (let k = 0; k < tw * tw * speck * 0.02; k++) {
        g.fillStyle = `rgba(${rnd() < 0.5 ? '40,40,40' : '255,255,255'},${0.08 + rnd() * 0.12})`;
        g.fillRect(x * tw + rnd() * tw, y * tw + rnd() * tw, 1.5, 1.5);
      }
      g.fillStyle = 'rgba(255,255,255,0.05)';
      g.fillRect(x * tw + tw * 0.1, y * tw + tw * 0.1, tw * 0.5, tw * 0.3);
    }
  g.strokeStyle = rgb(grout);
  g.lineWidth = 2;
  for (let i = 0; i <= n; i++) {
    g.beginPath();
    g.moveTo(i * tw, 0);
    g.lineTo(i * tw, 512);
    g.moveTo(0, i * tw);
    g.lineTo(512, i * tw);
    g.stroke();
  }
  grain(g, 512, 512, 6);
  return done(c, 1.2);
}

/** Terrazzo / polished stone (older public buildings, lobbies). */
export function terrazzo(base = [196, 190, 178]) {
  const [c, g] = canvas(512);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 2600; k++) {
    const s = 1 + rnd() * 4;
    g.fillStyle = rgb(pick([[120, 110, 100], [230, 226, 220], [90, 88, 84], [170, 150, 120], [200, 196, 190]]), 0.9 + rnd() * 0.2);
    g.fillRect(rnd() * 512, rnd() * 512, s, s * (0.6 + rnd() * 0.8));
  }
  g.strokeStyle = 'rgba(80,80,80,0.5)';
  g.lineWidth = 2;
  g.strokeRect(0, 0, 512, 512);
  return done(c, 1.5);
}

/** Polished marble (아트월, lobbies): veins over a pale ground. */
export function marble(base = [226, 222, 214], vein = [150, 140, 128]) {
  const [c, g] = canvas(512);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 22; k++) {
    g.strokeStyle = `rgba(${vein.join(',')},${0.1 + rnd() * 0.3})`;
    g.lineWidth = 0.5 + rnd() * 2.5;
    g.beginPath();
    let x = rnd() * 512, y = rnd() * 512;
    g.moveTo(x, y);
    for (let s = 0; s < 18; s++) {
      x += (rnd() - 0.3) * 50;
      y += (rnd() - 0.5) * 50;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  grain(g, 512, 512, 5);
  // slab joints
  g.fillStyle = 'rgba(90,85,80,0.5)';
  g.fillRect(0, 0, 512, 1.5);
  g.fillRect(0, 0, 1.5, 512);
  return done(c, 1.2);
}

/** Carpet tiles (offices, academies): flecked grey-blue in 0.5 m squares turned alternately. */
export function carpet(base = [92, 96, 104]) {
  const [c, g] = canvas(256);
  for (let y = 0; y < 2; y++)
    for (let x = 0; x < 2; x++) {
      g.fillStyle = rgb(jit(base, 0.06));
      g.fillRect(x * 128, y * 128, 128, 128);
      const vert = (x + y) % 2;
      for (let k = 0; k < 64; k++) {
        g.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.06})`;
        if (vert) g.fillRect(x * 128 + k * 2, y * 128, 1, 128);
        else g.fillRect(x * 128, y * 128 + k * 2, 128, 1);
      }
    }
  grain(g, 256, 256, 26);
  return done(c, 1);
}

/** Office ceiling boards (텍스): 600 mm white boards pricked with holes, on a T-bar grid. */
export function ceilingTex(base = [236, 234, 228]) {
  const [c, g] = canvas(256);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 1700; k++) {
    g.fillStyle = `rgba(80,80,70,${0.2 + rnd() * 0.3})`;
    g.fillRect(rnd() * 256, rnd() * 256, 1.2, 1.2);
  }
  g.fillStyle = 'rgba(150,150,145,0.9)';
  g.fillRect(0, 0, 256, 3);
  g.fillRect(0, 0, 3, 256);
  return done(c, 0.6);
}

/** Plaster / paint (ceilings at home, painted walls). */
export function paint(base = [240, 238, 232], amt = 8) {
  const [c, g] = canvas(128);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 128, 128);
  grain(g, 128, 128, amt, 2);
  return done(c, 0.5);
}

/** Exposed concrete / cement (industrial cafes, PC방 walls). */
export function concrete(base = [150, 148, 144]) {
  const [c, g] = canvas(256);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 120; k++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.05})`;
    g.beginPath();
    g.arc(rnd() * 256, rnd() * 256, 4 + rnd() * 30, 0, Math.PI * 2);
    g.fill();
  }
  grain(g, 256, 256, 14);
  return done(c, 1.2);
}

/** Painted brick (cafes). */
export function brick(base = [200, 196, 188]) {
  const [c, g] = canvas(256);
  g.fillStyle = 'rgb(150,146,140)';
  g.fillRect(0, 0, 256, 256);
  const bh = 256 / 12, bw = 256 / 4;
  for (let r = 0; r < 12; r++)
    for (let i = -1; i < 5; i++) {
      g.fillStyle = rgb(jit(base, 0.08));
      g.fillRect(i * bw + (r % 2 ? bw / 2 : 0) + 2, r * bh + 2, bw - 4, bh - 4);
    }
  grain(g, 256, 256, 14);
  return done(c, 0.8);
}

/** Woven upholstery. */
export function fabric(base = [120, 120, 124]) {
  const [c, g] = canvas(128);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 2) {
    g.fillStyle = `rgba(0,0,0,${0.06 + rnd() * 0.05})`;
    g.fillRect(i, 0, 1, 128);
    g.fillStyle = `rgba(255,255,255,${0.03 + rnd() * 0.03})`;
    g.fillRect(0, i, 128, 1);
  }
  grain(g, 128, 128, 14);
  return done(c, 0.25);
}

/** Leather / vinyl (sofas, gaming and salon chairs): soft creases and sheen. */
export function leather(base = [40, 38, 38]) {
  const [c, g] = canvas(128);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 40; k++) {
    g.strokeStyle = `rgba(255,255,255,${0.02 + rnd() * 0.04})`;
    g.lineWidth = 1 + rnd() * 2;
    g.beginPath();
    const x = rnd() * 128, y = rnd() * 128;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 10, y + rnd() * 10, x + 20 + rnd() * 20, y + (rnd() - 0.5) * 10);
    g.stroke();
  }
  grain(g, 128, 128, 10);
  return done(c, 0.4);
}

/** Wood (furniture): fine straight grain. */
export function wood(base = [140, 100, 64]) {
  const [c, g] = canvas(256);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 90; k++) {
    g.strokeStyle = `rgba(50,28,10,${0.04 + rnd() * 0.12})`;
    g.lineWidth = 0.5 + rnd() * 2;
    g.beginPath();
    const y = rnd() * 256;
    g.moveTo(0, y);
    g.bezierCurveTo(80, y + (rnd() - 0.5) * 10, 170, y + (rnd() - 0.5) * 10, 256, y);
    g.stroke();
  }
  grain(g, 256, 256, 6);
  return done(c, 0.8);
}

/** Melamine / laminate board (desks, cabinets, sink doors): near-flat with faint speckle. */
export function laminate(base = [236, 234, 228]) {
  const [c, g] = canvas(64);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 64, 64);
  grain(g, 64, 64, 5);
  return done(c, 0.5);
}

/** Brushed metal. */
export function metal(base = [170, 172, 176]) {
  const [c, g] = canvas(128);
  g.fillStyle = rgb(base);
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.08})`;
    g.fillRect(0, y, 128, 1);
  }
  return done(c, 0.3);
}

/** Rubber gym floor: black with coloured flecks. */
export function rubber() {
  const [c, g] = canvas(256);
  g.fillStyle = 'rgb(36,36,38)';
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 1400; k++) {
    g.fillStyle = rgb(pick([[90, 90, 92], [70, 110, 150], [150, 70, 60], [120, 120, 60]]), 0.8);
    g.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  }
  g.fillStyle = 'rgba(0,0,0,0.6)';
  g.fillRect(0, 0, 256, 2);
  g.fillRect(0, 0, 2, 256);
  return done(c, 1);
}

// ---- object faces (UV 0..1 over the face, not per metre)
function face(w, h, draw) {
  const [c, g] = canvas(w, h);
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData.face = true;
  return t;
}

const PACK = [[200, 40, 40], [240, 200, 60], [40, 90, 170], [240, 240, 236], [60, 150, 80], [230, 120, 40], [120, 60, 140], [30, 30, 30], [250, 170, 190], [90, 170, 210]];
/** Shelf of packaged goods seen from the front: rows of boxes, cans and bags. rows: shelf count. */
export function goods(rows = 5, deep = false) {
  return face(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(70,70,72)';
    g.fillRect(0, 0, w, h);
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = 2;
      while (x < w - 4) {
        const pw = 10 + rnd() * 34;
        const ph = rh * (0.45 + rnd() * 0.45);
        const col = pick(PACK);
        const n = 1 + Math.floor(rnd() * 4);
        for (let k = 0; k < n && x < w - 4; k++) {
          g.fillStyle = rgb(col, 0.85 + rnd() * 0.2);
          g.fillRect(x, (r + 1) * rh - ph - 6, pw - 2, ph);
          g.fillStyle = rgb(pick(PACK), 0.9);
          g.fillRect(x + 2, (r + 1) * rh - ph * 0.6 - 6, pw - 6, ph * 0.18);
          g.fillStyle = 'rgba(255,255,255,0.25)';
          g.fillRect(x + 1, (r + 1) * rh - ph - 6, 2, ph);
          x += pw;
        }
        x += 1;
      }
      // shelf edge with price strip
      g.fillStyle = deep ? 'rgb(225,225,225)' : 'rgb(200,200,200)';
      g.fillRect(0, (r + 1) * rh - 6, w, 6);
      g.fillStyle = 'rgb(250,250,250)';
      for (let x2 = 10; x2 < w; x2 += 40) g.fillRect(x2, (r + 1) * rh - 5, 18, 4);
    }
  });
}

/** Drinks fridge seen through its glass doors: lit shelves of bottles and cans. */
export function fridge(doors = 4) {
  return face(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(225,232,236)';
    g.fillRect(0, 0, w, h);
    const rows = 6;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = 0;
      while (x < w) {
        const bw = 9 + rnd() * 9;
        const col = pick(PACK.concat([[120, 60, 30], [250, 250, 250], [40, 120, 60]]));
        const n = 2 + Math.floor(rnd() * 5);
        for (let k = 0; k < n && x < w; k++) {
          const bh = rh * (0.55 + rnd() * 0.3);
          g.fillStyle = rgb(col, 0.9);
          g.fillRect(x + 1, (r + 1) * rh - bh - 4, bw - 2, bh);
          g.fillStyle = rgb(col, 0.6);
          g.fillRect(x + bw * 0.3, (r + 1) * rh - bh - 10, bw * 0.4, 7);
          g.fillStyle = 'rgba(255,255,255,0.35)';
          g.fillRect(x + 2, (r + 1) * rh - bh - 2, 2, bh - 4);
          x += bw;
        }
      }
      g.fillStyle = 'rgb(200,205,210)';
      g.fillRect(0, (r + 1) * rh - 4, w, 4);
    }
    g.fillStyle = 'rgb(60,62,66)';
    for (let d = 0; d <= doors; d++) g.fillRect((d * w) / doors - 5, 0, 10, h);
    g.fillRect(0, 0, w, 10);
    g.fillRect(0, h - 10, w, 10);
  });
}

/** Spines of books and binders on a shelf. */
export function books(rows = 4, binders = false) {
  return face(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(60,50,40)';
    g.fillRect(0, 0, w, h);
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = 4;
      while (x < w - 6) {
        const bw = binders ? 20 + rnd() * 6 : 6 + rnd() * 14;
        const bh = rh * (binders ? 0.85 : 0.55 + rnd() * 0.35);
        const col = binders ? pick([[30, 60, 130], [235, 235, 230], [30, 30, 32], [150, 30, 30]]) : pick(PACK.concat([[150, 120, 90], [90, 70, 50]]));
        g.fillStyle = rgb(col, 0.8 + rnd() * 0.25);
        g.fillRect(x, (r + 1) * rh - bh - 6, bw - 1, bh);
        g.fillStyle = 'rgba(255,255,255,0.5)';
        g.fillRect(x + bw * 0.2, (r + 1) * rh - bh * 0.7, bw * 0.5, bh * 0.15);
        x += bw;
        if (rnd() < 0.06) x += 20;
      }
      g.fillStyle = 'rgb(120,95,70)';
      g.fillRect(0, (r + 1) * rh - 6, w, 6);
    }
  });
}

/** Hanging clothes seen from the side of the rail: a run of garments in mixed colours. */
export function clothesRail() {
  return face(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let x = 0;
    while (x < w) {
      const cw = 8 + rnd() * 10;
      const col = pick([[30, 30, 34], [230, 228, 220], [60, 80, 120], [150, 40, 50], [190, 170, 140], [90, 100, 70], [200, 200, 205], [120, 90, 70], [240, 200, 200]]);
      const len = h * (0.55 + rnd() * 0.4);
      g.fillStyle = rgb(col, 0.85 + rnd() * 0.25);
      g.fillRect(x, 8, cw, len);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x + cw - 1.5, 8, 1.5, len);
      x += cw;
    }
    g.fillStyle = 'rgb(180,180,184)';
    g.fillRect(0, 0, w, 8);
  });
}

/** Screen content: 'desk' (office windows), 'game' (PC방), 'tv', 'slides', 'menu'. */
export function screen(kind = 'desk') {
  return face(256, 160, (g, w, h) => {
    if (kind === 'game') {
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, rgb(pick([[90, 140, 220], [220, 120, 80], [60, 60, 120]])));
      sky.addColorStop(1, rgb([40, 60, 40]));
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      for (let k = 0; k < 14; k++) {
        g.fillStyle = rgb(pick([[60, 90, 60], [120, 110, 90], [40, 40, 50], [200, 190, 160]]));
        g.fillRect(rnd() * w, h * (0.4 + rnd() * 0.5), 20 + rnd() * 60, h);
      }
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(8, h - 24, 70, 14);
      g.fillStyle = 'rgb(200,40,40)';
      g.fillRect(10, h - 22, 40, 4);
    } else if (kind === 'tv') {
      g.fillStyle = rgb(pick([[70, 110, 150], [150, 110, 80], [60, 120, 80]]));
      g.fillRect(0, 0, w, h);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = rgb(pick([[220, 200, 180], [40, 40, 50], [180, 60, 60], [240, 240, 240]]), 0.9);
        g.fillRect(rnd() * w, rnd() * h, 30 + rnd() * 70, 20 + rnd() * 60);
      }
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.fillRect(16, h - 26, w * 0.6, 10);
    } else if (kind === 'slides') {
      g.fillStyle = 'rgb(245,245,245)';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgb(30,70,140)';
      g.fillRect(0, 0, w, 26);
      for (let k = 0; k < 5; k++) {
        g.fillStyle = 'rgb(60,60,60)';
        g.fillRect(20, 40 + k * 20, 60 + rnd() * 120, 6);
      }
    } else {
      g.fillStyle = rgb(pick([[230, 234, 240], [40, 70, 120], [245, 245, 245]]));
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgb(40,90,170)';
      g.fillRect(0, 0, w, 10);
      for (let k = 0; k < 8; k++) {
        g.fillStyle = `rgba(40,40,40,${0.3 + rnd() * 0.4})`;
        g.fillRect(14 + rnd() * 30, 20 + k * 16, 40 + rnd() * 150, 5);
      }
      g.fillStyle = 'rgb(220,225,232)';
      g.fillRect(0, h - 10, w, 10);
    }
  });
}

/** Whiteboard with marker scribbles (no legible writing). */
export function whiteboard() {
  return face(512, 256, (g, w, h) => {
    g.fillStyle = 'rgb(246,246,244)';
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 9; k++) {
      g.strokeStyle = pick(['rgba(20,40,120,0.7)', 'rgba(20,20,20,0.7)', 'rgba(170,30,30,0.6)']);
      g.lineWidth = 2;
      g.beginPath();
      let x = 20 + rnd() * 60;
      const y = 24 + k * 24;
      g.moveTo(x, y);
      const end = x + 80 + rnd() * 300;
      while (x < end) {
        x += 3 + rnd() * 5;
        g.lineTo(x, y + (rnd() - 0.5) * 9);
      }
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.04)';
    g.fillRect(w * 0.55, 10, w * 0.4, h * 0.6);
    g.strokeStyle = 'rgb(170,172,176)';
    g.lineWidth = 8;
    g.strokeRect(0, 0, w, h);
  });
}

/** Posters / notices: blocks of colour and pseudo-text lines (no real words or brands). */
export function poster(bg) {
  return face(256, 360, (g, w, h) => {
    g.fillStyle = rgb(bg ?? pick([[245, 240, 230], [30, 60, 120], [240, 200, 70], [200, 60, 60], [250, 250, 250]]));
    g.fillRect(0, 0, w, h);
    g.fillStyle = rgb(pick([[30, 30, 30], [250, 250, 250], [200, 40, 40], [30, 80, 160]]));
    g.fillRect(20, 24, w - 40, 40);
    g.fillStyle = rgb(pick(PACK), 0.9);
    g.fillRect(20, 84, w - 40, 130);
    for (let k = 0; k < 6; k++) {
      g.fillStyle = 'rgba(40,40,40,0.6)';
      g.fillRect(20, 232 + k * 18, 60 + rnd() * (w - 90), 6);
    }
  });
}

/** Menu board: dark ground with rows of pale item lines and food photo squares. */
export function menuBoard(light = false) {
  return face(512, 192, (g, w, h) => {
    g.fillStyle = light ? 'rgb(245,240,228)' : 'rgb(28,26,24)';
    g.fillRect(0, 0, w, h);
    for (let col = 0; col < 3; col++) {
      for (let r = 0; r < 5; r++) {
        g.fillStyle = light ? 'rgba(40,30,20,0.75)' : 'rgba(240,235,220,0.85)';
        g.fillRect(14 + col * 170, 18 + r * 32, 70 + rnd() * 50, 7);
        g.fillStyle = light ? 'rgba(170,40,30,0.8)' : 'rgba(250,200,90,0.85)';
        g.fillRect(130 + col * 170, 18 + r * 32, 24, 7);
      }
    }
    for (let k = 0; k < 4; k++) {
      g.fillStyle = rgb(pick([[190, 90, 40], [220, 170, 90], [150, 40, 30], [230, 210, 160]]));
      g.fillRect(16 + k * 124, h - 34, 60, 26);
    }
  });
}

/** Mirror: cool grey gradient with a faint reflected room. */
export function mirror() {
  return face(128, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, 'rgb(200,206,210)');
    gr.addColorStop(0.5, 'rgb(150,156,162)');
    gr.addColorStop(1, 'rgb(186,192,198)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(80,70,60,0.25)';
    g.fillRect(w * 0.2, h * 0.5, w * 0.5, h * 0.5);
    g.fillStyle = 'rgba(255,255,255,0.2)';
    g.fillRect(w * 0.1, 0, w * 0.08, h);
  });
}

/** Framed picture (landscape / abstract). */
export function picture() {
  return face(256, 192, (g, w, h) => {
    g.fillStyle = 'rgb(240,236,226)';
    g.fillRect(0, 0, w, h);
    const sky = g.createLinearGradient(0, 16, 0, h - 16);
    sky.addColorStop(0, rgb(pick([[150, 180, 210], [230, 200, 150], [200, 210, 200]])));
    sky.addColorStop(1, rgb(pick([[80, 110, 70], [120, 90, 60], [60, 80, 110]])));
    g.fillStyle = sky;
    g.fillRect(16, 16, w - 32, h - 32);
    g.fillStyle = 'rgba(40,50,40,0.6)';
    g.beginPath();
    g.moveTo(16, h - 60);
    for (let x = 16; x <= w - 16; x += 20) g.lineTo(x, h - 60 - rnd() * 50);
    g.lineTo(w - 16, h - 16);
    g.lineTo(16, h - 16);
    g.fill();
  });
}

/** Cardboard boxes / storage. */
export function cardboard() {
  return face(128, 128, (g, w, h) => {
    g.fillStyle = 'rgb(180,140,95)';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,90,50,0.5)';
    g.fillRect(0, h * 0.45, w, 10);
    g.fillStyle = 'rgba(40,40,40,0.6)';
    g.fillRect(16, 20, 40, 6);
  });
}

/** Leaves for potted plants and hanging greenery. */
export function leaves() {
  return face(128, 128, (g, w, h) => {
    g.fillStyle = 'rgb(46,80,40)';
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 90; k++) {
      g.fillStyle = rgb(pick([[60, 110, 50], [90, 140, 60], [40, 70, 35], [110, 150, 80]]));
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 6, 8 + rnd() * 10, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Bedding: a duvet with a quiet print. */
export function bedding() {
  const base = pick([[236, 232, 224], [200, 210, 225], [230, 214, 200], [210, 220, 205], [240, 240, 240]]);
  return face(256, 256, (g, w, h) => {
    g.fillStyle = rgb(base);
    g.fillRect(0, 0, w, h);
    const ink = rgb(base, 0.8);
    g.fillStyle = ink;
    if (rnd() < 0.5) for (let x = 0; x < w; x += 24) g.fillRect(x, 0, 8, h);
    else for (let k = 0; k < 40; k++) g.fillRect(rnd() * w, rnd() * h, 6, 6);
    grain(g, w, h, 8);
  });
}

/** Window blinds / roll screen (the backs of window coverings seen inside other rooms). */
export function blinds() {
  return face(128, 256, (g, w, h) => {
    g.fillStyle = 'rgb(225,220,208)';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(0, y, w, 2);
    }
  });
}
