// Advertising inside a subway car, all invented advertisers (docs/brand-bible.md), on one atlas:
// - cove cards (3:1), in the frames of the sloping cove over the windows, tilted down to the aisle;
// - framed posters (3:4) flat on the wall panels beside the doors and on the end walls;
// - hanging cards (5:3) on the ceiling's centre line, across the car.
// As the photographs of Seoul Metro cars (2000s-2020s stock, Commons) show them.
import * as THREE from 'three';

const W = 1024, H = 1024;
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

/** [background, ink, accent, headline, line] */
type Ad = [string, string, string, string, string];
const COVE: Ad[] = [
  ['#1f3d5c', '#f2efe6', '#e8b923', '꾸팡', '오늘 밤 주문, 내일 아침 도착'],
  ['#efe9dc', '#7b2a1d', '#7b2a1d', '홍예대학교', '2027학년도 정시 모집 안내'],
  ['#20201f', '#e9d9b8', '#e9d9b8', 'CUZ', '겨울 신상 · (Be)cause'],
  ['#e8eef0', '#11407a', '#1d6f8e', 'GG24', '1+1 따뜻한 음료'],
  ['#3a2a44', '#f4e6f0', '#f4e6f0', '치과의원', '스케일링 · 임플란트 상담'],
  ['#f0e6d0', '#30402b', '#30402b', '한강 러닝 크루', '매주 목요일 망원 출발'],
  ['#c8202a', '#ffffff', '#ffe45a', '배달의겨레', '첫 주문 3,000원 할인'],
  ['#f6f3ea', '#2a6a3a', '#2a6a3a', '올리브올드', '겨울 보습 기획전'],
  ['#14213d', '#fca311', '#fca311', '기가박스', '이번 주 개봉작 예매'],
  ['#f2f2ee', '#1f4fa3', '#e23a2c', '너희은행', '청년 적금 연 4.5%'],
  ['#ffd400', '#1d1d1f', '#1d1d1f', '코코아T', '심야에도 택시 호출'],
  ['#2b2b2b', '#ffffff', '#5ad1e6', '심송전자', '새 폰, 새 카메라'],
  ['#e9f2ea', '#245c3a', '#245c3a', '자원순환 캠페인', '종량제 봉투 바르게 버리기'],
  ['#fbe9e7', '#a3241e', '#a3241e', '농담식품', '매운라면 새 맛 출시'],
  ['#e6e9f2', '#33307a', '#33307a', '영어학원', '토익 900 단기 완성'],
  ['#1b1b1b', '#e2c58a', '#e2c58a', '뭐신사', '겨울 아우터 최대 70%'],
];
const POSTER: Ad[] = [
  ['#11305a', '#ffffff', '#f2c531', '티마니', '교통카드 충전은 역에서'],
  ['#f6efe2', '#5a2a14', '#c4161c', '스타덕스', '겨울 시즌 음료'],
  ['#203a2a', '#f2f0e6', '#9fd18a', '다사소', '생활용품 천 원부터'],
  ['#f2f2ef', '#1d1d1f', '#e23a2c', '임산부 배려석', '비워 두는 마음'],
  ['#2a2440', '#ffffff', '#f05a8c', 'LZ U-', '5G 요금제 바꾸기'],
  ['#e8761c', '#ffffff', '#1d1d1f', '저기요', '혼밥도 배달 무료'],
];
const HANG: Ad[] = [
  ['#ffffff', '#c4161c', '#c4161c', '라떼월드', '겨울 축제 개막'],
  ['#0f5132', '#ffffff', '#ffe45a', '빙글레', '바나나맛우유 50주년'],
  ['#1f2a44', '#ffffff', '#f2c531', 'SQ텔레콤', '데이터 무제한'],
  ['#f4f1ea', '#2f4a8c', '#2f4a8c', '안전 안내', '열차와 승강장 사이 주의'],
];

/** Atlas layout: cove cards 4 x 4 (256 x 86), posters 6 x 1 (168 x 224), hanging 4 x 1 (250 x 150). */
export const ADS = {
  cove: COVE.length,
  poster: POSTER.length,
  hang: HANG.length,
  /** uv rectangle [u0, v0, u1, v1] of cove card i. */
  coveUV: (i: number) => rect((i % 4) * 256, Math.floor((i % 16) / 4) * 86, 256, 86),
  posterUV: (i: number) => rect((i % 6) * 168, 344, 168, 224),
  hangUV: (i: number) => rect((i % 4) * 250, 568, 250, 150),
};
function rect(x: number, y: number, w: number, h: number): [number, number, number, number] {
  const e = 1.5;
  return [(x + e) / W, 1 - (y + h - e) / H, (x + w - e) / W, 1 - (y + e) / H];
}

function card(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ad: Ad, kind: 'cove' | 'poster' | 'hang', seed: number) {
  const [bg, ink, acc, head, line] = ad;
  // aluminium frame round the card
  g.fillStyle = '#b9bdc1';
  g.fillRect(x, y, w, h);
  g.fillStyle = '#80868b';
  g.fillRect(x + 1, y + h - 4, w - 2, 3);
  const f = kind === 'hang' ? 3 : 6;
  g.fillStyle = bg;
  g.fillRect(x + f, y + f, w - 2 * f, h - 2 * f);
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  if (kind === 'cove') {
    g.fillStyle = acc;
    g.fillRect(x + f, y + f, 8, h - 2 * f);
    g.fillStyle = ink;
    g.font = `800 28px ${FONT}`;
    g.fillText(head, x + 22, y + 32, w - 40);
    g.font = `500 15px ${FONT}`;
    g.fillText(line, x + 22, y + 62, w - 40);
    g.globalAlpha = 0.22;
    g.fillStyle = acc;
    g.beginPath();
    g.arc(x + w - 34, y + h / 2, 22 + (seed % 3) * 3, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  } else if (kind === 'poster') {
    g.fillStyle = acc;
    g.fillRect(x + f, y + h * 0.55, w - 2 * f, h * 0.06);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = `800 26px ${FONT}`;
    g.fillText(head, x + w / 2, y + h * 0.3, w - 24);
    g.font = `500 14px ${FONT}`;
    g.fillText(line, x + w / 2, y + h * 0.72, w - 20);
    // a simple picture block
    g.globalAlpha = 0.25;
    g.fillStyle = acc;
    g.fillRect(x + w * 0.25, y + h * 0.8, w * 0.5, h * 0.12);
    g.globalAlpha = 1;
  } else {
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = `800 34px ${FONT}`;
    g.fillText(head, x + w / 2, y + h * 0.4, w - 20);
    g.fillStyle = acc;
    g.fillRect(x + 20, y + h * 0.62, w - 40, 3);
    g.fillStyle = ink;
    g.font = `500 17px ${FONT}`;
    g.fillText(line, x + w / 2, y + h * 0.78, w - 20);
  }
}

let tex: THREE.CanvasTexture | null = null;
export function adAtlas(): THREE.CanvasTexture {
  if (tex) return tex;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#888';
  g.fillRect(0, 0, W, H);
  COVE.forEach((a, i) => card(g, (i % 4) * 256, Math.floor(i / 4) * 86, 256, 86, a, 'cove', i));
  POSTER.forEach((a, i) => card(g, i * 168, 344, 168, 224, a, 'poster', i));
  HANG.forEach((a, i) => card(g, i * 250, 568, 250, 150, a, 'hang', i));
  tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
