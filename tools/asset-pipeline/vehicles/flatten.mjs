// Flatten a glTF scene into world-space triangle soup grouped by material.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const mul = (m, x, y, z, w) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];

/** Returns { doc, mats: [{name, mat}], prims: [{mi, pos: Float32Array(n*3), nrm, uv, idx: Uint32Array}] } */
export async function flatten(file) {
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
  const root = doc.getRoot();
  const mats = root.listMaterials();
  const prims = [];
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const M = node.getWorldMatrix();
    for (const p of mesh.listPrimitives()) {
      if (p.getMode() !== 4) continue;
      const P = p.getAttribute('POSITION');
      const N = p.getAttribute('NORMAL');
      const T = p.getAttribute('TEXCOORD_0');
      const n = P.getCount();
      const pos = new Float32Array(n * 3), nrm = N ? new Float32Array(n * 3) : null, uv = T ? new Float32Array(n * 2) : null;
      const a = [0, 0, 0], b = [0, 0];
      for (let i = 0; i < n; i++) {
        P.getElement(i, a);
        pos.set(mul(M, a[0], a[1], a[2], 1), i * 3);
        if (N) {
          N.getElement(i, a);
          const v = mul(M, a[0], a[1], a[2], 0);
          const l = Math.hypot(...v) || 1;
          nrm.set([v[0] / l, v[1] / l, v[2] / l], i * 3);
        }
        if (T) {
          T.getElement(i, b);
          uv.set(b, i * 2);
        }
      }
      const I = p.getIndices();
      const idx = I ? Uint32Array.from(I.getArray()) : Uint32Array.from({ length: n }, (_, i) => i);
      // Mirrored transforms flip winding.
      const det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]);
      if (det < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      prims.push({ mi: mats.indexOf(p.getMaterial()), pos, nrm, uv, idx });
    }
  }
  return { doc, mats, prims };
}
