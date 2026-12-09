// 덕수궁's wall and the forecourt of 대한문 (the gate itself is a landmark model).
//
// The wall follows OpenStreetMap's outline (way 26658458, via data/<region>.downtown.json, ODbL),
// open where 대한문 stands in it. As the street photographs show it (Mapillary, CC BY-SA 4.0,
// looked at for the layout only): about 3 m of rough grey stone laid in courses, under a dark grey
// tiled coping with a ridge, the pavement in front of it red clay blocks. Inside the wall the
// palace's ground is decomposed granite (마사토). Before 대한문: a low light granite terrace (월대)
// and gilt posts with coloured ropes across the gate.
import * as THREE from 'three';
import { bmMaterial, canvasTexture } from './bmtex';
import type { DowntownData } from './cheonggye';
import { distToOutline, paintStyle, ST } from './streetstyle';

const H = 2.7; // stone body
const T = 0.9; // thickness at the foot

export function buildDeoksu(d: DowntownData, group: THREE.Group): { obstacles: number[] } {
  const out = { obstacles: [] as number[] };
  const wall = d.deoksu.wall, gate = d.deoksu.gate;
  if (wall.length < 3) return out;
  // The pavement along the outside of the wall, and the palace ground inside.
  paintStyle(wall, ST.DEOKSU, 9);
  paintStyle(wall, ST.PALACE);
  const body: THREE.BufferGeometry[] = [];
  const roof: THREE.BufferGeometry[] = [];
  for (let i = 0; i + 1 < wall.length; i++) {
    const [ax, az] = wall[i], [bx, bz] = wall[i + 1];
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.3) continue;
    // open at the gate (its outline's points are on the wall)
    if (distToOutline(ax, az, gate) < 1.5 && distToOutline(bx, bz, gate) < 1.5) continue;
    if (distToOutline(mx, mz, gate) < 1.0) continue;
    const yaw = Math.atan2(bx - ax, bz - az);
    // the body: tapering slightly (a trapezoid section), stone courses in world metres
    const b = new THREE.CylinderGeometry(1, 1, 1, 4, 1, false, Math.PI / 4).toNonIndexed();
    b.scale(T / Math.SQRT2, H, (len + 0.4) / Math.SQRT2);
    b.translate(0, H / 2 - 0.2, 0);
    taper(b, H - 0.2, 0.8);
    b.rotateY(yaw);
    b.translate(mx, 0, mz);
    body.push(b);
    // the coping: a gabled tile roof 1.3 m wide with a ridge, eaves just over the body
    const gable = new THREE.Shape([new THREE.Vector2(-0.68, 0), new THREE.Vector2(0.68, 0), new THREE.Vector2(0.08, 0.42), new THREE.Vector2(-0.08, 0.42)]);
    const r = new THREE.ExtrudeGeometry(gable, { depth: len + 0.5, bevelEnabled: false });
    r.translate(0, H - 0.25, -(len + 0.5) / 2);
    r.rotateY(yaw);
    r.translate(mx, 0, mz);
    roof.push(r);
    out.obstacles.push(mx, mz, yaw, T / 2, len / 2, 3.2);
  }
  const g = new THREE.Group();
  g.name = 'deoksu';
  if (body.length) {
    const stone = bmMaterial('stone_block_wall', 1, 1, 0xffffff);
    stone.color.setRGB(0.92, 0.92, 0.94);
    stone.envMapIntensity = 0.3;
    const mb = new THREE.Mesh(worldUV(body, 1.6), stone);
    mb.castShadow = mb.receiveShadow = true;
    g.add(mb);
    const tile = bmMaterial('grey_roof_tiles_02', 1, 1, 0xffffff);
    tile.color.setRGB(0.55, 0.56, 0.6);
    tile.envMapIntensity = 0.3;
    const mr = new THREE.Mesh(worldUV(roof, 1.4), tile);
    mr.castShadow = mr.receiveShadow = true;
    g.add(mr);
  }
  // 대한문's terrace (월대): 12 cm of light granite before the gate, 18 x 9 m, and the gilt posts.
  if (gate.length >= 3) {
    let cx = 0, cz = 0;
    for (const [x, z] of gate) (cx += x), (cz += z);
    cx /= gate.length;
    cz /= gate.length;
    // the gate faces the street: its outward normal is away from the wall's centroid
    let wx = 0, wz = 0;
    for (const [x, z] of wall) (wx += x), (wz += z);
    wx /= wall.length;
    wz /= wall.length;
    let fx = cx - wx, fz = cz - wz;
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    const yaw = Math.atan2(fx, fz);
    const terrace = new THREE.BoxGeometry(18, 0.12, 9);
    terrace.translate(0, 0.06, 9 / 2 + 4.5);
    terrace.rotateY(yaw);
    terrace.translate(cx, 0, cz);
    const granite = bmMaterial('granite_tile', 1, 1, 0xffffff);
    granite.color.setRGB(1.6, 1.6, 1.56);
    granite.envMapIntensity = 0.3;
    const tm = new THREE.Mesh(worldUV([terrace], 1.2), granite);
    tm.receiveShadow = true;
    g.add(tm);
    // posts and ropes across the front of the gate
    const gold = new THREE.MeshStandardMaterial({ color: 0xb8913a, metalness: 0.85, roughness: 0.32, map: brushed() });
    const rope = new THREE.MeshStandardMaterial({ map: ropeTexture(), roughness: 0.8 });
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const posts = [-4.5, -1.5, 1.5, 4.5];
    const pg = new THREE.CylinderGeometry(0.05, 0.06, 0.95, 10).translate(0, 0.12 + 0.475, 0);
    const base = new THREE.CylinderGeometry(0.17, 0.19, 0.05, 14).translate(0, 0.145, 0);
    for (const t of posts) {
      const x = cx + fx * 5.2 + rx * t, z = cz + fz * 5.2 + rz * t;
      for (const geo of [pg, base]) {
        const m = new THREE.Mesh(geo, gold);
        m.position.set(x, 0, z);
        m.castShadow = true;
        g.add(m);
      }
    }
    for (let i = 0; i + 1 < posts.length; i++) {
      if (i === 1) continue; // the middle bay is open
      const a = posts[i], b = posts[i + 1];
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(cx + fx * 5.2 + rx * a, 0.98, cz + fz * 5.2 + rz * a),
        new THREE.Vector3(cx + fx * 5.2 + rx * ((a + b) / 2), 0.78, cz + fz * 5.2 + rz * ((a + b) / 2)),
        new THREE.Vector3(cx + fx * 5.2 + rx * b, 0.98, cz + fz * 5.2 + rz * b),
      );
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.025, 6), rope));
    }
  }
  group.add(g);
  return out;
}

/** Pull the top of a box-like geometry in (factor k of its width at height h and above). */
function taper(g: THREE.BufferGeometry, h: number, k: number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, Math.min(1, (p.getY(i) + 0.2) / h));
    p.setX(i, p.getX(i) * (1 - (1 - k) * t));
  }
  g.computeVertexNormals();
}

/** Merge (non-indexed) and set UVs in world metres projected by the face normal. */
function worldUV(list: THREE.BufferGeometry[], tile: number) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    o += g.attributes.position.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const nr = geo.attributes.normal.array as Float32Array;
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const nx = nr[i * 3], ny = nr[i * 3 + 1], nz = nr[i * 3 + 2];
    if (Math.abs(ny) > 0.7) (uv[i * 2] = x / tile), (uv[i * 2 + 1] = z / tile);
    else {
      // along the face horizontally
      const l = Math.hypot(nx, nz) || 1;
      uv[i * 2] = (x * (-nz / l) + z * (nx / l)) / tile;
      uv[i * 2 + 1] = y / tile;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  for (const g of list) g.dispose();
  return geo;
}

function brushed() {
  const t = canvasTexture(64, 64, (g) => {
    g.fillStyle = '#d8d0b8';
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 64; i++) {
      g.fillStyle = `rgba(${120 + Math.random() * 80},${110 + Math.random() * 70},80,0.25)`;
      g.fillRect(0, i, 64, 1);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** 색동: the coloured stripes of the ropes across the gate (red, yellow, green, blue, white). */
function ropeTexture() {
  const t = canvasTexture(64, 8, (g) => {
    const cols = ['#b8322a', '#e2b53a', '#2f7a4a', '#2c4f8f', '#efeae0'];
    cols.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(i * 12.8, 0, 12.8, 8);
    });
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 1);
  return t;
}
