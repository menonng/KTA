// What the protagonist wears (play/bag.ts `worn`, play/clothes.ts): one cloth mesh per worn piece,
// cut from his own body (render/garment/shell.ts), drawn with his instance (children of his body
// mesh: the same pose, the same visibility, his shadow) wherever he is drawn: on foot, at the
// wheel, on a scooter, seated in a bus or a train. The body under the cloth is hidden in its
// shader; the cloth of an inner piece is hidden under an outer one (a hoodie under a long coat).
// Bare legs under shorts take his skin tone. Loaded with the first thing worn; the model's own
// clothes (the `base` entries) need none of this.
import * as THREE from 'three';
import { CLOTH_U, type People, type HumanLayer } from './humans';
import { Q } from '../settings';
import { CLOTHES, SLOTS, type Worn, type Cloth } from '../play/clothes';
import { bodyOf, type Body } from './garment/body';
import { fields, shellPiece, partPieces, metrics, type Fields, type Piece } from './garment/shell';
import { clothTextures } from './garment/clothTex';
import { clothMaterial, clothDepth, CLOTH_LOOK } from './garment/material';
import { pieceGeometry, bodyCover, attach, at } from './garment/assemble';

interface Built {
  cloth: Cloth;
  /** Over the body the cloth is cut from (a finer LOD than the drawn one on the low tier). */
  fields: Fields;
  /** Over the drawn body (his body's cover). */
  cover: Fields;
  pieces: Piece[];
}

export class Outfit {
  private layer: HumanLayer;
  private lod = -1;
  private body: Body | null = null;
  private cut: Body | null = null;
  private built = new Map<string, Built>();
  private mats = new Map<string, THREE.MeshStandardMaterial>();
  private depth: THREE.MeshDepthMaterial;
  private meshes: THREE.InstancedMesh[] = [];
  private worn: Worn | null = null;
  private baseCov: Record<string, THREE.BufferAttribute> | null = null;

  constructor(private people: People, _scene: THREE.Scene) {
    this.layer = people.heroLayer;
    this.depth = clothDepth(this.layer.kind);
    // His skin, for bare legs (a warm brown, from his model's arms).
    CLOTH_U.uSkin.value.set('#6f4a36');
  }

  /** The LOD he is drawn in on this quality tier. */
  private lodNow() {
    return Math.min(this.layer.meshes.length - 1, Math.max(0, Q.minLod));
  }

  /** Dress him (null slots: his model's own clothes). */
  set(worn: Worn) {
    const lod = this.lodNow();
    if (this.worn && lod === this.lod && SLOTS.every((s) => this.worn![s] === worn[s])) return;
    this.worn = { ...worn };
    if (lod !== this.lod) {
      this.clear();
      this.built.clear();
      this.lod = lod;
      this.body = bodyOf(this.layer.kind, lod);
      // The coarsest body (low tier) has gaps where its own tank top hangs over the jeans: the
      // cloth is cut from the next finer one (skinned the same way), the cover drawn on his.
      this.cut = lod >= 2 ? bodyOf(this.layer.kind, lod - 1) : this.body;
    }
    const body = this.body!, cut = this.cut!;
    this.clear();
    const list: Built[] = [];
    for (const slot of SLOTS) {
      const id = worn[slot];
      const c = id ? CLOTHES[id] : null;
      if (!c || c.base) continue;
      let b = this.built.get(c.id);
      if (!b) {
        const fl = fields(cut, c);
        const pieces: Piece[] = [];
        const sp = shellPiece(cut, c, fl);
        if (sp) pieces.push(sp);
        pieces.push(...partPieces(cut, c));
        b = { cloth: c, fields: fl, cover: cut === body ? fl : fields(body, c), pieces };
        this.built.set(c.id, b);
      }
      list.push(b);
    }
    const geo = this.layer.meshes[lod].geometry;
    if (!this.baseCov) this.baseCov = { aCov: geo.getAttribute('aCov') as THREE.BufferAttribute, aCov2: geo.getAttribute('aCov2') as THREE.BufferAttribute, aBare: geo.getAttribute('aBare') as THREE.BufferAttribute };
    if (!list.length) {
      for (const [k, a] of Object.entries(this.baseCov)) geo.setAttribute(k, a);
      this.people.heroWear = null;
      return;
    }
    // Each piece: hidden under any piece over it (slot 1 of his two: the cover from outside).
    list.forEach((b, i) => {
      const over = list.slice(i + 1).map((o) => o.fields.hide);
      const g = pieceGeometry(b.pieces, 0, (a, bb, t, out) => {
        out.fill(-1);
        let h = -1;
        for (const f of over) h = Math.max(h, at(f, a, bb, t));
        // Small parts (hood, collar) of a piece under a coat: hidden when the coat covers their anchor.
        out[1] = h;
      });
      this.meshes.push(attach(this.layer.meshes[lod], g, this.material(b.cloth, body), this.depth));
    });
    // His body: hidden under anything worn (slot 1), bare skin under shorts where nothing covers it.
    const hide = new Float32Array(body.nw).fill(-1);
    for (const b of list) for (let v = 0; v < body.nw; v++) hide[v] = Math.max(hide[v], b.cover.hide[v]);
    let bare: Float32Array | null = null;
    for (const b of list) if (b.cover.bare) bare = b.cover.bare;
    const cov = bodyCover(body, [null, hide], bare);
    geo.setAttribute('aCov', cov.c1);
    geo.setAttribute('aBare', cov.bare);
    this.layer.cloth[lod] = this.meshes;
    // Mask: slots 0 (the pieces themselves) and 1 (the cover over them).
    this.people.heroWear = [3, 0, 0];
  }

  private material(c: Cloth, body: Body) {
    let m = this.mats.get(c.id);
    if (!m) {
      const size = Q.minLod >= 2 ? 256 : Q.minLod >= 1 ? 512 : 1024;
      const tex = clothTextures(c, metrics(this.cut ?? body, c), size);
      const [rough, bump] = CLOTH_LOOK[c.fabric] ?? [0.9, 1];
      m = clothMaterial(this.layer.kind, tex.map, tex.bump, rough, 1, bump);
      this.mats.set(c.id, m);
    }
    return m;
  }

  private clear() {
    for (const m of this.meshes) {
      m.parent?.remove(m);
      m.geometry.dispose();
    }
    this.meshes = [];
    if (this.lod >= 0) this.layer.cloth[this.lod] = [];
    // Textures of pieces no longer worn go (they are redrawn if worn again).
    const keep = new Set(this.worn ? Object.values(this.worn) : []);
    for (const [id, m] of this.mats)
      if (!keep.has(id)) {
        m.map?.dispose();
        m.bumpMap?.dispose();
        m.dispose();
        this.mats.delete(id);
      }
  }

  /** Each frame: rebuild if the quality tier changed which body he is drawn in. */
  update() {
    if (this.worn && this.lodNow() !== this.lod) this.set({ ...this.worn });
  }
}
