# 지난 인수인계와 사용자 PC에서 확인한 것

## 클라우드 세션으로 되돌아옴 (2026-12-22 밤)

사용자 PC의 저장공간이 모자라(작업 사본과 빌드 캐시가 13 GB까지 늘어남) 작업을 다시 클라우드로 옮기고 로컬 KTA 폴더는 지우기로 했습니다. 아래 '로컬 세션 시작'은 다음에 진짜 GPU로 잴 때만 봅니다.

- **멈춘 작업이 `wip/…` 브랜치 7개에 있습니다. 끝나지 않았고 검토·시험하지 않았습니다.** 내용을 읽고 이어서 끝낸 뒤 하나씩 작업 브랜치에 병합하고, 병합한 wip 브랜치는 사용자에게 물어보고 지웁니다. wasm은 병합 뒤 다시 빌드합니다
  - `wip/street-people`: **병합했습니다**(문서 (93)). 행인·횡단보도 코드를 고치면 `examples/crosscheck`를 돌립니다
  - `wip/side-activities`: **병합했습니다**(문서 (97)). 차로를 고치면 `tools/world/race_courses.mjs`·`bodyshop_sites.mjs`를 다시 돌리고 `tools/checks/sidejobs.mjs`로 봅니다
  - `wip/rail-heights`: **병합했습니다**(문서 (89)). `seoul.terrain.bin`을 다시 만들면(순서는 아래 '고도차'의 한강 가 줄) `kta-datatool --patch-railland web/public/data/tiles seoul web/public/data/seoul.terrain.bin`을 돌립니다
  - `wip/slope-attachments`: **병합했습니다**(문서 (92)). 벽에 붙는 새 물체는 `terrain.ts`의 `wallBase`·`levelInstance`를 쓰고 `tools/checks/slopecheck.mjs`로 봅니다
  - `wip/station-overlaps`: **병합했습니다**(문서 (90)). 역 배치를 고치면 `examples/stationcuts`(0이어야 함)와 `stairwalk`를 돌립니다
  - `wip/road-ends`: **병합했습니다**(문서 (91)). 검사 도구는 이제 땅 높이를 기본으로 씁니다(`LAND=off`로 끔). 타일을 다시 받으면 `--patch-roadgaps` 뒤에 `--patch-roadjoins`와 `--patch-exits`도 돌리고, `levelspots`가 0으로 끝나는지 봅니다
  - `wip/surface-stations`: 지상역 새 형식. 선로 자료를 뽑는 도구만 있습니다
- 시작하지 못했거나 다시 할 것: 지상역 실제 구조 조사(신길·영등포·신도림·대방·용산·남영 / 이촌·서빙고·한남·DMC·수색·서울역·신촌·가좌, 도림천이 지하인지), 환승 통로 실제 길이와 나뉜 대합실(광화문·신촌·명동), 광화문 모델, 커밋 `404914e` 다시 검토
- 확인하지 못한 것: (88)에서 고친 건물·도로·간판·공원 나무의 화면, 외벽 셰이더를 고친 뒤의 `flatcheck`(Windows의 진짜 GPU에서만 됨), `rampwalk`·`levelcheck`·`steptime`
- `--patch-roadgaps`에 쓴 도로 OSM 자료는 커밋하지 않았으니 다시 필요하면 받습니다
- Blender는 화면 없이 스크립트(bpy)로 씁니다(`tools/asset-pipeline/blender/`). 사용자 PC의 MCP에는 클라우드에서 연결되지 않습니다
- 사용자가 정한 것(2026-12-22): **커밋할 때마다 `npm run build`를 통과시키고 menonng/KTA에 바로 푸시합니다.** 에이전트는 잘게 나눠 많이 쓰고 모두 세션과 같은 모델(Opus 5.6)을 물려받게 합니다. 기계 메모리에 맞춰 무거운 빌드와 브라우저는 하나씩 돌립니다

## 로컬 세션 시작 (2026-12-22 인수인계)

클라우드 컨테이너에서 하던 작업을 사용자 PC(Windows, RX 9070 XT)의 세션으로 옮깁니다. 사용자는 이 PC의 자원을 언제든 써도 된다고 했습니다.

- 준비: `claude/korea-gta-implementation-plan-cu0rom` 브랜치를 받고, Rust stable + `wasm32-unknown-unknown`, `wasm-bindgen-cli 0.2.130`, Node 22를 설치한 뒤 `cd web && npm ci && npm run build`로 확인합니다.
- 아래 문서의 `/usr/lib/node_modules`, `flock`, `free -g`, swiftshader, 메모리 15 GB, `gh api`만 된다는 이야기는 클라우드 컨테이너 사정입니다. 로컬에서는 맞춰서 바꿔 씁니다. `scratchpad/…` 경로의 스크립트는 로컬에 없습니다. 다시 쓸 만한 것은 `tools/checks/`(브라우저 검사)와 `tools/recon/`(사진 재구성)에 옮겨 두었습니다.
- 커밋하지 않는 원자료(아래 규칙의 목록)는 저장소에 없습니다. 타일은 커밋돼 있어 게임 실행과 빌드에는 필요 없습니다.
- 먼저 할 일
  1. **진짜 GPU로 확인하기.** 지금까지 화면과 속도는 소프트웨어 렌더러로만 봤습니다. 최상 밝기·선명도(문서 (85)), 프레임 시간, 새 차 다루기(문서 (82)), 램프 오르내리기(문서 (84)), 필로티(문서 (83)), 창 너머 실내(문서 (80))를 실제로 봅니다. `KTA_GPU=1 node tools/checks/…`
  2. **Blender 연결.** 사용자가 MCP for Blender(github.com/ahujasid/mcp-for-blender)를 설치했다고 했습니다. Blender에서 애드온이 켜졌는지, MCP 서버가 이 세션에 붙었는지부터 확인합니다. 사용 기록 전송은 끄고(README의 환경변수), 에셋은 Poly Haven(CC0)만 받습니다.
  3. **높이 보정표 결정 받기.** 거리 사진 재구성(문서 (86))에서 잰 값을 게임 자료에 넣으려면 출처와 CC BY-SA 4.0 표시가 필요합니다. 사용자 답을 아직 받지 못했으니 묻기 전에는 넣지 않습니다.
- 사용자가 정한 것(2026-12-20): 설정 화면 아래에 작고 건전하며 플레이를 방해하지 않는 광고를 나중에 넣을 생각입니다. 그래서 비상업(NC) 자산·가중치·라이브러리는 쓰지 않습니다. 3D 재구성에는 거리 사진을 써도 됩니다(Mapillary 공식 API만). 사진을 텍스처로 쓰거나 커밋하지 않는 규칙은 그대로입니다.

### 로컬에서 확인한 것 (2026-12-22, 문서 (87))
- **최상은 일부러 최고 사양을 겨냥한 단계입니다(사용자 지시). 느리다고 표본 수·해상도·기능을 낮추지 않습니다. 화질을 올리는 것은 환영합니다.** 노트북용 최적화는 그림이 같은 것만 합니다.
- **반복문 안에서 `texture()`·`dFdx`·`fwidth`를 쓰지 않습니다.** Windows Chrome(ANGLE)이 그 반복문을 감싼 `if`를 모두 양쪽 다 실행하게 바꿉니다(외벽 한 곳 때문에 화면 전체가 두 배 느렸습니다). `textureLod(…, 0.0)`·`textureGrad`·`texelFetch`를 쓰고 미분은 밖에서 구합니다. 셰이더를 고치면 `KTA_GPU=1 node tools/checks/flatcheck.mjs <포트> ultra`가 0이어야 합니다
- 도구: Rust는 `windows-gnu` 도구 모음, `wasm-bindgen`은 `~/.cargo/bin`, 브라우저는 설치된 Chrome(`tools/checks/pw.mjs`, Playwright 자체 Chromium은 이 앱 안에서 깔면 실행되지 않음). git 사용자 정보가 없어 커밋할 때 환경변수로 `Claude <noreply@anthropic.com>`을 줍니다. 내장 그래픽으로 재려면 `KTA_ADAPTER`(`tools/checks/README.md`)
- 속도를 재기 전에 기계가 비었는지 봅니다(작업 관리자의 GPU·메모리). 사용자의 게임이나 학습 프로그램이 돌면 숫자를 믿지 않고, 그 프로그램을 끄지 않습니다
- CPU 절약: `render/scenewalk.ts`(숨긴 가지 건너뛰기), `render/cellcull.ts`(움직이지 않는 층을 96 m 구역으로), `terrain.ts` `liftedSphere`. **움직이지 않는 새 층은 `matrixAutoUpdate = false`로 두고 최상위 이름을 `cellcull.ts` `STATIC`에 더합니다.** 틀리면 물체가 사라지므로 `__kta.walk.check()`의 `bad`가 비었는지 봅니다. 끄기 `?nowalk`·`?nocullkey`·`?nocells`
- 최상의 먼 그림자는 `render/farshadow.ts`(필드 `farShadow`)입니다. 움직이는 새 묶음은 `main.ts`의 `installFarShadow` 목록에 넣습니다(그러지 않으면 먼 곳에 멈춘 그림자가 남습니다)
- 처음 접속(빈 셰이더 캐시)의 멈춤은 `KTA_GPU=1 node tools/checks/firstvisit.mjs <포트> high`로 봅니다
