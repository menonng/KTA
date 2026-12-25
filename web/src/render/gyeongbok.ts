// Round 광화문 (the gate, its terrace and the 해치 are a landmark model: models/lm_gwanghwamun.glb,
// tools/asset-pipeline/blender/landmarks.py):
//   - the paintings the model's surfaces ask for by name (`gwhMaterial`): head beams, the walls
//     between the bracket sets, the flower and lattice panels of the parapet, the ceilings of the
//     three passages, the hard sand of the terrace
//   - 경복궁's outer wall (OpenStreetMap relation 5501517 through tools/world/palace_wall.py, ODbL),
//     open where the gates stand. As on the city's photographs: small squared stones in pale mortar
//     on a granite foot, a tiled coping laid in short level lengths that step down from the gate
//     (eaves 5.6 m beside it, by 0.3 m every 3.3 m), 4 m to the ridge elsewhere
//   - the lawns either side of the terrace
//   - what one walks on up there: the terrace, the royal way and the steps (play/climb.ts)
import * as THREE from 'three';
import { bmMaterial, bmMaterialGrey, canvasTexture, lazyCanvasTexture } from './bmtex';
import type { DowntownData } from './cheonggye';
import { instancedByCell, splitByCell } from './lean';
import type { Landmark } from './landmarks';
import { polySurface, type Surface } from '../play/climb';
import { levelInstance, terrainT } from './terrain';
import { vegGround } from './seasonveg';
import { snowTop } from './topsnow';

/** The gate stands level at this height of the land: the highest under its base and terrace. */
export function gwhPad(l: Landmark) {
  let m = -Infinity;
  for (const x of [-14, 0, 14]) for (const y of [-52, -28, -5.3, 5.6]) m = Math.max(m, terrainT(...at(l, x, y)));
  return m + 0.02;
}

/** Model metres (x right, y back) to the world. */
function at(l: Landmark, x: number, y: number): [number, number] {
  const c = Math.cos(l.yaw), s = Math.sin(l.yaw);
  return [l.x + x * c - y * s, l.z - x * s - y * c];
}

/** The terrace of 광화문 and its steps, to stand on (sizes: `gwanghwamun` in landmarks.py). */
export function gwhSurfaces(l: Landmark): Surface[] {
  const pad = gwhPad(l), y0 = -5.32, y1 = y0 - 46.88, out: Surface[] = [];
  const box = (xa: number, xb: number, ya: number, yb: number, top: number) =>
    out.push(polySurface('prop', new Float32Array([...at(l, xa, ya), ...at(l, xb, ya), ...at(l, xb, yb), ...at(l, xa, yb)]), top, { pad }));
  box(-14.85, 14.85, y1, 5.4, 0);
  box(-3.62, 3.62, y1, y0, 0.15);
  for (let k = 0; k < 5; k++) box(-3.6, 3.6, y1 - 0.42 * (k + 1), y1 - 0.42 * k, 0.148 - 0.128 * k);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(Math.min(s * 4.2, s * 14.85), Math.max(s * 4.2, s * 14.85), y1 - 0.4 * (k + 1), y1 - 0.4 * k, -0.002 - 0.16 * k);
  return out;
}

// ---------------------------------------------------------------- the painted surfaces

type G = CanvasRenderingContext2D;
// (mineral pigments dulled by weather: under the eaves they read dark green and brown-red, not bright)
const C = { green: '#3c5a45', deep: '#1f3a30', blue: '#36487a', sky: '#7d92a4', red: '#6f2a20', coral: '#a85f45', ochre: '#a57e3c', white: '#c9bfa8', ink: '#16171a' };

const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Half a lotus and its bands (머리초) at one end of a beam; `d` 1: left end, -1: right. */
function beamEnd(g: G, x: number, H: number, d: number) {
  const bar = (o: number, w: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(d > 0 ? x + o : x - o - w, 0, w, H);
  };
  bar(0, 12, C.white);
  bar(12, 18, C.red);
  bar(30, 12, C.ochre);
  bar(42, 16, C.blue);
  bar(58, 4, C.white);
  // chevrons of colour round a lotus, each edged in white
  const cs = [C.coral, C.blue, C.ochre, C.green, C.red, C.sky];
  cs.forEach((c, i) => {
    const r = 62 + (cs.length - i) * 15;
    g.fillStyle = c;
    g.strokeStyle = C.white;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + d * 62, -4);
    g.quadraticCurveTo(x + d * (62 + r), H * 0.08, x + d * (62 + r * 1.12), H / 2);
    g.quadraticCurveTo(x + d * (62 + r), H * 0.92, x + d * 62, H + 4);
    g.closePath();
    g.fill();
    g.stroke();
  });
  for (let k = 0; k < 7; k++) {
    const a = ((k - 3) / 3) * 1.35;
    g.save();
    g.translate(x + d * 66, H / 2);
    g.rotate(d > 0 ? a : Math.PI - a);
    g.fillStyle = k % 2 ? C.white : C.coral;
    g.beginPath();
    g.ellipse(28, 0, 22, 9, 0, 0, 7);
    g.fill();
    g.restore();
  }
  g.fillStyle = C.ochre;
  g.beginPath();
  g.arc(x + d * 66, H / 2, 11, 0, 7);
  g.fill();
}

function beamTex() {
  return canvasTexture(2048, 208, (g) => {
    g.scale(2, 2);
    const W = 1024, H = 104;
    g.fillStyle = C.green;
    g.fillRect(0, 0, W, H);
    g.fillStyle = C.deep;
    g.fillRect(0, 0, W, 6);
    g.fillRect(0, H - 6, W, 6);
    g.strokeStyle = C.white;
    g.lineWidth = 2;
    g.strokeRect(-9, 11, W + 18, H - 22);
    beamEnd(g, 0, H, 1);
    beamEnd(g, W, H, -1);
  });
}

/** Between two bracket sets: the arms of the sets on either side one over another, dark, with their
 *  pale edges and salmon ends, round a small red niche with a flower. Deep in the shade of the eaves. */
function wallTex() {
  const t = canvasTexture(512, 512, (g) => {
    g.scale(2, 2);
    const rnd = rng(23);
    g.fillStyle = C.deep;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = C.ochre;
    g.fillStyle = '#5c241b';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(128, 70);
    g.bezierCurveTo(168, 104, 182, 140, 176, 226);
    g.lineTo(80, 226);
    g.bezierCurveTo(74, 140, 88, 104, 128, 70);
    g.fill();
    g.stroke();
    for (let k = 0; k < 8; k++) {
      g.save();
      g.translate(128, 166);
      g.rotate((k * Math.PI) / 4);
      g.fillStyle = k % 2 ? C.coral : '#b3a78c';
      g.beginPath();
      g.ellipse(15, 0, 13, 6, 0, 0, 7);
      g.fill();
      g.restore();
    }
    g.fillStyle = C.ochre;
    g.beginPath();
    g.arc(128, 166, 7, 0, 7);
    g.fill();
    // stems curling up on either side of it
    for (const d of [-1, 1]) for (let k = 0; k < 3; k++) {
      g.strokeStyle = [C.green, C.sky, C.coral][k];
      g.lineWidth = 5 - k;
      g.beginPath();
      g.arc(128 + d * (36 - k * 9), 208 - k * 8, 15 - k * 3, d > 0 ? 2.4 : -2.4, d > 0 ? 6.3 : 0.7);
      g.stroke();
    }
    // the arms: five tiers, each longer than the one under it
    for (let j = 0; j < 5; j++) {
      const y = 206 - j * 46, L = 46 + j * 15 - (j % 2) * 12;
      for (const d of [0, 1]) {
        const x = (v: number) => (d ? 256 - v : v);
        g.fillStyle = 'rgba(6,12,10,0.55)';
        g.fillRect(Math.min(x(0), x(L + 4)), y + 20, L + 4, 14);
        g.fillStyle = j % 2 ? C.green : '#2f5a4c';
        g.beginPath();
        g.moveTo(x(0), y);
        g.lineTo(x(L), y);
        g.lineTo(x(L), y + 9);
        g.quadraticCurveTo(x(L - 4), y + 22, x(L - 20), y + 22);
        g.lineTo(x(0), y + 22);
        g.fill();
        g.strokeStyle = C.white;
        g.lineWidth = 1.6;
        g.stroke();
        g.fillStyle = [C.coral, C.blue, C.ochre, C.red, C.sky][j];
        g.fillRect(Math.min(x(L - 1), x(L - 9)), y + 1, 8, 9);
        // the bearing block on its end
        g.fillStyle = C.green;
        g.fillRect(Math.min(x(L - 22), x(L - 2)), y - 13, 20, 12);
        g.fillStyle = C.coral;
        g.fillRect(Math.min(x(L - 22), x(L - 2)), y - 4, 20, 3);
      }
    }
    // the light falls off upwards under the eaves
    const f = g.createLinearGradient(0, 0, 0, 256);
    f.addColorStop(0, 'rgba(8,10,10,0.6)');
    f.addColorStop(1, 'rgba(8,10,10,0.05)');
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(18,14,10,${rnd() * 0.16})`;
      g.fillRect(rnd() * 256, rnd() * 256, 3 + rnd() * 16, 0.6 + rnd());
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Parapet panel: key-fret in terracotta relief on pale mortar round a white flower. */
function flowerTex() {
  return canvasTexture(256, 256, (g) => {
    const rnd = rng(5);
    g.fillStyle = '#d9cbb8';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#b4705a';
    g.lineWidth = 7;
    // interlocked hooks on a 32 px grid
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 32 + 4, y = j * 32 + 4;
        g.save();
        g.translate(x + 12, y + 12);
        g.rotate(((i + j) % 4) * (Math.PI / 2));
        g.beginPath();
        g.moveTo(-14, 12);
        g.lineTo(-14, -12);
        g.lineTo(12, -12);
        g.lineTo(12, 5);
        g.lineTo(-2, 5);
        g.lineTo(-2, -2);
        g.stroke();
        g.restore();
      }
    g.fillStyle = '#d9cbb8';
    g.beginPath();
    g.arc(128, 128, 60, 0, 7);
    g.fill();
    g.stroke();
    for (let k = 0; k < 8; k++) {
      g.save();
      g.translate(128, 128);
      g.rotate((k * Math.PI) / 4 + 0.2);
      g.fillStyle = k % 2 ? '#f4efe4' : '#e6ddcd';
      g.beginPath();
      g.ellipse(30, 0, 24, 13, 0, 0, 7);
      g.fill();
      g.restore();
    }
    g.fillStyle = '#b4705a';
    g.beginPath();
    g.arc(128, 128, 12, 0, 7);
    g.fill();
    g.strokeStyle = '#a9a294';
    g.lineWidth = 8;
    g.strokeRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(70,55,45,${rnd() * 0.09})`;
      g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 7, 1 + rnd() * 3);
    }
  });
}

/** Parapet panel: a white lattice over dark brick. */
function latticeTex() {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = '#4b4e53';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#e4ddcf';
    g.lineWidth = 11;
    for (let k = -256; k <= 256; k += 43) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + 256, 256);
      g.moveTo(k + 256, 0);
      g.lineTo(k, 256);
      g.stroke();
    }
    g.strokeStyle = '#a9a294';
    g.lineWidth = 16;
    g.strokeRect(0, 0, 256, 256);
  });
}

/** A leaf of 근정전's doors: diamond lattice with a flower at every crossing over a painted foot; `low`: the lattice alone (the sashes over the doors). */
function leafTex(low: boolean) {
  const t = canvasTexture(low ? 256 : 384, low ? 192 : 768, (g) => {
    const W = g.canvas.width / 2, H = g.canvas.height / 2, foot = low ? 0 : 118;
    g.scale(2, 2);
    g.fillStyle = '#38513c';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#8f8870';
    g.fillRect(13, 13, W - 26, H - 26 - foot);
    g.save();
    g.beginPath();
    g.rect(13, 13, W - 26, H - 26 - foot);
    g.clip();
    g.strokeStyle = '#4a6048';
    g.lineWidth = 5;
    const d = low ? 17 : 24;
    for (let k = -H; k < W + H; k += d) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + H, H);
      g.moveTo(k + H, 0);
      g.lineTo(k, H);
      g.stroke();
    }
    for (let j = 0; j * (d / 2) < H; j++)
      for (let i = 0; i * d < W + d; i++) {
        g.fillStyle = (i + j) % 2 ? '#96573f' : '#a3834a';
        g.beginPath();
        g.arc(i * d + (j % 2 ? d / 2 : 0), j * (d / 2), low ? 2.4 : 3.6, 0, 7);
        g.fill();
      }
    g.restore();
    if (!low) {
      g.fillStyle = C.deep;
      g.fillRect(13, H - foot, W - 26, foot - 14);
      g.fillStyle = C.green;
      g.fillRect(20, H - foot + 8, W - 40, foot - 30);
      for (let k = 0; k < 6; k++) {
        g.save();
        g.translate(W / 2, H - foot / 2 - 6);
        g.rotate((k * Math.PI) / 3);
        g.fillStyle = k % 2 ? C.coral : C.white;
        g.beginPath();
        g.ellipse(20, 0, 16, 7, 0, 0, 7);
        g.fill();
        g.restore();
      }
    }
    g.strokeStyle = 'rgba(16,30,24,0.7)';
    g.lineWidth = 4;
    g.strokeRect(2, 2, W - 4, H - 4);
  });
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/**
 * The ceiling boards of a passage: clouds of five colours round the beast of that way. The
 * middle one is a pair of phoenixes, after the city's description of the gate; which of the
 * others is where, and the drawing itself, are our own.
 */
function ceilingTex(kind: string) {
  return canvasTexture(512, 896, (g) => {
    const W = 512, H = 896, rnd = rng(kind.charCodeAt(0) * 7 + 3);
    g.fillStyle = '#c9b48a';
    g.fillRect(0, 0, W, H);
    const tones = ['#b65f45', '#3e7f86', '#6f9a72', '#d8cfb6', '#c28f4c'];
    for (let i = 0; i < 74; i++) {
      const x = rnd() * W, y = rnd() * H, s = 16 + rnd() * 22;
      if (Math.abs(x - W / 2) < 125 && Math.abs(y - H / 2) < 270) continue;
      g.fillStyle = tones[i % 5];
      g.strokeStyle = '#efe7d2';
      g.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.ellipse(x + (k - 1.5) * s * 0.75, y + (k % 2) * s * 0.35, s * 0.62, s * 0.5, 0, 0, 7);
        g.fill();
        g.stroke();
      }
      g.beginPath();
      g.moveTo(x + s, y + s * 0.3);
      g.quadraticCurveTo(x + s * 2, y + s * 0.7, x + s * 2.7, y);
      g.stroke();
    }
    const blob = (x: number, y: number, rx: number, ry: number, a: number, c: string) => {
      g.fillStyle = c;
      g.strokeStyle = C.ink;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(x, y, rx, ry, a, 0, 7);
      g.fill();
      g.stroke();
    };
    const plume = (x: number, y: number, a: number, len: number, w: number, c: string) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = c;
      g.strokeStyle = C.ink;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(0, -w / 2);
      g.quadraticCurveTo(len * 0.6, -w * 1.3, len, 0);
      g.quadraticCurveTo(len * 0.6, w * 0.9, 0, w / 2);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    };
    g.save();
    if (kind === 'c') {
      for (const f of [0, 1]) {
        g.save();
        g.translate(W / 2, H / 2);
        g.rotate(f * Math.PI);
        for (let k = 0; k < 5; k++) plume(20 + k * 4, -60, 0.5 + k * 0.22, 185 - k * 12, 18, tones[(k * 2) % 5]);
        for (const s of [-1, 1]) for (let k = 0; k < 7; k++) plume(-8, -118 + k * 5, s * (0.5 + k * 0.17) - Math.PI / 2, 118 - k * 9, 20, k % 2 ? '#c4543a' : '#dba24c');
        blob(0, -108, 28, 54, 0.15, '#c65a3c');
        blob(-6, -176, 13, 34, 0.25, '#d98a4c');
        blob(-16, -212, 17, 15, 0, '#c65a3c');
        plume(-28, -214, Math.PI, 20, 9, '#e8c46a');
        for (let k = 0; k < 3; k++) plume(-10, -222, -0.9 - k * 0.4, 30, 9, tones[k]);
        g.fillStyle = C.ink;
        g.beginPath();
        g.arc(-20, -215, 3, 0, 7);
        g.fill();
        g.restore();
      }
    } else if (kind === 'e') {
      // 기린: a deer's body in scales, one horn, flames at the shoulders
      g.translate(W / 2, H / 2);
      for (let k = 0; k < 5; k++) plume(-60 + k * 26, -46, -2.1 + k * 0.12, 84, 16, k % 2 ? '#d58a49' : '#c4543a');
      for (const [x, a] of [[-66, 0.2], [-44, -0.25], [58, 0.3], [80, -0.15]] as const) (blob(x, 86, 11, 56, a, '#c9a24f'), blob(x - 6 * a * 9, 142, 13, 9, 0, '#4c4a44'));
      blob(0, 12, 102, 48, 0.05, '#d6b05c');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) {
        g.strokeStyle = '#8b5a2c';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(-74 + i * 18 + (j % 2) * 9, -12 + j * 14, 8, 0.2, 2.9);
        g.stroke();
      }
      blob(-94, -52, 22, 62, 0.45, '#d6b05c');
      blob(-128, -112, 36, 22, -0.2, '#d6b05c');
      plume(-112, -128, -1.2, 46, 10, '#ece6d6');
      for (let k = 0; k < 5; k++) plume(-84 + k * 6, -92 + k * 20, 0.1 + k * 0.1, 44, 14, '#3e7f86');
      for (let k = 0; k < 4; k++) plume(98, -2, -0.7 + k * 0.35, 78, 16, '#3e7f86');
      g.fillStyle = C.ink;
      g.beginPath();
      g.arc(-134, -118, 4, 0, 7);
      g.fill();
    } else {
      // 거북 (영귀): the turtle of good omen, breathing out a cloud
      g.translate(W / 2, H / 2);
      for (const [x, y, a] of [[-78, 72, 0.7], [78, 72, -0.7], [-78, -72, -0.7], [78, -72, 0.7]] as const) blob(x, y, 22, 40, a, '#6f9a72');
      plume(0, 108, Math.PI / 2, 62, 18, '#6f9a72');
      blob(0, -136, 25, 40, 0, '#7fa87c');
      blob(0, 0, 92, 116, 0, '#4d7d63');
      g.strokeStyle = '#d9b45a';
      g.lineWidth = 4;
      for (let j = -2; j <= 2; j++) for (let i = -1; i <= 1; i++) {
        const x = i * 48 + (Math.abs(j) % 2) * 24, y = j * 42;
        if ((x / 88) ** 2 + (y / 112) ** 2 > 0.8) continue;
        g.beginPath();
        for (let k = 0; k <= 6; k++) g[k ? 'lineTo' : 'moveTo'](x + Math.sin((k * Math.PI) / 3) * 26, y + Math.cos((k * Math.PI) / 3) * 28);
        g.stroke();
      }
      for (let k = 0; k < 4; k++) plume(0, -170, -Math.PI / 2 - 0.45 + k * 0.3, 84, 15, k % 2 ? '#ece6d6' : '#b65f45');
      g.fillStyle = C.ink;
      for (const s of [-1, 1]) (g.beginPath(), g.arc(s * 11, -150, 4, 0, 7), g.fill());
    }
    g.restore();
    // the boards, and a red border
    g.fillStyle = 'rgba(60,40,25,0.35)';
    for (let i = 1; i < 12; i++) g.fillRect((i * W) / 12, 0, 2, H);
    g.strokeStyle = '#7d2a1e';
    g.lineWidth = 30;
    g.strokeRect(0, 0, W, H);
  });
}

/** Dressed granite: a fine speckle of grey, white and black grains, bush-hammered flat. 2.4 m a repeat. */
export function graniteTex(base: [number, number, number], stain: number) {
  const t = canvasTexture(512, 512, (g) => {
    const rnd = rng(41);
    const im = g.createImageData(512, 512), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = rnd(), k = r < 0.09 ? 0.7 + rnd() * 0.12 : r > 0.93 ? 1.1 : 0.95 + rnd() * 0.08;
      for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, base[c] * k);
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // broad, faint clouds of weather (wrapped, so the repeat has no seam)
    for (let i = 0; i < 60; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 30 + rnd() * 80, a = (rnd() * 0.5 + 0.5) * stain, dark = rnd() < 0.6;
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
        if (x + ox + r < 0 || x + ox - r > 512 || y + oy + r < 0 || y + oy - r > 512) continue;
        const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        const rgb = dark ? '96,84,68' : '255,250,240';
        q.addColorStop(0, `rgba(${rgb},${a})`);
        q.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = q;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Rolled decomposed granite (마사토): 3 m a repeat. */
function sandTex() {
  const t = canvasTexture(512, 512, (g) => {
    const rnd = rng(19);
    const im = g.createImageData(512, 512), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const k = 0.9 + rnd() * 0.16 - (rnd() < 0.04 ? 0.2 : 0);
      d[i] = Math.min(255, 196 * k);
      d[i + 1] = 177 * k;
      d[i + 2] = 154 * k;
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 900; i++) {
      const k = 120 + rnd() * 110;
      g.fillStyle = `rgba(${k},${k * 0.9},${k * 0.78},0.5)`;
      g.fillRect(rnd() * 510, rnd() * 510, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Squared stones (사고석) in pale mortar: 2.4 m a repeat. */
function stonesTex() {
  const t = canvasTexture(512, 512, (g) => {
    const rnd = rng(77);
    g.fillStyle = '#cac6be';
    g.fillRect(0, 0, 512, 512);
    const n = 11, h = 512 / n;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < 10; i++) {
        const w = 51.2, x = i * w + (j % 2) * 25.6, k = 0.86 + rnd() * 0.17, warm = rnd() * 9;
        g.fillStyle = `rgb(${((180 + warm) * k) | 0},${((175 + warm * 0.6) * k) | 0},${(167 * k) | 0})`;
        for (const o of [0, -512]) {
          g.beginPath();
          g.roundRect(x + o + 3.5, j * h + 3.5, w - 7, h - 7, 5);
          g.fill();
        }
      }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,240' : '60,52,44'},${rnd() * 0.12})`;
      g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** The material of one of the gate's own surfaces (null: not one of them; `glb`: for a model, whose texture coordinates run down the picture), `lit` how strongly it is floodlit, `day` how much of that by day. */
export function gwhMaterial(name: string, glb = true): { m: THREE.MeshStandardMaterial; lit: number; soft?: boolean; day?: number } | null {
  const vc = { vertexColors: true };
  const pic = (map: THREE.Texture) => {
    map.flipY = !glb;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.82, envMapIntensity: 0.6, vertexColors: true });
  };
  switch (name) {
    case 'gwh_stone': // new granite, nearly white in the sun
      return { m: snowTop(pic(graniteTex([204, 202, 197], 0.05))), lit: 0.42 };
    case 'gwh_old': // the old stones: posts, beasts, spouts
      return { m: snowTop(pic(graniteTex([176, 170, 159], 0.12))), lit: 0.36 };
    case 'gwh_sand':
      return { m: snowTop(pic(sandTex())), lit: 0 };
    case 'gwh_floor':
      return { m: bmMaterial('granite_tile', 1, 1, 0xd4d1ca, vc), lit: 0.12 };
    // painted timber, lit from below by the pale ground as much as from the sky
    case 'wood_coral':
    case 'gwh_green':
    case 'gwh_red': {
      const m = bmMaterial('wood_planks_grey', 1, 1, name === 'wood_coral' ? 0xb0705a : name === 'gwh_green' ? 0x4c7359 : 0x8a3a2a, vc);
      m.envMapIntensity = 1;
      return { m, lit: 0.85, soft: true, day: name === 'gwh_red' ? 0.16 : 0.1 };
    }
    case 'gwh_beam':
      return { m: pic(beamTex()), lit: 0.95, soft: true, day: 0.05 };
    case 'gwh_wall':
      return { m: pic(wallTex()), lit: 0.95, soft: true, day: 0.05 };
    case 'gwh_flower':
      return { m: pic(flowerTex()), lit: 0.4 };
    case 'gwh_lattice':
      return { m: pic(latticeTex()), lit: 0.4 };
    case 'gwh_door':
    case 'gwh_sash':
      return { m: pic(leafTex(name === 'gwh_sash')), lit: 0.6, soft: true, day: 0.03 };
    case 'gwh_ceil_c':
    case 'gwh_ceil_e':
    case 'gwh_ceil_w':
      return { m: pic(ceilingTex(name.slice(-1))), lit: 0.4, soft: true, day: 0.07 };
  }
  return null;
}

// ---------------------------------------------------------------- the palace wall

const STEP_L = 3.3, STEP_H = 0.3, EAVE = 3.3, EAVE_GATE = 5.6;

/** A length of the coping, 1 m along z (stretched to its place), eaves at y = 0: tiles in rolls, plastered ridge. */
function copingGeo() {
  const pos: number[] = [], col: number[] = [], uv: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], k: number[]) => {
    for (const p of [a, b, c, a, c, d]) {
      pos.push(...p);
      col.push(...k);
      uv.push((p[2] * 3.3) / 1.4, (p[0] + p[1]) / 1.4);
    }
  };
  const tile = [0.62, 0.64, 0.68], lime = [1.9, 1.86, 1.76], wood = [0.42, 0.17, 0.12];
  const E = 0.95, R = 0.13, H = 0.62, N = 11;
  for (const s of [-1, 1]) {
    const P = (u: number, z: number, up = 0) => [s * (E + (R - E) * u), H * (u * 0.8 + u * u * 0.2) + up, z * s];
    for (let i = 0; i < N; i++) {
      const z0 = i / N - 0.5, w = 1 / N;
      // the channel, then the roll over the joint (three facets)
      quad(P(0, z0), P(0, z0 + w), P(1, z0 + w), P(1, z0), tile);
      const q = [[0.22, 0], [0.34, 0.075], [0.66, 0.075], [0.78, 0]];
      for (let k = 0; k < 3; k++) quad(P(-0.03, z0 + w * q[k][0], q[k][1] + 0.01), P(-0.03, z0 + w * q[k + 1][0], q[k + 1][1] + 0.01), P(1, z0 + w * q[k + 1][0], q[k + 1][1]), P(1, z0 + w * q[k][0], q[k][1]), tile);
    }
    // the board under the eave, and its soffit
    quad([s * E, -0.13, -0.5 * s], [s * E, -0.13, 0.5 * s], [s * E, 0.0, 0.5 * s], [s * E, 0.0, -0.5 * s], wood);
    quad([s * 0.5, -0.1, -0.5 * s], [s * 0.5, -0.1, 0.5 * s], [s * E, -0.13, 0.5 * s], [s * E, -0.13, -0.5 * s], wood);
    // the ridge: lime, capped with tile, turned up at both ends
    const zs = [-0.5, -0.42, 0, 0.42, 0.5], up = [0.13, 0.03, 0, 0.03, 0.13];
    for (let k = 0; k < 4; k++) {
      const a = zs[k] * s, b = zs[k + 1] * s;
      quad([s * R, H - 0.03, a], [s * R, H - 0.03, b], [s * R, H + 0.17 + up[k + 1], b], [s * R, H + 0.17 + up[k], a], lime);
      quad([s * 0.18, H + 0.17 + up[k], a], [s * 0.18, H + 0.17 + up[k + 1], b], [0, H + 0.27 + up[k + 1], b], [0, H + 0.27 + up[k], a], tile);
    }
    // the gable end
    quad([-s * E, 0, s * 0.5], [s * E, 0, s * 0.5], [s * R, H + 0.28, s * 0.5], [-s * R, H + 0.28, s * 0.5], lime.map((v) => v * 0.75));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Mown zoysia, 4 m a repeat: short yellow-green blades, straw between them, worn hollows of darker green. */
const turfTex = () => {
  const t = lazyCanvasTexture(1024, 1024, (g) => {
    const r = rng(61), N = 1024;
    g.fillStyle = '#7f8248';
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 70; i++) {
      const x = r() * N, y = r() * N, R = 40 + r() * 110, c = r() < 0.32 ? '52,78,34' : r() < 0.6 ? '146,146,84' : '156,140,84', a = 0.16 + r() * 0.3;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
        if (x + ox + R < 0 || x + ox - R > N || y + oy + R < 0 || y + oy - R > N) continue;
        const f = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R);
        f.addColorStop(0, `rgba(${c},${a})`);
        f.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = f;
        g.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R);
      }
    }
    const tone = ['rgba(118,128,62,0.8)', 'rgba(152,154,86,0.7)', 'rgba(78,92,46,0.75)', 'rgba(176,164,96,0.6)', 'rgba(52,72,28,0.7)', 'rgba(140,140,74,0.8)'];
    g.lineWidth = 1.5;
    // (a colour at a time: one path each)
    for (let k = 0; k < 24; k++) {
      g.strokeStyle = tone[k % 6];
      g.beginPath();
      for (let i = 0; i < 620; i++) {
        const x = r() * N, y = r() * N, q = r() * 6.28, l = 5 + r() * 9;
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l);
      }
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

/** About a lawn: a flush granite edge, and a row of low square stones 1.9 m inside it along its longer sides. */
function lawnStones(lawn: number[][], o: { p: number[]; uv: number[] }) {
  const n = lawn.length - 1;
  let area = 0;
  for (let i = 0; i < n; i++) area += lawn[i][0] * lawn[i + 1][1] - lawn[i + 1][0] * lawn[i][1];
  const box = (cx: number, cz: number, tx: number, tz: number, hl: number, hw: number, y: number) => {
    const c = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([a, b]) => [cx + tx * a - tz * b, cz + tz * a + tx * b]);
    const face = (q: number[][], t: number[][]) => {
      for (const j of [0, 1, 2, 0, 2, 3]) (o.p.push(...q[j]), o.uv.push(...t[j]));
    };
    const u = cx * 0.37, v = cz * 0.41, L = (2 * hl) / 2.4, W = (2 * hw) / 2.4;
    face([c[3], c[2], c[1], c[0]].map(([x, z]) => [x, y, z]), [[u, v], [u + L, v], [u + L, v + W], [u, v + W]]);
    for (let i = 0; i < 4; i++) {
      const a = c[(i + 1) % 4], b = c[i], l = i & 1 ? W : L;
      face([[a[0], -0.1, a[1]], [b[0], -0.1, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], [[u, v], [u + l, v], [u + l, v + 0.08], [u, v + 0.08]]);
    }
  };
  for (let i = 0; i < n; i++) {
    const [ax, az] = lawn[i], [bx, bz] = lawn[i + 1], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, s = Math.sign(area), nx = -tz * s, nz = tx * s;
    if (L < 0.5) continue;
    for (let k = 0, m = Math.ceil(L / 1.8); k < m; k++) box(ax + (tx * L * (k + 0.5)) / m + nx * 0.1, az + (tz * L * (k + 0.5)) / m + nz * 0.1, tx, tz, L / m / 2 - 0.006, 0.12, 0.085);
    if (L < 14) continue;
    for (let q = 2.4; q < L - 2; q += 2.6) box(ax + tx * q + nx * 1.9, az + tz * q + nz * 1.9, tx, tz, 0.36, 0.26, 0.1);
  }
}

/** The wall and the lawns into `group`; collision boxes back. */
export function buildGyeongbok(d: DowntownData, gate: Landmark | undefined, group: THREE.Group): { obstacles: number[] } {
  const out = { obstacles: [] as number[] };
  if (!d.gyeongbok) return out;
  const g = new THREE.Group();
  g.name = 'gyeongbok';
  const body = { p: [] as number[], uv: [] as number[] }, foot = { p: [] as number[], uv: [] as number[] };
  const cop: { m: THREE.Matrix4 }[] = [];
  const m4 = new THREE.Matrix4();
  /** Height of the eaves over the land: stepping down from the gate. */
  const eaveAt = (x: number, z: number) => {
    const off = gate ? Math.hypot(x - gate.x, z - gate.z) - 15.8 : 1e9;
    return Math.max(EAVE, EAVE_GATE - STEP_H * Math.floor(Math.max(0, off) / STEP_L));
  };
  for (const wall of d.gyeongbok.walls) {
    // across the wall at each of its corners (mitred, so the faces of two lengths meet)
    const across = wall.map((_, i) => {
      const dir = (j: number) => {
        if (j < 0 || j + 1 >= wall.length) return null;
        const x = wall[j + 1][0] - wall[j][0], z = wall[j + 1][1] - wall[j][1], l = Math.hypot(x, z) || 1;
        return [-z / l, x / l];
      };
      const p = dir(i - 1) ?? dir(i)!, q = dir(i) ?? p;
      const k = Math.max(0.35, 1 + p[0] * q[0] + p[1] * q[1]);
      return [(p[0] + q[0]) / k, (p[1] + q[1]) / k];
    });
    for (let i = 0; i + 1 < wall.length; i++) {
      const [ax, az] = wall[i], [bx, bz] = wall[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.3) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, yaw = Math.atan2(tx, tz);
      out.obstacles.push((ax + bx) / 2, (az + bz) / 2, yaw, 0.75, L / 2, 6);
      const n = Math.max(1, Math.round(L / STEP_L));
      for (let k = 0; k < n; k++) {
        const s0 = (L * k) / n, s1 = (L * (k + 1)) / n, mid = (s0 + s1) / 2;
        const mx = ax + tx * mid, mz = az + tz * mid;
        const eave = eaveAt(mx, mz);
        // both faces lean in: half thickness 0.75 at the foot, 0.6 under the coping
        const face = (o: typeof body, side: number, y0: number, y1: number, h0: number, h1: number, tile: number) => {
          const q = [[s0, y0, h0], [s1, y0, h0], [s1, y1, h1], [s0, y1, h1]];
          for (const j of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
            const [s, y, h] = q[j];
            const c = s === 0 ? across[i] : s === L ? across[i + 1] : [-tz, tx];
            o.p.push(ax + tx * s + c[0] * h * side, y, az + tz * s + c[1] * h * side);
            o.uv.push(s / tile, y / tile);
          }
        };
        for (const side of [-1, 1]) {
          face(body, side, 0.45, eave, 0.73, 0.6, 2.4);
          face(foot, side, -0.4, 0.45, 0.82, 0.82, 1.6);
          face(foot, side, 0.45, 0.46, 0.82, 0.7, 1.6);
        }
        // the end of a length that stands over the next one: closed under its coping
        for (const [s, e, j] of [[s0, -1, k - 1], [s1, 1, k + 1]] as const) {
          const next = j < 0 || j >= n ? 0 : eaveAt(ax + (tx * L * (j + 0.5)) / n, az + (tz * L * (j + 0.5)) / n);
          if (next >= eave) continue;
          const px = ax + tx * s, pz = az + tz * s, y0 = j < 0 || j >= n ? eave - 0.5 : next - 0.02;
          for (const [h, y] of e > 0 ? [[-0.6, y0], [0.6, eave], [-0.6, eave], [-0.6, y0], [0.6, y0], [0.6, eave]] : [[-0.6, y0], [-0.6, eave], [0.6, eave], [-0.6, y0], [0.6, eave], [0.6, y0]]) {
            body.p.push(px - tz * h, y, pz + tx * h);
            body.uv.push(h / 2.4, y / 2.4);
          }
        }
        m4.makeRotationY(yaw).scale(new THREE.Vector3(1, 1, s1 - s0 + 0.06)).setPosition(mx, eave, mz);
        levelInstance(m4.elements, 0, tx, tz, (s1 - s0) / 2, true);
        cop.push({ m: m4.clone() });
      }
    }
  }
  const add = (o: typeof body, mat: THREE.Material) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
    geo.computeVertexNormals();
    for (const part of splitByCell(geo, 256)) {
      const mesh = new THREE.Mesh(part, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      g.add(mesh);
    }
  };
  add(body, new THREE.MeshStandardMaterial({ map: stonesTex(), roughness: 0.92, envMapIntensity: 0.3 }));
  const granite = bmMaterialGrey('granite_wall', 1, 1, 0xd8d3c8);
  granite.envMapIntensity = 0.3;
  add(foot, granite);
  const tile = snowTop(bmMaterial('grey_roof_tiles_02', 1, 1, 0xffffff, { vertexColors: true }));
  tile.envMapIntensity = 0.3;
  for (const im of instancedByCell(copingGeo(), tile, cop, 128)) {
    im.castShadow = im.receiveShadow = true;
    g.add(im);
  }
  const turf = new THREE.MeshStandardMaterial({ map: turfTex(), roughness: 1, envMapIntensity: 0.25, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  vegGround(turf, 0.3, 0.75);
  const edge = { p: [] as number[], uv: [] as number[] };
  for (const lawn of d.gyeongbok.lawns) {
    const geo = new THREE.ShapeGeometry(new THREE.Shape(lawn.map(([x, z]) => new THREE.Vector2(x, z))));
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 5, uv.getY(i) / 5);
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, turf);
    mesh.position.y = 0.05;
    mesh.receiveShadow = true;
    g.add(mesh);
    lawnStones(lawn, edge);
  }
  add(edge, snowTop(new THREE.MeshStandardMaterial({ map: graniteTex([184, 180, 172], 0.12), roughness: 0.85, envMapIntensity: 0.5 })));
  group.add(g);
  return out;
}
