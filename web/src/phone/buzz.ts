// 웅성 — the neighbourhood's trending-clip app (a parody of the local short-video and news-feed
// apps; the name is the murmur of a crowd, 웅성웅성). Its feed carries a few harmless local clips,
// and whatever the player got filmed doing: provoke.ts hands over the clip of the moment the
// player hit back at someone who had been hitting him. The clip, of course, starts right at the
// punch.
import type { Phone, PhoneApp } from './phone';
import { manWon, type ViralClip } from '../play/provoke';

interface Post {
  id: number;
  title: string;
  channel: string;
  /** Views when posted and how fast they climb (per real second), and when it was posted. */
  views: number;
  rate: number;
  born: number;
  /** Clip length (s), what the video shows, line by line over its length. */
  len: number;
  scenes: string[];
  snap: string | null;
  /** A gradient for posts without a still. */
  tint: string;
  note?: string;
  comments: [string, string, number][];
  fresh?: boolean;
}

const ICON = '<svg viewBox="0 0 24 24"><path d="M4 6.5h12v11H4z" fill="#fff"/><path d="M16 10.5l5-3v9l-5-3z" fill="#fff"/><circle cx="7.2" cy="9.2" r="1.3" fill="#e5483b"/></svg>';

/** Clips that were trending anyway (the feed is never about the player alone). */
const FILLER: Omit<Post, 'id' | 'born'>[] = [
  { title: '망원시장 고양이 ‘치즈’ 오늘도 출근 완료', channel: '동네고양이일보', views: 92000, rate: 0.4, len: 14, scenes: ['(생선가게 앞 상자에 들어가는 고양이)', '(사장님이 이름을 부른다)', '(하품)'], snap: null, tint: 'linear-gradient(135deg,#d9a35c,#7a4b1e)', comments: [['냥집사', '오늘도 성실하네', 1200], ['망원주민', '저 상자 지정석임', 640]] },
  { title: '홍대 걷고싶은거리 버스킹 즉석 떼창', channel: '거리의음악', views: 214000, rate: 1.1, len: 31, scenes: ['(통기타 전주)', '(행인들이 하나둘 따라 부른다)', '(박수)'], snap: null, tint: 'linear-gradient(135deg,#4b3a8f,#1d1f4a)', comments: [['음악좋아', '이게 홍대지', 3100], ['ㅇㅇ', '소름', 900]] },
  { title: '비 오는 날 2호선 창밖 한강 30초', channel: '출근길기록', views: 47000, rate: 0.2, len: 30, scenes: ['(당산철교 위, 빗방울 맺힌 창)', '(멀리 여의도)'], snap: null, tint: 'linear-gradient(135deg,#5b7486,#1f2b35)', comments: [['직장인', '출근길 유일한 힐링', 410]] },
];

const KIND_WORDS: Record<ViralClip['kind'], { victim: string; first: string; buried: string; scene: string }> = {
  elder: { victim: '어르신', first: '(남성이 노인에게 주먹을 휘두른다)', buried: '근데 앞부분은요? 할머니가 우산으로 먼저 계속 찌르던데… 저 옆에 있었음', scene: '(노인이 비틀거린다)' },
  seat: { victim: '어르신', first: '(남성이 노인을 밀친다)', buried: '저 같은 칸이었는데 할아버지가 먼저 지팡이로 계속 때렸어요. 앞부분 잘린 거예요', scene: '(노인이 손잡이를 붙잡는다)' },
  drunk: { victim: '아저씨', first: '(남성이 중년 남성을 때린다)', buried: '저 아저씨가 먼저 시비 걸고 계속 때리는 거 봤는데… 영상엔 없네요', scene: '(중년 남성이 휘청거린다)' },
};

export class Buzz implements PhoneApp {
  id = 'buzz';
  name = '웅성';
  icon = ICON;
  color = 'linear-gradient(160deg, #ff7a5c, #d9342b)';
  badge = 0;
  private posts: Post[] = [];
  private el: HTMLElement | null = null;
  private view: number | null = null;
  private playT: number | null = null;
  private timer = 0;
  private nextId = 1;
  private t0 = performance.now() / 1000;

  constructor() {
    for (const f of FILLER) this.posts.push({ ...f, id: this.nextId++, born: this.t0 - 600 - Math.random() * 3000 });
  }

  /** A clip of the player goes round (from provoke.ts). Returns the post's title. */
  post(c: ViralClip): Post {
    const w = KIND_WORDS[c.kind];
    const p: Post = {
      id: this.nextId++,
      title: c.title,
      channel: pick(['동네제보왕', '오늘의사건', '실시간제보', '시민기자단']),
      views: c.views,
      rate: c.views / 400,
      born: performance.now() / 1000,
      len: 9,
      // The camera rolls on the punch: whatever came before it is not in the clip.
      scenes: [w.first, w.scene, '(주변 시민들이 남성을 붙잡는다)', '(촬영자: "다 찍었어요!")'],
      snap: c.snap,
      tint: 'linear-gradient(135deg,#3a3f47,#15171b)',
      note: `제보자 “앞부분은 못 찍었어요. 근데 때린 건 맞잖아요.” · ${c.place} · ${c.at}경`,
      comments: [
        ['정의의시민', `${w.victim}한테 저게 무슨 짓이냐`, 18400],
        ['ㅇㅇ', '신상 공개 가자', 9100],
        ['동네주민', `${c.place} 자주 가는데 무섭네요`, 3300],
        ['요즘것들', '요즘 젊은 남자들 왜 이럼', 2800],
        ['지나가던사람', w.buried, 3],
      ],
      fresh: true,
    };
    this.posts.unshift(p);
    this.render();
    return p;
  }

  open(el: HTMLElement) {
    this.el = el;
    this.view = null;
    this.badge = 0;
    this.render();
    this.timer = window.setInterval(() => this.tick(), 250);
  }

  back() {
    if (this.view !== null) {
      this.view = null;
      this.playT = null;
      this.render();
      return true;
    }
    return false;
  }

  close() {
    this.el = null;
    this.view = null;
    this.playT = null;
    clearInterval(this.timer);
  }

  private viewsOf(p: Post) {
    return p.views + Math.max(0, performance.now() / 1000 - p.born) * p.rate;
  }

  private tick() {
    if (!this.el) return;
    if (this.view !== null && this.playT !== null) {
      const p = this.posts.find((q) => q.id === this.view);
      if (!p) return;
      this.playT = Math.min(p.len, this.playT + 0.25);
      const bar = this.el.querySelector<HTMLElement>('.bz-bar b');
      const cap = this.el.querySelector<HTMLElement>('.bz-cap');
      const rec = this.el.querySelector<HTMLElement>('.bz-rec');
      if (bar) bar.style.width = `${(this.playT / p.len) * 100}%`;
      if (cap) cap.textContent = this.playT >= p.len ? '— 영상 끝 —' : p.scenes[Math.min(p.scenes.length - 1, Math.floor((this.playT / p.len) * p.scenes.length))];
      if (rec) rec.textContent = `00:${String(Math.floor(this.playT)).padStart(2, '0')}`;
      if (this.playT >= p.len) this.playT = null;
    }
    const v = this.el.querySelector<HTMLElement>('[data-views]');
    if (v) {
      const p = this.posts.find((q) => q.id === Number(v.dataset.views));
      if (p) v.textContent = `조회수 ${manWon(this.viewsOf(p))}회`;
    }
  }

  private render() {
    const el = this.el;
    if (!el) return;
    const p = this.view !== null ? this.posts.find((q) => q.id === this.view) : null;
    if (!p) {
      el.innerHTML = `<div class="bz-top">웅성 <small>우리 동네 실시간 화제</small></div>` +
        this.posts
          .map((q) => `<button class="bz-item" data-id="${q.id}"><span class="bz-thumb" style="background-image:${q.snap ? `url(${q.snap})` : q.tint}"><i>0:${String(q.len).padStart(2, '0')}</i></span><span><div class="bz-title">${q.fresh ? '<span class="bz-new">NEW</span>' : ''}${esc(q.title)}</div><div class="bz-meta">${esc(q.channel)} · 조회수 ${manWon(this.viewsOf(q))}회 · ${ago(q.born)}</div></span></button>`)
          .join('');
      el.querySelectorAll<HTMLElement>('.bz-item').forEach((b) =>
        b.addEventListener('click', () => {
          this.view = Number(b.dataset.id);
          this.render();
        }),
      );
      return;
    }
    p.fresh = false;
    el.innerHTML = `<div class="bz-video" style="background-image:${p.snap ? `url(${p.snap})` : p.tint}"><span class="bz-rec">00:00</span><span class="bz-cap">${esc(p.scenes[0])}</span><span class="bz-bar"><b></b></span><button class="bz-play">▶</button></div>
      <div class="bz-body"><h4>${esc(p.title)}</h4><div class="bz-meta">${esc(p.channel)} · <span data-views="${p.id}">조회수 ${manWon(this.viewsOf(p))}회</span> · ${ago(p.born)}</div>
      ${p.note ? `<div class="bz-note">${esc(p.note)}<br>※ 영상은 남성이 손을 쓰는 순간부터 시작됩니다.</div>` : ''}
      ${p.comments.map(([who, t, likes]) => `<div class="bz-cm"><b>${esc(who)}</b>${esc(t)}<small>좋아요 ${likes.toLocaleString('ko-KR')}</small></div>`).join('')}
      </div><button class="bz-back">← 목록</button>`;
    el.querySelector('.bz-play')!.addEventListener('click', (e) => {
      (e.currentTarget as HTMLElement).remove();
      this.playT = 0;
    });
    el.querySelector('.bz-back')!.addEventListener('click', () => this.back());
  }
}

/** A clip goes round: the post, the phone's banner. */
export function postViral(buzz: Buzz, phone: Phone, c: ViralClip, key: string) {
  const p = buzz.post(c);
  phone.notify(buzz.id, '지금 뜨는 영상', p.title, `${key}: 휴대폰 → 웅성에서 보기`);
}

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
function ago(born: number) {
  const s = performance.now() / 1000 - born;
  return s < 60 ? '방금 전' : s < 3600 ? `${Math.floor(s / 60)}분 전` : `${Math.floor(s / 3600)}시간 전`;
}
