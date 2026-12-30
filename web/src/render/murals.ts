// The paintings on the lanes' walls: nine of our own (no artist's work, no character, no name),
// three times as wide as high, one over the other in one picture. In the ways the walls below the
// university are painted (news photographs, 2026-09, looked at only): bubble lettering with an
// outline and highlights, a sky with a striped tent, flat shapes, plants, a line drawing. Worn: the
// paint has come off in flakes along the foot and the edges (alpha), the blocks' joints show through.

export const MURAL_N = 9;
import * as THREE from 'three';

const pause = () => new Promise<void>((r) => setTimeout(r));

export async function paintMurals(h: number): Promise<THREE.Texture> {
  const W = h * 3, c = document.createElement('canvas');
  c.width = W;
  c.height = h * MURAL_N;
  const g = c.getContext('2d')!;
  let s = 5;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const blob = (x: number, y: number, r: number, f: string) => {
    g.fillStyle = f;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  const cloud = (x: number, y: number, r: number, f: string) => {
    for (const [a, b, q] of [[0, 0, 1], [-0.9, 0.25, 0.7], [0.95, 0.2, 0.75], [0.4, -0.45, 0.75], [-0.45, -0.35, 0.65]]) blob(x + a * r, y + b * r, q * r, f);
  };
  // letters blown up like balloons, overlapping, a dark line round all of them and one round each
  const bubble = (word: string, fill: string[], edge: string, x0: number, size: number, y: number, lean: number) => {
    g.save();
    g.font = `900 ${size}px Pretendard, sans-serif`;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    let x = x0;
    const at = [...word].map((q, i) => ((x += i ? g.measureText(word[i - 1]).width * 0.9 : 0), [q, x, y + (i % 2 ? 0.05 : -0.04) * size, (i % 3 - 1) * lean] as const));
    for (const [w, col] of [[0.34, edge], [0.26, '#f3ead8'], [0.16, edge]] as const)
      for (const [q, px, py, r] of at) {
        g.save();
        g.translate(px, py);
        g.rotate(r);
        g.lineWidth = w * size;
        g.strokeStyle = col;
        g.strokeText(q, 0, 0);
        g.restore();
      }
    at.forEach(([q, px, py, r], i) => {
      g.save();
      g.translate(px, py);
      g.rotate(r);
      g.lineWidth = 0.09 * size;
      g.strokeStyle = g.fillStyle = fill[i % fill.length];
      g.strokeText(q, 0, 0);
      g.fillText(q, 0, 0);
      g.strokeStyle = 'rgba(255,255,255,0.8)';
      g.lineWidth = 0.022 * size;
      g.beginPath();
      g.arc(0.2 * size, -0.2 * size, 0.13 * size, Math.PI, Math.PI * 1.55);
      g.stroke();
      g.restore();
    });
    g.restore();
  };
  const leaf = (x: number, y: number, l: number, a: number, f: string) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(l * 0.5, -l * 0.3, l, 0);
    g.quadraticCurveTo(l * 0.5, l * 0.3, 0, 0);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = l * 0.03;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(l * 0.9, 0);
    g.stroke();
    g.restore();
  };
  const bg = (f: string) => {
    g.fillStyle = f;
    g.fillRect(0, 0, W, h);
  };
  const art: (() => void)[] = [
    // bubble letters on grey, puffs and stars
    () => {
      bg('#77766f');
      for (let i = 0; i < 9; i++) cloud(rnd() * W, (0.2 + rnd() * 0.7) * h, (0.08 + rnd() * 0.08) * h, '#e9c3a4');
      bubble('SOUND', ['#52b3a6', '#52b3a6', '#5cbcae'], '#8f2f35', 0.16 * W, 0.62 * h, 0.52 * h, 0.09);
      for (let i = 0; i < 12; i++) blob(rnd() * W, rnd() * h, (0.01 + rnd() * 0.02) * h, i % 2 ? '#f1e3b0' : '#f6efe2');
    },
    // a sky with a striped tent, balloons and a rainbow
    () => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#3f86b4');
      q.addColorStop(1, '#94c3d6');
      bg(q as unknown as string);
      g.fillStyle = q;
      g.fillRect(0, 0, W, h);
      ['#b5544c', '#d28a4e', '#dcc06a', '#7aa870', '#5a86a8'].forEach((f, i) => {
        g.strokeStyle = f;
        g.lineWidth = 0.055 * h;
        g.beginPath();
        g.arc(W * 0.78, h * 1.05, (0.86 - i * 0.055) * h, Math.PI, 0);
        g.stroke();
      });
      for (let i = 0; i < 7; i++) cloud(rnd() * W, (0.12 + rnd() * 0.45) * h, (0.05 + rnd() * 0.05) * h, 'rgba(248,246,240,0.92)');
      for (let i = 0; i < 10; i++) {
        g.fillStyle = i % 2 ? '#efe6d6' : '#a94442';
        g.beginPath();
        g.moveTo(W * 0.27, h * 0.24);
        g.lineTo(W * (0.08 + i * 0.038), h * 0.62);
        g.lineTo(W * (0.08 + (i + 1) * 0.038), h * 0.62);
        g.fill();
        g.fillRect(W * (0.1 + i * 0.034), h * 0.62, W * 0.0345, h * 0.38);
      }
      for (let i = 0; i < 6; i++) {
        const x = W * (0.5 + i * 0.035), y = h * (0.25 + 0.12 * (i % 3));
        g.strokeStyle = 'rgba(60,60,60,0.6)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 8, h * 0.6, W * 0.58, h * 0.92);
        g.stroke();
        blob(x, y, 0.07 * h, ['#c9635a', '#d9a354', '#6f9f86', '#c78ba0', '#6d8fb3', '#e3cf8c'][i]);
      }
    },
    // flat shapes side by side
    () => {
      bg('#e7decb');
      const f = ['#c6604a', '#2f5d6c', '#dfae55', '#8fae9a', '#39394a', '#d99a8b', '#efe7d8'];
      for (let i = 0; i < 24; i++)
        for (let j = 0; j < 8; j++) {
          const q = h / 8, x = i * q, y = j * q, k = Math.floor(rnd() * 5);
          g.fillStyle = f[Math.floor(rnd() * f.length)];
          g.fillRect(x, y, q + 1, q + 1);
          g.fillStyle = f[Math.floor(rnd() * f.length)];
          g.beginPath();
          if (k === 0) g.arc(x, y, q, 0, Math.PI / 2), g.lineTo(x, y);
          else if (k === 1) g.arc(x + q / 2, y + q / 2, q * 0.42, 0, 7);
          else if (k === 2) g.moveTo(x, y + q), g.lineTo(x + q, y + q), g.lineTo(x + q, y);
          else if (k === 3) g.arc(x + q, y + q, q, Math.PI, Math.PI * 1.5), g.lineTo(x + q, y + q);
          g.fill();
        }
    },
    // big leaves and flowers over dark green
    () => {
      bg('#24443d');
      for (let i = 0; i < 90; i++) leaf(rnd() * W, h * (0.2 + rnd() * 0.95), (0.18 + rnd() * 0.3) * h, -Math.PI / 2 + (rnd() - 0.5) * 2.2, ['#3d7a5a', '#5b9468', '#2f5f52', '#86ad72', '#4a8a80'][i % 5]);
      for (let i = 0; i < 16; i++) {
        const x = rnd() * W, y = h * (0.15 + rnd() * 0.7), r = (0.05 + rnd() * 0.06) * h, f = ['#d9796c', '#e8c17a', '#ead9d2', '#b86f8f'][i % 4];
        for (let k = 0; k < 6; k++) blob(x + Math.cos(k * 1.047) * r, y + Math.sin(k * 1.047) * r, r * 0.62, f);
        blob(x, y, r * 0.5, '#7a4a32');
      }
    },
    // waves and a whale
    () => {
      bg('#dfe5df');
      for (let k = 0; k < 7; k++) {
        g.fillStyle = ['#a9cbd0', '#7fb0bd', '#5b95aa', '#437d98', '#326683', '#25506c', '#1c3f58'][k];
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= W; x += 8) g.lineTo(x, h * (0.28 + k * 0.105) + Math.sin(x * (0.012 + 0.002 * k) * (256 / h) + k * 1.7) * h * 0.035);
        g.lineTo(W, h);
        g.fill();
      }
      g.fillStyle = '#2c3b4c';
      g.beginPath();
      g.moveTo(W * 0.3, h * 0.55);
      g.bezierCurveTo(W * 0.34, h * 0.22, W * 0.56, h * 0.25, W * 0.63, h * 0.52);
      g.bezierCurveTo(W * 0.66, h * 0.5, W * 0.68, h * 0.42, W * 0.67, h * 0.3);
      g.bezierCurveTo(W * 0.7, h * 0.36, W * 0.72, h * 0.36, W * 0.75, h * 0.31);
      g.bezierCurveTo(W * 0.74, h * 0.48, W * 0.7, h * 0.66, W * 0.6, h * 0.72);
      g.bezierCurveTo(W * 0.5, h * 0.8, W * 0.32, h * 0.82, W * 0.3, h * 0.55);
      g.fill();
      g.fillStyle = '#d9d8cc';
      g.beginPath();
      g.moveTo(W * 0.302, h * 0.6);
      g.quadraticCurveTo(W * 0.42, h * 0.72, W * 0.55, h * 0.72);
      g.quadraticCurveTo(W * 0.36, h * 0.86, W * 0.302, h * 0.6);
      g.fill();
      blob(W * 0.345, h * 0.53, h * 0.016, '#f4efe2');
      for (let i = 0; i < 30; i++) blob(rnd() * W, h * (0.05 + rnd() * 0.25), h * 0.006 * (1 + rnd() * 2), '#eec98a');
    },
    // letters again, another hand: orange and violet on black
    () => {
      bg('#2b2a30');
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = `rgba(${120 + rnd() * 90},${70 + rnd() * 70},${120 + rnd() * 80},0.5)`;
        g.lineWidth = 2 + rnd() * 10;
        g.beginPath();
        const x = rnd() * W, y = rnd() * h;
        g.moveTo(x, y);
        g.lineTo(x + (rnd() - 0.3) * h, y - rnd() * h * 0.5);
        g.stroke();
      }
      bubble('골목길', ['#d9793f', '#e0a04e', '#8d6aa6'], '#efe5d2', 0.14 * W, 0.62 * h, 0.52 * h, 0.07);
      for (let i = 0; i < 26; i++) {
        const x = rnd() * W, y = rnd() * h * 0.7;
        g.fillStyle = 'rgba(224,160,78,0.8)';
        g.fillRect(x, y, 2.5, h * (0.05 + rnd() * 0.2));
      }
    },
    // houses on a hill at dusk
    () => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#41406a');
      q.addColorStop(0.6, '#c98572');
      q.addColorStop(1, '#e5bd85');
      g.fillStyle = q;
      g.fillRect(0, 0, W, h);
      blob(W * 0.2, h * 0.26, h * 0.11, '#f0e2bd');
      for (let r = 0; r < 4; r++)
        for (let x = -20; x < W; ) {
          const w = h * (0.14 + rnd() * 0.14), t = h * (0.36 + r * 0.15) + Math.sin(x / W * 5 + r) * h * 0.06, e = h * 0.07;
          g.fillStyle = ['#b9654f', '#d8a072', '#7f8f8c', '#e0cda8', '#8f5a6b', '#58707f'][Math.floor(rnd() * 6)];
          g.fillRect(x, t, w, h);
          g.fillStyle = ['#5a3a3c', '#38474f', '#7b4438'][Math.floor(rnd() * 3)];
          g.beginPath();
          g.moveTo(x - 4, t);
          g.lineTo(x + w / 2, t - e);
          g.lineTo(x + w + 4, t);
          g.fill();
          g.fillStyle = rnd() < 0.6 ? '#f2d48c' : '#46404e';
          g.fillRect(x + w * 0.25, t + h * 0.03, w * 0.18, h * 0.05);
          g.fillRect(x + w * 0.58, t + h * 0.03, w * 0.18, h * 0.05);
          x += w + 2;
        }
    },
    // a line drawing over white: hands, notes, eyes, all from one brush
    () => {
      bg('#dcd8cc');
      g.strokeStyle = '#33322f';
      g.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const x = W * (0.03 + i * 0.062), y = h * (0.3 + 0.4 * rnd()), r = h * (0.08 + rnd() * 0.08);
        g.lineWidth = h * 0.012;
        g.beginPath();
        if (i % 4 === 0) g.ellipse(x, y, r * 1.5, r * 0.7, 0, 0, 7);
        else if (i % 4 === 1) g.moveTo(x, y + r), g.lineTo(x, y - r), g.lineTo(x + r, y - r * 1.2), g.lineTo(x + r, y + r * 0.8);
        else if (i % 4 === 2) for (let a = 0; a < 18; a += 0.2) g.lineTo(x + Math.cos(a) * a * r * 0.06, y + Math.sin(a) * a * r * 0.06);
        else for (let k = 0; k <= 10; k++) g.lineTo(x - r + k * r * 0.24, y + (k % 2 ? r : -r) * 0.7);
        g.stroke();
        if (i % 4 === 0) blob(x, y, r * 0.4, i % 8 ? '#c2674f' : '#3f7a84');
        if (i % 4 === 1) blob(x - r * 0.25, y + r, r * 0.3, '#33322f'), blob(x + r * 0.75, y + r * 0.8, r * 0.3, '#33322f');
      }
    },
    // bands of paint
    () => {
      ['#cf8f4c', '#d8b56a', '#e8dcc0', '#7da39a', '#3f6f78', '#2d4a58'].forEach((f, i) => {
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= W; x += 8) g.lineTo(x, h * (i / 6) + (i ? Math.sin((x / W) * 7 + i * 0.6) * h * 0.09 : 0));
        g.lineTo(W, h);
        g.fill();
      });
      blob(W * 0.7, h * 0.3, h * 0.15, '#c25b48');
    },
  ];
  for (const [i, f] of art.entries()) {
    g.save();
    g.beginPath();
    g.rect(0, i * h, W, h);
    g.clip();
    g.translate(0, i * h);
    f();
    // the wall under it: cement blocks' joints, runs of dirt, faded by the sun
    g.strokeStyle = 'rgba(40,38,34,0.16)';
    g.lineWidth = Math.max(1, h / 256);
    for (let y = 0, r = 0; y < h; y += h / 14, r++) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      for (let x = r % 2 ? h / 14 : 0; x < W; x += h / 7) g.moveTo(x, y), g.lineTo(x, y + h / 14);
      g.stroke();
    }
    g.fillStyle = 'rgba(214,208,196,0.13)';
    g.fillRect(0, 0, W, h);
    for (let k = 0; k < 60; k++) {
      const x = rnd() * W, l = h * (0.1 + rnd() * 0.6);
      g.fillStyle = `rgba(58,52,44,${0.03 + rnd() * 0.07})`;
      g.fillRect(x, 0, 1 + rnd() * h * 0.02, l);
    }
    const q = g.createLinearGradient(0, h * 0.75, 0, h);
    q.addColorStop(0, 'rgba(50,46,40,0)');
    q.addColorStop(1, 'rgba(50,46,40,0.4)');
    g.fillStyle = q;
    g.fillRect(0, h * 0.75, W, h * 0.25);
    // flakes
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 260; k++) {
      const low = k < 180, x = rnd() * W, y = low ? h * (1 - rnd() * rnd() * 0.16) : rnd() * h, r = h * (0.002 + rnd() * rnd() * (low ? 0.022 : 0.01));
      g.beginPath();
      for (let a = 0; a < 6.2; a += 0.9) g.lineTo(x + Math.cos(a) * r * (0.6 + rnd() * 1.4), y + Math.sin(a) * r * (0.5 + rnd()));
      g.fill();
    }
    g.restore();
    await pause();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
