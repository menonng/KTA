// What the full map and the minimap show beside roads and buildings: green areas, campuses and
// apartment complexes, streams, railways, the lines underground, roads in tunnels. Each comes from
// the layer that builds it in the world, handed over when that has loaded (main.ts), so the maps
// follow the world instead of keeping a list of their own.
import { PARK_BLOCK, PLAIN_CELL, PLAIN_N, decodeGround } from '../render/parkground';

type Ctx = CanvasRenderingContext2D;
interface Box { x0: number; z0: number; x1: number; z1: number }
interface Shape extends Box { path: Path2D }
interface Line extends Shape { width: number; color: string }
export interface ParkBlock { x0: number; z0: number; g: string }

export interface MapStation { name: string; x: number; z: number; lines: { color: string; badge: string }[] }
export interface MapLabel { name: string; x: number; z: number; r: number }

/** Park ground classes (render/parks.ts `G`): lawn, dirt, wood, bed, rubber, paving, court, pad. */
const GROUND = [0, 0x3b5443, 0x4b4c40, 0x31493b, 0x40583f, 0x584845, 0x4b4a49, 0x3c564d, 0x4b4a49];
/** Open area classes (render/plains.ts `G`): lawn, soil, trees, planting, turf, -, car park, ballast, building site, yard, -, pond. */
const OPEN = [0, 0x3b5443, 0x4b4a40, 0x31493b, 0x40583f, 0x3c564d, 0, 0x43484c, 0x46474a, 0x5b4f3d, 0x474a4c, 0, 0x2b4a63];
const WATER = '#2b4a63';

const boxOf = (p: ArrayLike<number>, o: number, n: number, step = 2, dz = 1): Box => {
  const b = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
  for (let k = 0; k < n; k++) {
    const x = p[o + k * step], z = p[o + k * step + dz];
    b.x0 = Math.min(b.x0, x);
    b.x1 = Math.max(b.x1, x);
    b.z0 = Math.min(b.z0, z);
    b.z1 = Math.max(b.z1, z);
  }
  return b;
};
const lineOf = (p: ArrayLike<number>, o: number, n: number, step = 2, dz = 1): Shape => {
  const path = new Path2D();
  for (let k = 0; k < n; k++) path[k ? 'lineTo' : 'moveTo'](p[o + k * step], p[o + k * step + dz]);
  return { path, ...boxOf(p, o, n, step, dz) };
};
const hits = (s: Box, b: Box, m = 20) => s.x0 < b.x1 + m && s.x1 > b.x0 - m && s.z0 < b.z1 + m && s.z1 > b.z0 - m;

export class MapLayers {
  /** Called when a layer arrives: painted tiles are out of date. */
  onChange: () => void = () => {};
  stations: MapStation[] = [];
  labels: MapLabel[] = [];
  private parks = new Map<string, ParkBlock>();
  private plains = new Map<string, ParkBlock>();
  private yards: (Shape & { color: string })[] = [];
  private streams: Line[] = [];
  private tunnels: Line[] = [];
  private tracks: Line[] = [];
  private under: Line[] = [];
  private bank: { im: HTMLCanvasElement; box: number[] } | null = null;
  private scratch: HTMLCanvasElement | null = null;
  private near = new Map<string, HTMLCanvasElement>();

  setParks(blocks: ParkBlock[]) {
    for (const b of blocks) this.parks.set(`${b.x0 / PARK_BLOCK},${b.z0 / PARK_BLOCK}`, b);
    this.onChange();
  }

  /** The open areas outside the parks (render/plains.ts), building sites among them. */
  setPlains(blocks: ParkBlock[]) {
    for (const b of blocks) this.plains.set(`${b.x0 / PARK_BLOCK},${b.z0 / PARK_BLOCK}`, b);
    this.onChange();
  }

  /** The parks along the Han: data/<region>.riversdf.png (blue: inside one; red: distance to the
   *  bank top, under 128 on land) over `box` [x0, z0, x1, z1]. At 8 m a pixel. */
  setBankParks(im: ImageBitmap, box: number[]) {
    const c = document.createElement('canvas');
    c.width = im.width >> 1;
    c.height = im.height >> 1;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(im, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const on = a[i + 2] > 127 && a[i] < 128;
      a[i] = 0x3b;
      a[i + 1] = 0x54;
      a[i + 2] = 0x43;
      a[i + 3] = on ? 255 : 0;
    }
    g.putImageData(d, 0, 0);
    this.bank = { im: c, box };
    this.onChange();
  }

  private bankParks(c: Ctx, b: Box) {
    const k = this.bank;
    if (!k || b.x0 > k.box[2] || b.x1 < k.box[0] || b.z0 > k.box[3] || b.z1 < k.box[1]) return;
    c.drawImage(k.im, k.box[0], k.box[1], k.box[2] - k.box[0], k.box[3] - k.box[1]);
  }

  /** Grounds with an edge: school and university lots, apartment complexes, the palace and its roofs. */
  addYards(rings: ArrayLike<number>[], kind: 'campus' | 'homes' | 'palace' | 'roofs') {
    const color = { campus: '#443b35', homes: '#353a45', palace: '#3e3a31', roofs: '#5b5f68' }[kind];
    for (const r of rings) {
      if (r.length < 6) continue;
      const s = lineOf(r, 0, r.length >> 1);
      s.path.closePath();
      this.yards.push({ ...s, color });
    }
    this.onChange();
  }

  /** Streams: runs of [x, z, water width, ...]. */
  addStreams(runs: number[][][]) {
    for (const r of runs) {
      const flat = r.flatMap((p) => [p[0], p[1]]);
      this.streams.push({ ...lineOf(flat, 0, r.length), width: r.reduce((a, p) => a + (p[2] ?? 8), 0) / Math.max(1, r.length), color: WATER });
    }
    this.onChange();
  }

  /** Game.rail_tracks (kind, n, width, flags, points, spans, then x, y, z, beside per point and three per span). */
  setTracks(t: Float32Array) {
    for (let i = 0; i + 6 <= t.length; ) {
      const width = t[i + 2], n = t[i + 4], ns = t[i + 5];
      if (n > 1) this.tracks.push({ ...lineOf(t, i + 6, n, 4, 2), width: Math.max(3, width), color: '' });
      i += 6 + n * 4 + ns * 3;
    }
    this.onChange();
  }

  /** Game.rails: line, points, then x, z. */
  setLines(r: Float32Array, color: (line: number) => string | undefined) {
    for (let i = 0; i + 2 <= r.length; ) {
      const c = color(r[i]), n = r[i + 1];
      if (c && n > 1) this.under.push({ ...lineOf(r, i + 2, n), width: 0, color: c });
      i += 2 + n * 2;
    }
    this.onChange();
  }

  /** Game.road_levels: the ways past `roads` are tunnels, drawn nowhere else. */
  setTunnels(l: Float32Array, roads: number) {
    for (let i = 0; i + 3 <= l.length; ) {
      const half = l[i + 1], n = l[i + 2];
      if (l[i] >= roads && n > 1) this.tunnels.push({ ...lineOf(l, i + 3, n, 3, 2), width: half * 2, color: '#59626b' });
      i += 3 + n * 3;
    }
    this.onChange();
  }

  private ground(b: ParkBlock, c: HTMLCanvasElement, n = PARK_BLOCK, colors = GROUND) {
    c.width = c.height = n;
    const g = c.getContext('2d')!;
    const im = g.createImageData(n, n), px = new Uint32Array(im.data.buffer);
    const cls = decodeGround(b.g, n * n);
    for (let i = 0; i < cls.length; i++) {
      const v = colors[cls[i]];
      if (v) px[i] = 0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  /** Under the roads, in steps (WorldMap paints a tile over several frames). `px`: metres to one screen pixel. */
  *paintUnder(c: Ctx, b: Box, px: number): Generator<void> {
    this.bankParks(c, b);
    for (const y of this.yards) if (hits(y, b)) (c.fillStyle = y.color), c.fill(y.path);
    yield;
    this.scratch ??= document.createElement('canvas');
    const S = PARK_BLOCK;
    let k = 0;
    for (let i = Math.floor(b.x0 / S); i <= Math.floor(b.x1 / S); i++)
      for (let j = Math.floor(b.z0 / S); j <= Math.floor(b.z1 / S); j++) {
        const p = this.parks.get(`${i},${j}`), o = this.plains.get(`${i},${j}`);
        if (o) c.drawImage(this.ground(o, this.scratch, PLAIN_N, OPEN), o.x0, o.z0, PLAIN_N * PLAIN_CELL, PLAIN_N * PLAIN_CELL);
        if (!p) continue;
        c.drawImage(this.ground(p, this.scratch), p.x0, p.z0, S, S);
        if (++k % 4 === 0) yield;
      }
    this.lines(c, b, this.streams, px, 1);
    c.save();
    c.setLineDash([5 * px, 4 * px]);
    c.lineCap = 'butt';
    this.lines(c, b, this.tunnels, px, 2);
    c.restore();
    yield;
  }

  /** Over the roads: railway tracks, and the lines underground in their own colours. */
  paintOver(c: Ctx, b: Box, px: number) {
    c.save();
    c.lineCap = 'butt';
    for (const t of this.tracks) {
      if (!hits(t, b)) continue;
      c.strokeStyle = '#191d21';
      c.lineWidth = Math.max(t.width, 2.4 * px);
      c.setLineDash([]);
      c.stroke(t.path);
      c.strokeStyle = '#9b9384';
      c.lineWidth = Math.max(t.width * 0.45, 1.2 * px);
      c.setLineDash([6 * px, 4 * px]);
      c.stroke(t.path);
    }
    c.setLineDash([]);
    c.globalAlpha = 0.6;
    for (const u of this.under) {
      if (!hits(u, b)) continue;
      c.strokeStyle = u.color;
      c.lineWidth = 2 * px;
      c.stroke(u.path);
    }
    c.restore();
  }

  private lines(c: Ctx, b: Box, list: Line[], px: number, min: number) {
    for (const l of list) {
      if (!hits(l, b)) continue;
      c.strokeStyle = l.color;
      c.lineWidth = Math.max(l.width, min * px);
      c.stroke(l.path);
    }
  }

  private kept(key: string, b: ParkBlock, n?: number, colors?: number[]) {
    let im = this.near.get(key);
    if (im) this.near.delete(key); // (put back last: the first ones go)
    else im = this.ground(b, document.createElement('canvas'), n, colors);
    this.near.set(key, im);
    return im;
  }

  /** The minimap's share: the same, at once, the parks' pictures kept for the few blocks around. */
  minimapUnder(c: Ctx, b: Box) {
    this.bankParks(c, b);
    for (const y of this.yards) if (hits(y, b)) (c.fillStyle = y.color), c.fill(y.path);
    const S = PARK_BLOCK;
    for (let i = Math.floor(b.x0 / S); i <= Math.floor(b.x1 / S); i++)
      for (let j = Math.floor(b.z0 / S); j <= Math.floor(b.z1 / S); j++) {
        const key = `${i},${j}`, p = this.parks.get(key), o = this.plains.get(key);
        if (o) c.drawImage(this.kept(`o${key}`, o, PLAIN_N, OPEN), o.x0, o.z0, PLAIN_N * PLAIN_CELL, PLAIN_N * PLAIN_CELL);
        if (p) c.drawImage(this.kept(key, p), p.x0, p.z0, S, S);
      }
    for (const [key, im] of this.near) {
      if (this.near.size <= 18) break;
      im.width = im.height = 0;
      this.near.delete(key);
    }
    this.lines(c, b, this.streams, 1, 2);
    c.save();
    c.setLineDash([5, 4]);
    c.lineCap = 'butt';
    this.lines(c, b, this.tunnels, 1, 2);
    c.restore();
  }

  minimapOver(c: Ctx, b: Box) {
    c.save();
    c.lineCap = 'butt';
    for (const t of this.tracks) {
      if (!hits(t, b)) continue;
      c.setLineDash([]);
      c.strokeStyle = '#191d21';
      c.lineWidth = t.width;
      c.stroke(t.path);
      c.setLineDash([5, 3]);
      c.strokeStyle = '#9b9384';
      c.lineWidth = t.width * 0.45;
      c.stroke(t.path);
    }
    c.restore();
  }

  stats() {
    return { parks: this.parks.size, plains: this.plains.size, yards: this.yards.length, streams: this.streams.length, tunnels: this.tunnels.length, tracks: this.tracks.length, under: this.under.length, stations: this.stations.length, labels: this.labels.length };
  }
}
