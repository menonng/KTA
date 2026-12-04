// The driver's door of the car the protagonist gets into or out of. Cars are drawn as merged
// instanced bodies with no separate doors, so while boarding a stand-in door is laid over the body:
// a dark opening (the cabin seen through the doorway: seat, trim, floor) and the door itself on a
// hinge at its front edge, outer skin in the car's paint with its shut lines and handle, window
// frame and glass above the belt line, and the inner trim panel (armrest, pull, speaker) on the
// side that faces the cabin once it swings open. Every face carries its own texture.
import * as THREE from 'three';
import { detail } from './detail';

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const noise = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number) => {
  for (let i = 0; i < n; i++) {
    const v = Math.random() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${a * Math.random()})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
};

/** Outer skin (tinted by the car colour): light grey panel, shut lines, handle recess, sill dirt. */
function skinTex() {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#e6e6e6';
    g.fillRect(0, 0, w, h);
    // Soft vertical shading (the door's curvature) and the character line.
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.25)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0)');
    gr.addColorStop(0.36, 'rgba(0,0,0,0.12)');
    gr.addColorStop(0.42, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // Shut lines at the edges.
    g.strokeStyle = 'rgba(20,20,22,0.85)';
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
    // Handle (rear end, upper third; u = 0 is the hinge): recess and chrome grip.
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(w * 0.76, h * 0.22, w * 0.16, h * 0.1);
    g.fillStyle = '#b8bcc0';
    g.fillRect(w * 0.77, h * 0.24, w * 0.14, h * 0.05);
    // Key hole and lower road grime.
    g.fillStyle = '#333';
    g.beginPath();
    g.arc(w * 0.8, h * 0.265, 2, 0, Math.PI * 2);
    g.fill();
    const dirt = g.createLinearGradient(0, h * 0.75, 0, h);
    dirt.addColorStop(0, 'rgba(70,60,50,0)');
    dirt.addColorStop(1, 'rgba(70,60,50,0.45)');
    g.fillStyle = dirt;
    g.fillRect(0, h * 0.75, w, h * 0.25);
    noise(g, w, h, 900, 0.08);
  });
}

/** Window: black rubber frame and tinted glass with a sky reflection streak. */
function glassTex() {
  return canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#121416';
    g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#2c3a44');
    gr.addColorStop(0.45, '#1a2329');
    gr.addColorStop(0.5, '#56656f');
    gr.addColorStop(0.56, '#1a2329');
    gr.addColorStop(1, '#10161a');
    g.fillStyle = gr;
    // Glass shape: the front (u = 0, the hinge) slopes with the A-pillar, the rear edge is upright.
    g.beginPath();
    g.moveTo(10, h - 6);
    g.lineTo(w * 0.38, 8);
    g.lineTo(w - 8, 10);
    g.lineTo(w - 8, h - 6);
    g.closePath();
    g.fill();
    noise(g, w, h, 300, 0.05);
  });
}

/** Inner trim panel: dark plastic, fabric insert, armrest with pull and window switches, speaker. */
function trimTex() {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#26272a';
    g.fillRect(0, 0, w, h);
    noise(g, w, h, 1600, 0.12);
    // Fabric insert.
    g.fillStyle = '#3b3a3c';
    g.fillRect(w * 0.12, h * 0.12, w * 0.76, h * 0.26);
    for (let x = w * 0.12; x < w * 0.88; x += 3) {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(x, h * 0.12, 1, h * 0.26);
    }
    // Armrest and pull handle.
    g.fillStyle = '#18191b';
    g.fillRect(w * 0.1, h * 0.42, w * 0.6, h * 0.1);
    g.fillStyle = '#4a4b4e';
    g.fillRect(w * 0.14, h * 0.44, w * 0.12, h * 0.05);
    for (let i = 0; i < 2; i++) {
      g.fillStyle = '#0c0c0d';
      g.fillRect(w * (0.36 + i * 0.07), h * 0.44, w * 0.05, h * 0.04);
    }
    // Inside handle.
    g.fillStyle = '#9a9ea3';
    g.fillRect(w * 0.72, h * 0.3, w * 0.08, h * 0.04);
    // Speaker grille and the door pocket.
    g.fillStyle = '#121213';
    g.beginPath();
    g.arc(w * 0.68, h * 0.72, h * 0.13, 0, Math.PI * 2);
    g.fill();
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        g.fillStyle = 'rgba(80,80,84,0.6)';
        g.fillRect(w * 0.68 - h * 0.09 + c * h * 0.024, h * 0.72 - h * 0.09 + r * h * 0.024, 1.5, 1.5);
      }
    g.fillStyle = '#1b1c1e';
    g.fillRect(w * 0.08, h * 0.82, w * 0.45, h * 0.12);
    g.strokeStyle = '#0a0a0b';
    g.lineWidth = 2;
    g.strokeRect(2, 2, w - 4, h - 4);
  });
}

/** The doorway seen from outside: seat side bolster, B-pillar trim, sill plate and floor mat. */
function openingTex() {
  return canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#0d0e10';
    g.fillRect(0, 0, w, h);
    // Headlining glow at the top, darkness lower down.
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#4a4844');
    gr.addColorStop(0.18, '#1c1c1d');
    gr.addColorStop(1, '#070708');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // Seat: cushion and backrest bolster (rear half of the doorway).
    g.fillStyle = '#2d2c2e';
    g.fillRect(w * 0.08, h * 0.32, w * 0.42, h * 0.38);
    g.fillStyle = '#3a393b';
    g.fillRect(w * 0.12, h * 0.52, w * 0.5, h * 0.14);
    for (let y = h * 0.34; y < h * 0.66; y += 6) {
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(w * 0.08, y, w * 0.42, 1);
    }
    // Steering wheel rim glimpsed at the front.
    g.strokeStyle = '#151516';
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(w * 0.8, h * 0.4, w * 0.06, h * 0.16, 0, 0, Math.PI * 2);
    g.stroke();
    // Sill plate (brushed) and the floor mat.
    g.fillStyle = '#6b6e72';
    g.fillRect(0, h * 0.88, w, h * 0.05);
    g.fillStyle = '#141416';
    g.fillRect(w * 0.3, h * 0.74, w * 0.6, h * 0.13);
    noise(g, w, h, 1200, 0.1);
  });
}

/**
 * Door per car type in the car frame: half-width at the door, sill y, belt y, top of the window
 * frame, hinge z (front edge) and rear edge z. Two-wheelers and the bus have no swinging door.
 */
const DOOR: Partial<Record<number, [number, number, number, number, number, number]>> = {
  0: [0.92, 0.3, 0.94, 1.38, 0.9, -0.24],
  1: [0.79, 0.3, 0.93, 1.44, 0.8, -0.32],
  2: [0.94, 0.42, 1.07, 1.64, 0.98, -0.2],
  3: [0.92, 0.3, 0.94, 1.38, 0.9, -0.24],
  4: [0.87, 0.78, 1.5, 1.98, 2.18, 1.32],
  6: [0.93, 0.3, 0.95, 1.4, 0.92, -0.24],
  7: [0.89, 0.37, 1.0, 1.54, 0.9, -0.22],
  8: [0.98, 0.4, 1.08, 1.72, 1.55, 0.4],
  9: [0.79, 0.32, 0.98, 1.62, 0.66, -0.42],
};

export const hasDoor = (t: number) => DOOR[t] !== undefined;

export class CarDoor {
  readonly group = new THREE.Group();
  private hinge = new THREE.Group();
  private skin: THREE.Mesh;
  private glass: THREE.Mesh;
  private opening: THREE.Mesh;
  private paint: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    this.group.visible = false;
    this.paint = detail(new THREE.MeshStandardMaterial({ map: skinTex(), roughness: 0.35, metalness: 0.25 }), { kind: 'paint', scale: 2, amount: 0.25 });
    const trim = detail(new THREE.MeshStandardMaterial({ map: trimTex(), roughness: 0.85 }), { kind: 'plastic', scale: 3 });
    const edge = detail(new THREE.MeshStandardMaterial({ map: trimTex(), roughness: 0.8 }), { kind: 'plastic', scale: 4 });
    const glassM = new THREE.MeshStandardMaterial({ map: glassTex(), roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.9 });
    const openM = new THREE.MeshStandardMaterial({ map: openingTex(), roughness: 0.9 });
    // Unit boxes (x thickness, y height, z length) scaled per type; the hinge is at z = 0, the door runs to -z.
    // Box face order: +x (outer skin), -x (inner trim), +y, -y, +z, -z (edges).
    this.skin = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, -0.5), [this.paint, trim, edge, edge, edge, edge]);
    this.glass = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, -0.5), [glassM, glassM, edge, edge, edge, edge]);
    this.opening = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2).translate(0, 0.5, -0.5), openM);
    this.skin.castShadow = true;
    this.hinge.add(this.skin, this.glass);
    this.group.add(this.hinge, this.opening);
  }

  /**
   * Show the door of car `c` opened by `open` (0 shut … 1 fully open), or hide it (c null).
   * The car's own body shows the shut door, so the stand-in is drawn only while open.
   */
  set(c: { t: number; x: number; z: number; yaw: number; y?: number; color: number; pitch?: number } | null, open: number) {
    const d = c ? DOOR[c.t] : undefined;
    if (!c || !d || open <= 0.001) {
      this.group.visible = false;
      return;
    }
    const [hw, sill, belt, top, hz, rz] = d;
    const len = hz - rz;
    this.group.visible = true;
    this.group.position.set(c.x, c.y ?? 0, c.z);
    this.group.rotation.set(0, c.yaw, 0);
    if (c.pitch) this.group.rotateX(-c.pitch);
    this.paint.color.setHex(c.color);
    this.hinge.position.set(hw - 0.02, 0, hz);
    // Swings outwards about the front edge (left side: +x), up to about 65°.
    const e = open * open * (3 - 2 * open);
    this.hinge.rotation.set(0, -e * 1.13, 0);
    this.skin.scale.set(0.06, belt - sill, len);
    this.skin.position.set(0, sill, 0);
    this.glass.scale.set(0.02, top - belt, len * 0.96);
    this.glass.position.set(0, belt, -len * 0.02);
    this.opening.scale.set(1, top - sill - 0.04, len - 0.04);
    this.opening.position.set(hw + 0.006, sill + 0.02, hz - 0.02);
  }
}
