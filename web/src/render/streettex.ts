// Code-drawn textures of the street furniture sets (render/streetset.ts): one array texture laid out
// like the kitbash texture (render/kit/tex.ts), so the furniture draws with the kit's own shader:
// RGB albedo (sRGB), A roughness, A under 0.04 cut out. Rows are stored from the picture's top
// down: explicit uv run v = 0 at the top. Nothing is downloaded. The lettering is the street's name
// in plain type, the finger posts carry place names of the map and plain nouns (no brands).
import * as THREE from 'three';

export const SL = {
  RED: 0, // bollard skin: red enamel, lettering, grey reflective foot
  STEEL: 1, // brushed stainless tube
  LEAF: 2, // clipped hedge: small evergreen leaves over dark gaps
  STONE: 3, // dark split-faced stone (planter walls)
  GRANITE: 4,
  TIMBER: 5, // brown stained deck boards, 0.14 m wide, along u
  DRUM: 6, // cigarette-end bin: white drum with painted doodles
  BOARD: 7, // street map board face
  FINGER: 8, // finger post blades, 6 rows
  IRON: 9, // dark powder-coated steel
  SOIL: 10,
  POT: 11, // big red plant pot
  NEEDLE: 12, // pine needle tufts (cut out)
  BARK: 13,
  PEBBLE: 14, // silver-grey polished cast stone
  LENS: 15, // the stage's cream lens with its lettering (cut out round it)
  LITTER: 16, // 4 x 4 flat things (cut out)
  SPRIG: 17, // leaf sprigs standing out of the hedge (cut out)
  MAIL: 18, // post box: left half the front, right half its plain red side
  GRIT: 19, // grit box front, lower strip plain yellow
  BINS: 20, // twin litter bin: left refuse, right recycling
  TAXI: 21, // taxi stand sign, 2 rows
  NOTICE: 22, // notice board: a cork field of papers behind glass
  HOARD: 23, // works hoarding: ribbed white sheet with papers low on it
  BARRIER: 24, // yellow plastic: upper half the barrier's lettering, lower half plain
  NOPARK: 25, // orange plastic: upper half the no-parking plate
  BLOOM: 26, // bedding flowers over leaves (cut out)
  POSTER: 27, // three light-box posters, each two layers high (upper, lower): 27 .. 32
  ROUTES: 33, // the routes that stop here, a sheet of coloured numbers and their stops
  BIT: 34, // upper half the arrivals display, lower half the stop's name board
  COUNT: 35,
} as const;

const N = 256;
type Painter = (g: CanvasRenderingContext2D, rough: (v: number) => void) => void;

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
const FONT = 'Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif';
function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, o: { weight?: number; italic?: boolean; width?: number; align?: CanvasTextAlign } = {}) {
  g.fillStyle = col;
  g.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 700} ${px}px ${FONT}`;
  g.textAlign = o.align ?? 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y, o.width);
}
function grain(g: CanvasRenderingContext2D, r: () => number, n: number, dark: string, light: string, size: number) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? dark : light;
    const s = size * (0.5 + r());
    g.fillRect(r() * N, r() * N, s, s);
  }
}
/** Soft dirt that tiles. */
function dirt(g: CanvasRenderingContext2D, r: () => number, n: number, rgb: string, amax: number, rmax: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * N, y = r() * N, rad = rmax * (0.3 + 0.7 * r()), a = amax * r();
    for (const ox of [-N, 0, N])
      for (const oy of [-N, 0, N]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        gr.addColorStop(0, `rgba(${rgb},${a})`);
        gr.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = gr;
        g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
  }
}
/** Scratches and chips, showing `col`. */
function scuffs(g: CanvasRenderingContext2D, r: () => number, n: number, col: string, y0 = 0) {
  g.strokeStyle = col;
  for (let i = 0; i < n; i++) {
    g.lineWidth = 0.5 + r() * 1.2;
    const x = r() * N, y = y0 + r() * (N - y0), a = r() * 6.28, l = 3 + r() * 16;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5);
    g.stroke();
  }
}
function leaves(g: CanvasRenderingContext2D, r: () => number, n: number, hue: number, l0: number, l1: number) {
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const x = r() * N, y = r() * N, a = r() * 6.28, s = 3.2 + r() * 3.4;
    g.fillStyle = `hsl(${hue + (r() - 0.5) * 26},${14 + r() * 14}%,${l0 + (l1 - l0) * (0.4 * t + 0.6 * r())}%)`;
    for (const ox of [-N, 0, N])
      for (const oy of [-N, 0, N]) {
        if (x + ox < -8 || x + ox > N + 8 || y + oy < -8 || y + oy > N + 8) continue;
        g.beginPath();
        g.ellipse(x + ox, y + oy, s, s * 0.52, a, 0, 6.29);
        g.fill();
      }
  }
}

/** A poster 256 x 512 as two layers, its upper and lower halves. */
function poster(draw: (g: CanvasRenderingContext2D, r: () => number) => void): [Painter, Painter] {
  const half = (up: number): Painter => (g, rough) => {
    g.save();
    g.translate(0, -up * N);
    draw(g, rng(41));
    g.restore();
    rough(0.12);
  };
  return [half(0), half(1)];
}

const PAINTERS: Painter[] = [
  // RED: u once round; the lettering twice, back and front
  (g, rough) => {
    const r = rng(11);
    g.fillStyle = '#861a1e';
    g.fillRect(0, 0, N, N);
    dirt(g, r, 18, '40,6,8', 0.35, 50);
    for (const cx of [N * 0.25, N * 0.75]) {
      text(g, '레드로드', cx, 74, 34, '#ece6df', { weight: 800, italic: true, width: 104 });
      text(g, 'RED ROAD', cx, 106, 20, '#ece6df', { weight: 800, italic: true, width: 92 });
      text(g, '赤い路', cx, 134, 19, '#e4dcd4', { weight: 600 });
      text(g, '红路', cx, 160, 19, '#e4dcd4', { weight: 600 });
    }
    g.fillStyle = '#a9adb0'; // the reflective foot, higher at the sides
    g.beginPath();
    g.moveTo(0, N);
    for (let x = 0; x <= N; x += 4) g.lineTo(x, 216 - 14 * Math.cos((x / N) * Math.PI * 4));
    g.lineTo(N, N);
    g.fill();
    scuffs(g, r, 60, 'rgba(60,20,20,0.5)', 120);
    scuffs(g, r, 40, 'rgba(210,190,185,0.45)', 60);
    dirt(g, r, 14, '30,26,22', 0.4, 40);
    const gr = g.createLinearGradient(0, 200, 0, N);
    gr.addColorStop(0, 'rgba(40,34,28,0)');
    gr.addColorStop(1, 'rgba(40,34,28,0.3)');
    g.fillStyle = gr;
    g.fillRect(0, 200, N, 56);
    rough(0.42);
  },
  // STEEL
  (g, rough) => {
    const r = rng(12);
    g.fillStyle = '#a7aaab';
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '70,72,74' : '225,228,230'},${0.05 + r() * 0.12})`;
      g.fillRect(r() * N, r() * N, 20 + r() * 80, 1);
    }
    dirt(g, r, 14, '80,72,62', 0.25, 40);
    rough(0.33);
  },
  // LEAF
  (g, rough) => {
    const r = rng(13);
    g.fillStyle = '#161d10';
    g.fillRect(0, 0, N, N);
    leaves(g, r, 2300, 88, 12, 33);
    leaves(g, r, 90, 34, 18, 34);
    rough(0.72);
  },
  // STONE: split courses 128 px high (0.5 m to the layer's metre)
  (g, rough) => {
    const r = rng(14);
    g.fillStyle = '#23221f';
    g.fillRect(0, 0, N, N);
    for (let row = 0; row < 8; row++) {
      let x = -r() * 40;
      while (x < N) {
        const w = 34 + r() * 52, l = 21 + r() * 13;
        g.fillStyle = `hsl(${30 + r() * 30},${3 + r() * 4}%,${l}%)`;
        g.fillRect(x + 1, row * 32 + 1, w - 2, 30);
        g.fillStyle = 'rgba(255,255,255,0.07)';
        g.fillRect(x + 1, row * 32 + 1, w - 2, 2);
        x += w;
      }
    }
    grain(g, r, 2600, 'rgba(10,10,10,0.35)', 'rgba(190,186,178,0.13)', 2.4);
    dirt(g, r, 12, '110,100,86', 0.2, 40);
    rough(0.9);
  },
  // GRANITE
  (g, rough) => {
    const r = rng(15);
    g.fillStyle = '#a09c95';
    g.fillRect(0, 0, N, N);
    grain(g, r, 6500, 'rgba(48,46,44,0.4)', 'rgba(226,222,214,0.4)', 1.8);
    dirt(g, r, 14, '70,62,52', 0.28, 46);
    rough(0.8);
  },
  // TIMBER: seven boards across v, along u
  (g, rough) => {
    const r = rng(16);
    const bh = N / 7;
    for (let b = 0; b < 7; b++) {
      g.fillStyle = `hsl(${19 + r() * 6},${26 + r() * 8}%,${21 + r() * 6}%)`;
      g.fillRect(0, b * bh, N, bh);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(${r() < 0.6 ? '22,12,8' : '150,110,84'},${0.05 + r() * 0.13})`;
        g.fillRect(0, b * bh + r() * bh, N, 0.6 + r() * 1.4);
      }
      g.fillStyle = 'rgba(8,5,4,0.85)';
      g.fillRect(0, b * bh, N, 2.2);
      for (const x of [40, 168]) {
        g.fillStyle = '#77716a';
        g.fillRect(x, b * bh + bh * 0.3, 2, 2);
        g.fillRect(x, b * bh + bh * 0.72, 2, 2);
      }
    }
    dirt(g, r, 16, '130,112,94', 0.22, 44);
    rough(0.78);
  },
  // DRUM: u once round, a heart, a smile and a ring drawn on it by hand
  (g, rough) => {
    const r = rng(17);
    g.fillStyle = '#d6d4ce';
    g.fillRect(0, 0, N, N);
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.strokeStyle = '#b3262c';
    for (const cx of [52, 180]) {
      g.beginPath();
      g.moveTo(cx, 128);
      g.bezierCurveTo(cx - 40, 98, cx - 18, 70, cx, 90);
      g.bezierCurveTo(cx + 18, 70, cx + 40, 98, cx, 128);
      g.stroke();
    }
    g.strokeStyle = '#2f2d2c';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(118, 104, 17, 0.2, Math.PI - 0.2);
    g.stroke();
    text(g, '담배꽁초 수거함', 52, 164, 14, '#3b3836', { weight: 700 });
    text(g, '담배꽁초 수거함', 180, 164, 14, '#3b3836', { weight: 700 });
    text(g, '꽁초는 여기에', 118, 190, 12, '#6d6964', { weight: 600 });
    dirt(g, r, 16, '96,88,78', 0.2, 36);
    for (let i = 0; i < 26; i++) {
      const x = r() * N, l = 20 + r() * 90;
      const gr = g.createLinearGradient(0, 0, 0, l);
      gr.addColorStop(0, `rgba(84,66,44,${0.15 + r() * 0.25})`);
      gr.addColorStop(1, 'rgba(84,66,44,0)');
      g.fillStyle = gr;
      g.fillRect(x, 0, 1 + r() * 4, l);
    }
    scuffs(g, r, 40, 'rgba(90,84,76,0.5)', 120);
    rough(0.5);
  },
  // BOARD: a map of streets and blocks with the red street across it, a red title strip
  (g, rough) => {
    const r = rng(18);
    g.fillStyle = '#d9d6c8';
    g.fillRect(0, 0, N, N);
    g.save();
    g.beginPath();
    g.rect(0, 46, N, N - 46);
    g.clip();
    g.translate(128, 150);
    g.rotate(-0.42);
    for (let i = -9; i < 9; i++)
      for (let j = -8; j < 8; j++) {
        const k = r();
        g.fillStyle = k < 0.1 ? '#a9c08c' : k < 0.18 ? '#e3b98d' : k < 0.24 ? '#b7c7d6' : '#efece2';
        g.fillRect(i * 22 + 2, j * 18 + 2, 22 - 4 - r() * 2, 18 - 4 - r() * 2);
      }
    g.fillStyle = '#f4d98a';
    g.fillRect(-200, -62, 400, 9);
    g.fillStyle = '#8fb6cc';
    g.fillRect(120, -200, 90, 500);
    g.restore();
    g.strokeStyle = '#b01c22';
    g.lineWidth = 7;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(26, 66);
    g.bezierCurveTo(60, 110, 70, 130, 112, 146);
    g.bezierCurveTo(150, 160, 176, 190, 206, 238);
    g.stroke();
    for (const [x, y, n] of [[40, 86, 1], [80, 128, 2], [124, 151, 3], [164, 178, 4], [196, 222, 5]] as const) {
      g.fillStyle = '#23211f';
      g.beginPath();
      g.arc(x, y, 9, 0, 6.29);
      g.fill();
      text(g, `R${n}`, x, y + 0.5, 9, '#fff', { weight: 800 });
    }
    g.fillStyle = '#a3161c';
    g.fillRect(0, 0, N, 46);
    text(g, '레드로드 안내도', 128, 24, 25, '#f2ece4', { weight: 800 });
    grain(g, r, 260, 'rgba(60,50,40,0.18)', 'rgba(255,255,255,0.2)', 2);
    rough(0.36);
  },
  // FINGER: six blades, white on brown and dark grey
  (g, rough) => {
    const r = rng(19);
    const rows: [string, string, string][] = [
      ['홍대 축제거리', 'Festival Street', '#4e3528'],
      ['걷고싶은거리', 'Walking Street', '#3a3d40'],
      ['홍익문화공원', 'Culture Park', '#4e3528'],
      ['홍대입구역', 'Hongdae-ipgu Stn.', '#3a3d40'],
      ['관광안내소', 'Tourist Information', '#4e3528'],
      ['공영주차장', 'Public Parking', '#3a3d40'],
    ];
    const h = N / 6;
    rows.forEach(([ko, en, c], i) => {
      g.fillStyle = c;
      g.fillRect(0, i * h, N, h);
      text(g, ko, 16, i * h + h * 0.38, 22, '#eee9e2', { weight: 700, align: 'left' });
      text(g, en, 16, i * h + h * 0.78, 11.5, '#d8d2ca', { weight: 500, align: 'left' });
      g.beginPath(); // arrow at the outer end
      g.moveTo(N - 14, i * h + h / 2);
      g.lineTo(N - 32, i * h + h * 0.22);
      g.lineTo(N - 32, i * h + h * 0.78);
      g.fillStyle = '#eee9e2';
      g.fill();
    });
    dirt(g, r, 10, '160,150,136', 0.14, 40);
    rough(0.45);
  },
  // IRON
  (g, rough) => {
    const r = rng(20);
    g.fillStyle = '#3b3a39';
    g.fillRect(0, 0, N, N);
    grain(g, r, 900, 'rgba(10,10,10,0.3)', 'rgba(150,146,140,0.16)', 2);
    dirt(g, r, 14, '110,96,80', 0.2, 44);
    scuffs(g, r, 24, 'rgba(140,132,124,0.35)');
    rough(0.55);
  },
  // SOIL
  (g, rough) => {
    const r = rng(21);
    g.fillStyle = '#2d2219';
    g.fillRect(0, 0, N, N);
    grain(g, r, 3600, 'rgba(12,8,5,0.5)', 'rgba(126,100,74,0.35)', 3.4);
    leaves(g, r, 46, 30, 22, 38);
    rough(0.95);
  },
  // POT: red glazed, u once round, a pale speckled pebble shape on two sides
  (g, rough) => {
    const r = rng(22);
    g.fillStyle = '#7d1b1d';
    g.fillRect(0, 0, N, N);
    for (const cx of [64, 192]) {
      g.save();
      g.beginPath();
      g.ellipse(cx, 148, 34, 46, 0.5, 0, 6.29);
      g.clip();
      g.fillStyle = '#c98a72';
      g.fillRect(cx - 60, 80, 120, 130);
      g.strokeStyle = 'rgba(120,30,26,0.75)';
      g.lineWidth = 2;
      for (let k = -8; k < 9; k++) {
        g.beginPath();
        g.moveTo(cx + k * 9 - 40, 80);
        g.lineTo(cx + k * 9 + 26, 210);
        g.stroke();
        g.beginPath();
        g.moveTo(cx - 50, 146 + k * 9);
        g.lineTo(cx + 50, 134 + k * 9);
        g.stroke();
      }
      g.restore();
    }
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(0, 0, N, 20);
    dirt(g, r, 16, '40,14,12', 0.3, 44);
    dirt(g, r, 10, '150,130,110', 0.16, 44);
    scuffs(g, r, 30, 'rgba(210,170,160,0.35)', 130);
    rough(0.35);
  },
  // NEEDLE: tufts of needles fanning out, cut out
  (g, rough) => {
    const r = rng(23);
    g.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      // (from the dark inside of the pad to the light tips)
      const lit = i / 40, a0 = r() * 6.28, d = Math.sqrt(r()) * 88;
      const x = 128 + Math.cos(a0) * d, y = 128 + Math.sin(a0) * d;
      for (let k = 0; k < 26; k++) {
        const a = r() * 6.28, l = 14 + r() * 22;
        g.strokeStyle = `hsl(${84 + r() * 22},${24 + r() * 14}%,${7 + 17 * lit + r() * 9}%)`;
        g.lineWidth = 1.5 + r() * 1.3;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        g.stroke();
      }
    }
    rough(0.8);
  },
  // BARK
  (g, rough) => {
    const r = rng(24);
    g.fillStyle = '#4c392c';
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${r() < 0.6 ? '22,15,11' : '134,98,74'},${0.2 + r() * 0.4})`;
      g.fillRect(r() * N, r() * N, 3 + r() * 7, 10 + r() * 34);
    }
    rough(0.92);
  },
  // PEBBLE
  (g, rough) => {
    const r = rng(25);
    g.fillStyle = '#9b9d9f';
    g.fillRect(0, 0, N, N);
    grain(g, r, 2200, 'rgba(70,72,76,0.18)', 'rgba(236,238,240,0.2)', 1.5);
    dirt(g, r, 14, '86,80,72', 0.25, 44);
    scuffs(g, r, 26, 'rgba(70,68,66,0.3)');
    rough(0.38);
  },
  // LENS: the pointed oval, lettering along it, worn by feet
  (g, rough) => {
    const r = rng(26);
    const lens = (k: number) => {
      g.beginPath();
      g.moveTo(128 - 126 * k, 128);
      g.quadraticCurveTo(128, 128 - 236 * k, 128 + 126 * k, 128);
      g.quadraticCurveTo(128, 128 + 236 * k, 128 - 126 * k, 128);
    };
    lens(1);
    g.fillStyle = '#8c2329';
    g.fill();
    lens(0.965);
    g.fillStyle = '#cdb893';
    g.fill();
    g.save();
    lens(0.965);
    g.clip();
    g.save();
    // (the layer is stretched 8 m by 3.4 m: the letters are drawn tall)
    g.translate(128, 130);
    g.scale(1, 1.9);
    text(g, 'RED ROAD', 0, 0, 34, '#8c2329', { weight: 900, italic: true, width: 150 });
    g.restore();
    grain(g, r, 2400, 'rgba(90,72,50,0.25)', 'rgba(240,226,196,0.25)', 1.6);
    dirt(g, r, 26, '84,66,48', 0.3, 34);
    scuffs(g, r, 70, 'rgba(70,56,44,0.3)');
    g.restore();
    rough(0.85);
  },
  // LITTER: 4 x 4: cigarette ends, receipts, flyers, a flattened cup, a lid, straws, leaves, a card
  (g, rough) => {
    const r = rng(27);
    const C = 64;
    for (let q = 0; q < 16; q++) {
      const x = (q % 4) * C, y = Math.floor(q / 4) * C;
      g.save();
      g.beginPath();
      g.rect(x + 2, y + 2, C - 4, C - 4);
      g.clip();
      g.translate(x + 32, y + 32);
      if (q < 4) {
        // (0.24 m of ground: a cigarette end is 30 mm, 8 px)
        for (let i = 0; i < 4 + q; i++) {
          g.save();
          g.translate((r() - 0.5) * 48, (r() - 0.5) * 48);
          g.rotate(r() * 6.28);
          g.fillStyle = '#d8d0c0';
          g.fillRect(-5, -1.6, 5, 3.2);
          g.fillStyle = '#a87a42';
          g.fillRect(0, -1.6, 5, 3.2);
          g.restore();
        }
      } else if (q < 6) {
        g.rotate(r() * 6.28);
        g.fillStyle = '#d4d1c9';
        g.fillRect(-9, -24, 18, 48);
        g.fillStyle = 'rgba(60,60,64,0.6)';
        for (let i = 0; i < 10; i++) g.fillRect(-7, -20 + i * 4, 6 + r() * 8, 1);
      } else if (q < 9) {
        g.rotate((r() - 0.5) * 1.2);
        g.fillStyle = ['#b9b23a', '#a8483f', '#4a7590'][q - 6];
        g.fillRect(-19, -26, 38, 52);
        g.fillStyle = 'rgba(250,248,240,0.85)';
        g.fillRect(-15, -20, 30, 11);
        g.fillRect(-15, -4, 22, 3);
        g.fillRect(-15, 3, 26, 3);
        g.fillRect(-15, 10, 18, 3);
        g.fillStyle = 'rgba(40,36,30,0.28)';
        g.fillRect(-19, 2, 38, 2);
      } else if (q === 9) {
        g.rotate(0.7);
        g.fillStyle = '#d6d2c8';
        g.beginPath();
        g.moveTo(-15, -24);
        g.lineTo(15, -24);
        g.lineTo(10, 24);
        g.lineTo(-10, 24);
        g.fill();
        g.fillStyle = '#5a4030';
        g.fillRect(-13, -8, 26, 14);
      } else if (q === 10) {
        g.strokeStyle = '#cfd2d2';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(0, 0, 21, 0, 6.29);
        g.stroke();
        g.fillStyle = 'rgba(206,210,210,1)';
        g.beginPath();
        g.arc(0, 0, 14, 0, 6.29);
        g.fill();
      } else if (q === 11) {
        g.rotate(0.4);
        g.fillStyle = '#c9c6bd';
        g.fillRect(-28, -2, 56, 3.4);
        g.fillStyle = '#6d8a72';
        g.fillRect(-16, 9, 40, 3.4);
      } else {
        for (let i = 0; i < 5; i++) {
          g.save();
          g.translate((r() - 0.5) * 40, (r() - 0.5) * 40);
          g.rotate(r() * 6.28);
          g.fillStyle = `hsl(${20 + r() * 26},${34 + r() * 20}%,${22 + r() * 16}%)`;
          g.beginPath();
          g.ellipse(0, 0, 11, 5, 0, 0, 6.29);
          g.fill();
          g.fillRect(9, -0.8, 7, 1.6);
          g.restore();
        }
      }
      g.restore();
    }
    rough(0.8);
  },
  // SPRIG: a few twigs with leaves, cut out
  (g, rough) => {
    const r = rng(28);
    for (let t = 0; t < 9; t++) {
      const x0 = 24 + t * 26, lean = (r() - 0.5) * 60, h = 150 + r() * 90;
      g.strokeStyle = '#2e2a18';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x0, N);
      g.lineTo(x0 + lean, N - h);
      g.stroke();
      for (let k = 0; k < 26; k++) {
        const f = 1 - Math.pow(r(), 0.6) * 0.95; // (thinner towards the tips)
        if (r() < f * 0.5) continue;
        g.fillStyle = `hsl(${78 + r() * 20},${15 + r() * 13}%,${14 + r() * 17}%)`;
        g.beginPath();
        g.ellipse(x0 + lean * f + (r() - 0.5) * 24, N - h * f + (r() - 0.5) * 8, 9, 5, r() * 6.28, 0, 6.29);
        g.fill();
      }
    }
    rough(0.72);
  },
  // MAIL
  (g, rough) => {
    const r = rng(31);
    g.fillStyle = '#a8231c';
    g.fillRect(0, 0, N, N);
    dirt(g, r, 16, '60,10,8', 0.3, 50);
    g.fillStyle = '#2a0f0d';
    g.fillRect(16, 52, 96, 13); // the slot under its hood
    g.fillStyle = '#c4473c';
    g.fillRect(12, 44, 104, 8);
    text(g, '우체통', 64, 100, 30, '#f1ebe2', { weight: 800, width: 96 });
    text(g, 'POST', 64, 126, 15, '#f1ebe2', { weight: 600 });
    g.fillStyle = '#ece7dc';
    g.fillRect(26, 150, 76, 44);
    text(g, '수집 시각', 64, 160, 10, '#5a201b', { weight: 700 });
    text(g, '평일 14:00', 64, 174, 10, '#332f2b', { weight: 600 });
    text(g, '토·공휴일 쉼', 64, 187, 8.5, '#332f2b', { weight: 500 });
    g.strokeStyle = 'rgba(50,6,4,0.7)';
    g.lineWidth = 1.5;
    g.strokeRect(12, 142, 104, 102);
    scuffs(g, r, 50, 'rgba(230,170,160,0.35)', 150);
    dirt(g, r, 12, '40,30,24', 0.35, 34);
    rough(0.42);
  },
  // GRIT
  (g, rough) => {
    const r = rng(32);
    g.fillStyle = '#d3a52a';
    g.fillRect(0, 0, N, N);
    dirt(g, r, 24, '110,76,20', 0.28, 60);
    text(g, '제 설 함', 128, 60, 48, '#2b3a55', { weight: 800, width: 220 });
    text(g, '눈이 오면 누구나 쓰실 수 있습니다', 128, 98, 13.5, '#3a3428', { weight: 700, width: 226 });
    g.fillStyle = '#ece6d6';
    g.fillRect(24, 114, 208, 38);
    text(g, '염화칼슘 · 모래 · 삽', 128, 133, 17, '#2b3a55', { weight: 700 });
    scuffs(g, r, 80, 'rgba(90,66,24,0.4)', 20);
    dirt(g, r, 18, '50,42,34', 0.4, 40);
    rough(0.6);
  },
  // BINS
  (g, rough) => {
    const r = rng(33);
    g.fillStyle = '#6d7274';
    g.fillRect(0, 0, N, N);
    dirt(g, r, 20, '40,42,42', 0.3, 50);
    for (const [x, name, en, col] of [[0, '일반쓰레기', 'GENERAL', '#39424b'], [128, '재활용품', 'RECYCLE', '#2f6f58']] as const) {
      g.fillStyle = col;
      g.fillRect(x + 8, 20, 112, 82);
      g.fillStyle = '#0d0e0f';
      g.beginPath();
      if (x) g.arc(x + 64, 56, 22, 0, 6.29);
      else g.roundRect(x + 24, 38, 80, 34, 8);
      g.fill();
      text(g, name, x + 64, 124, 19, '#eef0ee', { weight: 800, width: 108 });
      text(g, en, x + 64, 144, 11, '#d2d6d4', { weight: 600 });
      g.strokeStyle = 'rgba(20,22,22,0.7)';
      g.lineWidth = 2;
      g.strokeRect(x + 8, 158, 112, 90);
    }
    for (let i = 0; i < 9; i++) { // what ran down from the mouths
      const x = 20 + r() * 216, y = 80 + r() * 20;
      g.fillStyle = `rgba(30,24,18,${0.15 + r() * 0.25})`;
      g.fillRect(x, y, 2 + r() * 5, 30 + r() * 90);
    }
    scuffs(g, r, 60, 'rgba(190,194,194,0.4)', 150);
    rough(0.45);
  },
  // TAXI
  (g, rough) => {
    const r = rng(34);
    g.fillStyle = '#28486e';
    g.fillRect(0, 0, N, 128);
    text(g, '택시', 88, 58, 66, '#f3f1ea', { weight: 800 });
    text(g, 'TAXI', 204, 58, 28, '#f3f1ea', { weight: 800 });
    text(g, '타는 곳', 128, 108, 20, '#dfe4ea', { weight: 700 });
    g.fillStyle = '#e9e6dc';
    g.fillRect(0, 128, N, 128);
    text(g, '줄을 서서 차례로 타 주세요', 128, 156, 17, '#28486e', { weight: 700, width: 236 });
    for (let i = 0; i < 5; i++) text(g, ['기본 거리를 지나면 요금이 더해집니다', '밤에는 할증 요금이 붙습니다', '짐은 기사에게 알려 주세요', '승차 거부 신고는 구청으로', '금연 구역입니다'][i], 16, 180 + i * 15, 10, '#4a4844', { weight: 500, align: 'left' });
    dirt(g, r, 14, '70,64,56', 0.25, 36);
    rough(0.35);
  },
  // NOTICE
  (g, rough) => {
    const r = rng(35);
    g.fillStyle = '#7e6a4d';
    g.fillRect(0, 0, N, N);
    grain(g, r, 1500, 'rgba(50,36,20,0.4)', 'rgba(170,146,110,0.4)', 2.4);
    g.fillStyle = '#35523f';
    g.fillRect(0, 0, N, 34);
    text(g, '우리 동네 게시판', 128, 18, 21, '#efece2', { weight: 800 });
    const heads = ['강좌 안내', '분리배출 요일', '주차 단속 안내', '벼룩시장', '헌혈의 날', '공사 안내', '도서관 소식', '잃어버린 고양이', '방역 일정'];
    for (let i = 0; i < 9; i++) {
      const w = 58 + r() * 14, h = 58 + r() * 8, x = 10 + (i % 3) * 82 + r() * 8, y = 42 + Math.floor(i / 3) * 71 + r() * 5;
      g.save();
      g.translate(x + w / 2, y + h / 2);
      g.rotate((r() - 0.5) * 0.09);
      const c = ['#ece8dd', '#e2d9a8', '#cfdde2', '#e6cfc4', '#d6e0c6'][Math.floor(r() * 5)];
      g.fillStyle = c;
      g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = ['#8f3b2d', '#2d4c6e', '#3c5b3c', '#5a4570'][Math.floor(r() * 4)];
      g.fillRect(-w / 2, -h / 2, w, 15);
      text(g, heads[i], 0, -h / 2 + 8, 9.5, '#f4f1ea', { weight: 700, width: w - 4 });
      for (let q = 0; q < 6; q++) {
        g.fillStyle = 'rgba(50,48,44,0.55)';
        g.fillRect(-w / 2 + 5, -h / 2 + 21 + q * 6, (w - 10) * (0.5 + 0.5 * r()), 1.8);
      }
      g.restore();
    }
    rough(0.3);
  },
  // HOARD
  (g, rough) => {
    const r = rng(36);
    g.fillStyle = '#c3c5c3';
    g.fillRect(0, 0, N, N);
    for (let x = 0; x < N; x += 16) {
      g.fillStyle = 'rgba(70,74,74,0.35)';
      g.fillRect(x, 0, 2, N);
      g.fillStyle = 'rgba(255,255,255,0.4)';
      g.fillRect(x + 2, 0, 3, N);
    }
    g.fillStyle = '#c69a2c';
    g.fillRect(150, 118, 34, 22);
    text(g, '안전제일', 167, 130, 8, '#25231f', { weight: 800 });
    for (const [x, y, w, h, c] of [[34, 128, 26, 36, '#2f4c72'], [64, 130, 26, 36, '#dcd6c6'], [206, 134, 28, 38, '#8c3a30']] as const) {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(240,238,230,0.7)';
      for (let q = 0; q < 5; q++) g.fillRect(x + 3, y + 5 + q * 6, (w - 6) * (0.5 + 0.5 * r()), 2);
    }
    for (let i = 0; i < 16; i++) {
      const x = r() * N, h = 40 + r() * 130;
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, `rgba(88,70,52,${0.1 + r() * 0.2})`);
      gr.addColorStop(1, 'rgba(88,70,52,0)');
      g.fillStyle = gr;
      g.fillRect(x, 0, 2 + r() * 8, h);
    }
    const gr = g.createLinearGradient(0, 200, 0, N);
    gr.addColorStop(0, 'rgba(70,58,44,0)');
    gr.addColorStop(1, 'rgba(70,58,44,0.6)');
    g.fillStyle = gr;
    g.fillRect(0, 200, N, 56);
    scuffs(g, r, 50, 'rgba(70,66,60,0.4)', 120);
    rough(0.5);
  },
  // BARRIER
  (g, rough) => {
    const r = rng(37);
    g.fillStyle = '#d2a01f';
    g.fillRect(0, 0, N, N);
    text(g, '안전제일', 128, 64, 56, '#262420', { weight: 800, width: 230 });
    dirt(g, r, 22, '70,50,20', 0.4, 46);
    scuffs(g, r, 90, 'rgba(90,62,16,0.5)');
    rough(0.55);
  },
  // NOPARK
  (g, rough) => {
    const r = rng(38);
    g.fillStyle = '#c4491d';
    g.fillRect(0, 0, N, N);
    g.fillStyle = '#ebe6dc';
    g.fillRect(14, 10, 228, 106);
    text(g, '주차금지', 128, 66, 56, '#a3281c', { weight: 800, width: 210 });
    dirt(g, r, 24, '60,26,14', 0.35, 44);
    scuffs(g, r, 60, 'rgba(240,190,160,0.4)', 128);
    rough(0.5);
  },
  // BLOOM: a bed seen from the side, dense below, flowers above
  (g, rough) => {
    const r = rng(39);
    for (let i = 0; i < 520; i++) {
      const h = Math.pow(r(), 0.8) * 190, x = r() * N;
      g.fillStyle = `hsl(${88 + r() * 30},${18 + r() * 20}%,${12 + r() * 18 + h * 0.03}%)`;
      g.beginPath();
      g.ellipse(x, N - h, 9, 4.5, r() * 6.28, 0, 6.29);
      g.fill();
    }
    for (let i = 0; i < 95; i++) {
      const x = 8 + r() * 240, y = N - 60 - r() * 150, s = 5 + r() * 4;
      g.fillStyle = `hsl(${[44, 8, 330, 280][Math.floor(r() * 4)] + r() * 10},${45 + r() * 20}%,${45 + r() * 16}%)`;
      for (let q = 0; q < 5; q++) {
        g.beginPath();
        g.arc(x + Math.cos(q * 1.257) * s * 0.6, y + Math.sin(q * 1.257) * s * 0.6, s * 0.55, 0, 6.29);
        g.fill();
      }
      g.fillStyle = '#c99a3a';
      g.beginPath();
      g.arc(x, y, s * 0.3, 0, 6.29);
      g.fill();
    }
    rough(0.8);
  },
  // POSTER 0: an evening concert by the river
  ...poster((g, r) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#141b38');
    gr.addColorStop(0.55, '#4a3a63');
    gr.addColorStop(0.72, '#c08466');
    gr.addColorStop(0.73, '#26304a');
    gr.addColorStop(1, '#10162a');
    g.fillStyle = gr;
    g.fillRect(0, 0, N, 512);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(240,236,220,${0.2 + r() * 0.7})`;
      g.fillRect(r() * N, r() * 240, 1.4, 1.4);
    }
    g.fillStyle = '#1a2036'; // the far bank
    for (let x = 0; x < N; x += 14) g.fillRect(x, 372 - 14 - r() * 50, 13, 80);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(250,206,130,${0.25 + r() * 0.5})`;
      g.fillRect(r() * N, 376 + Math.pow(r(), 2) * 120, 8 + r() * 26, 1.6);
    }
    g.strokeStyle = '#e8dcc0';
    g.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(128, 372, 40 + i * 16, Math.PI, 0);
      g.stroke();
    }
    text(g, '강바람 음악회', 128, 86, 37, '#f3ecd8', { weight: 800, width: 226 });
    text(g, '해 질 무렵 둔치 잔디밭에서', 128, 126, 16, '#e6d9c4', { weight: 600 });
    text(g, '토요일 저녁 7시 · 무료', 128, 446, 20, '#f3ecd8', { weight: 700 });
    text(g, '비가 오면 다음 주로 미룹니다', 128, 474, 12, '#c6bfb4', { weight: 500 });
  }),
  // POSTER 1: a coffee
  ...poster((g, r) => {
    g.fillStyle = '#d9c7a6';
    g.fillRect(0, 0, N, 512);
    g.fillStyle = '#b8472c';
    g.beginPath();
    g.arc(128, 300, 112, 0, 6.29);
    g.fill();
    g.fillStyle = 'rgba(40,20,10,0.28)';
    g.beginPath();
    g.ellipse(140, 432, 84, 13, 0, 0, 6.29);
    g.fill();
    const c = g.createLinearGradient(70, 0, 190, 0);
    c.addColorStop(0, '#5a3a22');
    c.addColorStop(0.3, '#8c5f38');
    c.addColorStop(0.5, '#6b4527');
    c.addColorStop(1, '#2c190e');
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(72, 220);
    g.lineTo(186, 220);
    g.lineTo(170, 430);
    g.lineTo(88, 430);
    g.fill();
    for (let i = 0; i < 9; i++) {
      g.save();
      g.translate(88 + r() * 80, 232 + r() * 70);
      g.rotate(r() * 3);
      g.fillStyle = 'rgba(240,226,200,0.4)';
      g.fillRect(-13, -13, 26, 26);
      g.restore();
    }
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(84, 230, 7, 180);
    g.fillStyle = '#efe9dd';
    g.beginPath();
    g.roundRect(64, 204, 130, 18, 8);
    g.fill();
    g.strokeStyle = '#2f4a3c';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(134, 206);
    g.lineTo(158, 122);
    g.stroke();
    text(g, '오늘도, 한 잔', 128, 62, 38, '#3b2417', { weight: 800, width: 226 });
    text(g, '겨울 콜드브루', 80, 112, 17, '#6d3a20', { weight: 700 });
    text(g, '기가커피', 128, 474, 28, '#3b2417', { weight: 800 });
  }),
  // POSTER 2: the city's own notice, walk on the right side of a phone
  ...poster((g, r) => {
    g.fillStyle = '#e4e1d6';
    g.fillRect(0, 0, N, 512);
    g.fillStyle = '#2d5a6e';
    g.fillRect(0, 0, N, 206);
    text(g, '걸을 때는', 128, 66, 42, '#f0ede2', { weight: 800 });
    text(g, '앞을 봐 주세요', 128, 118, 36, '#e6c25a', { weight: 800, width: 226 });
    text(g, '휴대전화를 보며 건너지 않습니다', 128, 164, 14.5, '#d5dfe0', { weight: 600, width: 226 });
    g.fillStyle = '#4b4e50';
    g.fillRect(0, 340, N, 100);
    g.fillStyle = '#dcd9cf';
    for (let x = 8; x < N; x += 40) g.fillRect(x, 346, 22, 88);
    for (const [x, col] of [[84, '#8a3b2a'], [170, '#35593f']] as const) {
      g.fillStyle = '#c99b78';
      g.beginPath();
      g.arc(x, 252, 17, 0, 6.29);
      g.fill();
      g.fillStyle = col;
      g.beginPath();
      g.roundRect(x - 20, 272, 40, 66, 10);
      g.fill();
      g.fillStyle = '#26282c';
      g.fillRect(x - 16, 334, 12, 52);
      g.fillRect(x + 4, 334, 12, 46);
    }
    dirt(g, r, 6, '120,110,96', 0.12, 60);
    text(g, '우리 구가 함께합니다', 128, 474, 17, '#2d5a6e', { weight: 700 });
  }),
  // ROUTES
  (g, rough) => {
    const r = rng(43);
    g.fillStyle = '#eceae2';
    g.fillRect(0, 0, N, N);
    g.fillStyle = '#29415f';
    g.fillRect(0, 0, N, 30);
    text(g, '노선 안내', 128, 16, 18, '#f0eee6', { weight: 800 });
    const rows: [string, string][] = [['273', '#2552a3'], ['7016', '#3f8f36'], ['602', '#1f4797'], ['마포16', '#6f9a35'], ['9711', '#b22c33']];
    rows.forEach(([n, c], i) => {
      const y = 38 + i * 43;
      g.fillStyle = c;
      g.fillRect(8, y, 62, 24);
      text(g, n, 39, y + 13, 17, '#f4f2ec', { weight: 800, width: 58 });
      g.fillStyle = c;
      g.fillRect(80, y + 11, 166, 2.4);
      for (let q = 0; q < 13; q++) {
        const x = 82 + q * 13.4;
        g.fillStyle = q === 5 ? '#b23a28' : '#f4f2ec';
        g.strokeStyle = c;
        g.beginPath();
        g.arc(x, y + 12, q === 5 ? 4 : 2.6, 0, 6.29);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(50,50,52,0.75)';
        g.fillRect(x - 1, y + 18, 2, 6 + r() * 10);
      }
      text(g, '첫차 04:20  막차 23:10', 39, y + 32, 6.4, '#56585a', { weight: 600 });
    });
    dirt(g, r, 8, '110,100,84', 0.12, 40);
    rough(0.3);
  },
  // BIT
  (g, rough) => {
    g.fillStyle = '#0b0c0d';
    g.fillRect(0, 0, N, 128);
    const rows: [string, string, string][] = [['273', '3분', '2번째 전'], ['7016', '5분', '4번째 전'], ['마포16', '곧 도착', '']];
    rows.forEach(([n, t, w], i) => {
      text(g, n, 10, 22 + i * 32, 25, '#d99a32', { weight: 700, align: 'left', width: 84 });
      text(g, t, 106, 22 + i * 32, 25, i === 2 ? '#c8503c' : '#7fae5a', { weight: 700, align: 'left', width: 74 });
      text(g, w, 186, 22 + i * 32, 17, '#bdb7a8', { weight: 600, align: 'left', width: 66 });
    });
    text(g, '오늘 맑음 · 찬바람 조심하세요', 10, 116, 13, '#8f9aa4', { weight: 600, align: 'left' });
    g.fillStyle = 'rgba(0,0,0,0.35)'; // the diodes' grid
    for (let y = 0; y < 128; y += 3) g.fillRect(0, y, N, 1);
    g.fillStyle = '#ebe9e0';
    g.fillRect(0, 128, N, 128);
    g.fillStyle = '#2b5c9c';
    g.fillRect(0, 128, N, 24);
    g.beginPath();
    g.roundRect(14, 168, 62, 62, 10);
    g.fill();
    g.fillStyle = '#ebe9e0';
    g.beginPath();
    g.roundRect(26, 180, 38, 34, 5);
    g.fill();
    g.fillRect(30, 214, 7, 7);
    g.fillRect(53, 214, 7, 7);
    g.fillStyle = '#2b5c9c';
    g.fillRect(30, 185, 30, 14);
    text(g, '버스 정류소', 166, 184, 28, '#2a2d30', { weight: 800, width: 160 });
    text(g, 'BUS STOP', 166, 216, 17, '#55585c', { weight: 700 });
    rough(0.3);
  },
];
if (PAINTERS.length !== SL.COUNT) throw new Error('street furniture texture layers out of step');

/** The array texture, flat grey until `step` has painted its layers (a few per call). */
export function startStreetTexture(): { tex: THREE.DataArrayTexture; step(ms: number): boolean } {
  const data = new Uint8Array(N * N * 4 * SL.COUNT).fill(128);
  const t = new THREE.DataArrayTexture(data, N, N, SL.COUNT);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  let li = 0;
  let cv: HTMLCanvasElement | null = null;
  return {
    tex: t,
    step(ms: number) {
      if (li >= PAINTERS.length) return true;
      const end = performance.now() + ms;
      cv ??= Object.assign(document.createElement('canvas'), { width: N, height: N });
      const g = cv.getContext('2d', { willReadFrequently: true })!;
      do {
        g.save();
        g.clearRect(0, 0, N, N);
        let rv = 0.8;
        PAINTERS[li](g, (v) => (rv = v));
        g.restore();
        const px = g.getImageData(0, 0, N, N).data;
        const o = li * N * N * 4;
        const r = rng(200 + li);
        // (the colour of what is cut out follows the layer's own, so no edge pales in the mipmaps)
        let ar = 0, ag = 0, ab = 0, n = 0;
        for (let i = 0; i < px.length; i += 4)
          if (px[i + 3] >= 110) (ar += px[i]), (ag += px[i + 1]), (ab += px[i + 2]), n++;
        for (let i = 0; i < N * N; i++) {
          const cut = px[i * 4 + 3] < 110;
          data[o + i * 4] = cut ? ar / n : px[i * 4];
          data[o + i * 4 + 1] = cut ? ag / n : px[i * 4 + 1];
          data[o + i * 4 + 2] = cut ? ab / n : px[i * 4 + 2];
          data[o + i * 4 + 3] = cut ? 0 : Math.max(12, Math.min(255, (rv + (r() - 0.5) * 0.08) * 255));
        }
        li++;
      } while (li < PAINTERS.length && performance.now() < end);
      if (li < PAINTERS.length) return false;
      cv = null;
      t.needsUpdate = true;
      return true;
    },
  };
}
