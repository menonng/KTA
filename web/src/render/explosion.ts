// Explosions: a fireball of additive billboards that swells and burns out in under a second,
// black smoke rolling up for several seconds, debris thrown out and falling back, and a scorch
// mark left on the ground (it weathers away over a couple of minutes; the debris goes too). No
// dynamic light (adding one would recompile every material at the first blast); the fireball's
// brightness reaches the bloom instead. Also draws the C4 charges
// waiting for the detonator, their LEDs blinking.
import * as THREE from 'three';
import { weaponModel } from './handgun';

function radial(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, inner);
  r.addColorStop(1, outer);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  // Lumpy: a few darker blotches so puffs are not perfect discs.
  for (let i = 0; i < 12; i++) {
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.beginPath();
    g.arc(12 + Math.random() * 40, 12 + Math.random() * 40, 4 + Math.random() * 8, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Puff { s: THREE.Sprite; t: number; life: number; v: THREE.Vector3; grow: number; fire: boolean }
interface Bit { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; t: number; floor: number }

export class Blasts {
  private group = new THREE.Group();
  private puffs: Puff[] = [];
  private bits: Bit[] = [];
  private scorch: { m: THREE.Mesh; t: number }[] = [];
  private fireM: THREE.SpriteMaterial;
  private smokeM: THREE.SpriteMaterial;
  private debrisGeo = new THREE.BoxGeometry(0.12, 0.05, 0.18);
  private debrisM = new THREE.MeshStandardMaterial({ color: 0x2b2a27, roughness: 0.8, metalness: 0.4 });
  private scorchM: THREE.MeshBasicMaterial;
  private charges: THREE.Group[] = [];
  private c4: THREE.Group | null = null;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    this.fireM = new THREE.SpriteMaterial({ map: radial('rgba(255,236,190,1)', 'rgba(255,90,10,0)'), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(6, 4, 2.4) });
    this.smokeM = new THREE.SpriteMaterial({ map: radial('rgba(30,28,26,0.9)', 'rgba(30,28,26,0)'), depthWrite: false, transparent: true });
    const sc = document.createElement('canvas');
    sc.width = sc.height = 128;
    const g = sc.getContext('2d')!;
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    r.addColorStop(0, 'rgba(8,7,6,0.92)');
    r.addColorStop(0.6, 'rgba(14,12,10,0.6)');
    r.addColorStop(1, 'rgba(20,18,16,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 30;
      g.strokeStyle = 'rgba(10,9,8,0.4)';
      g.lineWidth = 2 + Math.random() * 3;
      g.beginPath();
      g.moveTo(64, 64);
      g.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d);
      g.stroke();
    }
    const st = new THREE.CanvasTexture(sc);
    st.colorSpace = THREE.SRGBColorSpace;
    this.scorchM = new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  }

  /** A blast at (x, y, z) of radius `r` (m). */
  spawn(x: number, y: number, z: number, r: number) {
    const k = r / 10;
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(this.fireM.clone());
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.2, Math.random() - 0.5).multiplyScalar(7 * k);
      s.position.set(x, y + 0.6, z);
      s.material.rotation = Math.random() * 6.28;
      this.group.add(s);
      this.puffs.push({ s, t: 0, life: 0.45 + Math.random() * 0.45, v, grow: (3 + Math.random() * 3) * k, fire: true });
    }
    for (let i = 0; i < 18; i++) {
      const s = new THREE.Sprite(this.smokeM.clone());
      const v = new THREE.Vector3((Math.random() - 0.5) * 3, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 3).multiplyScalar(k);
      s.position.set(x + (Math.random() - 0.5) * 2, y + 0.8, z + (Math.random() - 0.5) * 2);
      s.material.rotation = Math.random() * 6.28;
      s.material.opacity = 0;
      this.group.add(s);
      this.puffs.push({ s, t: -Math.random() * 0.3, life: 4 + Math.random() * 4, v, grow: (4 + Math.random() * 4) * k, fire: false });
    }
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(this.debrisGeo, this.debrisM);
      m.position.set(x, y + 0.4, z);
      m.castShadow = true;
      const a = Math.random() * Math.PI * 2, sp = (6 + Math.random() * 10) * k;
      this.group.add(m);
      this.bits.push({ m, v: new THREE.Vector3(Math.cos(a) * sp, 5 + Math.random() * 9, Math.sin(a) * sp), w: new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12), t: 0, floor: y + 0.03 });
    }
    // Its own material: each mark fades on its own clock.
    const sc = new THREE.Mesh(this.scorchGeo, this.scorchM.clone());
    sc.rotation.set(-Math.PI / 2, 0, Math.random() * 6.28);
    sc.scale.setScalar(4.5 * k);
    sc.position.set(x, y + 0.02, z);
    this.group.add(sc);
    this.scorch.push({ m: sc, t: 0 });
    if (this.scorch.length > 12) this.dropScorch(this.scorch.shift()!);
  }

  private scorchGeo = new THREE.PlaneGeometry(1, 1);

  private dropScorch(s: { m: THREE.Mesh; t: number }) {
    this.group.remove(s.m);
    (s.m.material as THREE.Material).dispose();
  }

  /** One puff from a damaged engine: 0 grey smoke, 1 black smoke, 2 flames (with smoke above). */
  puff(x: number, y: number, z: number, k: number) {
    if (this.puffs.length > 400) return;
    const fire = k === 2;
    const s = new THREE.Sprite((fire ? this.fireM : this.smokeM).clone());
    s.position.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4);
    s.material.rotation = Math.random() * 6.28;
    if (!fire) s.material.color.setScalar(k === 0 ? 2.4 : 0.8);
    s.material.opacity = 0;
    this.group.add(s);
    const v = new THREE.Vector3((Math.random() - 0.5) * 0.4, fire ? 1.6 : 1.1 + Math.random() * 0.6, (Math.random() - 0.5) * 0.4);
    this.puffs.push({ s, t: 0, life: fire ? 0.5 + Math.random() * 0.3 : 2.5 + Math.random() * 1.5, v, grow: fire ? 0.9 : 2.2, fire });
    if (fire && Math.random() < 0.5) this.puff(x, y + 1, z, 1);
  }

  /** Charges set (positions), drawn with blinking lights. */
  setCharges(list: { x: number; y: number; z: number; yaw: number }[], now: number) {
    this.c4 ??= weaponModel('c4');
    while (this.charges.length < list.length) {
      const g = this.c4!.clone();
      g.scale.setScalar(1.4);
      this.group.add(g);
      this.charges.push(g);
    }
    this.charges.forEach((g, i) => {
      const c = list[i];
      g.visible = !!c;
      if (!c) return;
      g.position.set(c.x, c.y + 0.03, c.z);
      g.rotation.y = c.yaw;
      // The LED (third child) blinks once a second.
      g.children[2].visible = (now / 1000 + i * 0.3) % 1 < 0.2;
    });
  }

  update(dt: number) {
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.t += dt;
      if (p.t < 0) continue;
      const u = p.t / p.life;
      if (u >= 1) {
        this.group.remove(p.s);
        p.s.material.dispose();
        this.puffs.splice(i, 1);
        continue;
      }
      p.s.position.addScaledVector(p.v, dt);
      p.v.multiplyScalar(Math.max(0, 1 - dt * (p.fire ? 4 : 0.6)));
      if (!p.fire) p.v.y += dt * 0.4;
      const sz = p.fire ? 1 + p.grow * Math.sqrt(u) : 1.5 + p.grow * Math.pow(u, 0.6);
      p.s.scale.setScalar(sz);
      p.s.material.opacity = p.fire ? (1 - u) ** 1.5 : Math.min(1, p.t * 3) * (1 - u) * 0.75;
    }
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i];
      b.t += dt;
      if (b.m.position.y > b.floor || b.v.y > 0) {
        b.v.y -= 9.8 * dt;
        b.m.position.addScaledVector(b.v, dt);
        b.m.rotation.x += b.w.x * dt;
        b.m.rotation.y += b.w.y * dt;
        b.m.rotation.z += b.w.z * dt;
        if (b.m.position.y < b.floor) {
          b.m.position.y = b.floor;
          b.v.set(b.v.x * 0.3, Math.abs(b.v.y) > 3 ? -b.v.y * 0.25 : 0, b.v.z * 0.3);
        }
      }
      // Debris lies about for a while, then sinks out of sight and is gone.
      if (b.t > 40) b.m.position.y -= dt * 0.04;
      if (b.t > 45) {
        this.group.remove(b.m);
        this.bits.splice(i, 1);
      }
    }
    // Scorch marks: dark for a minute, then weathering away over the next.
    for (let i = this.scorch.length - 1; i >= 0; i--) {
      const s = this.scorch[i];
      s.t += dt;
      const m = s.m.material as THREE.MeshBasicMaterial;
      m.opacity = 1 - Math.min(1, Math.max(0, (s.t - 60) / 70));
      if (s.t > 130) {
        this.dropScorch(s);
        this.scorch.splice(i, 1);
      }
    }
  }
}
