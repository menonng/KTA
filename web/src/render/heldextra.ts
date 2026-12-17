// Things swung and thrown (play/acts.ts, play/throw.ts): a baseball bat, a scaffold pipe, a furled
// clear vinyl umbrella (the convenience-store kind), a hand grenade, a petrol bomb in a soju
// bottle, an empty soju bottle and a stone. Built in code the first time one is held or thrown,
// each with its own painted texture. Shapes are estimates from common knowledge of the objects
// (no measured reference): a 33-inch wooden bat, a 48.6 mm galvanised scaffold tube cut to 0.9 m,
// a 360 ml soju bottle about 0.22 m tall.
import * as THREE from 'three';
import { canvasTexture } from './bmtex';
import type { WeaponId } from '../play/arsenal';

let MATS: Record<string, THREE.MeshStandardMaterial> | null = null;
const rnd = (() => {
  let s = 99173;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
})();

function mats() {
  if (MATS) return MATS;
  // Ash wood: pale straw with long dark grain, the brand-free burn mark of a cheap bat.
  const wood = canvasTexture(64, 256, (g) => {
    g.fillStyle = '#c9a874';
    g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * 64;
      g.strokeStyle = `rgba(${90 + rnd() * 40},${60 + rnd() * 25},${30 + rnd() * 20},${0.15 + rnd() * 0.3})`;
      g.lineWidth = 0.5 + rnd() * 1.5;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + (rnd() - 0.5) * 8, 80, x + (rnd() - 0.5) * 8, 170, x + (rnd() - 0.5) * 6, 256);
      g.stroke();
    }
    // grip tape wound round the handle end (v near 1: the knob end)
    for (let y = 206; y < 256; y += 5) {
      g.fillStyle = y % 10 ? '#1d1d1f' : '#2a2a2d';
      g.fillRect(0, y, 64, 5);
    }
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(0,0,0,${rnd() * 0.08})`;
      g.fillRect(rnd() * 64, rnd() * 206, 2, 1);
    }
  });
  // Galvanised steel: spangled grey, a few rust blooms and scuffs.
  const zinc = canvasTexture(128, 64, (g) => {
    g.fillStyle = '#9ea3a6';
    g.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '230,235,238' : '70,75,80'},${0.08 + rnd() * 0.12})`;
      const r = 2 + rnd() * 6, cx = rnd() * 128, cy = rnd() * 64;
      g.beginPath();
      g.moveTo(cx + r, cy);
      for (let k = 1; k < 6; k++) g.lineTo(cx + Math.cos(k * 1.05) * r * (0.6 + rnd() * 0.6), cy + Math.sin(k * 1.05) * r * (0.6 + rnd() * 0.6));
      g.fill();
    }
    for (let i = 0; i < 14; i++) {
      g.fillStyle = `rgba(${130 + rnd() * 40},${60 + rnd() * 20},20,${0.3 + rnd() * 0.4})`;
      g.beginPath();
      g.arc(rnd() * 128, rnd() * 64, 1 + rnd() * 4, 0, Math.PI * 2);
      g.fill();
    }
  });
  // Clear vinyl canopy furled round the shaft: milky folds, a white snap strap.
  const vinyl = canvasTexture(128, 64, (g) => {
    g.fillStyle = '#d8dde0';
    g.fillRect(0, 0, 128, 64);
    for (let x = 0; x < 128; x += 8) {
      const gr = g.createLinearGradient(x, 0, x + 8, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0.5)');
      gr.addColorStop(0.5, 'rgba(150,160,168,0.35)');
      gr.addColorStop(1, 'rgba(255,255,255,0.4)');
      g.fillStyle = gr;
      g.fillRect(x, 0, 8, 64);
    }
    g.fillStyle = '#f4f4f2';
    g.fillRect(0, 26, 128, 6);
  });
  // Olive drab grenade body: a pressed segment grid, a stencilled lot line, the yellow band.
  const olive = canvasTexture(128, 64, (g) => {
    g.fillStyle = '#4c5131';
    g.fillRect(0, 0, 128, 64);
    g.strokeStyle = 'rgba(20,22,12,0.55)';
    g.lineWidth = 1.5;
    for (let x = 0; x <= 128; x += 16) g.strokeRect(x, 0, 0.1, 64);
    for (let y = 0; y <= 64; y += 12) g.strokeRect(0, y, 128, 0.1);
    g.fillStyle = '#c9a933';
    g.fillRect(0, 4, 128, 3);
    g.fillStyle = 'rgba(230,226,200,0.8)';
    g.font = 'bold 8px monospace';
    g.fillText('KG-14 LOT 3-22', 6, 40);
  });
  // Soju bottle green glass, a paper label (the parody brand 참아슬, docs/brand-bible.md).
  const glass = canvasTexture(128, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, '#1f5a3a');
    gr.addColorStop(0.35, '#4f9b6c');
    gr.addColorStop(0.5, '#8fd0a4');
    gr.addColorStop(0.65, '#3f8a5c');
    gr.addColorStop(1, '#1a4a30');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#f2f0e6';
    g.fillRect(0, 54, 128, 40);
    g.fillStyle = '#2b5f86';
    g.font = 'bold 18px sans-serif';
    g.fillText('참아슬', 34, 80);
    g.fillStyle = '#6aa0c4';
    g.fillRect(0, 88, 128, 3);
  });
  // A rag stuffed in the neck: dirty cotton, petrol stains.
  const rag = canvasTexture(64, 64, (g) => {
    g.fillStyle = '#cfc4ab';
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(${80 + rnd() * 50},${60 + rnd() * 30},30,${0.1 + rnd() * 0.25})`;
      g.beginPath();
      g.arc(rnd() * 64, rnd() * 64, 2 + rnd() * 8, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(120,100,70,0.5)';
    for (let y = 2; y < 64; y += 4) g.strokeRect(0, y, 64, 0.1);
  });
  // A stone off a broken kerb: grey granite speckle.
  const stone = canvasTexture(64, 64, (g) => {
    g.fillStyle = '#86837d';
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 700; i++) {
      const k = rnd();
      g.fillStyle = k < 0.4 ? 'rgba(30,30,32,0.5)' : k < 0.8 ? 'rgba(220,215,205,0.45)' : 'rgba(140,110,90,0.5)';
      g.fillRect(rnd() * 64, rnd() * 64, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
  });
  // Black moulded plastic (umbrella handle, grenade lever's pin ring).
  const plastic = canvasTexture(32, 32, (g) => {
    g.fillStyle = '#1b1c1e';
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = `rgba(255,255,255,${rnd() * 0.06})`;
      g.fillRect(rnd() * 32, rnd() * 32, 1, 1);
    }
  });
  MATS = {
    wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55 }),
    zinc: new THREE.MeshStandardMaterial({ map: zinc, roughness: 0.45, metalness: 0.7 }),
    vinyl: new THREE.MeshStandardMaterial({ map: vinyl, roughness: 0.35 }),
    olive: new THREE.MeshStandardMaterial({ map: olive, roughness: 0.7, metalness: 0.2 }),
    glass: new THREE.MeshStandardMaterial({ map: glass, roughness: 0.12, metalness: 0.1 }),
    rag: new THREE.MeshStandardMaterial({ map: rag, roughness: 0.95 }),
    stone: new THREE.MeshStandardMaterial({ map: stone, roughness: 0.92 }),
    plastic: new THREE.MeshStandardMaterial({ map: plastic, roughness: 0.6 }),
  };
  return MATS;
}

/** A lathe along +z from the hand (z = 0) out: profile as [z, radius] pairs. */
function lathe(profile: [number, number][], m: THREE.Material, seg = 12) {
  const pts = profile.map(([z, r]) => new THREE.Vector2(r, z));
  const geo = new THREE.LatheGeometry(pts, seg).rotateX(Math.PI / 2);
  return new THREE.Mesh(geo, m);
}

/** A model of `w` (origin at the hand, along +z), or null for weapons drawn elsewhere. */
export function extraModel(w: WeaponId): THREE.Group | null {
  const m = mats();
  const g = new THREE.Group();
  switch (w) {
    case 'bat': {
      // knob at the hand end (z just behind 0), tapering handle, swelling barrel, rounded end; 0.84 m
      const p: [number, number][] = [[-0.09, 0], [-0.09, 0.022], [-0.075, 0.026], [-0.06, 0.014], [0.1, 0.013], [0.3, 0.018], [0.5, 0.028], [0.66, 0.033], [0.73, 0.033], [0.75, 0.028], [0.755, 0]];
      // flip v so the tape lands on the handle (v = 1 at the knob)
      const mesh = lathe(p, m.wood);
      const uv = mesh.geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
      g.add(mesh);
      break;
    }
    case 'pipe': {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0243, 0.0243, 0.9, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.33), m.zinc);
      const cap = new THREE.Mesh(new THREE.RingGeometry(0.019, 0.0243, 12).translate(0, 0, 0.78), m.zinc);
      g.add(tube, cap);
      break;
    }
    case 'umbrella': {
      // J handle at the hand, shaft, furled canopy, ferrule
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 10, Math.PI).rotateY(Math.PI / 2).translate(0, -0.045, -0.06), m.plastic);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.82, 6).rotateX(Math.PI / 2).translate(0, 0, 0.33), m.zinc);
      const canopy = lathe([[0.2, 0.008], [0.28, 0.035], [0.55, 0.03], [0.72, 0.014], [0.76, 0.006]], m.vinyl, 8);
      g.add(hook, shaft, canopy);
      break;
    }
    case 'grenade': {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 8).scale(1, 1, 1.25).translate(0, 0, 0.04), m.olive);
      const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.025, 8).translate(0, 0.043, 0.04), m.zinc);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.07).translate(0.0, 0.05, 0.02), m.zinc);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0022, 4, 10).translate(0.02, 0.05, 0.05), m.zinc);
      g.add(body, fuse, lever, ring);
      break;
    }
    case 'molotov':
    case 'bottle': {
      // 360 ml soju bottle: body, shoulder, neck (the hand on the neck for a throw)
      const p: [number, number][] = [[-0.16, 0], [-0.16, 0.031], [-0.03, 0.031], [-0.0, 0.022], [0.03, 0.012], [0.06, 0.012], [0.065, 0.014], [0.07, 0]];
      g.add(lathe(p, m.glass, 12));
      if (w === 'molotov') {
        const cloth = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.08, 6).rotateX(Math.PI / 2).translate(0, 0, 0.1), m.rag);
        g.add(cloth);
      }
      break;
    }
    case 'brick': {
      const geo = new THREE.IcosahedronGeometry(0.05, 0).scale(1.2, 0.8, 1);
      const pos = geo.getAttribute('position');
      for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) * (0.85 + rnd() * 0.3), pos.getY(i) * (0.85 + rnd() * 0.3), pos.getZ(i));
      geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, m.stone));
      break;
    }
    default:
      return null;
  }
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  return g;
}
