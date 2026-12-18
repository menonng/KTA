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
  /** Half width (m) of the square the sun shadow map covers around the player. */
  shadowBox: number;
  /**
   * 높음·최상 (render/nightlook.ts): night lit by its sources — little sky fill, lamps that fall
   * off with distance and differ in colour, shop light tinted per bay — instead of an even lift.
   */
  nightLight: boolean;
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
}

export const QUALITY: Record<QualityId, QualitySpec> = {
  low: {
    id: 'low', label: '낮음', note: '가장 가벼움 · 로우폴리, 저해상도 텍스처, 끊어지는 동작',
    pixelRatio: 1, supersample: 1, scale: 0.6, minScale: 0.5, shadow: 0, shadowEvery: 2, ao: false, aoFull: false, ssrSteps: 0, bloom: 0, msaa: 0, fxaa: false,
    lensDrops: false, shafts: false, texSkip: 3, aniso: 1, shader: 0, ibl: 0.35, crowd: 60, traffic: 0.5, particles: 0.3, far: 420, fog: 2.6, lod: 0.45, kit: 0, clutter: 0,
    minLod: 2, animFps: 10, gaze: false, lean: false, retro: 1,
    taa: false, gtao: false, contact: false, pcss: false, volSteps: 0, film: false, shadowBox: 38, nightLight: false, beams: false, relief: 0, hdTex: false,
  },
  basic: {
    id: 'basic', label: '기본', note: '2000년대 중반 오픈월드 느낌 · 평면 창문, 흐린 텍스처, 그림자 대신 발밑 음영',
    pixelRatio: 1, supersample: 1, scale: 0.8, minScale: 0.6, shadow: 0, shadowEvery: 2, ao: false, aoFull: false, ssrSteps: 0, bloom: 0.5, msaa: 0, fxaa: true,
    lensDrops: false, shafts: false, texSkip: 2, aniso: 2, shader: 1, ibl: 0.5, crowd: 100, traffic: 0.75, particles: 0.5, far: 700, fog: 1.8, lod: 0.7, kit: 0, clutter: 0,
    minLod: 1, animFps: 15, gaze: false, lean: false, retro: 0.6,
    taa: false, gtao: false, contact: false, pcss: false, volSteps: 0, film: false, shadowBox: 38, nightLight: false, beams: false, relief: 0, hdTex: false,
  },
  high: {
    id: 'high', label: '높음', note: '권장 · 실내가 보이는 창, 그림자, 주변광 차폐, 젖은 노면 반사',
    pixelRatio: 1, supersample: 1, scale: 1, minScale: 0.6, shadow: 2048, shadowEvery: 2, ao: true, aoFull: false, ssrSteps: 18, bloom: 1, msaa: 4, fxaa: true,
    lensDrops: true, shafts: false, texSkip: 0, aniso: 4, shader: 2, ibl: 1, crowd: 160, traffic: 1, particles: 1, far: 1600, fog: 1, lod: 1, kit: 60, clutter: 0.55,
    minLod: 0, animFps: 0, gaze: true, lean: true, retro: 0,
    taa: false, gtao: false, contact: false, pcss: false, volSteps: 0, film: false, shadowBox: 38, nightLight: true, beams: true, relief: 2, hdTex: true,
  },
  ultra: {
    id: 'ultra', label: '최상', note: '고사양 그래픽카드용 · 고해상도 렌더, TAA, 부드러운 4K 그림자, 지평선 AO, 볼류메트릭 빛, 먼 거리까지 세밀',
    pixelRatio: 2, supersample: 1.25, scale: 1, minScale: 0.5, shadow: 4096, shadowEvery: 1, ao: true, aoFull: true, ssrSteps: 32, bloom: 1, msaa: 4, fxaa: true,
    lensDrops: true, shafts: true, texSkip: 0, aniso: 16, shader: 2, ibl: 1, crowd: 240, traffic: 1.3, particles: 1.6, far: 2200, fog: 1, lod: 1.8, kit: 90, clutter: 1,
    minLod: 0, animFps: 0, gaze: true, lean: true, retro: 0,
    taa: true, gtao: true, contact: true, pcss: true, volSteps: 16, film: true, shadowBox: 52, nightLight: true, beams: true, relief: 3, hdTex: true,
  },
};
export const QUALITY_ORDER: QualityId[] = ['low', 'basic', 'high', 'ultra'];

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
  { id: 'horn', label: '경적', mode: 'car', code: 'KeyE' },
  { id: 'radio', label: '라디오 채널', mode: 'car', code: 'KeyQ' },
  { id: 'exit', label: '내리기', mode: 'car', code: 'KeyF' },
  { id: 'lookBack', label: '뒤돌아보기', mode: 'any', code: 'KeyC' },
  { id: 'camera', label: '카메라 거리', mode: 'any', code: 'KeyV' },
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
  /** Rendering techniques of the upper tiers the player switched off (QualitySpec field names). */
  techOff: string[];
}

const KEY = 'kta.settings.v1';
const DEFAULTS: Settings = { quality: 'high', qualitySet: false, autoCap: null, keys: {}, sens: 1, invertY: false, master: 1, music: 1, voice: 1, hint: true, techOff: [] };

function read(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS, keys: {} };
    const s = JSON.parse(raw) as Partial<Settings>;
    const out: Settings = { ...DEFAULTS, ...s, keys: { ...(s.keys ?? {}) }, techOff: Array.isArray(s.techOff) ? s.techOff.filter((k) => typeof k === 'string') : [] };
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

/**
 * Techniques of the upper tiers the player can switch off one by one on the settings screen
 * (to find which one misbehaves on their graphics card). Field of QualitySpec, label, note.
 */
export const TECHS: { key: keyof QualitySpec; label: string; note: string }[] = [
  { key: 'taa', label: 'TAA (시간 누적 안티에일리어싱)', note: '끄면 FXAA와 MSAA로 돌아갑니다' },
  { key: 'gtao', label: '지평선 주변광 차폐(GTAO)', note: '끄면 기존 AO' },
  { key: 'contact', label: '접촉 그림자', note: '연석·발밑의 작은 그림자' },
  { key: 'pcss', label: '부드러운 태양 그림자(PCSS)', note: '끄면 기존 PCF 그림자' },
  { key: 'volSteps', label: '볼류메트릭 빛', note: '빛줄기와 가로등 산란' },
  { key: 'film', label: '필름 효과', note: '선명화·입자·색수차' },
  { key: 'shafts', label: '해 쪽 빛줄기', note: '화면 공간 빛줄기' },
  { key: 'ssrSteps', label: '젖은 노면 반사', note: '비 올 때 화면 공간 반사' },
  { key: 'nightLight', label: '자연스러운 밤 조명', note: '끄면 예전처럼 고르게 밝힌 밤' },
  { key: 'beams', label: '전조등 실광원', note: '끄면 바닥에 그린 전조등 빛' },
  { key: 'relief', label: '표면 요철(시차·변위)', note: '보도블록 줄눈·벽돌 줄눈의 깊이. 끄면 법선만' },
  { key: 'hdTex', label: '고해상도 벽·바닥 텍스처', note: '시작 뒤 2K 사진 텍스처를 받습니다(약 66 MB). 끄면 1K' },
];
// (not under ?quality: comparisons and tests always see the tier as defined)
if (!forced) for (const k of settings.techOff) {
  const t = TECHS.find((x) => x.key === k);
  if (t) (Q as unknown as Record<string, unknown>)[t.key] = typeof Q[t.key] === 'number' ? 0 : false;
}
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
