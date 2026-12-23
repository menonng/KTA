// A one-button game for the loading screen: stop the line 2 train with its doors at the platform's
// doors. Hold to brake, let go to roll. The better the stop, the more people get on, and the
// heavier train needs longer to stop: it sets its own difficulty. The track is the loading bar.
//
// The page is busy while the map loads, so the game runs and draws in a worker (this same file) on
// a small canvas of its own. Key presses carry the time they were made at: one that arrives late is
// put where it belongs and the ride is run again from there, so a stalled page costs no stop.
// Nothing runs until the first press, and it rests again when nobody plays.
/* eslint-disable no-restricted-globals */
(() => {
  'use strict';

  // ------------------------------------------------------------------ the ride (pure, tested by tools/checks/metrostop.mjs)
  const DT = 1 / 120;
  const DOOR = 4.9; // m between doors along the train
  const CAP = 640; // people the train holds
  const BRAKE = 2.6; // m/s2 when empty
  // Line 2 from Hongik Univ. on, and where many people change.
  const STOPS = '홍대입구 신촌 이대 아현 충정로 시청 을지로입구 을지로3가 을지로4가 동대문역사문화공원 신당 상왕십리 왕십리 한양대 뚝섬 성수 건대입구 구의 강변 잠실나루 잠실 잠실새내 종합운동장 삼성 선릉 역삼 강남 교대 서초 방배 사당 낙성대 서울대입구 봉천 신림 신대방 구로디지털단지 대림 신도림 문래 영등포구청 당산 합정'.split(' ');
  const BIG = new Set('시청 을지로3가 동대문역사문화공원 왕십리 건대입구 잠실 강남 교대 사당 신도림 당산 합정'.split(' '));

  const rnd = (s) => {
    s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
    return s.seed / 4294967296;
  };
  const brakeOf = (load) => BRAKE / (1 + (0.9 * load) / CAP);

  /** The next station: how fast the train comes in, how far off, who waits. */
  function approach(s) {
    s.stop = (s.stop + 1) % STOPS.length;
    s.mode = 'run';
    s.t = 0;
    s.v = 11 + rnd(s) * 6;
    s.x = -((s.v * s.v) / (2 * brakeOf(s.load)) + s.v * (0.9 + rnd(s) * 0.7));
    s.par = -s.x / s.v + s.v / (2 * brakeOf(s.load)) + 1.2;
    s.wait = Math.round((BIG.has(STOPS[s.stop]) ? 62 : 34) + rnd(s) * 24);
    s.said = '';
  }

  function fresh(seed) {
    const s = { seed: seed >>> 0, stop: 0, mode: 'run', t: 0, x: 0, v: 0, par: 0, wait: 0, load: 0, most: 0, row: 0, off: 0, on: 0, held: false, said: '' };
    approach(s);
    return s;
  }

  /** The train stands (or has run through): who gets on. `off`: metres past the mark. */
  function judge(s, off) {
    s.off = off;
    const e = Math.abs(off);
    const share = e <= 0.1 ? 1 : e <= 0.35 ? 0.8 : e <= 1 ? 0.4 : 0;
    s.said = e <= 0.1 ? '정위치' : e <= 1 ? `${Math.round(e * 100)} cm ${off > 0 ? '지나침' : '모자람'}` : e < 6 ? '문이 맞지 않습니다' : '통과';
    s.row = e <= 0.35 ? s.row + 1 : 0;
    const leave = Math.round(s.load * (share === 0 ? 0.2 : BIG.has(STOPS[s.stop]) ? 0.35 : 0.12));
    s.on = Math.min(CAP - s.load + leave, Math.round(s.wait * share));
    s.load += s.on - leave;
    s.most = Math.max(s.most, s.load);
    s.mode = 'stand';
    s.t = 0;
  }

  function step(s) {
    s.t += DT;
    if (s.mode === 'run') {
      s.v = Math.max(0, s.v - (s.held ? brakeOf(s.load) : 0.03) * DT);
      s.x += s.v * DT;
      if (s.t > s.par && s.wait > 0) s.wait = Math.max(0, s.wait - 3 * DT); // tired of waiting
      if (s.v <= 0) judge(s, s.x);
      else if (s.x > 9) judge(s, s.x);
    } else if (s.mode === 'stand') {
      if (s.v > 0) s.x += s.v * DT; // ran through: gone
      if (s.t > 1.5) {
        s.mode = 'leave';
        s.t = 0;
        s.wait = Math.max(0, s.wait - s.on);
      }
    } else {
      s.v += 6 * DT;
      s.x += s.v * DT;
      if (s.t > 1.3) approach(s);
    }
  }

  /** The ride with its presses laid in at the time they were made. */
  class Ride {
    constructor(seed, now) {
      this.s = fresh(seed);
      this.at = now; // s, the time `s` stands for
      this.past = [[now, { ...this.s }]];
      this.log = [];
    }
    /** A press (true) or a release at `t`, up to 4 s ago. */
    key(held, t) {
      if (t < this.at) {
        while (this.past.length > 1 && this.past[this.past.length - 1][0] > t) this.past.pop();
        const [a, s] = this.past[this.past.length - 1];
        const to = this.at;
        this.at = a;
        this.s = { ...s };
        this.log.push([t, held]);
        this.log.sort((p, q) => p[0] - q[0]);
        this.run(to);
      } else {
        this.log.push([t, held]);
        this.log.sort((p, q) => p[0] - q[0]);
      }
    }
    run(to) {
      let k = this.log.findIndex((e) => e[0] >= this.at - DT);
      if (k < 0) k = this.log.length;
      while (this.at + DT <= to) {
        while (k < this.log.length && this.log[k][0] <= this.at) this.s.held = this.log[k++][1];
        step(this.s);
        this.at += DT;
        if (this.at - this.past[this.past.length - 1][0] > 0.1) this.past.push([this.at, { ...this.s }]);
      }
      while (this.past.length > 2 && this.past[1][0] < this.at - 4) this.past.shift();
      while (this.log.length && this.log[0][0] < this.at - 6) this.log.shift();
    }
  }

  // ------------------------------------------------------------------ worker: run and draw
  function worker() {
    let g, W = 0, H = 0, dpr = 1, ride = null, best = 0, done = 0, shown = 0, last = 0, live = false, touch = false;
    const LINE = '#00a84d', INK = '#f4f4f2', DIM = '#8b939d', EDGE = '#3a424c', BODY = '#d5d9dc';
    const now = () => (performance.timeOrigin + performance.now()) / 1000;
    const text = (s, x, y, size, color, align = 'left', weight = 700) => {
      g.font = `${weight} ${size}px Pretendard, system-ui, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif`;
      g.fillStyle = color;
      g.textAlign = align;
      g.fillText(s, x, y);
    };

    function draw() {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const rail = H - 34, mark = W * 0.72;
      // the track, laid as far as the loading is
      g.fillStyle = EDGE;
      g.fillRect(0, rail, W, 3);
      g.fillStyle = LINE;
      g.fillRect(0, rail, W * shown, 3);
      const s = ride?.s;
      if (!s) {
        text(touch ? '기다리는 동안 한 판: 화면을 눌러 열차를 정지선에 세워 보세요' : '기다리는 동안 한 판: 스페이스를 눌러 열차를 정지선에 세워 보세요', W / 2, H - 10, 13, DIM, 'center', 500);
        return;
      }
      // nearer the mark the view draws in, so that centimetres can be seen
      const near = Math.min(1, Math.max(0, 1 - Math.abs(s.x) / 45));
      const k = (W / 680) * (9 + 31 * near * near);
      const top = rail - 54, dw = 1.3 * k;
      // platform doors, lit at the edges, and who waits there
      const heads = s.mode === 'stand' && s.v <= 0 && s.on > 0 ? Math.max(0, s.wait - s.on * Math.min(1, s.t / 0.9)) : s.wait;
      let left = Math.ceil(heads / 3);
      for (let i = 0; i < 30; i++) {
        const x = mark - (i + 0.5) * DOOR * k;
        if (x < -dw) break;
        g.fillStyle = s.said === '정위치' ? LINE : INK;
        g.fillRect(x - dw / 2 - 2, top - 7, 2, 11);
        g.fillRect(x + dw / 2, top - 7, 2, 11);
        for (let q = 0; q < 6 && left > 0; q++, left--) {
          g.fillStyle = q & 1 ? '#b9a58c' : '#9fb0bd';
          g.fillRect(x - 13 + q * 5, top - 19 - (q % 3), 3, 8);
        }
      }
      // the train
      const nose = mark + s.x * k;
      if (nose > 0) {
        const len = DOOR * 4 * k; // one car
        for (let c = 0; c < 10; c++) {
          const x1 = nose - c * (len + 0.3 * k), x0 = x1 - len;
          if (x1 < 0) break;
          if (x0 > W) continue;
          g.fillStyle = BODY;
          g.fillRect(x0, top + 6, len, 44);
          g.fillStyle = LINE;
          g.fillRect(x0, top + 38, len, 4);
          const open = s.mode === 'stand' && s.v <= 0 && Math.abs(s.off) <= 1 ? Math.min(1, s.t * 5, Math.max(0, (1.45 - s.t) * 6)) : 0;
          for (let d = 0; d < 4; d++) {
            const x = x1 - (d + 0.5) * DOOR * k;
            g.fillStyle = '#59636e';
            g.fillRect(x - dw / 2, top + 12, dw, 36);
            g.fillStyle = '#f3dfae';
            g.fillRect(x - (dw / 2) * open, top + 12, dw * open, 36);
            // windows fill up with the people on board
            const wx = x - DOOR * k * 0.5 - dw * 0.55, ww = dw * 1.1;
            if (d < 3) {
              g.fillStyle = '#2b333c';
              g.fillRect(wx, top + 14, ww, 16);
              g.fillStyle = '#c4b08f';
              const h = (16 * s.load) / CAP;
              g.fillRect(wx, top + 30 - h, ww, h);
            }
          }
        }
      }
      // where the train's nose has to stop (the doors repeat, so they alone do not say which)
      g.fillStyle = s.said === '정위치' ? '#4fd08a' : '#f0c36a';
      g.fillRect(mark, top - 8, 2, rail - top + 8);
      g.beginPath();
      g.moveTo(mark - 5, top - 16);
      g.lineTo(mark + 7, top - 16);
      g.lineTo(mark + 1, top - 7);
      g.fill();
      if (s.held && s.mode === 'run') {
        g.fillStyle = '#e02d3c';
        g.fillRect(Math.min(nose, W) - 5, top + 32, 4, 4); // brake lamp
      }
      text(STOPS[s.stop], 0, 18, 17, INK);
      text(s.said || (s.row > 1 ? `${s.row}번 연속` : ''), W / 2, 18, 15, s.said === '정위치' ? '#4fd08a' : INK, 'center');
      text(`탄 사람 ${Math.round(s.load)}  최고 ${Math.max(best, s.most)}`, W, 18, 13, DIM, 'right', 500);
      text(touch ? '누르고 있으면 제동, 떼면 그대로 달립니다' : '스페이스를 누르고 있으면 제동, 떼면 그대로 달립니다', W / 2, H - 10, 12, DIM, 'center', 500);
    }

    function frame() {
      if (!live) return;
      const t = now();
      ride.run(t);
      shown += (done - shown) * 0.1;
      if (ride.s.most > best) best = ride.s.most;
      draw();
      // nobody has touched it for three stations: rest
      if (t - last > 40 && ride.s.mode === 'leave') {
        live = false;
        ride = null;
        shown = done;
        draw();
        return;
      }
      requestAnimationFrame(frame);
    }

    self.onmessage = (e) => {
      const m = e.data;
      if (m.k === 'open') {
        g = m.canvas.getContext('2d', { desynchronized: true });
        best = m.best;
        touch = m.touch;
      }
      if (m.k === 'open' || m.k === 'size') {
        W = m.w;
        H = m.h;
        dpr = m.dpr;
        g.canvas.width = Math.round(W * dpr);
        g.canvas.height = Math.round(H * dpr);
        draw();
      } else if (m.k === 'done') {
        done = Math.max(done, m.p);
        if (!live) {
          shown = done;
          draw();
        }
      } else if (m.k === 'key') {
        last = now();
        if (!ride) {
          if (!m.held) return;
          ride = new Ride(m.seed, last); // the first press only starts it
          live = true;
          requestAnimationFrame(frame);
        } else ride.key(m.held, m.t);
      } else if (m.k === 'end') {
        live = false;
        self.postMessage({ best, most: ride?.s.most ?? 0 });
        self.close();
      }
    };
  }

  // ------------------------------------------------------------------ page: canvas, presses, loading text
  function page(src) {
    const el = document.getElementById('loading');
    if (!el || !HTMLCanvasElement.prototype.transferControlToOffscreen || !window.Worker) return;
    const KEY = 'kta.metrostop';
    const c = document.createElement('canvas');
    const size = () => ({ w: Math.min(680, Math.round(innerWidth * 0.92)), h: 132, dpr: Math.min(2, devicePixelRatio || 1) });
    const css = () => {
      const z = size();
      c.style.cssText = `position:fixed;z-index:11;left:50%;top:calc(50% + 34px);width:${z.w}px;height:${z.h}px;transform:translateX(-50%);pointer-events:none`;
      return z;
    };
    let best = 0;
    try {
      best = Math.max(0, Number(localStorage.getItem(KEY)) || 0);
    } catch {
      /* no storage */
    }
    let w;
    try {
      w = new Worker(src);
    } catch {
      return;
    }
    const z = css();
    el.after(c);
    const off = c.transferControlToOffscreen();
    w.postMessage({ k: 'open', canvas: off, best, touch: matchMedia('(pointer: coarse)').matches, ...z }, [off]);

    let held = false, over = false;
    const press = (v, e) => {
      if (over || v === held) return;
      held = v;
      w.postMessage({ k: 'key', held, t: (performance.timeOrigin + e.timeStamp) / 1000, seed: Date.now() >>> 0 });
    };
    // (kept from the game itself: a brake held here is not a jump there)
    const keys = (e) => {
      if (e.code !== 'Space' || over) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) press(e.type === 'keydown', e);
    };
    const down = (e) => el.contains(e.target) && press(true, e);
    const up = (e) => press(false, e);
    const blur = (e) => press(false, e);
    const fit = () => w.postMessage({ k: 'size', ...css() });
    const on = [['keydown', keys, true], ['keyup', keys, true], ['pointerdown', down, true], ['pointerup', up, true], ['pointercancel', up, true], ['blur', blur, false], ['resize', fit, false]];
    for (const [n, f, cap] of on) addEventListener(n, f, cap);

    // How far the loading is, from the text main.ts writes: files, the map's stages, the steps.
    let p = 0;
    const read = () => {
      if (el.classList.contains('hidden') || el.firstElementChild || el.textContent.includes('실패')) return end();
      const m = /(\d+)\/(\d+)/.exec(el.textContent);
      if (m && el.textContent.includes('짓는')) p = Math.max(p, 0.35 + 0.25 * (m[1] / Math.max(1, m[2])));
      else if (m) p = Math.max(p, Math.min(0.35, 0.35 * (m[1] / Math.max(40, m[2]))));
      else if (el.textContent.includes('준비')) p = Math.max(0.6, p + (0.98 - p) * 0.14);
      w.postMessage({ k: 'done', p });
    };
    const see = new MutationObserver(read);
    see.observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });

    function end() {
      if (over) return;
      over = true;
      see.disconnect();
      for (const [n, f, cap] of on) removeEventListener(n, f, cap);
      c.remove();
      w.onmessage = (e) => {
        if (e.data.best > best) {
          try {
            localStorage.setItem(KEY, String(Math.round(e.data.best)));
          } catch {
            /* no storage */
          }
        }
      };
      w.postMessage({ k: 'end' });
    }
  }

  if (typeof document !== 'undefined') page(document.currentScript.src);
  else if (typeof WorkerGlobalScope !== 'undefined') worker();
  else globalThis.metrostop = { Ride, fresh, step, brakeOf, DT, STOPS };
})();
