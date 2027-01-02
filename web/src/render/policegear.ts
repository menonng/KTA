// Police gear in the world: the patrol helicopter (rotors, searchlight at night), body-armour
// pickups, taser wires and muzzle flashes / tracers. Every surface carries a texture: canvas
// liveries for the helicopter and vest, the shared material detail for the rest.
import * as THREE from 'three';
import { leanShadowMap } from './depthonly';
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

/** Korean police helicopter livery: white upper body, navy lower band, blue stripe, 경찰 lettering. */
function heliTex() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#eef0f2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d2c55';
    g.fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle = '#2f6fd6';
    g.fillRect(0, h * 0.55, w, h * 0.06);
    g.fillStyle = '#1d2c55';
    g.font = 'bold 64px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('경 찰', w * 0.5, h * 0.33);
    g.font = 'bold 26px sans-serif';
    g.fillText('POLICE', w * 0.5, h * 0.47);
    // Panel seams and grime.
    g.strokeStyle = 'rgba(40,45,55,0.35)';
    g.lineWidth = 2;
    for (const x of [0.18, 0.36, 0.64, 0.82]) {
      g.beginPath();
      g.moveTo(x * w, 0);
      g.lineTo(x * w, h);
      g.stroke();
    }
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(60,55,50,${Math.random() * 0.05})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 3);
    }
  });
}

/** Tactical vest: dark navy fabric weave with straps, pockets and a reflective 경찰 patch. */
function vestTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1e2633';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.02})`;
      g.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 3) {
      g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.04})`;
      g.fillRect(x, 0, 1, h);
    }
    // MOLLE straps.
    g.fillStyle = '#121822';
    for (let y = 120; y < 230; y += 22) g.fillRect(20, y, w - 40, 8);
    // Pockets.
    g.fillStyle = '#263041';
    g.fillRect(30, 150, 50, 60);
    g.fillRect(w - 80, 150, 50, 60);
    // Patch.
    g.fillStyle = '#c9ccd0';
    g.fillRect(150, 100, 70, 34);
    g.fillStyle = '#1d2c55';
    g.font = 'bold 24px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('방탄', 185, 118);
  });
}

export class PoliceGear {
  readonly group = new THREE.Group();
  readonly heli: THREE.Group;
  private rotor: THREE.Object3D;
  private tail: THREE.Object3D;
  private spot: THREE.SpotLight;
  private beam: THREE.Mesh;
  private vests: THREE.Group[] = [];
  private wires: THREE.LineSegments;
  private tracer: THREE.LineSegments;
  private flash: THREE.Mesh;
  private flashT = 0;
  private tracerT = 0;

  constructor(scene: THREE.Scene, vestSpots: { x: number; z: number; y: number }[]) {
    scene.add(this.group);
    // ---- helicopter (light utility type), metres; nose along +z.
    const heli = (this.heli = new THREE.Group());
    const body = detail(new THREE.MeshStandardMaterial({ map: heliTex(), roughness: 0.45, metalness: 0.3 }), { kind: 'paint', scale: 1.5, amount: 0.5 });
    const dark = detail(new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.6, metalness: 0.4 }), { kind: 'paint', scale: 2 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x1a2a33, roughness: 0.05, metalness: 0.8, transparent: true, opacity: 0.75 });
    const cab = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14).scale(1.05, 1.0, 1.9), body);
    cab.position.set(0, 1.4, 0.3);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45).scale(0.95, 0.85, 1.2), glass);
    canopy.rotation.x = Math.PI * 0.42;
    canopy.position.set(0, 1.55, 1.25);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 5.2, 10).rotateX(Math.PI / 2), body);
    boom.position.set(0, 1.7, -3.5);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.7), body);
    fin.position.set(0, 2.2, -5.9);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.4), body);
    stab.position.set(0, 1.75, -5.3);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.5, 8), dark);
    mast.position.set(0, 2.55, 0);
    heli.add(cab, canopy, boom, fin, stab, mast);
    // Skids.
    for (const sx of [-0.85, 0.85]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6).rotateX(Math.PI / 2), dark);
      skid.position.set(sx, 0.05, 0.2);
      heli.add(skid);
      for (const z of [-0.6, 1.0]) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6), dark);
        st.position.set(sx * 0.85, 0.35, z);
        st.rotation.z = sx * 0.3;
        heli.add(st);
      }
    }
    // Main rotor (blur disc + four blades) and tail rotor.
    const rotor = (this.rotor = new THREE.Group());
    rotor.position.set(0, 2.85, 0);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 5.2).translate(0, 0, 2.6), dark);
      b.rotation.y = (i * Math.PI) / 2;
      rotor.add(b);
    }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    rotor.add(disc);
    const tail = (this.tail = new THREE.Group());
    tail.position.set(0.12, 2.2, -5.95);
    for (let i = 0; i < 2; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.1, 0.12), dark);
      b.rotation.x = (i * Math.PI) / 2;
      tail.add(b);
    }
    heli.add(rotor, tail);
    // Searchlight under the nose (a spot and a faint visible beam).
    this.spot = new THREE.SpotLight(0xfff6e0, 0, 120, 0.2, 0.5, 1.2);
    this.spot.position.set(0, 0.6, 1.6);
    // No shadow of its own (it shines through roofs and awnings): a shadowed spot gives every lit program one more texture, and the
    // ground's and the walls' fragment stages already hold the 16 a graphics card takes under Direct3D. With it they did not link
    // there (no ground, 'useProgram: program not valid'; 2027-01-02). Before it casts one again, a texture must go from those two.
    heli.add(this.spot, this.spot.target);
    this.beam = new THREE.Mesh(
      new THREE.ConeGeometry(4, 40, 24, 1, true).translate(0, -20, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    this.beam.position.copy(this.spot.position);
    heli.add(this.beam);
    heli.visible = false;
    heli.traverse((o) => ((o as THREE.Mesh).castShadow = true));
    this.group.add(heli);

    // ---- body armour pickups
    const vm = detail(new THREE.MeshStandardMaterial({ map: vestTex(), roughness: 0.85 }), { kind: 'wood', scale: 8, amount: 0.4 });
    const ring = new THREE.MeshBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: 0.6, toneMapped: false });
    for (const s of vestSpots) {
      const g = new THREE.Group();
      // Vest silhouette: shoulder straps, arm holes and a V neck, extruded to the panel's thickness.
      const sh = new THREE.Shape();
      sh.moveTo(-0.27, 0);
      sh.lineTo(0.27, 0);
      sh.lineTo(0.27, 0.42);
      sh.quadraticCurveTo(0.2, 0.46, 0.19, 0.6);
      sh.lineTo(0.19, 0.7);
      sh.lineTo(0.1, 0.7);
      sh.lineTo(0.0, 0.5);
      sh.lineTo(-0.1, 0.7);
      sh.lineTo(-0.19, 0.7);
      sh.lineTo(-0.19, 0.6);
      sh.quadraticCurveTo(-0.2, 0.46, -0.27, 0.42);
      sh.closePath();
      const vg = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 6 });
      vg.translate(0, 0, -0.1);
      // Planar UVs over the front (the shape's x, y in metres → texture 0..1).
      const uv = vg.getAttribute('uv') as THREE.BufferAttribute, pos = vg.getAttribute('position') as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (pos.getX(k) + 0.3) / 0.6, pos.getY(k) / 0.72);
      const torso = new THREE.Mesh(vg, vm);
      torso.position.y = 0.6;
      g.add(torso);
      const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 32).rotateX(-Math.PI / 2), ring);
      r.position.y = 0.04;
      g.add(r);
      g.position.set(s.x, s.y, s.z);
      this.vests.push(g);
      this.group.add(g);
    }

    // ---- taser wires, tracers, muzzle flash
    this.wires = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)), new THREE.LineBasicMaterial({ color: 0xd9e6ff, transparent: true, opacity: 0.9 }));
    this.wires.frustumCulled = false;
    this.wires.visible = false;
    this.tracer = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0.8, toneMapped: false }));
    this.tracer.frustumCulled = false;
    this.tracer.visible = false;
    this.flash = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false }));
    this.flash.visible = false;
    this.group.add(this.wires, this.tracer, this.flash);
  }

  /** Vest `i` taken (hidden) or back. */
  setVest(i: number, on: boolean) {
    if (this.vests[i]) this.vests[i].visible = on;
  }

  /** Taser wires from an officer's hand to the player (or null to hide). */
  setWires(a: THREE.Vector3 | null, b?: THREE.Vector3) {
    this.wires.visible = !!a;
    if (!a || !b) return;
    const p = this.wires.geometry.getAttribute('position') as THREE.BufferAttribute;
    p.setXYZ(0, a.x - 0.03, a.y, a.z);
    p.setXYZ(1, b.x - 0.05, b.y + 0.1, b.z);
    p.setXYZ(2, a.x + 0.03, a.y, a.z);
    p.setXYZ(3, b.x + 0.05, b.y - 0.15, b.z);
    p.needsUpdate = true;
  }

  /** A shot: flash at the muzzle, a tracer to where it went. */
  shot(from: THREE.Vector3, to: THREE.Vector3, live: boolean) {
    this.flash.position.copy(from);
    this.flash.visible = true;
    this.flashT = 0.06;
    if (live) {
      const p = this.tracer.geometry.getAttribute('position') as THREE.BufferAttribute;
      p.setXYZ(0, from.x, from.y, from.z);
      p.setXYZ(1, to.x, to.y, to.z);
      p.needsUpdate = true;
      this.tracer.visible = true;
      this.tracerT = 0.05;
    }
  }

  update(dt: number, t: number, heli: { x: number; y: number; z: number; yaw: number; tx: number; ty: number; tz: number } | null, night: number) {
    for (const v of this.vests) {
      v.rotation.y = t * 1.5;
      v.children[0].position.y = 0.6 + Math.sin(t * 2.5) * 0.06;
    }
    this.flashT -= dt;
    this.tracerT -= dt;
    this.flash.visible = this.flashT > 0;
    this.tracer.visible = this.tracerT > 0;
    const h = this.heli;
    h.visible = !!heli;
    if (!heli) {
      this.spot.intensity = 0;
      return;
    }
    h.position.set(heli.x, heli.y, heli.z);
    h.rotation.set(0.12, heli.yaw, Math.sin(t * 0.7) * 0.04);
    this.rotor.rotation.y += dt * 40;
    this.tail.rotation.x += dt * 60;
    // The searchlight points at the player (on at night).
    this.spot.target.position.set(heli.tx - heli.x, heli.ty - heli.y, heli.tz - heli.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -heli.yaw);
    this.spot.target.position.add(this.spot.position);
    this.spot.intensity = night * 700;
    const bm = this.beam.material as THREE.MeshBasicMaterial;
    bm.opacity = night * 0.025;
    const dir = new THREE.Vector3(heli.tx - heli.x, heli.ty - heli.y, heli.tz - heli.z);
    const len = dir.length();
    this.beam.scale.set(1, len / 40, 1);
    // Point the cone (its -y axis) down the beam, in the helicopter's frame.
    const local = dir.clone().normalize().applyEuler(new THREE.Euler(-0.12, 0, 0)).applyAxisAngle(new THREE.Vector3(0, 1, 0), -heli.yaw);
    this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), local);
  }
}
