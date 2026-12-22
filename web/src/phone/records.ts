// 내 기록: the player's bests in the taxi, the night races and the paint shop (play/jobrecords.ts),
// and the way to a race's start or to the nearest shop. Registered by play/sidejobs.ts once the
// side activities are loaded.
import { won } from '../play/jobkit';
import { records } from '../play/jobrecords';
import type { Phone, PhoneApp } from './phone';

export interface RecordsDeps {
  courses: () => { id: string; name: string; m: number; x: number; z: number }[];
  shops: () => readonly { x: number; z: number }[];
  at: () => { x: number; z: number };
  /** Show the way there. */
  go: (p: { x: number; z: number }, name: string) => void;
}

const CSS = `
.ph-app-records { background: #171c22; color: #e8ecef; font: 500 13px/1.45 Pretendard, sans-serif; overflow-y: auto; overflow-x: hidden; scrollbar-width: none; }
.ph-app-records::-webkit-scrollbar { display: none; }
.rec { padding: 14px 14px 20px; }
.rec h4 { margin: 0 0 10px; font-size: 19px; font-weight: 800; }
.rec section { background: #212830; border-radius: 13px; padding: 11px 12px; margin-bottom: 10px; }
.rec h5 { margin: 0 0 7px; font-size: 12px; font-weight: 700; color: #d9b778; }
.rec dl { display: grid; grid-template-columns: 1fr auto; gap: 3px 10px; margin: 0; }
.rec dt { color: #a5afb8; }
.rec dd { margin: 0; font-weight: 700; font-variant-numeric: tabular-nums; text-align: right; }
.rec-row { display: grid; grid-template-columns: 1fr auto; gap: 1px 8px; padding: 7px 0; border-top: 1px solid #323b45; }
.rec-row:first-of-type { border-top: 0; }
.rec-row b { font-size: 13.5px; }
.rec-row small { color: #a5afb8; font-size: 11.5px; }
.rec button { grid-row: span 2; align-self: center; border: 0; border-radius: 9px; padding: 6px 10px; background: #35566f; color: #eef4f8; font: 700 12px Pretendard, sans-serif; cursor: pointer; }
.rec button:hover { background: #44698a; }
`;
let styled = false;

const mmss = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const line = (k: string, v: string) => `<dt>${k}</dt><dd>${v}</dd>`;

export function recordsApp(d: RecordsDeps): PhoneApp {
  return {
    id: 'records',
    name: '내 기록',
    color: '#35506a',
    icon: '<svg viewBox="0 0 48 48" width="30" height="30" fill="none" stroke="#f0e2c2" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><path d="M15 9h18v11a9 9 0 0 1-18 0z"/><path d="M15 13H8c0 6 3 9 7.5 9.5M33 13h7c0 6-3 9-7.5 9.5"/><path d="M24 29v7M16 39h16"/></svg>',
    open(el: HTMLElement, phone: Phone) {
      if (!styled) {
        styled = true;
        const s = document.createElement('style');
        s.textContent = CSS;
        document.head.appendChild(s);
      }
      const t = records.taxi, s = records.shop, me = d.at();
      const far = (p: { x: number; z: number }) => Math.hypot(p.x - me.x, p.z - me.z);
      const km = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);
      const courses = d.courses(), shop = [...d.shops()].sort((a, b) => far(a) - far(b))[0];
      const root = document.createElement('div');
      root.className = 'rec';
      root.innerHTML =
        `<h4>내 기록</h4>` +
        `<section><h5>택시 영업</h5><dl>${line('모신 손님', `${t.rides}명`)}${line('요금 합계', won(t.fares))}${line('팁 합계', won(t.tips))}${line('최고 요금', t.bestFare ? won(t.bestFare) : '-')}${line('최고 팁', t.bestTip ? won(t.bestTip) : '-')}${line('화나서 내린 손님', `${t.angry}명`)}${line('요금 안 낸 손님 · 붙잡음', `${t.dodged}명 · ${t.caught}명`)}</dl></section>` +
        `<section><h5>야행 · 밤 22시~새벽 5시</h5>${courses
          .map((c, i) => {
            const r = records.race[c.id];
            return `<div class="rec-row"><b>${c.name}</b><button data-c="${i}">길 안내</button><small>${(c.m / 1000).toFixed(1)} km · ${r?.best ? `최고 ${mmss(r.best)} · ${r.wins}승` : '기록 없음'} · ${km(far(c))}</small></div>`;
          })
          .join('')}</section>` +
        `<section><h5>새얼굴공업사</h5><dl>${line('다녀간 횟수', `${s.visits}번`)}${line('쓴 돈', won(s.spent))}${line('수배를 푼 횟수', `${s.cleared}번`)}</dl>${shop ? `<div class="rec-row"><b>가장 가까운 곳</b><button data-s="1">길 안내</button><small>${km(far(shop))}</small></div>` : ''}</section>`;
      root.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest('button');
        if (!b) return;
        const c = b.dataset.c !== undefined ? courses[Number(b.dataset.c)] : null;
        if (c) d.go(c, `야행 · ${c.name}`);
        else if (shop) d.go(shop, '새얼굴공업사');
        phone.toggle(false);
      });
      el.appendChild(root);
    },
  };
}
