// Getting the WebGL2 context, and what to do when the browser will not give one or takes it away.
// A browser refuses a context when hardware acceleration is off or blocked, when its GPU process
// has crashed several times in a row (WebGL then stays off until the browser restarts), or for a
// moment while a graphics driver resets. So: a few tries with gentler attributes, then a screen
// that says what to do instead of a bare error line; a lost context reloads the page one quality
// tier lower (settings.ts reads the note left in sessionStorage).
import * as THREE from 'three';

/** No context after every try; `detail` is the browser's own status message, if it gave one. */
export class NoWebGL extends Error {
  constructor(readonly detail: string) {
    super('WebGL 컨텍스트를 만들 수 없습니다');
  }
}

const TRIES: WebGLContextAttributes[] = [
  { powerPreference: 'high-performance' },
  { powerPreference: 'default' },
  { powerPreference: 'low-power', failIfMajorPerformanceCaveat: false },
];

const LOST_KEY = 'kta.ctxLost';

/** The game's renderer on `canvas`, trying again with gentler context attributes. */
export async function createRenderer(canvas: HTMLCanvasElement): Promise<THREE.WebGLRenderer> {
  let detail = '';
  const onErr = (e: Event) => {
    detail = (e as WebGLContextEvent).statusMessage || detail;
  };
  canvas.addEventListener('webglcontextcreationerror', onErr);
  try {
    for (let i = 0; i < TRIES.length; i++) {
      try {
        const r = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, ...TRIES[i] });
        // three counts a program's vertex and fragment textures together but holds them against the
        // fragment stage's limit alone: a warning per draw for programs that link and draw rightly
        const gl = r.getContext();
        r.capabilities.maxTextures = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS) as number;
        return r;
      } catch (e) {
        detail ||= String((e as Error)?.message ?? e);
        // a driver reset or the probe context being released: a short wait, then the next try
        await new Promise((r) => setTimeout(r, 300 * (i + 1)));
      }
    }
  } finally {
    canvas.removeEventListener('webglcontextcreationerror', onErr);
  }
  throw new NoWebGL(detail);
}

function panel(title: string, lines: string[], buttons: [string, () => void][]) {
  const el = document.getElementById('loading');
  if (!el) return;
  el.classList.remove('hidden');
  el.textContent = '';
  const box = document.createElement('div');
  box.style.cssText = 'max-width:560px;padding:24px;line-height:1.6;font-size:15px;font-weight:500;text-align:left';
  const h = document.createElement('div');
  h.textContent = title;
  h.style.cssText = 'font-size:20px;font-weight:700;margin-bottom:12px';
  box.append(h);
  for (const t of lines) {
    const p = document.createElement('div');
    p.textContent = t;
    p.style.margin = '4px 0';
    box.append(p);
  }
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:10px;margin-top:16px;flex-wrap:wrap';
  for (const [label, fn] of buttons) {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'font:inherit;font-weight:700;padding:8px 14px;border-radius:8px;border:1px solid #4a5361;background:#232a33;color:#e9edf2;cursor:pointer';
    b.addEventListener('click', fn);
    row.append(b);
  }
  box.append(row);
  el.append(box);
}

const reloadWith = (quality: string | null) => {
  const u = new URL(location.href);
  if (quality) u.searchParams.set('quality', quality);
  location.replace(u.toString());
};

/** The screen shown when no context could be made: likely causes, what to try. */
export function showNoWebGL(e: NoWebGL) {
  panel(
    '그래픽(WebGL)을 시작하지 못했습니다',
    [
      '브라우저가 3D 그래픽 컨텍스트를 만들어 주지 않았습니다. 흔한 원인과 해결 방법입니다.',
      '1. 브라우저의 그래픽 프로세스가 여러 번 멈춘 뒤에는 WebGL이 꺼집니다. 브라우저를 완전히 껐다가 다시 켭니다.',
      '2. 설정에서 "하드웨어 가속 사용"(Chrome·Edge: 설정 → 시스템)이 켜져 있는지 확인합니다.',
      '3. 다른 탭이나 프로그램이 그래픽 메모리를 많이 쓰고 있으면 닫고 다시 시도합니다.',
      '4. 그래픽 드라이버를 최신으로 올립니다. Chrome은 주소창에 chrome://gpu 를 넣으면 WebGL2 상태를 볼 수 있습니다.',
      e.detail ? `브라우저가 알려 준 내용: ${e.detail}` : '',
    ].filter(Boolean),
    [
      ['다시 시도', () => reloadWith(null)],
      ['낮은 화질로 시도', () => reloadWith('low')],
    ],
  );
}

/**
 * A context lost in play (driver reset, the GPU process restarted, graphics memory ran out): the
 * page reloads once the browser gives the context back, one tier lower for the rest of this
 * visit. After three losses it stops reloading and says so.
 */
export function watchContext(canvas: HTMLCanvasElement, tier: string) {
  canvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    let n = 1;
    try {
      n = (JSON.parse(sessionStorage.getItem(LOST_KEY) ?? '{}').n ?? 0) + 1;
      sessionStorage.setItem(LOST_KEY, JSON.stringify({ tier, n }));
    } catch {
      /* no session storage: reload at the same tier */
    }
    if (n >= 3) {
      panel(
        '그래픽 장치 연결이 계속 끊깁니다',
        ['이번 방문에서 세 번 끊겼습니다. 브라우저를 완전히 껐다가 다시 켜거나, 설정(Esc)에서 화질을 낮춰 보십시오.', '진행 상태는 마지막 저장 지점부터 이어집니다.'],
        [
          ['다시 불러오기', () => reloadWith(null)],
          ['낮은 화질로 불러오기', () => reloadWith('low')],
        ],
      );
      return;
    }
    panel('그래픽 장치 연결이 끊겼습니다', ['화질을 한 단계 낮춰 다시 불러옵니다…'], []);
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      location.reload();
    };
    canvas.addEventListener('webglcontextrestored', go, { once: true });
    setTimeout(go, 4000);
  });
}
