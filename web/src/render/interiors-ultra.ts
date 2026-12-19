// 최상: rooms behind the windows from baked pictures (plan (80)).
//
// The façade shader (render/world.ts INTERIOR, kRoom) casts a ray into a box room behind every
// window and paints walls, floor, ceiling and a few furniture boxes from code. On 최상 (Q.interiors
// = 1) it instead looks the room up in a set of 24 rooms built and lit offline
// (tools/interiors: Seoul flats, one-rooms, offices, an academy, a church upstairs, a clinic, a
// gym, a convenience store, a cafe, a 고깃집, a clothes shop, a salon, a PC방, a restaurant, a
// pharmacy and an office lobby), each a 1024x512 picture of the room seen from a point one room
// depth outside the glass, with the depth of the first surface along every pixel's line of sight
// in the alpha channel (z / D: 0 at the glass, 1 at the back wall).
//
// The lookup is a short depth march: points down the view ray inside the unit room are projected
// to the picture like the bake camera saw them (one-point perspective, K = camera distance / room
// depth) and compared with the stored depth; the first crossing, refined between the last two
// steps, gives the pixel. So furniture stands in front of the walls with parallax (it is not
// painted on the box), lamps glow (near-white pixels are lifted), and the lighting is the baked
// one: soft shadows, light falling off from the lamps. Rooms are mirrored by seed, and wide home
// rooms are split into rooms about 4.4 m wide so a sofa is not stretched across three windows.
//
//  - Fixed per page load: `#define KTA_INTERIOR n` in the façade program (render/world.ts), 0 on
//    낮음·기본·높음, where the preprocessor removes every line of it (same program, same picture).
//  - On 최상 the same façade programs exist (no program more); until the pictures are in
//    (fetched after the first frames, `loadRoomHQ`) uRoomHQ is 0 and the procedural rooms show.
//  - What stays as it was: which windows are lit by night and in which colour, the TV flicker,
//    blinds and curtains in front, shop plans from the signs, the far fade to a mean colour.
//
// Limits: the picture is one view, so what the bake camera could not see (behind a sofa) is
// filled with what is in front of it, stretched along the line of sight; at grazing angles the
// furniture smears that way. The depth is 8-bit (about 2-4 cm in these rooms).
import * as THREE from 'three';
import { Q } from '../settings';
import { ktx2Loader } from './ktx2';

/** Layer order of web/public/textures/interiors/index.json (tools/interiors/rooms.js). */
export const ROOM_IDS = [
  'home_living_villa', 'home_living_apt', 'home_oneroom', 'home_bedroom', 'home_kitchen', 'home_study', 'home_living_old', 'home_oneroom2',
  'office_open', 'office_small', 'office_meeting', 'academy', 'church', 'clinic', 'gym',
  'shop_cvs', 'shop_cafe', 'shop_bbq', 'shop_clothes', 'shop_salon', 'shop_pcbang', 'shop_restaurant', 'shop_pharmacy', 'lobby',
] as const;
const L = (id: (typeof ROOM_IDS)[number]) => `${ROOM_IDS.indexOf(id)}.0`;

function placeholder() {
  const t = new THREE.DataArrayTexture(new Uint8Array([150, 140, 130, 255]), 1, 1, 1);
  t.needsUpdate = true;
  return t;
}

export const ROOM_HQ = {
  tRoomHQ: { value: placeholder() as THREE.Texture },
  /** 0 until the pictures are in (the procedural rooms show), then 1. */
  uRoomHQ: { value: 0 },
  /** Frame count for the march's step offset (only moves under TAA, which averages it). */
  uRoomT: { value: 0 },
};

/** State for tests: 'off', 'waiting', 'loading', 'on', or the error. */
export const roomHQ = { state: Q.interiors ? 'waiting' : 'off', ms: 0, bytes: 0, layers: 0 };

/** Cache-key suffix of the façade program. */
export const roomHQKey = () => (Q.interiors ? `-i${Q.interiors}` : '');

/** Shader header lines (inside `#include <common>`, after HASH, before INTERIOR). */
export function roomHQHead() {
  if (!Q.interiors) return '#define KTA_INTERIOR 0\n#define KTA_ISUB(v)\n';
  return `#define KTA_INTERIOR ${Q.interiors}\nuniform sampler2DArray tRoomHQ;\nuniform float uRoomHQ;\nuniform float uRoomT;\n${ROOM_HQ_LIB}`;
}

const ROOM_HQ_LIB = /* glsl */ `
// Set by the façade code before the rooms are cast (render/world.ts FACADE): the district of the
// building, metres per pixel on the wall, the trade detail of the shop's sign.
float kIZone = 0.0;
float kIMpp = 0.01;
float kISub = 0.0;
#define KTA_ISUB(v) kISub = floor((v) / 8.0);
const float K_IK = 1.0;
// Where a point of the unit room (x across, y up, z in) lies in the baked picture.
vec2 kIProj(vec3 n) { return 0.5 + (n.xy - 0.5) * (K_IK / (K_IK + n.z)); }

// Which baked room: kind 0 behind punched windows (homes, or upper-floor uses by district),
// 1 an office floor behind a curtain wall, 1.25 an office lobby, 2 a shop (plan from the sign).
float kILayer(float kind, float seed, float plan) {
  float h = kH1(seed * 2.17 + 0.31);
  float h2 = kH1(seed * 5.03 + 0.17);
  if (kind > 1.5) {
    // kPlan from the sign (-1: none, then the procedural room's own seeded pick)
    bool fromSign = plan >= 0.0;
    plan = fromSign ? plan : floor(kH1(seed * 6.3) * 4.0);
    if (plan < 0.5) return (fromSign ? kISub > 0.5 : h < 0.12) ? ${L('shop_pharmacy')} : ${L('shop_cvs')};
    if (plan < 1.5) {
      float s = fromSign ? kISub : (h < 0.4 ? 1.0 : h < 0.6 ? 2.0 : 0.0);
      return s > 0.5 && s < 1.5 ? ${L('shop_cafe')} : s > 1.5 && s < 2.5 ? ${L('shop_bbq')} : ${L('shop_restaurant')};
    }
    if (plan < 2.5) return ${L('shop_clothes')};
    if (plan < 3.5) return !fromSign ? ${L('shop_salon')} : kISub > 1.5 && kISub < 2.5 ? ${L('clinic')} : kISub > 2.5 ? ${L('office_small')} : ${L('shop_salon')};
    return fromSign && kISub > 0.5 ? ${L('academy')} : ${L('shop_pcbang')};
  }
  if (kind > 1.1) return ${L('lobby')};
  if (kind > 0.5) return h < 0.55 ? ${L('office_open')} : h < 0.82 ? ${L('office_small')} : ${L('office_meeting')};
  // Punched windows. Upper floors of shopping streets hold academies, churches, clinics, gyms,
  // PC방 and small offices as much as flats; office districts offices; schools classrooms.
  float home = h2 < 0.17 ? ${L('home_living_villa')} : h2 < 0.29 ? ${L('home_living_apt')} : h2 < 0.45 ? ${L('home_oneroom')} : h2 < 0.61 ? ${L('home_bedroom')}
             : h2 < 0.71 ? ${L('home_kitchen')} : h2 < 0.81 ? ${L('home_study')} : h2 < 0.9 ? ${L('home_living_old')} : ${L('home_oneroom2')};
  if (kIZone < 1.5) return h < 0.05 ? ${L('church')} : h < 0.09 ? ${L('academy')} : home;
  if (kIZone < 2.5) return h < 0.3 ? home : h < 0.42 ? ${L('academy')} : h < 0.5 ? ${L('church')} : h < 0.6 ? ${L('clinic')} : h < 0.68 ? ${L('gym')}
                         : h < 0.76 ? ${L('shop_pcbang')} : h < 0.92 ? ${L('office_small')} : ${L('office_meeting')};
  if (kIZone < 3.5) return h < 0.45 ? ${L('office_open')} : h < 0.75 ? ${L('office_small')} : h < 0.87 ? ${L('office_meeting')} : h < 0.94 ? ${L('clinic')} : ${L('academy')};
  if (kIZone < 4.5) return h < 0.4 ? ${L('office_small')} : h < 0.55 ? ${L('office_open')} : home;
  if (kIZone < 5.5) return h < 0.4 ? ${L('office_small')} : h < 0.65 ? ${L('office_open')} : h < 0.85 ? ${L('office_meeting')} : ${L('clinic')};
  if (kIZone < 6.5) return h < 0.85 ? ${L('academy')} : ${L('office_small')};
  return h < 0.55 ? ${L('academy')} : h < 0.8 ? ${L('office_meeting')} : ${L('office_small')};
}

vec3 kRoomHQ(vec2 cell, vec3 r, vec3 size, float seed, float kind, float plan, out float back) {
  // Wide rooms at home: split into rooms about 4.4 m wide (one per two or three windows).
  if (kind < 0.5) {
    float m = max(1.0, floor(size.x / 4.4 + 0.5));
    float i = min(floor(cell.x * m), m - 1.0);
    cell.x = cell.x * m - i;
    size.x /= m;
    seed += i * 7.31;
  }
  float layer = kILayer(kind, seed, plan);
  vec3 p = vec3(cell, 0.0);
  // Grazing views: the single baked view cannot show what lies behind the furniture, and a ray
  // running nearly along the glass smears it into streaks. Hold the slant of the ray under about
  // 60 degrees from the glass normal (the window is foreshortened and mostly reflection there).
  vec3 rn = normalize(vec3(r.xy, max(r.z, 1e-3)));
  float lat = length(rn.xy);
  // Past about 45 degrees the furniture gives way to the room's shell as the picture shows it
  // (the plain interior-cubemap look: walls, floor and ceiling right, furniture flat on them).
  float shellW = smoothstep(1.0, 2.0, lat / rn.z);
  rn.xy *= min(1.0, rn.z * 1.75 / max(lat, 1e-4));
  vec3 d = vec3(rn.x / size.x, rn.y / size.y, rn.z / size.z);
  if (kH1(seed * 4.71 + 0.13) < 0.5) { p.x = 1.0 - p.x; d.x = -d.x; }
  d.x = abs(d.x) < 1e-5 ? 1e-5 : d.x;
  d.y = abs(d.y) < 1e-5 ? 1e-5 : d.y;
  float tE = min(min(d.x > 0.0 ? (1.0 - p.x) / d.x : -p.x / d.x, d.y > 0.0 ? (1.0 - p.y) / d.y : -p.y / d.y), 1.0 / d.z);
  // Mip level from the finer footprint at the glass (1024 texels across the room): the coarser
  // one blurs slanting views into smears; TAA takes the aliasing.
  float lod = log2(max(kIMpp * 1024.0 / size.x, 1e-3));
  // Fixed steps down the ray, then four halvings between the last two. Thin parts (chair legs,
  // rails) fall between steps at slanting views; the steps start at a per-pixel offset that moves
  // every frame (interleaved gradient noise, golden-ratio sequence), so what would be bands
  // becomes a fine dither that TAA averages out.
  // A crossing counts as a hit only where the ray meets a surface (the depth there is within
  // K_ITHICK of the ray). Where it slips in behind a piece of furniture (the depth jumps at its
  // outline) the march goes on: furniture has about 0.25-0.45 m of depth instead of a streak
  // running to the back wall, and what no baked pixel shows (floor behind a sofa) is dark.
  const int N = 32;
  const float K_ITHICK = 0.05;
  float dt = tE / float(N);
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uRoomT * 0.61803399);
  float tP = 0.0;
  float tH = -1.0;
  bool inFront = true;
  for (int i = 0; i < N; i++) {
    if (shellW > 0.999) break;
    float t = min(dt * (float(i) + jit), tE);
    vec3 q = p + d * t;
    if (q.z - textureLod(tRoomHQ, vec3(kIProj(q), layer), lod).a >= 0.0) {
      if (inFront) {
        float lo = tP, hi = t;
        for (int k = 0; k < 4; k++) {
          float m = 0.5 * (lo + hi);
          vec3 qm = p + d * m;
          if (qm.z - textureLod(tRoomHQ, vec3(kIProj(qm), layer), lod).a >= 0.0) hi = m; else lo = m;
        }
        vec3 qh = p + d * hi;
        if (qh.z - textureLod(tRoomHQ, vec3(kIProj(qh), layer), lod).a < K_ITHICK) {
          tH = hi;
          break;
        }
      }
      inFront = false;
    } else {
      inFront = true;
    }
    tP = t;
  }
  float hidden = 1.0;
  if (tH < 0.0) {
    tH = tE;
    vec3 qe = p + d * tE;
    hidden = shellW > 0.999 ? 1.0 : qe.z - textureLod(tRoomHQ, vec3(kIProj(qe), layer), lod).a > K_ITHICK ? 0.45 : 1.0;
  }
  vec3 q = p + d * tH;
  // (a hidden spot takes the blurred colour around it, darkened: it lies in the furniture's shade)
  vec3 c = textureLod(tRoomHQ, vec3(kIProj(q), layer), lod + (hidden < 1.0 ? 4.0 : 0.0)).rgb;
  // Lamps were baked near white: lift them above the lit surfaces (they glow, bloom catches them).
  if (shellW > 0.001) c = mix(c, textureLod(tRoomHQ, vec3(kIProj(p + d * tE), layer), lod).rgb, shellW);
  float lamp = smoothstep(0.86, 0.95, min(c.r, min(c.g, c.b)));
  c *= K_IGAIN * hidden * (1.0 + 1.7 * lamp);
  back = step(0.97, q.z);
  return c;
}
`.replace('K_IGAIN', '1.0');

/**
 * 최상: fetch the baked rooms (after the first frames), build the array texture and switch the
 * façade shader over. The rooms are KTX2 (UASTC, sRGB colour with linear depth in alpha).
 */
export async function loadRoomHQ(renderer: THREE.WebGLRenderer) {
  if (!Q.interiors || roomHQ.state !== 'waiting') return;
  roomHQ.state = 'loading';
  const t0 = performance.now();
  try {
    const res = await fetch('textures/interiors/index.json');
    if (!res.ok) throw new Error(`index ${res.status}`);
    const index = (await res.json()) as { size: [number, number]; k: number; layers: { id: string }[] };
    const ids = index.layers.map((l) => l.id);
    if (ids.join() !== ROOM_IDS.join()) throw new Error('room layers differ from ROOM_IDS');
    const loader = ktx2Loader(renderer);
    const parts = await Promise.all(ids.map((id) => loader.loadAsync(`textures/interiors/${id}.ktx2`)));
    type Mip = { data: Uint8Array; width: number; height: number };
    const m0 = parts[0].mipmaps as unknown as Mip[];
    const mipmaps = m0.map((lv, i) => {
      const n = lv.data.byteLength;
      const data = new Uint8Array(n * parts.length);
      parts.forEach((p, j) => {
        const d = (p.mipmaps as unknown as Mip[])[i].data;
        if (d.byteLength !== n || p.format !== parts[0].format) throw new Error(`room ${ids[j]} differs in size or format`);
        data.set(d, j * n);
      });
      return { data, width: lv.width, height: lv.height };
    });
    for (const p of parts) p.dispose();
    const t = new THREE.CompressedArrayTexture(mipmaps as unknown as ImageData[], m0[0].width, m0[0].height, parts.length, parts[0].format as THREE.CompressedPixelFormat, parts[0].type);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    roomHQ.bytes = mipmaps.reduce((a, m) => a + m.data.byteLength, 0);
    t.onUpdate = () => mipmaps.forEach((m) => (m.data = new Uint8Array(0)));
    renderer.initTexture(t);
    await new Promise((r) => requestAnimationFrame(() => r(0)));
    const old = ROOM_HQ.tRoomHQ.value;
    ROOM_HQ.tRoomHQ.value = t;
    ROOM_HQ.uRoomHQ.value = 1;
    old.dispose();
    roomHQ.layers = parts.length;
    roomHQ.ms = Math.round(performance.now() - t0);
    roomHQ.state = 'on';
    if (Q.taa) {
      const tick = () => {
        ROOM_HQ.uRoomT.value = (ROOM_HQ.uRoomT.value + 1) % 4096;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  } catch (e) {
    roomHQ.state = `failed: ${(e as Error).message}`;
    console.warn('room interiors', e);
  }
}
