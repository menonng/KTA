// What the protagonist wears from his bag (play/use.ts): a top recolours the model's tank top
// and paints sleeves over the bare arms (the HERO_TOP uniforms in render/humans.ts, no new
// geometry); a cap is a small mesh hung on the head bone. Loaded with the first thing worn.
import * as THREE from 'three';
import { HERO_TOP, type People } from './humans';
import type { Good, Top } from '../play/goods';

const STYLE: Record<Top, number> = { tee: 1, knit: 2, shirt: 3, hoodie: 4, vest: 5 };

/** A six-panel cap's cloth: panel seams, top button, a small stitched mark, the sweatband line. */
function capTexture(col: string, col2: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = col;
  c.fillRect(0, 0, 128, 128);
  // Twill: fine diagonal threads.
  c.globalAlpha = 0.08;
  c.strokeStyle = '#000';
  for (let i = -128; i < 128; i += 3) {
    c.beginPath();
    c.moveTo(i, 128);
    c.lineTo(i + 128, 0);
    c.stroke();
  }
  c.globalAlpha = 1;
  // Seams (sphere u: six panels), double stitched.
  for (let k = 0; k < 6; k++) {
    const x = (k / 6) * 128;
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(x - 1, 0, 2, 128);
    c.fillStyle = 'rgba(255,255,255,0.12)';
    c.fillRect(x + 2, 0, 1, 128);
    c.fillRect(x - 3, 0, 1, 128);
    // Eyelet halfway up each panel.
    c.fillStyle = 'rgba(0,0,0,0.5)';
    c.beginPath();
    c.arc(x + 128 / 12, 40, 1.6, 0, Math.PI * 2);
    c.fill();
  }
  // Crown button (v = 0 at the top of the hemisphere's texture).
  c.fillStyle = col;
  c.fillRect(0, 0, 128, 5);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.fillRect(0, 5, 128, 1);
  // Front mark (u = 0.25 faces +z with three's sphere seam at -x): an abstract stitched arc.
  c.strokeStyle = col2;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(32, 88, 9, Math.PI * 1.05, Math.PI * 1.95);
  c.stroke();
  c.beginPath();
  c.moveTo(24, 96);
  c.lineTo(40, 96);
  c.stroke();
  // Lower edge band.
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.fillRect(0, 120, 128, 8);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The brim: a stiff half ellipse, a little curved down at the sides, stitched rings on top. */
function brimTexture(col: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = col;
  c.fillRect(0, 0, 64, 64);
  c.strokeStyle = 'rgba(0,0,0,0.3)';
  c.lineWidth = 1;
  for (let r = 1; r <= 4; r++) {
    c.beginPath();
    c.ellipse(32, 0, 30 - r * 5, 60 - r * 10, 0, 0, Math.PI);
    c.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function brimGeometry(): THREE.BufferGeometry {
  // Half ellipse in x (half width 0.09) and z (reach 0.075), bent down 1.5 cm at the sides.
  const seg = 14, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  pos.push(0, 0, 0);
  uv.push(0.5, 0);
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI;
    const x = Math.cos(a) * 0.092, z = Math.sin(a) * 0.075;
    pos.push(x, -0.016 * (x / 0.092) ** 2, z);
    uv.push(0.5 + Math.cos(a) * 0.5, Math.sin(a));
  }
  for (let i = 1; i <= seg; i++) idx.push(0, i + 1, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export class Outfit {
  private cap: THREE.Group | null = null;
  private capId = '';
  private base = new THREE.Matrix4();
  private m = new THREE.Matrix4();

  constructor(private people: People, private scene: THREE.Scene) {
    // The cap sits on the crown: from the rest eye point up and back (the head bone is 5).
    const { eye } = people.heroRest();
    this.base.makeTranslation(eye.x, eye.y + 0.042, eye.z - 0.075);
  }

  /** Wear a top (null: back to the model's own tank top). */
  top(g: Good | null) {
    if (!g?.top) {
      HERO_TOP.uTop.value.set(0, 0, 0, 0);
      return;
    }
    const c = new THREE.Color(g.col);
    HERO_TOP.uTop.value.set(c.r, c.g, c.b, STYLE[g.top]);
    const c2 = g.col2 ? new THREE.Color(g.col2) : new THREE.Color(0, 0, 0);
    HERO_TOP.uTop2.value.set(c2.r, c2.g, c2.b);
  }

  /** Put a cap on (null: take it off). */
  hat(g: Good | null) {
    if (this.cap && (!g || g.id !== this.capId)) {
      this.scene.remove(this.cap);
      this.cap.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.MeshStandardMaterial).map?.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      this.cap = null;
      this.capId = '';
    }
    if (!g || this.cap) return;
    const grp = new THREE.Group();
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: capTexture(g.col, g.col2 ?? '#ffffff'), roughness: 0.92 }),
    );
    // Rounder at the back, higher at the front panels; three's sphere puts u = 0.25 at +z.
    crown.scale.set(1.0, 0.82, 1.1);
    const brim = new THREE.Mesh(brimGeometry(), new THREE.MeshStandardMaterial({ map: brimTexture(g.col), roughness: 0.85, side: THREE.DoubleSide }));
    brim.position.set(0, 0.004, 0.088);
    brim.rotation.x = -0.12;
    grp.add(crown, brim);
    grp.matrixAutoUpdate = false;
    for (const o of [crown, brim]) {
      o.castShadow = true;
      o.updateMatrix();
    }
    this.scene.add(grp);
    this.cap = grp;
    this.capId = g.id;
  }

  /** Each frame after the people are drawn: the cap follows the head. */
  update() {
    const cap = this.cap;
    if (!cap) return;
    if (!this.people.heroBone(5, this.m)) {
      cap.visible = false;
      return;
    }
    cap.visible = true;
    cap.matrix.multiplyMatrices(this.m, this.base);
    cap.matrixWorldNeedsUpdate = true;
  }
}
