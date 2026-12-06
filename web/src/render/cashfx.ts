// Dropped cash: a banded wad of notes hovering a hand above the ground and turning slowly, so it
// reads as something to pick up from across the street. The note is our own design (no real
// currency artwork): ochre paper, a guilloche rosette, a blank portrait oval, "오만" in the corner.
import * as THREE from 'three';
import { canvasTexture } from './bmtex';

const MAX = 32;

export class CashFx {
  private mesh: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private s = new THREE.Vector3(1, 1, 1);
  private p = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    const note = canvasTexture(256, 112, (g) => {
      g.fillStyle = '#c9a24f';
      g.fillRect(0, 0, 256, 112);
      g.strokeStyle = 'rgba(96,62,20,0.55)';
      g.lineWidth = 1;
      for (let i = 0; i < 28; i++) {
        g.beginPath();
        g.ellipse(180, 56, 8 + i * 1.6, 44 - i * 1.1, (i * Math.PI) / 28, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = '#e4cf95';
      g.beginPath();
      g.ellipse(74, 56, 30, 40, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#7a5520';
      g.lineWidth = 3;
      g.strokeRect(5, 5, 246, 102);
      g.fillStyle = '#5b3d14';
      g.font = 'bold 26px sans-serif';
      g.fillText('오만', 122, 34);
      g.font = 'bold 20px sans-serif';
      g.fillText('50000', 176, 98);
      // The paper band round the middle.
      g.fillStyle = '#f1ead8';
      g.fillRect(104, 0, 30, 112);
      g.fillStyle = 'rgba(120,40,30,0.75)';
      g.fillRect(104, 48, 30, 5);
    });
    const face = new THREE.MeshStandardMaterial({ map: note, roughness: 0.75, emissive: 0x6b5220, emissiveIntensity: 0.55 });
    const edge = new THREE.MeshStandardMaterial({ color: 0xd9c890, roughness: 0.9, emissive: 0x6b5220, emissiveIntensity: 0.4 });
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.035, 0.088), [edge, edge, face, face, edge, edge], MAX);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    scene.add(this.mesh);
  }

  update(list: readonly { x: number; y: number; z: number; t: number }[], now: number) {
    const n = Math.min(MAX, list.length);
    for (let i = 0; i < n; i++) {
      const c = list[i];
      // Lands with a little hop, then hovers and turns.
      const drop = Math.max(0, 1 - c.t * 2.5);
      this.e.set(0.25, now * 0.0015 + i, 0.12);
      this.p.set(c.x, c.y + 0.22 + 0.04 * Math.sin(now * 0.003 + i) + 0.5 * drop * (1 - drop) * 4, c.z);
      this.m.compose(this.p, this.q.setFromEuler(this.e), this.s);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
