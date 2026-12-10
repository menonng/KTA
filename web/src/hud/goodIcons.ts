// Little pictures of the goods for the shop list and the bag (drawn once per good on a canvas,
// kept as data URLs). Each model type has its own drawing in the good's colours.
import type { Good } from '../play/goods';
import { CLOTHES } from '../play/clothes';

const cache = new Map<string, string>();
const S = 96;
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export function goodIcon(g: Good): string {
  const hit = cache.get(g.id);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d')!;
  const a = g.col, b = g.col2 ?? shade(g.col, -0.4);
  const rr = (x: number, y: number, w: number, h: number, r: number) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  };
  const lin = (x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => {
    const gr = c.createLinearGradient(x0, y0, x1, y1);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    return gr;
  };
  const label = (t: string, x: number, y: number, size: number, col: string) => {
    c.fillStyle = col;
    c.font = `800 ${size}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(t, x, y, 70);
  };
  // soft floor shadow
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.beginPath();
  c.ellipse(48, 84, 30, 6, 0, 0, 7);
  c.fill();
  switch (g.model) {
    case 'bun': {
      c.fillStyle = lin(0, 30, 0, 80, [[0, shade(a, 0.25)], [1, shade(a, -0.35)]]);
      c.beginPath();
      c.ellipse(48, 58, 32, 22, 0, 0, 7);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath();
      c.ellipse(40, 48, 14, 7, -0.3, 0, 7);
      c.fill();
      // the bag's film and a sticker
      c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(48, 58, 36, 26, 0, 0, 7);
      c.stroke();
      if (g.label) {
        rr(26, 62, 44, 16, 3);
        c.fillStyle = b;
        c.fill();
        label(g.label, 48, 70, 11, shade(b, -0.8));
      }
      break;
    }
    case 'toast':
      c.fillStyle = '#f3ecdd';
      c.beginPath();
      c.moveTo(18, 70);
      c.lineTo(48, 24);
      c.lineTo(78, 70);
      c.closePath();
      c.fill();
      c.fillStyle = '#d9a253';
      c.fillRect(24, 52, 48, 10);
      c.fillStyle = b;
      c.fillRect(26, 58, 44, 6);
      c.fillStyle = '#8fbf5a';
      c.fillRect(28, 50, 40, 3);
      c.fillStyle = '#e6dcc4';
      c.fillRect(18, 64, 60, 12);
      break;
    case 'waffle':
    case 'hotteok': {
      c.fillStyle = lin(0, 30, 0, 80, [[0, shade(a, 0.2)], [1, shade(a, -0.3)]]);
      c.beginPath();
      if (g.model === 'waffle') c.arc(48, 62, 30, Math.PI, 0);
      else c.ellipse(48, 46, 28, 20, 0, 0, 7);
      c.fill();
      if (g.model === 'waffle') {
        c.strokeStyle = shade(a, -0.4);
        c.lineWidth = 2;
        for (let i = -3; i <= 3; i++) {
          c.beginPath();
          c.moveTo(48 + i * 8, 34);
          c.lineTo(48 + i * 8, 62);
          c.stroke();
        }
        c.fillStyle = b;
        c.fillRect(20, 58, 56, 6);
      }
      c.fillStyle = '#f4f0e6';
      c.beginPath();
      c.moveTo(28, 54);
      c.lineTo(68, 54);
      c.lineTo(62, 82);
      c.lineTo(34, 82);
      c.closePath();
      c.fill();
      break;
    }
    case 'gimbap':
    case 'twist':
    case 'skewer':
    case 'bar':
    case 'pills':
    case 'tube': {
      c.save();
      c.translate(48, 52);
      c.rotate(-0.6);
      if (g.model === 'skewer') {
        c.fillStyle = '#c9a46a';
        c.fillRect(-2, -36, 4, 76);
        c.fillStyle = lin(-12, 0, 12, 0, [[0, shade(a, -0.2)], [0.5, shade(a, 0.2)], [1, shade(a, -0.3)]]);
        for (let i = 0; i < 3; i++) {
          rr(-11, -30 + i * 16, 22, 13, 4);
          c.fill();
        }
      } else if (g.model === 'gimbap') {
        c.fillStyle = lin(-12, 0, 12, 0, [[0, '#9aa0a6'], [0.5, '#eef0f2'], [1, '#8a9096']]);
        rr(-12, -34, 24, 70, 6);
        c.fill();
        c.fillStyle = '#16200f';
        c.beginPath();
        c.ellipse(0, -32, 11, 5, 0, 0, 7);
        c.fill();
        c.fillStyle = '#f4f2ea';
        c.beginPath();
        c.ellipse(0, -32, 8, 3.4, 0, 0, 7);
        c.fill();
        c.fillStyle = '#e07a2a';
        c.fillRect(-2, -33, 3, 2);
      } else if (g.model === 'twist') {
        c.fillStyle = a;
        for (let i = 0; i < 6; i++) {
          c.beginPath();
          c.ellipse(i % 2 ? 3 : -3, -28 + i * 11, 9, 7, i % 2 ? 0.5 : -0.5, 0, 7);
          c.fill();
        }
        c.fillStyle = 'rgba(255,255,255,0.6)';
        for (let i = 0; i < 20; i++) c.fillRect(((i * 37) % 16) - 8, -32 + ((i * 53) % 64), 1.5, 1.5);
      } else {
        const w = g.model === 'tube' ? 16 : g.model === 'pills' ? 30 : 20;
        c.fillStyle = lin(-w / 2, 0, w / 2, 0, [[0, shade(a, -0.25)], [0.5, shade(a, 0.15)], [1, shade(a, -0.3)]]);
        rr(-w / 2, -32, w, 64, g.model === 'tube' ? 5 : 3);
        c.fill();
        if (g.model === 'pills') {
          c.fillStyle = '#ffffff';
          for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
            c.beginPath();
            c.arc(-7 + j * 14, -22 + i * 14, 4.5, 0, 7);
            c.fill();
          }
        } else {
          c.fillStyle = b;
          c.fillRect(-w / 2, -6, w, 14);
          if (g.model === 'tube') {
            c.fillStyle = '#2a2d33';
            c.fillRect(-6, -40, 12, 10);
          }
        }
      }
      c.restore();
      if (g.label && g.model !== 'skewer' && g.model !== 'gimbap') label(g.label, 48, 88, 10, '#222');
      break;
    }
    case 'samgak':
      c.fillStyle = '#f6f6f2';
      c.beginPath();
      c.moveTo(48, 18);
      c.lineTo(82, 76);
      c.lineTo(14, 76);
      c.closePath();
      c.fill();
      c.fillStyle = '#1d2a1c';
      c.fillRect(26, 58, 44, 18);
      c.fillStyle = '#c0392b';
      c.fillRect(46, 18, 4, 58);
      label(g.label ?? '', 48, 46, 11, '#244a7a');
      break;
    case 'cupcoffee':
    case 'icecup':
    case 'tteok':
    case 'fruitcup': {
      const clear = g.model === 'icecup' || g.model === 'fruitcup';
      c.fillStyle = clear ? 'rgba(220,235,240,0.55)' : lin(26, 0, 70, 0, [[0, '#d9d4c8'], [0.5, '#fbfaf6'], [1, '#cfc9bc']]);
      c.beginPath();
      c.moveTo(26, 30);
      c.lineTo(70, 30);
      c.lineTo(64, 82);
      c.lineTo(32, 82);
      c.closePath();
      c.fill();
      if (clear) {
        c.fillStyle = a;
        c.beginPath();
        c.moveTo(28, 40);
        c.lineTo(68, 40);
        c.lineTo(64, 80);
        c.lineTo(32, 80);
        c.closePath();
        c.fill();
        if (g.model === 'fruitcup') {
          c.fillStyle = b;
          for (let i = 0; i < 6; i++) c.fillRect(32 + (i % 3) * 11, 46 + Math.floor(i / 3) * 14, 9, 9);
        } else {
          c.fillStyle = 'rgba(255,255,255,0.55)';
          for (let i = 0; i < 4; i++) c.fillRect(34 + i * 7, 44 + (i % 2) * 9, 8, 8);
        }
        c.fillStyle = '#e8eef0';
        c.fillRect(56, 12, 4, 24);
      } else if (g.model === 'cupcoffee') {
        c.fillStyle = b;
        c.fillRect(28, 46, 40, 18);
        c.fillStyle = '#2a2a2c';
        rr(22, 24, 52, 9, 3);
        c.fill();
      } else {
        c.fillStyle = b;
        c.beginPath();
        c.ellipse(48, 32, 22, 6, 0, 0, 7);
        c.fill();
        for (let i = 0; i < 4; i++) {
          c.fillStyle = shade(b, 0.15);
          rr(32 + i * 8, 22 + (i % 2) * 4, 7, 12, 3);
          c.fill();
        }
        c.fillStyle = '#c9a46a';
        c.fillRect(58, 10, 3, 26);
      }
      break;
    }
    case 'milkjar':
      c.fillStyle = lin(20, 0, 76, 0, [[0, shade(a, -0.2)], [0.45, shade(a, 0.3)], [1, shade(a, -0.3)]]);
      c.beginPath();
      c.moveTo(38, 26);
      c.quadraticCurveTo(14, 46, 26, 80);
      c.lineTo(70, 80);
      c.quadraticCurveTo(82, 46, 58, 26);
      c.closePath();
      c.fill();
      c.fillStyle = '#e9e6dc';
      c.fillRect(37, 20, 22, 7);
      c.fillStyle = '#d9473a';
      c.fillRect(55, 6, 3, 18);
      label('바나나', 48, 56, 13, b);
      break;
    case 'can':
    case 'bottle':
    case 'drink': {
      const w = g.model === 'drink' ? 22 : g.model === 'can' ? 30 : 26;
      const top = g.model === 'bottle' ? 14 : g.model === 'drink' ? 28 : 22;
      c.fillStyle = lin(48 - w / 2, 0, 48 + w / 2, 0, [[0, shade(a, -0.3)], [0.4, shade(a, 0.25)], [1, shade(a, -0.4)]]);
      if (g.model === 'can') rr(48 - w / 2, top, w, 82 - top, 4);
      else {
        c.beginPath();
        c.moveTo(48 - 5, top);
        c.lineTo(48 + 5, top);
        c.lineTo(48 + w / 2, top + 18);
        c.lineTo(48 + w / 2, 82);
        c.lineTo(48 - w / 2, 82);
        c.lineTo(48 - w / 2, top + 18);
        c.closePath();
      }
      c.fill();
      c.fillStyle = b;
      c.fillRect(48 - w / 2, 48, w, 18);
      if (g.model === 'can') {
        c.fillStyle = '#c9ccce';
        c.fillRect(48 - w / 2, top, w, 4);
      } else {
        c.fillStyle = g.model === 'bottle' ? '#2a7ac0' : '#d8b64a';
        c.fillRect(48 - 6, top - 6, 12, 7);
      }
      break;
    }
    case 'cone':
      c.fillStyle = '#c48a48';
      c.beginPath();
      c.moveTo(34, 44);
      c.lineTo(62, 44);
      c.lineTo(48, 86);
      c.closePath();
      c.fill();
      c.strokeStyle = '#9a6430';
      c.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(36 + i * 6, 46);
        c.lineTo(48 + i * 3, 80);
        c.stroke();
      }
      c.fillStyle = a;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.ellipse(48, 40 - i * 9, 17 - i * 4, 8, 0, 0, 7);
        c.fill();
      }
      c.fillStyle = b;
      c.beginPath();
      c.arc(48, 14, 3, 0, 7);
      c.fill();
      break;
    case 'lunchbox':
    case 'box':
    case 'pack':
    case 'ticket': {
      const h = g.model === 'ticket' ? 34 : g.model === 'pack' ? 50 : 40;
      c.fillStyle = lin(0, 48 - h / 2, 0, 48 + h / 2, [[0, shade(a, 0.15)], [1, shade(a, -0.2)]]);
      rr(16, 48 - h / 2 + 10, 64, h, 4);
      c.fill();
      if (g.model === 'lunchbox') {
        c.fillStyle = 'rgba(230,240,245,0.6)';
        rr(18, 48 - h / 2 + 12, 60, h - 4, 3);
        c.fill();
        c.fillStyle = b;
        c.fillRect(22, 44, 26, 14);
        c.fillStyle = '#f4f2ea';
        c.fillRect(50, 44, 24, 14);
        c.fillStyle = '#5a8a3a';
        c.fillRect(22, 36, 52, 6);
      } else {
        c.fillStyle = b;
        c.fillRect(16, 50, 64, 10);
        if (g.label) label(g.label, 48, 44, 12, shade(b, -0.6));
      }
      break;
    }
    case 'bouquet':
    case 'rose': {
      c.fillStyle = '#3f7a3a';
      c.fillRect(46, 50, 4, 34);
      if (g.model === 'bouquet') {
        c.fillStyle = '#efe8dc';
        c.beginPath();
        c.moveTo(22, 34);
        c.lineTo(74, 34);
        c.lineTo(52, 86);
        c.lineTo(44, 86);
        c.closePath();
        c.fill();
        const cols = [a, b, '#f0b83a', a, '#e78aa6'];
        for (let i = 0; i < 7; i++) {
          c.fillStyle = cols[i % cols.length];
          c.beginPath();
          c.arc(30 + (i % 4) * 12 + (i > 3 ? 6 : 0), 30 - (i > 3 ? 10 : 0), 8, 0, 7);
          c.fill();
        }
      } else {
        c.fillStyle = a;
        c.beginPath();
        c.ellipse(48, 34, 11, 13, 0, 0, 7);
        c.fill();
        c.fillStyle = shade(a, -0.3);
        c.beginPath();
        c.arc(48, 32, 5, 0, 7);
        c.fill();
        c.fillStyle = b;
        c.beginPath();
        c.ellipse(40, 60, 8, 4, 0.6, 0, 7);
        c.fill();
      }
      break;
    }
    case 'umbrella':
      c.save();
      c.translate(48, 50);
      c.rotate(-0.7);
      c.fillStyle = a;
      c.beginPath();
      c.moveTo(-8, -26);
      c.lineTo(8, -26);
      c.lineTo(3, 30);
      c.lineTo(-3, 30);
      c.closePath();
      c.fill();
      c.strokeStyle = '#3a2a1a';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(0, 30);
      c.lineTo(0, 38);
      c.arc(-6, 38, 6, 0, Math.PI);
      c.stroke();
      c.restore();
      break;
    case 'clothes': {
      c.fillStyle = lin(0, 20, 0, 84, [[0, shade(a, 0.15)], [1, shade(a, -0.2)]]);
      c.beginPath();
      c.moveTo(34, 18);
      c.lineTo(14, 30);
      c.lineTo(20, 46);
      c.lineTo(28, 42);
      c.lineTo(28, 84);
      c.lineTo(68, 84);
      c.lineTo(68, 42);
      c.lineTo(76, 46);
      c.lineTo(82, 30);
      c.lineTo(62, 18);
      c.quadraticCurveTo(48, 28, 34, 18);
      c.fill();
      const cl = g.cloth ? CLOTHES[g.cloth] : undefined;
      const fab = cl?.fabric;
      if (fab === 'check' || fab === 'oxford' || fab === 'flannel') {
        c.strokeStyle = b;
        c.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          c.beginPath();
          c.moveTo(28 + i * 8, 22);
          c.lineTo(28 + i * 8, 84);
          c.stroke();
          c.beginPath();
          c.moveTo(20, 34 + i * 9);
          c.lineTo(76, 34 + i * 9);
          c.stroke();
        }
      } else if (fab === 'knit') {
        c.strokeStyle = shade(a, -0.25);
        c.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          for (let y = 26; y < 84; y += 6) c.lineTo(34 + i * 10 + ((y / 6) % 2 ? 3 : -3), y);
          c.stroke();
        }
      } else if (cl?.shape.hood) {
        c.fillStyle = b;
        c.fillRect(36, 60, 24, 12);
        c.beginPath();
        c.ellipse(48, 22, 14, 7, 0, 0, Math.PI);
        c.fill();
      } else if (fab === 'quilt') {
        c.strokeStyle = b;
        c.lineWidth = 2;
        for (let y = 34; y < 84; y += 8) {
          c.beginPath();
          c.moveTo(28, y);
          c.lineTo(68, y);
          c.stroke();
        }
      } else if (cl?.print && g.col2) label(cl.print === '뭐신사' ? 'MWOSINSA' : cl.print, 48, 46, cl.print.length > 5 ? 6 : 9, g.col2);
      break;
    }
    case 'coat': {
      // Outer: a long or short body with a zip, quilted channels for padding, sleeveless for a vest.
      const cl = g.cloth ? CLOTHES[g.cloth] : undefined;
      const long = cl?.shape.skirt !== undefined, vest = cl?.shape.sleeve === 0;
      const bot = long ? 90 : 76;
      c.fillStyle = lin(0, 14, 0, bot, [[0, shade(a, 0.18)], [1, shade(a, -0.25)]]);
      c.beginPath();
      c.moveTo(36, 14);
      if (vest) {
        c.lineTo(28, 22);
        c.lineTo(30, bot);
        c.lineTo(66, bot);
        c.lineTo(68, 22);
      } else {
        c.lineTo(16, 24);
        c.lineTo(12, long ? 72 : 64);
        c.lineTo(22, long ? 72 : 64);
        c.lineTo(26, 38);
        c.lineTo(26, bot);
        c.lineTo(70, bot);
        c.lineTo(70, 38);
        c.lineTo(74, long ? 72 : 64);
        c.lineTo(84, long ? 72 : 64);
        c.lineTo(80, 24);
      }
      c.lineTo(60, 14);
      c.lineTo(48, 20);
      c.closePath();
      c.fill();
      c.strokeStyle = shade(a, -0.45);
      c.lineWidth = 1.5;
      if (cl?.fabric === 'down' || cl?.fabric === 'quilt')
        for (let y = 26; y < bot; y += long ? 9 : 8) {
          c.beginPath();
          c.moveTo(vest ? 30 : 26, y);
          c.lineTo(vest ? 66 : 70, y);
          c.stroke();
        }
      c.beginPath();
      c.moveTo(48, 20);
      c.lineTo(48, bot);
      c.stroke();
      break;
    }
    case 'pants': {
      const cl = g.cloth ? CLOTHES[g.cloth] : undefined;
      const short = (cl?.shape.leg ?? 1) < 0.7;
      const bot = short ? 58 : 88;
      c.fillStyle = lin(0, 12, 0, bot, [[0, shade(a, 0.15)], [1, shade(a, -0.25)]]);
      c.beginPath();
      c.moveTo(28, 12);
      c.lineTo(68, 12);
      c.lineTo(72, bot);
      c.lineTo(52, bot);
      c.lineTo(48, short ? 36 : 40);
      c.lineTo(44, bot);
      c.lineTo(24, bot);
      c.closePath();
      c.fill();
      c.strokeStyle = cl?.fabric === 'denim' ? (g.col2 ?? '#c89a52') : shade(a, -0.4);
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(28, 18);
      c.lineTo(68, 18);
      c.stroke();
      if (cl?.fabric === 'sweat' && g.col2) {
        c.strokeStyle = g.col2;
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(26, 20);
        c.lineTo(25, bot);
        c.moveTo(70, 20);
        c.lineTo(71, bot);
        c.stroke();
      }
      break;
    }
    case 'shoes': {
      const cl = g.cloth ? CLOTHES[g.cloth] : undefined;
      if (cl?.shape.shoe === 'slide') {
        c.fillStyle = shade(a, -0.1);
        rr(14, 62, 68, 12, 6);
        c.fill();
        c.fillStyle = a;
        rr(22, 46, 44, 18, 9);
        c.fill();
        c.fillStyle = g.col2 ?? '#f2f1ec';
        rr(58, 20, 20, 40, 8);
        c.fill();
      } else {
        c.fillStyle = lin(0, 36, 0, 74, [[0, shade(a, 0.1)], [1, shade(a, -0.15)]]);
        c.beginPath();
        c.moveTo(14, 70);
        c.lineTo(16, 48);
        c.quadraticCurveTo(30, 34, 46, 44);
        c.quadraticCurveTo(64, 50, 82, 58);
        c.lineTo(84, 70);
        c.closePath();
        c.fill();
        c.fillStyle = g.col2 ?? '#d8d2c4';
        c.fillRect(13, 68, 72, 7);
        c.strokeStyle = 'rgba(60,60,60,0.5)';
        c.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.moveTo(34 + i * 6, 42 + i * 2);
          c.lineTo(40 + i * 6, 48 + i * 2);
          c.stroke();
        }
      }
      break;
    }
    case 'cap':
      if (g.cloth && CLOTHES[g.cloth]?.shape.hat === 'beanie') {
        c.fillStyle = lin(0, 20, 0, 70, [[0, shade(a, 0.2)], [1, shade(a, -0.25)]]);
        c.beginPath();
        c.ellipse(48, 58, 28, 34, 0, Math.PI, 0);
        c.fill();
        c.fillStyle = shade(a, -0.15);
        rr(18, 52, 60, 16, 4);
        c.fill();
        break;
      }
      c.fillStyle = lin(0, 26, 0, 66, [[0, shade(a, 0.2)], [1, shade(a, -0.25)]]);
      c.beginPath();
      c.arc(46, 56, 26, Math.PI, 0);
      c.fill();
      c.fillStyle = shade(a, -0.2);
      c.beginPath();
      c.ellipse(70, 58, 20, 6, 0, 0, 7);
      c.fill();
      c.fillStyle = b;
      c.fillRect(38, 40, 16, 8);
      break;
  }
  const url = cv.toDataURL('image/png');
  cache.set(g.id, url);
  return url;
}
