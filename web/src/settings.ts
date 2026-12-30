// Player settings: graphics quality tier, key bindings, mouse and volume. Stored in localStorage.
//
// The quality tier is read once at start-up (shader variants, texture detail, mesh LODs and pool
// sizes all depend on it), so changing it reloads the page; everything else applies at once.

export type QualityId = 'low' | 'basic' | 'high' | 'ultra';

export interface QualitySpec {
  id: QualityId;
  label: string;
  note: string;
  /** Upper bound of the device pixel ratio used, and extra supersampling on 1x screens. */
  pixelRatio: number;
  supersample: number;
  /** Internal render scale ceiling (the post chain upscales to the canvas) and its floor for dynamic resolution. */
  scale: number;
  minScale: number;
  /** Sun shadow map size (0: no shadow map; blob shadows under people and cars instead). */
  shadow: number;
  /** Redraw the shadow map every N frames. */
  shadowEvery: number;
  ao: boolean;
  /** AO buffer at full resolution (else half). */
  aoFull: boolean;
  /** Wet-street reflection ray steps (0: off). */
  ssrSteps: number;
  bloom: number;
  /** Multisampled scene buffer (samples per pixel, 0: off): stable edges on thin geometry. */
  msaa: number;
  fxaa: boolean;
  lensDrops: boolean;
  /** Light shafts from the sun (ultra). */
  shafts: boolean;
  /** Skip this many top mip levels of every tiling texture (blurry low-res textures). */
  texSkip: number;
  aniso: number;
  /** Shader detail: 2 full (interiors, window reveals, normal maps), 1 flat painted windows, 0 flat and unlit detail. */
  shader: 0 | 1 | 2;
  /** Image-based lighting strength factor. */
  ibl: number;
  /** Pedestrians in the pool, moving-car factor, rain drop factor. */
  crowd: number;
  traffic: number;
  particles: number;
  /** Camera far plane (m), fog density factor, LOD distance factor, prop streaming factor. */
  far: number;
  fog: number;
  lod: number;
  /**
   * Kitbash ring (render/kit): radius (m) of real window surrounds, balconies, pipes and meters
   * on the façades and of the alley clutter; 0 keeps only the poles and the rooftop tanks and
   * towers at their simplest. `clutter`: share of the alley clutter placed (0..1).
   */
  kit: number;
  clutter: number;
  /** Lowest mesh LOD people and cars may use (0 best). */
  minLod: number;
  /** Animation: sampled frames per second (0: continuous, blended), head tracking, body lean, camera bob. */
  animFps: number;
  gaze: boolean;
  lean: boolean;
  /** Grade: warm hazy retro tint 0..1. */
  retro: number;
  /**
   * 최상 only (render/post-ultra.ts), each one can be switched off with ?qo=name:false:
   * temporal anti-aliasing (jittered projection, depth reprojection, variance-clipped history;
   * replaces FXAA and MSAA while on), horizon-based AO (GTAO) with sun contact shadows, contact-hardening
   * soft sun shadows (PCSS), shadow-mapped volumetric light (sun shafts and lamp haze, march steps,
   * 0 off), and the film pass (sharpen, grain, slight chromatic fringe).
   */
  taa: boolean;
  gtao: boolean;
  contact: boolean;
  pcss: boolean;
  volSteps: number;
  film: boolean;
  /** 높음·최상 (render/drift.ts): falling leaves and blossom, spray and smoke behind wheels; share of the pools (0: off). */
  drift: number;
  /** 최상 (render/mirror.ts): a mirror picture for the Han and wet streets, its size as a share of the picture's (0: off). */
  planar: number;
  /** 높음·최상 (render/skypano.ts): the clouds as an HDR panorama with volume, 1 at 1536 pixels round, 2 at 3072; 0 the flat layers. */
  skyHdr: 0 | 1 | 2;
  /** 높음·최상 (render/subsurface.ts): light under the skin and through leaves. */
  sss: boolean;
  /** 높음·최상 (render/motionblur.ts): streaks at speed in a vehicle, share of the full length (0: off). */
  motionBlur: number;
  /** Half width (m) of the square the sun shadow map covers around the player. */
  shadowBox: number;
  /** Half width (m) of a second, coarser sun shadow square beyond it (render/farshadow.ts; with PCSS only under TAA); 0 none. */
  farShadow: number;
  /**
   * 높음·최상 (render/nightlook.ts): night lit by its sources — little sky fill, lamps that fall
   * off with distance and differ in colour, shop light tinted per bay — instead of an even lift.
   */
  nightLight: boolean;
  /** Daytime exposure by a weighted meter, local tone and a soft white end (render/tonecurve.ts); the night keeps its own. */
  tone: boolean;
  /** 높음·최상 (render/headbeams.ts): low-beam headlamps as real lights (cut-off, falloff, lit walls). */
  beams: boolean;
  /**
   * Surface relief (render/relief.ts), the stand-in for tessellated displacement: 0 off (normals
   * only, as before), 1 analytic relief shading (block heights, chamfers, joint occlusion), 2 adds
   * parallax occlusion near the camera (pavement joints traced against the block profile, photo
   * height maps on brick and tile walls, water and snow settling in the joints), 3 adds more steps
   * and the sun's shadow inside the joints. Fixed per page load (a #define in the shaders).
   */
  relief: 0 | 1 | 2 | 3;
  /**
   * 높음·최상 (render/textures.ts): after the first frames, swap the wall and ground photo arrays
   * for the HD set (2K albedo with baked occlusion, 1K normals). Off: the 1K set of the low tiers.
   */
  hdTex: boolean;
  /**
   * Rooms seen through the windows (render/interiors-ultra.ts): 0 the procedural box rooms of the
   * façade shader, 1 (최상) rooms baked offline (24 Seoul rooms with furniture and soft lamp light,
   * depth-marched for parallax), fetched after the first frames. Fixed per page load (a #define).
   */
  interiors: 0 | 1;
  /**
   * Shop signs next to the player painted again at full size (render/signhd.ts): 0 the atlas alone
   * (22 pixels to the metre), 1 (최상). About 90 MB on the card. Fixed per page load.
   */
  signHd: 0 | 1;
  /**
   * The city and the mountains past the view distance (render/farview.ts): 0 none, 1 on, 2 with
   * more of the far buildings. Fetches 0.4 MB after the first frames.
   */
  farView: 0 | 1 | 2;
}

export const QUALITY: Record<QualityId, QualitySpec> = {
  low: {
    id: 'low', label: '낮음', note: '가장 가벼움 · 로우폴리, 저해상도 텍스처, 끊어지는 동작',
    pixelRatio: 1, supersample: 1, scale: 0.6, minScale: 0.5, shadow: 0, shadowEvery: 2, ao: false, aoFull: false, ssrSteps: 0, bloom: 0, msaa: 0, fxaa: false,
    lensDrops: false, shafts: false, texSkip: 3, aniso: 1, shader: 0, ibl: 0.35, crowd: 100, traffic: 0.5, particles: 0.3, far: 420, fog: 2.6, lod: 0.45, kit: 0, clutter: 0,
    minLod: 2, animFps: 10, gaze: false, lean: false, retro: 1,
    taa: false, gtao: false, contact: false, pcss: false, volSteps: 0, film: false, drift: 0, planar: 0, skyHdr: 0, sss: false, motionBlur: 0, shadowBox: 38, farShadow: 0, tone: false, nightLight: false, beams: false, relief: 0, hdTex: false, interiors: 0, signHd: 0, farView: 0,
  },
  basic: {
    id: 'basic', label: '기본', note: '2000년대 중반 오픈월드 느낌 · 평면 창문, 흐린 텍스처, 그림자 대신 발밑 음영',
    pixelRatio: 1, supersample: 1, scale: 0.8, minScale: 0.6, shadow: 0, shadowEvery: 2, ao: false, aoFull: false, ssrSteps: 0, bloom: 0.5, msaa: 0, fxaa: true,
    lensDrops: false, shafts: false, texSkip: 2, aniso: 2, shader: 1, ibl: 0.5, crowd: 240, traffic: 0.75, particles: 0.5, far: 700, fog: 1.8, lod: 0.7, kit: 0, clutter: 0,
    minLod: 1, animFps: 15, gaze: false, lean: false, retro: 0.6,
    taa: false, gtao: false, contact: false, pcss: false, volSteps: 0, film: false, drift: 0, planar: 0, skyHdr: 0, sss: false, motionBlur: 0, shadowBox: 38, farShadow: 0, tone: false, nightLight: false, beams: false, relief: 0, hdTex: false, interiors: 0, signHd: 0, farView: 1,
  },
  high: {
    id: 'high', label: '높음', note: '권장 · 실내가 보이는 창, 그림자, 주변광 차폐, 젖은 노면 반사',
    pixelRatio: 1, supersample: 1, scale: 1, minScale: 0.6, shadow: 2048, shadowEvery: 2, ao: true, aoFull: false, ssrSteps: 18, bloom: 1, msaa: 4, fxaa: true,
    lensDrops: true, shafts: false, texSkip: 0, aniso: 4, shader: 2, ibl: 1, crowd: 700, traffic: 1, particles: 1, far: 1600, fog: 1, lod: 1, kit: 60, clutter: 0.55,
    minLod: 0, animFps: 0, gaze: true, lean: true, retro: 0,
    taa: false, gtao: false, contact: false, pcss: false, volSteps: 0, film: false, drift: 0.7, planar: 0, skyHdr: 1, sss: true, motionBlur: 0.7, shadowBox: 38, farShadow: 220, tone: true, nightLight: true, beams: true, relief: 2, hdTex: true, interiors: 0, signHd: 0, farView: 1,
  },
  ultra: {
    id: 'ultra', label: '최상', note: '고사양 그래픽카드용 · 고해상도 렌더, TAA, 부드러운 4K 그림자, 지평선 AO, 볼류메트릭 빛, 먼 거리까지 세밀',
    pixelRatio: 2, supersample: 1.25, scale: 1, minScale: 0.75, shadow: 4096, shadowEvery: 1, ao: true, aoFull: true, ssrSteps: 32, bloom: 1, msaa: 4, fxaa: true,
    lensDrops: true, shafts: true, texSkip: 0, aniso: 16, shader: 2, ibl: 1, crowd: 1200, traffic: 1.3, particles: 1.6, far: 2200, fog: 1, lod: 1.8, kit: 90, clutter: 1,
    minLod: 0, animFps: 0, gaze: true, lean: true, retro: 0,
    taa: true, gtao: true, contact: true, pcss: true, volSteps: 16, film: true, drift: 1, planar: 0.5, skyHdr: 2, sss: true, motionBlur: 1, shadowBox: 52, farShadow: 260, tone: true, nightLight: true, beams: true, relief: 3, hdTex: true, interiors: 1, signHd: 1, farView: 2,
  },
};
export const QUALITY_ORDER: QualityId[] = ['low', 'basic', 'high', 'ultra'];

/**
 * The fields the settings screen lets the player set one by one over a preset (항목별 설정):
 * group, label, a short note, and the choices (value, how it reads). Choices not given come from
 * the four presets' own values. A field can only take a listed value.
 */
export interface CustomField {
  key: keyof QualitySpec;
  group: string;
  label: string;
  note?: string;
  choices?: [number | boolean, string][];
}
const onOff: [boolean, string][] = [[true, '켬'], [false, '끔']];
const pct = (v: number) => `${Math.round(v * 100)}%`;
export const CUSTOM: CustomField[] = [
  { key: 'scale', group: '화면', label: '내부 렌더 해상도', note: '낮추면 빨라지고 흐려집니다', choices: [0.5, 0.6, 0.67, 0.75, 0.8, 0.9, 1].map((v) => [v, pct(v)]) },
  { key: 'minScale', group: '화면', label: '동적 해상도 하한', note: '느릴 때 여기까지 낮춥니다', choices: [0.5, 0.6, 0.75, 1].map((v) => [v, pct(v)]) },
  { key: 'pixelRatio', group: '화면', label: '고해상도 화면 배율 상한', note: '레티나·4K 화면에서 실제 화소로 그림', choices: [[1, '1배'], [1.5, '1.5배'], [2, '2배']] },
  { key: 'supersample', group: '화면', label: '슈퍼샘플링', note: '1배 화면에서 더 크게 그려 줄임', choices: [[1, '끔'], [1.25, '1.25배'], [1.5, '1.5배']] },
  { key: 'taa', group: '화면', label: 'TAA (시간 누적 안티에일리어싱)', note: '켜면 MSAA·FXAA 대신', choices: onOff },
  { key: 'msaa', group: '화면', label: 'MSAA', choices: [[0, '끔'], [2, '2배'], [4, '4배']] },
  { key: 'fxaa', group: '화면', label: 'FXAA', choices: onOff },
  { key: 'shadow', group: '그림자 · 빛', label: '해 그림자', choices: [[0, '없음 (발밑 음영)'], [1024, '1024'], [2048, '2048'], [4096, '4096']] },
  { key: 'shadowEvery', group: '그림자 · 빛', label: '그림자 다시 그리기', choices: [[1, '매 프레임'], [2, '2프레임마다'], [3, '3프레임마다']] },
  { key: 'shadowBox', group: '그림자 · 빛', label: '세밀한 그림자 범위', choices: [[38, '38 m'], [52, '52 m'], [70, '70 m']] },
  { key: 'farShadow', group: '그림자 · 빛', label: '먼 거리 그림자', note: '부드러운 그림자를 켜면 TAA도 켜져 있을 때', choices: [[0, '끔'], [180, '180 m'], [220, '220 m'], [260, '260 m'], [400, '400 m']] },
  { key: 'pcss', group: '그림자 · 빛', label: '부드러운 그림자 (PCSS)', choices: onOff },
  { key: 'ao', group: '그림자 · 빛', label: '주변광 차폐 (AO)', choices: onOff },
  { key: 'aoFull', group: '그림자 · 빛', label: 'AO 전체 해상도', choices: onOff },
  { key: 'gtao', group: '그림자 · 빛', label: '지평선 AO (GTAO)', note: 'AO가 켜져 있을 때', choices: onOff },
  { key: 'contact', group: '그림자 · 빛', label: '접촉 그림자', note: 'GTAO가 켜져 있을 때', choices: onOff },
  { key: 'ibl', group: '그림자 · 빛', label: '환경광', choices: [0.35, 0.5, 0.75, 1].map((v) => [v, pct(v)]) },
  { key: 'volSteps', group: '그림자 · 빛', label: '볼류메트릭 빛', note: '해 그림자가 있을 때', choices: [[0, '끔'], [8, '낮게'], [16, '높게'], [24, '아주 높게']] },
  { key: 'shafts', group: '그림자 · 빛', label: '해 쪽 빛줄기', choices: onOff },
  { key: 'bloom', group: '그림자 · 빛', label: '빛 번짐 (블룸)', choices: [0, 0.5, 1].map((v) => [v, v ? pct(v) : '끔']) },
  { key: 'tone', group: '그림자 · 빛', label: '낮 노출과 그늘 톤', note: '그늘은 살리고 밝은 곳은 눌러 보여 줍니다 (블룸이 켜져 있을 때)', choices: onOff },
  { key: 'nightLight', group: '그림자 · 빛', label: '자연스러운 밤 조명', choices: onOff },
  { key: 'beams', group: '그림자 · 빛', label: '전조등 실광원', choices: onOff },
  { key: 'skyHdr', group: '그림자 · 빛', label: 'HDR 하늘과 입체 구름', note: '하늘빛과 반사도 이 하늘을 따릅니다', choices: [[0, '끔'], [1, '보통'], [2, '높게']] },
  { key: 'sss', group: '표면 · 텍스처', label: '피부와 잎의 빛 투과', note: '얼굴의 그늘 가장자리가 부드럽고 붉어지고, 해를 등진 잎이 비쳐 보입니다', choices: onOff },
  { key: 'texSkip', group: '표면 · 텍스처', label: '텍스처 해상도', choices: [[0, '원본'], [1, '1/2'], [2, '1/4'], [3, '1/8']] },
  { key: 'hdTex', group: '표면 · 텍스처', label: '고해상도 벽·바닥 사진', note: '시작 뒤 약 66 MB를 받습니다', choices: onOff },
  { key: 'aniso', group: '표면 · 텍스처', label: '이방성 필터', choices: [1, 2, 4, 8, 16].map((v) => [v, v === 1 ? '끔' : `${v}배`]) },
  { key: 'shader', group: '표면 · 텍스처', label: '건물 창과 실내', choices: [[0, '평면'], [1, '그린 창'], [2, '실내가 보이는 창']] },
  { key: 'interiors', group: '표면 · 텍스처', label: '창 너머 실내', note: '구운 방: 시작 뒤 약 7 MB를 받습니다', choices: [[0, '상자 방'], [1, '구운 방 24종']] },
  { key: 'signHd', group: '표면 · 텍스처', label: '가까운 간판 글자', note: '가까이 있는 간판을 다시 또렷하게 그립니다. 시작 뒤 약 1 MB를 받습니다', choices: [[0, '보통'], [1, '또렷하게']] },
  { key: 'relief', group: '표면 · 텍스처', label: '표면 요철', choices: [[0, '끔'], [1, '음영만'], [2, '시차'], [3, '시차와 그림자']] },
  { key: 'ssrSteps', group: '표면 · 텍스처', label: '젖은 노면 반사', choices: [[0, '끔'], [18, '보통'], [32, '높게']] },
  { key: 'planar', group: '표면 · 텍스처', label: '평면 반사 (한강과 젖은 길)', note: '물이 보이거나 비에 젖었을 때 도시를 한 번 더 그립니다', choices: [[0, '끔'], [0.35, '보통'], [0.5, '높게'], [0.75, '아주 높게']] },
  { key: 'far', group: '거리 · 밀도', label: '시야 거리', choices: [420, 700, 1000, 1600, 2200, 3000].map((v) => [v, `${v} m`]) },
  { key: 'farView', group: '거리 · 밀도', label: '먼 도시와 산줄기', note: '시야 거리 너머의 건물 불빛과 산', choices: [[0, '끔'], [1, '보통'], [2, '촘촘하게']] },
  { key: 'fog', group: '거리 · 밀도', label: '안개 짙기', choices: [[1, '보통'], [1.8, '짙게'], [2.6, '아주 짙게']] },
  { key: 'lod', group: '거리 · 밀도', label: '세밀한 모델 거리', choices: [0.45, 0.7, 1, 1.4, 1.8, 2.4].map((v) => [v, pct(v)]) },
  { key: 'kit', group: '거리 · 밀도', label: '근경 디테일 반경', note: '창틀·발코니·배관·간판대', choices: [[0, '끔'], [60, '60 m'], [90, '90 m'], [120, '120 m']] },
  { key: 'clutter', group: '거리 · 밀도', label: '골목 잡동사니', choices: [0, 0.3, 0.55, 1].map((v) => [v, v ? pct(v) : '없음']) },
  { key: 'crowd', group: '거리 · 밀도', label: '행인 수', choices: [100, 160, 240, 360, 500, 700, 900, 1200, 1500].map((v) => [v, `${v}명`]) },
  { key: 'traffic', group: '거리 · 밀도', label: '차량 수', choices: [0.5, 0.75, 1, 1.3, 1.6].map((v) => [v, pct(v)]) },
  { key: 'particles', group: '거리 · 밀도', label: '비·눈 입자', choices: [0.3, 0.5, 1, 1.6].map((v) => [v, pct(v)]) },
  { key: 'drift', group: '거리 · 밀도', label: '날리는 잎과 물보라', note: '낙엽·꽃잎, 젖은 길의 바퀴 물보라, 미끄러지는 타이어 연기', choices: [[0, '끔'], [0.4, '적게'], [0.7, '보통'], [1, '많이']] },
  { key: 'minLod', group: '사람 · 동작', label: '사람·차 모델', choices: [[0, '가장 세밀'], [1, '보통'], [2, '로우폴리']] },
  { key: 'animFps', group: '사람 · 동작', label: '동작', choices: [[0, '부드럽게'], [15, '초당 15장'], [10, '초당 10장']] },
  { key: 'gaze', group: '사람 · 동작', label: '시선 따라보기', choices: onOff },
  { key: 'lean', group: '사람 · 동작', label: '몸 기울임', choices: onOff },
  { key: 'film', group: '후처리', label: '필름 효과', note: '선명화·입자·색수차 (TAA가 켜져 있을 때)', choices: onOff },
  { key: 'motionBlur', group: '후처리', label: '속도 모션 블러', note: '차를 빨리 몰 때만. 걸을 때는 흐려지지 않습니다', choices: [[0, '끔'], [0.4, '약하게'], [0.7, '보통'], [1, '강하게']] },
  { key: 'lensDrops', group: '후처리', label: '렌즈 물방울', choices: onOff },
  { key: 'retro', group: '후처리', label: '복고풍 색감', choices: [0, 0.6, 1].map((v) => [v, v ? pct(v) : '끔']) },
];
const CUSTOM_KEYS = new Set<string>(CUSTOM.map((c) => c.key));

/** Actions that can be rebound. `mode`: on foot, in a vehicle, or both. */
export interface Action {
  id: string;
  label: string;
  mode: 'foot' | 'car' | 'any';
  /** Default key (KeyboardEvent.code); the rest of the game still reads this code. */
  code: string;
}

export const ACTIONS: Action[] = [
  { id: 'fwd', label: '앞으로', mode: 'foot', code: 'KeyW' },
  { id: 'back', label: '뒤로', mode: 'foot', code: 'KeyS' },
  { id: 'left', label: '왼쪽', mode: 'foot', code: 'KeyA' },
  { id: 'right', label: '오른쪽', mode: 'foot', code: 'KeyD' },
  { id: 'sprint', label: '전력질주', mode: 'foot', code: 'ShiftLeft' },
  { id: 'jump', label: '점프 · 넘기', mode: 'foot', code: 'Space' },
  { id: 'roll', label: '구르기', mode: 'foot', code: 'ControlLeft' },
  { id: 'reload', label: '재장전', mode: 'foot', code: 'KeyR' },
  { id: 'use', label: '상호작용 · 줍기 · 앉기 · 택시 부르기 (길게: 붙잡기)', mode: 'foot', code: 'KeyE' },
  { id: 'snatch', label: '들고 튀기 · C4 기폭 · 장물 처분', mode: 'any', code: 'KeyG' },
  { id: 'weapon', label: '무기 휠 (누르고 있기)', mode: 'foot', code: 'Tab' },
  { id: 'enter', label: '탈것 타기 · 택시 타기/세우기', mode: 'foot', code: 'KeyF' },
  { id: 'gas', label: '가속', mode: 'car', code: 'KeyW' },
  { id: 'brake', label: '브레이크 · 후진', mode: 'car', code: 'KeyS' },
  { id: 'steerL', label: '좌회전', mode: 'car', code: 'KeyA' },
  { id: 'steerR', label: '우회전', mode: 'car', code: 'KeyD' },
  { id: 'handbrake', label: '핸드브레이크', mode: 'car', code: 'Space' },
  { id: 'wheelie', label: '앞바퀴 들기 (자전거 · 오토바이)', mode: 'car', code: 'ShiftLeft' },
  { id: 'horn', label: '경적', mode: 'car', code: 'KeyE' },
  { id: 'radio', label: '라디오 채널', mode: 'car', code: 'KeyQ' },
  { id: 'exit', label: '내리기', mode: 'car', code: 'KeyF' },
  { id: 'lookBack', label: '뒤돌아보기', mode: 'any', code: 'KeyC' },
  { id: 'camera', label: '시점 (보통 · 가까이 · 멀리 · 1인칭)', mode: 'any', code: 'KeyV' },
  { id: 'test', label: '테스트 모드', mode: 'any', code: 'Slash' },
  { id: 'phone', label: '휴대폰', mode: 'any', code: 'ArrowUp' },
  { id: 'bag', label: '소지품', mode: 'any', code: 'KeyM' },
  { id: 'map', label: '지도', mode: 'any', code: 'KeyP' },
];

/** Keys with a fixed job that cannot be assigned. */
export const RESERVED = new Set(['Escape', 'F3', 'F6', 'F7', 'F8', 'F9', 'F10', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'ArrowDown', 'Backspace']);

export interface Settings {
  quality: QualityId;
  /** The player picked the tier on the settings screen; until then it follows the graphics card. */
  qualitySet: boolean;
  /** Ceiling learned while the tier was automatic: a session that stayed too slow lowers it. */
  autoCap: QualityId | null;
  /** action id -> key code (only the ones changed from the default). */
  keys: Record<string, string>;
  /** Mouse look speed factor and vertical inversion. */
  sens: number;
  invertY: boolean;
  /** Volumes 0..1. */
  master: number;
  music: number;
  voice: number;
  /** Controls hint line at the bottom of the screen. */
  hint: boolean;
  /** A new game begins on today's real date and in the evening, instead of a clear autumn afternoon. */
  today: boolean;
  /** Rendering techniques of the upper tiers the player switched off (QualitySpec field names; old saves, folded into `custom` on read). */
  techOff: string[];
  /**
   * Custom graphics: QualitySpec fields the player set on top of the chosen tier, which is then
   * only a preset (the settings screen's 항목별 설정). Empty: the tier exactly as defined.
   */
  custom: Record<string, number | boolean>;
}

const KEY = 'kta.settings.v1';
const DEFAULTS: Settings = { quality: 'high', qualitySet: false, autoCap: null, keys: {}, sens: 1, invertY: false, master: 1, music: 1, voice: 1, hint: true, today: false, techOff: [], custom: {} };

function read(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS, keys: {} };
    const s = JSON.parse(raw) as Partial<Settings>;
    const out: Settings = { ...DEFAULTS, ...s, keys: { ...(s.keys ?? {}) }, techOff: [], custom: {} };
    // custom fields: only known ones, of the type the tiers give them
    const ref = QUALITY.ultra as unknown as Record<string, unknown>;
    const c = s.custom && typeof s.custom === 'object' ? (s.custom as Record<string, unknown>) : {};
    for (const [k, v] of Object.entries(c)) if (CUSTOM_KEYS.has(k) && typeof v === typeof ref[k] && (typeof v !== 'number' || Number.isFinite(v))) out.custom[k] = v as number | boolean;
    // the old per-technique switches (off) become custom fields
    if (Array.isArray(s.techOff)) for (const k of s.techOff) if (typeof k === 'string' && CUSTOM_KEYS.has(k) && !(k in out.custom)) out.custom[k] = typeof ref[k] === 'number' ? 0 : false;
    if (!QUALITY[out.quality]) out.quality = 'high';
    // Saved before the tier became automatic: 'high' was the old default (stored as soon as any
    // other setting changed), so only another tier shows a choice the player made.
    if (s.qualitySet === undefined) out.qualitySet = s.quality !== undefined && s.quality !== 'high';
    if (out.autoCap && !QUALITY[out.autoCap]) out.autoCap = null;
    return out;
  } catch {
    return { ...DEFAULTS, keys: {} };
  }
}

export const settings: Settings = read();

const listeners: (() => void)[] = [];
/** Called after any setting other than the quality tier changes. */
export function onSettings(fn: () => void) {
  listeners.push(fn);
}
export function saveSettings() {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* private window: the settings last for this visit only */
  }
  for (const fn of listeners) fn();
}

/** The lower of two tiers. */
export function minTier(a: QualityId, b: QualityId): QualityId {
  return QUALITY_ORDER.indexOf(a) <= QUALITY_ORDER.indexOf(b) ? a : b;
}
/** One tier down (low stays low). */
export function lowerTier(q: QualityId): QualityId {
  return QUALITY_ORDER[Math.max(0, QUALITY_ORDER.indexOf(q) - 1)];
}

/** What the graphics card suggests: its name as the browser reports it and the tier it starts on. */
export interface GpuGuess {
  name: string;
  tier: QualityId;
  /** Short Korean reason for the HUD and the settings screen. */
  why: string;
}

/**
 * Guess a starting tier from the GPU name (WEBGL_debug_renderer_info) and the machine's memory.
 * Integrated graphics (most laptops) start on 기본: 높음 draws about 3.5 M triangles with shadows,
 * AO, reflections and 4x MSAA, which only a separate graphics card keeps smooth. 최상 only for
 * clearly high-end desktop cards.
 */
export function guessGpu(): GpuGuess {
  let name = '';
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2', { powerPreference: 'high-performance' }) ?? c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return { name: '', tier: 'low', why: 'WebGL을 쓸 수 없는 환경' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return { name: '', tier: 'basic', why: '그래픽 카드를 알 수 없음' };
  }
  const n = name.toLowerCase();
  const nav = navigator as Navigator & { deviceMemory?: number };
  const touch = (nav.maxTouchPoints ?? 0) > 1;
  let tier: QualityId = 'basic';
  let why = '내장 그래픽';
  if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(n)) [tier, why] = ['low', '소프트웨어 렌더러'];
  else if (/mali|adreno|powervr|videocore|tegra/.test(n) || (/apple gpu/.test(n) && touch)) [tier, why] = ['low', '휴대 기기 그래픽'];
  else if (/geforce mx|mx\s?\d{3}/.test(n)) [tier, why] = ['basic', '보급형 노트북 그래픽'];
  // Clearly high-end desktop cards start on 최상 (the "too slow" watch still steps them down):
  // GeForce RTX 3080/3090, 4070 and up, 5070 and up (laptop parts only from 4090/5080 up),
  // Radeon RX 6800 XT/6900/6950, 7800/7900, 9070.
  else if ((/rtx\s*(30[89]0|40[789]0|50[789]0)/.test(n) && !/laptop|mobile|max-q/.test(n)) || /rtx\s*(4090|5080|5090)/.test(n) || /rx\s*(6800\s*xt|69[05]0|7[89]00|9070)/.test(n))
    [tier, why] = ['ultra', '고성능 외장 그래픽 카드'];
  else if (/nvidia|geforce|quadro|rtx|gtx|radeon\s*(rx|pro|r9|vii)|arc\(tm\) a\d|arc a\d/.test(n)) [tier, why] = ['high', '외장 그래픽 카드'];
  else if (/apple m\d.*(pro|max|ultra)/.test(n)) [tier, why] = ['high', 'Apple 고성능 칩'];
  else if (!n) why = '그래픽 카드를 알 수 없음';
  // Little memory or few cores: a light machine whatever the GPU says.
  if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) [tier, why] = ['low', '메모리·코어가 적은 기기'];
  else if ((tier === 'high' || tier === 'ultra') && ((nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4)) [tier, why] = ['basic', '메모리·코어가 적은 기기'];
  return { name, tier, why };
}

/** ?quality=low|basic|high|ultra overrides the stored tier for this visit (tests, comparisons). */
const forcedParam = new URLSearchParams(location.search).get('quality') as QualityId | null;
const forced = forcedParam && QUALITY[forcedParam] ? forcedParam : null;
/** Set when the tier was picked automatically for this visit (no choice saved, no ?quality). */
export const autoQuality: GpuGuess | null = forced || settings.qualitySet ? null : guessGpu();
/**
 * A graphics context lost earlier in this visit (platform/glcontext.ts left the tier it ran at):
 * one tier lower until the tab is closed, so a card that ran out of memory does not loop.
 */
const lostAt = (() => {
  try {
    const t = JSON.parse(sessionStorage.getItem('kta.ctxLost') ?? 'null')?.tier as QualityId | undefined;
    return t && QUALITY[t] ? t : null;
  } catch {
    return null;
  }
})();
const startTier = autoQuality ? minTier(autoQuality.tier, settings.autoCap ?? 'ultra') : settings.quality;
/** The tier this page was started with. */
export const Q: QualitySpec = {
  ...QUALITY[forced ?? (lostAt ? minTier(startTier, lowerTier(lostAt)) : startTier)],
};
/** The tier came from ?quality (tests): nothing about it is learned or saved. */
export const qualityForced = forced !== null;

// The player's own settings over the preset (not under ?quality: comparisons and tests always see
// the tier as defined; not after a lost context, which already fell back a tier to get going).
/** The player's custom fields were applied over the tier (the preset is then 사용자 지정). */
export const customized = !forced && !lostAt && Object.keys(settings.custom).length > 0;
if (customized) for (const [k, v] of Object.entries(settings.custom)) (Q as unknown as Record<string, unknown>)[k] = v;
{
  // ?qo=far:1600,lod:1 — override single fields of the tier (debugging and comparisons).
  const qo = new URLSearchParams(location.search).get('qo');
  for (const kv of qo ? qo.split(',') : []) {
    const [k, v] = kv.split(':');
    if (k in Q) (Q as unknown as Record<string, unknown>)[k] = v === 'true' ? true : v === 'false' ? false : Number(v);
  }
}
// TAA replaces multisampling: the scene buffer is single-sampled, so cut-outs (leaves, hair,
// cards) take a hard alpha test, whose edges the jitter then smooths over frames.
if (Q.taa) Q.msaa = 0;

/** Key bound to an action. */
export function keyOf(a: Action): string {
  return settings.keys[a.id] ?? a.code;
}

/**
 * Bind `code` to an action. Another action in the same context that used the key takes this
 * action's previous key (a swap), so no key ever does two things at once.
 */
export function bindKey(a: Action, code: string) {
  const prev = keyOf(a);
  if (prev === code) return;
  for (const o of ACTIONS) {
    if (o === a) continue;
    const clash = o.mode === a.mode || o.mode === 'any' || a.mode === 'any';
    if (clash && keyOf(o) === code) setKey(o, prev);
  }
  setKey(a, code);
  saveSettings();
}
function setKey(a: Action, code: string) {
  if (code === a.code) delete settings.keys[a.id];
  else settings.keys[a.id] = code;
}
export function resetKeys() {
  settings.keys = {};
  saveSettings();
}

/** Short Korean name of a key code for the UI. */
export function keyName(code: string): string {
  const fixed: Record<string, string> = {
    Space: 'Space', ShiftLeft: '왼쪽 Shift', ShiftRight: '오른쪽 Shift', ControlLeft: '왼쪽 Ctrl', ControlRight: '오른쪽 Ctrl', Tab: 'Tab', Enter: 'Enter',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', CapsLock: 'Caps Lock', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[',
    BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\',
  };
  if (fixed[code]) return fixed[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return '숫자패드 ' + code.slice(6);
  return code;
}
