# KTA 작업 안내 (새 세션 인수인계)

서울 마포·서대문·중구·종로·용산·영등포·은평 일대를 실제 지도 자료로 짓는 브라우저 오픈월드 게임입니다. 엔진 코어는 Rust(`crates/kta-core`, WASM은 `crates/kta-wasm`), 화면은 TypeScript + three.js(`web/`)입니다. 설계와 날짜별 작업 기록은 `docs/implementation-plan.md`, 가상 브랜드 목록은 `docs/brand-bible.md`, 맵 표준 체크리스트는 `docs/map-standard.md`, 자산 라이선스는 `docs/licenses.md`에 있습니다.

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

## 우선순위 (사용자 지시 2026-12-25)

- **최적화와 눈에 보이는 디테일이 먼저이고, GTA 요소(범죄·경찰·무기·부업)는 맨 마지막입니다.** 오류 수정은 합니다.
- 할 일 목록은 `docs/visual-elements.md`입니다. 한 거리가 아니라 지도 전체에 나오도록 규칙·재질·모델로 만듭니다. 끝낸 줄은 상태를 고칩니다.
- **밀도가 가장 중요합니다.** 장소를 지을 때는 사진에 보이는 것을 전부 목록으로 적고(개수 포함) 85 % 이상 채우며, 사진에서 비어 있지 않은 바닥·벽을 비워 두지 않습니다.

- **건물은 구역별로 사진을 재서 손으로 짓습니다**(2026-12-31, 문서 (157)): 안내 `docs/districts/README.md`, 코드 `web/src/render/heroes/districts/<구역>/`, 기록 `docs/districts/<구역>.md`. 확인은 `MAP=<map.jsonl> bash tools/heroes/hero.sh <구역 또는 건물 이름,…> <카메라.json> <출력>`(약 10초). 새 이름은 구역 기록의 '새 이름' 표에 올립니다. 항상 그리는 삼각형은 한 동 1만 5천 이하, 가까이에서만 그리는 것은 `k.detail`에 넣습니다. 새로 지은 뒤 `node tools/heroes/roofs.mjs <map.jsonl> <구역>_`로 지도 높이와 견주어 `massing_rows.rs` `HEIGHTS`·`GONE`에 넣고, 바깥 상자는 `PARKOBS`를 붙인 `lanecheck`·`exitwalk`로 봅니다

## 소통

- 대화와 문서는 한국어 존댓말 합니다체로 씁니다. 코드 주석은 영어로 씁니다.
- 사용자가 지정한 8색 팔레트(#FF0045, #FF7E00, #FFCC11, #55BB44, #39C5BB, #3355BB, #660099, #FFB4CC)는 쓰지 않습니다. 색은 직접 정합니다. 지하철 노선 공식 색은 그대로 씁니다.
- 한계는 숨기지 않습니다. 클라우드 컨테이너에는 GPU가 없어 화면 확인은 소프트웨어 렌더러(swiftshader)로만 합니다. 거기서는 실제 GPU 프레임 시간은 잴 수 없다고 밝힙니다.
- 사용자가 한동안 소식을 못 들었으면 무엇을 하는지 짧게 알립니다.

## 꼭 지킬 규칙

- **실제처럼, 근거를 보고 만듭니다.** 공간 하나를 짓기 전에 실제 사진을 10장 이상 봅니다. 랜드마크는 고품질로 사실적으로 만듭니다. 지붕은 위성사진, 외벽은 로드뷰 사진을 따릅니다. 배경 건물이 길이나 공간을 침범하지 않게 하고, 건물 모양은 동네 성격(용도지역)을 따릅니다. 대학 건물과 이름난 건물은 공개된 구조도(캠퍼스 안내도·층별 안내도·설계 소개), 전경 사진, 세부 구조물 사진을 함께 보고 짓습니다(사용자 지시 2026-12-23).
- **모든 오브젝트에는 고유 텍스처가 있습니다.** 새로 만드는 물체는 단색 재질로 두지 않고, 그 물체만의 텍스처(절차적 생성이나 CC0 이미지)를 줍니다. 기존 단색 물체는 눈에 많이 띄는 것부터 바꿉니다. 텍스처는 지연 로딩해 첫 화면 다운로드를 늘리지 않습니다.
- **역은 실제 구조를 따릅니다.** 역 내부 사진과 3D 구조 자료를 찾아서 참고합니다. 승강장 깊이는 서울교통공사 역사심도정보를 따르고, 층 구성은 승강기 높이 자료(OA-12514)와 구내도를 따릅니다(`tools/world/station_route.py`, `crates/kta-core/src/station_route.rs`). 역 안에는 빵집·옷가게 같은 점포를 둡니다.
- **원작 자료를 쓰지 않습니다.** GTA 파일·음악을 쓰지 않고, CJ 등 원작 캐릭터를 재현하지 않습니다. 주인공은 독자 디자인입니다.
- **브랜드는 가상·패러디만 씁니다.** 예: GG24, CUZ, 홍예대학교(弘藝大學校), 동네 영상 앱 '웅성'. 실존 이름(弘益大學校 등)은 쓰지 않습니다. 새 이름은 `docs/brand-bible.md`에 먼저 올립니다.
- **자산은 CC0·MIT·오픈소스·CC BY 라이선스만 씁니다.** CC BY는 2026-12-25에 사용자가 허락했습니다: 만든이·제목·주소·바꾼 점을 `docs/licenses.md`와 게임 안 출처 화면에 적습니다. CC BY-SA·NC·ND와 라이선스가 불분명한 것은 쓰지 않습니다. 실존 상표가 그려진 모델은 상표를 지우고 씁니다. 출처는 `docs/licenses.md`에 적습니다.
- **거리는 건물마다 근거를 보고 만듭니다**(사용자 지시 2026-12-25: 건물 쓰임을 알 수 없고 사진을 안 보고 만든 것 같다). 규칙으로 지어낸 외벽을 늘리기 전에 그 거리의 사진·업종 자료를 건물별로 모으고, 못 찾은 건물은 못 찾았다고 적습니다.
- **참고 사진은 보기만 합니다.** 커밋하지 않고 텍스처로도 쓰지 않습니다. 스크래치패드에만 둡니다.
- **원자료는 커밋하지 않습니다(.gitignore에 있음).** 대상은 다음과 같습니다.
  - OSM: `data-src/osm/*.osm`, `world_subway.json`, `west3*`
  - 원자료 폴더: `data-src/boundary`, `osm-chunks`, `biz-raw`, `pop-raw`, `world`, `bldg-raw`, `trees`, `station-lifts`
  - 기타: CSV·zip·xlsx 원본, FairFace, CMU BVH, `web/public/_ov`
- **개인정보를 밖으로 보내지 않습니다.** 사용자 이메일·개인정보를 외부 요청에 넣지 않습니다. 직접 받을 때 User-Agent는 `station-reference-fetch/1.0`입니다. API 키를 대화에 쓰지 않고, 프록시를 우회하지 않습니다.
- **내려받은 파일은 따로 둡니다.** 새 빈 폴더에 두고, 스크립트는 다른 폴더에 둡니다. 내려받은 파일을 읽는 Python은 `python3 -I`로 실행합니다. namu.wiki는 403이 나므로 namu.moe 미러를 씁니다.

## Git

- 작업 브랜치는 `claude/korea-gta-implementation-plan-cu0rom` 하나입니다. 여기에만 커밋하고 push합니다. PR은 요청이 있을 때만 만듭니다.
- 턴을 끝내기 전에 커밋하고 push합니다. Stop 훅이 추적되지 않은 파일을 검사합니다.
- 커밋 메시지와 코드에 모델 ID를 쓰지 않습니다. 커밋 끝에는 세션이 알려 주는 Co-Authored-By / Claude-Session 줄을 붙입니다.
- `rm`에 glob을 쓰지 않습니다. 실행 중인 셸까지 걸릴 수 있는 `pkill -f` 패턴을 쓰지 않습니다. `npx @gltf-transform/cli`는 거부된 적이 있으니 다시 시도하지 않습니다.

## 빌드·검사

```sh
cd web && npx tsc --noEmit                                     # 타입 검사
cargo test -q -p kta-core                                      # 코어 테스트 (현재 78개)
cargo build --release -q -p kta-wasm --target wasm32-unknown-unknown \
  && wasm-bindgen target/wasm32-unknown-unknown/release/kta_wasm.wasm --target web --out-dir web/src/wasm
cargo run --release -q -p kta-core --example stairwalk -- web/public/data/tiles seoul    # 모든 역 계단·참 도달 검사 (stuck 0이어야 함)
cargo run --release -q -p kta-core --example station_dump -- web/public/data/tiles seoul > out.json   # 역 구조 덤프
cargo run --release -q -p kta-core --example lanecheck -- web/public/data/tiles seoul   # 모든 차로를 차 크기 원으로 훑어 막힌 곳 세기 (건물·주차·전주)
cargo run --release -q -p kta-core --example steptime -- web/public/data/tiles seoul   # 부팅 단계·프레임별 코어 시간·지면 셀 생성 시간·소품/지면 결과 체크섬
cargo run --release -q -p kta-core --example drivecheck -- web/public/data/tiles seoul   # 모든 차로를 사람처럼 달려 km당 충돌 수 세기 (2026-12-11 기준 0.080)
cargo run --release -q -p kta-core --example rampwalk -- web/public/data/tiles seoul 60   # 보도 있는 고가 길을 걸어 오르기 (28/30)
cd web && npx vite --host 127.0.0.1 --port 5173                # 개발 서버
```

- **게임 주소 kta-245.pages.dev는 `claude/korea-gta-implementation-plan-cu0rom` 브랜치입니다.** 2026-12-31에 사용자 지시로 비주얼 작업(`claude/visual-quality-perf`)을 여기에 올렸습니다
- **배포는 Cloudflare Pages**가 `claude/korea-gta-implementation-plan-cu0rom` 푸시마다 `npm run build`로 합니다. 파일 하나가 25 MiB를 넘으면 배포 전체가 실패합니다(2026-12-07 옛 서울역 모델 31 MB로 하루 넘게 실패했습니다). `npm run build`가 먼저 `scripts/check-sizes.mjs`로 검사하니 푸시 전에 돌립니다. 배포 결과는 `gh api repos/menonng/kta/commits/<sha>/check-runs`의 "Cloudflare Pages"로 확인합니다.
- Blender로 랜드마크를 다시 내보내면 `cd tools/asset-pipeline && npm ci && node compress_landmarks.mjs ../../web/public/models`로 양자화·meshopt 압축합니다(로더가 MeshoptDecoder를 씁니다).

- 코어(`crates/`)를 바꾸면 wasm을 다시 빌드해 `web/src/wasm`을 함께 커밋합니다. 병합할 때 wasm 바이너리가 충돌하면 다시 빌드해서 해결합니다.
- 브라우저 확인은 Playwright로 합니다. 불러오기는 `createRequire('/usr/lib/node_modules/')('playwright')`이고, 실행 인자는 `['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']`입니다.
- **사용자에게 보여 줄 화면은 그래픽 최대(`?quality=ultra`)로 찍습니다**(사용자 지시 2026-12-17). 후처리를 거친 그림(`__kta.frame(...)` 뒤 캔버스 읽기)을 쓰고, 창은 1600×900 이상으로 합니다. 낮음 품질 화면은 프로그램 수·속도 측정용으로만 씁니다. 에이전트 보고의 스크린샷도 같습니다
- 쓸 만한 URL 인자는 다음과 같습니다.
  - `?tiles=1&tc=ix,iz`: 가벼운 지도. 타일 하나와 그 주변만 불러옵니다.
  - `?fresh&nosave`: 저장된 진행 상태를 쓰지 않습니다.
  - `?eager`: 거리 편의점 층을 시작 6초 뒤가 아니라 바로 불러옵니다(소프트웨어 렌더러에서 편의점 시험용)
  - `?quality=low|basic|high|ultra`(주지 않으면 그래픽 카드로 자동 선택, 소프트웨어 렌더러는 낮음), `?time=13`, `?nokit`, `?prof`(구간별 프레임 시간 `__kta.prof`, `__kta.spikes`)
  - `?date=MM-DD`, `?season=spring|summer|autumn|winter`, `?weather=clear|cloudy|drizzle|rain|storm|sleet|snow|blizzard|fog|dust|auto`, `?pace=7`(게임 하루에 넘어가는 달력 일수). 새 게임은 실제 오늘 날짜·그날의 날씨로 시작하므로, **화면·프로그램 수를 비교할 때는 `&date=11-28&weather=clear`를 붙입니다**
- 디버그용 `window.__kta` 함수는 다음과 같습니다.
  - 이동: `teleport(x, z)`, `station(where, dz, dx, name, line)`, `placeUnder`
  - 촬영·정보: `shot(eye..., target..., fov)`, `stats()`(`loadMs`, `firstFrameMs`, `stationMs` 포함), `stationInfo()`
  - 역: 역 내부는 로딩이 끝난 뒤 조금씩 지어집니다. `stationReady()`는 다 지었으면 걸린 시간(ms), 아니면 0입니다. `stationNow()`는 바로 끝까지 짓습니다. `station(...)`과 `ride.*`는 알아서 먼저 다 짓습니다.
  - 근경 키트: `kit()`, `kitNear`, `kitFind`
  - 시비: `provoke('elder'|'drunk'|'seat')`
- **메모리 주의 (기계 15 GB).** 새 전체 지도를 띄운 브라우저는 약 8 GB를 써서, 전에 OOM으로 프로세스가 죽은 적이 있습니다.
  - 브라우저는 한 번에 하나만 띄웁니다.
  - 띄우기 전에 `free -g`로 여유를 확인합니다. 전체 지도는 9 GB 이상, 가벼운 지도(`?tiles=1`)는 6 GB 이상이어야 합니다.
  - 전체 지도는 swiftshader에서 낮음 품질로 불러오는 데 약 30초가 걸리지만(2026-12-09 측정) 그 뒤 초당 1프레임쯤이라 움직임 시험은 어렵습니다. 가능하면 `?tiles=1`로 확인합니다.
  - 개발 서버(vite)로 브라우저 시험이 도는 동안에는 그 작업 폴더의 `web/` 아래 파일을 고치지 않습니다. 페이지가 다시 불려 시험이 깨집니다(2026-12-09에 겪음). 고치면서 시험하려면 빌드 사본을 `vite preview --outDir <사본>`으로 띄웁니다.
  - 시험용 서버는 직접 띄운 그 프로세스의 PID로 끕니다(`nohup vite ... & echo $! > pid`). `cd web && vite ... &`처럼 묶어 띄우면 `$!`가 껍데기 셸이라 서버가 남고, 다음 시험이 옛 빌드를 찍습니다(2026-12-10에 겪음). 찍기 전에 `curl`로 새 코드가 나오는지 확인합니다.
  - 같은 `web/` 폴더에서 `vite preview`를 둘 띄우면 둘째가 "Found another Vite preview process"로 죽습니다. `--bypass-lock`을 붙이고, 서버가 떴는지 `curl`로 확인한 뒤 시험을 시작합니다(2026-12-10에 무한 대기로 30분을 잃었습니다).
  - 브라우저 잠금(`flock scratchpad/browser.lock`)은 한 번에 8분 이내로 잡습니다. 시간 제한은 잠금 안쪽에 둡니다(`flock <잠금> timeout 470 node ...`). 바깥에 두면 잠금을 기다린 시간까지 세어 시험이 중간에 끊깁니다. 에이전트 여럿이 30분씩 잡으면 서로 한 시간씩 기다립니다.

## 서브에이전트 배분 (사용자 지시)

- 조사와 구현 모두 세션과 같은 모델(Opus 5.6)로, 잘게 나눠 동시에 맡깁니다(2026-12-22 사용자 지시, 모델을 따로 지정하지 않으면 물려받습니다). 구현은 worktree에서 일하게 합니다.
- worktree마다 Rust 빌드 캐시가 3 GB까지 늘어납니다. 끝난 worktree는 바로 지웁니다.
- 병합·검사·push는 메인 세션이 합니다.
- 서브에이전트가 같은 에러를 반복하면 메인 세션이 개입합니다(사용자 지시 2026-12-10). 완료 알림만 기다리지 말고 진행 기록에서 반복 오류·멈춤을 살피고, 원인과 다른 방법을 알려 주거나 그 부분을 직접 맡습니다. 워크트리 에이전트는 heredoc·`sed -i`처럼 복잡한 셸 명령이 거절되니 파일은 Edit/Write 도구로 고치게 합니다.
- 서브에이전트에게도 위 규칙을 그대로 전달합니다: 원자료·참고 사진 커밋 금지, 팔레트 금지, 브라우저 하나, 합니다체.

## 산출물

- 역사 3D 구조 뷰어(역별 층 구성·깊이 비교): https://claude.ai/artifact/PDknzDpV7yERm6LkbsFTAd
  - 데이터를 바꾸려면 `station_dump` JSON을 페이지의 `__DATA__` 자리에 넣어 다시 게시합니다.

## 남은 일 (2026-12-09 기준)

빠진 노선 역 보충은 `cargo run --release -p kta-datatool -- --patch-stations <tiles_dir> seoul <stations.json> [x,z ...]`로 기존 타일만 고칩니다(OSM 역 노드 JSON 필요, 원자료는 커밋하지 않습니다).

### 역
- 고가역 당산·대림·구로디지털단지(2호선)는 실제 자리·높이에 섭니다(2026-12-18, 코어 `subway.rs` `above_form`·`above_hall`·`up_exits`, `railway.rs`, 화면 `render/aboveground.ts`, 문서 (64)). 깊이가 음수인 역은 고가 선로 두 가닥 사이에 승강장(기록 높이), 한 층(5.6 m, 추정) 아래 도로 위에 맞이방을 짓고, 가까운 출구는 보도에서 오르는 계단과 덮인 육교로 맞이방에 잇습니다(당산 7~13번은 9호선 출구라 `ABOVE_EXITS`로 뺌). 코어는 이 공간을 지하 역과 같은 규칙으로 걷고(`underground()`가 참), `main.ts` `aloft`가 거리 위에 있으면 하늘·해·날씨를 지상 그대로 둡니다. 역 근처 고가 선로는 승강장 높이에 맞춰 ±280 m 평평합니다. 디버그 `__kta.above.sites/stats/ensure`
  - 남은 것: 2호선↔9호선(당산 48 m 에스컬레이터)·2호선↔7호선(대림) 환승 통로, 엘리베이터·에스컬레이터, 열차가 승강장 끝 280 m 밖에서 나타나고 사라짐, 열차를 타고 떠나면 경로가 직선으로 기울어 당산철교 상판과 맞지 않음. 코레일 1호선 대방·신길·영등포·신도림·용산과 경의중앙선 서울역·신촌(지상역, 선상 역사)은 아직 지하 임시 상자입니다. OSM 승강장 자료가 타일에 없어 여러 선로 가운데 1호선 승강장 자리를 고르는 일부터 해야 합니다
  - 도로 위에 선 일반 건물(버스 차로 위 등 3동)은 기둥 위로 올립니다(`crates/kta-core/src/overroad.rs`, `web/src/render/elevated.ts`). 당산 역사 윤곽은 이제 지우고 역 공간으로 짓습니다(`strip_above_buildings`).
- **역 생김새는 사진을 본 표에서 나옵니다**(2026-12-23, `web/src/sim/stationlooks.ts` `WALLS`·`FLOORS`·`CEILS`·`BASE`·`LOOKS`, 재료 `render/stationtiles.ts`, 표지 `render/stationsigns.ts`, 문서 '역 생김새'). 역을 고칠 때는 사진을 먼저 보고 `LOOKS`의 `역명|노선` 줄과 `src`를 함께 고칩니다. 환승 통로는 `PASSAGES`의 `역명|선-선` 줄입니다(`render/stationpassage.ts`가 에스컬레이터·무빙워크). 검사는 `tools/checks/stationhalls.mjs`(모든 역을 브라우저 없이 짓기)와 `tools/checks/stationpage.mjs`(역만 있는 가벼운 화면, 한 장에 약 12초)로 합니다

- **역의 실제 구조는 `web/public/data/stations/<역>.json` 평면에서 나옵니다**(2026-12-24, 코어 `station_plan` 계열, 화면 `render/stationshape.ts`·`surfaceplan.ts`, 문서 (113)): 지하역과 지상역이 같은 형식입니다. 명세는 `tools/world/stationplan/specs`·`free`, 목록은 `index.json`이고 **`ready`가 참인 역만 게임에 나옵니다**(`?allplans`로 모두). 켜기 전에 `PLANS=<파일>,…`를 붙인 `examples/planwalk`·`stairwalk`·`stationcuts`·`exitwalk`가 0이어야 하고 화면으로 봅니다. 자유롭게 쓸 수 없는 안내도(KRIC·9호선·신림선·공항철도 안내도)로 그린 평면은 이력에도 올리지 않습니다: 푸시 전에 `python3 tools/world/stationplan/withdrawn.py`가 0이어야 합니다
- 9호선 실측 깊이 찾기
- 대합실이 나뉜 역(광화문·명동) 나누기. 신촌(2호선)은 공식 역 안내도에서 대합실이 하나입니다(2026-12-23 조사)
- 엘리베이터 칸과 이대 경사형 엘리베이터
- 실제 환승 통로 길이. 합정 75 m, 홍대입구 2호선↔공항철도 355 m, 2호선↔경의중앙선 305 m, 시청 101 m
- 출구 번호를 문자열로 바꾸기("1-1"). 출구 표지가 간판 아틀라스에 구워져 있어 함께 바꿔야 합니다.
- 데이터 도구의 출입구 폭을 약 40 m로 넓히기
- 을지로입구 광장(relation 16492469)을 보도로 처리하기

### 근경 디테일 (키트배시)
- 변압기가 붙는 기기주를 16 m로. 지금은 코어의 전선 높이가 하나라 모든 전주 높이가 같습니다.
- 의류수거함(보라 철제 함·아치 지붕), 종량제 봉투 더미·흰 마대, 가게 앞 의자, 배달 오토바이(중국집 노란 상자, 가상 앱 스티커)는 2026-12-19에 넣었습니다(문서 (76)). 봉투·의자·배달 오토바이 코드는 2026-12-09부터 있었지만 `AlleyKit`에 코어 질의·가게 목록·시각이 연결되지 않아 한 번도 나오지 않았습니다. 플레이어 90 m 안 식당 앞 스쿠터는 F로 탑니다(`BikeSource`). 봉투 더미·의자는 충돌체가 없습니다
- **키트 텍스처 층은 그림 윗줄부터 저장됩니다.** 명시 UV 부품은 v를 뒤집어 넣습니다(아치 수거함 글자가 뒤집혀 있었습니다)
- 골목 바닥·소품·현관 벽등(2026-12-18, 문서 (73)): 이면도로 노면 셰이더에 콘크리트 배수 띠·격자·맨홀·제수변(`world.ts` 이면도로 분기, 프로그램 그대로), `render/alleyprops.ts`가 플레이어 근처 48 m 구역마다 모서리 노랑·검정 보호대, 전주 케이블 다발·단자함, 덮개 씌운 오토바이, 재활용 더미, 팔레트, 스티로폼 텃밭·고무대야, 입간판, 차고 앞 고깔·주차금지 스탠드와 밤의 공동현관 벽등 빛(가산 카드)을 둡니다. 키트 셰이더를 그대로 쓰고(자기 배열 텍스처 `render/alleytex.ts`), 전주·현관·셔터 위치는 키트 레이어 기록(`KitLayer.records`)에서 읽습니다. 소품은 한 번 계산해 `add_obstacles`로 단단해지고, 차 다니는 띠(골목 중심에서 최대 1.8 m + 0.2)는 비웁니다. 높음·최상만, 끄기 `?noalley`, 디버그 `__kta.alley.stats/flush/boxes/buildAround`
- 골목의 벽·바닥·소품은 `render/alleydress.ts`가 벽마다 놓습니다(2026-12-25, 문서 (121)). **골목에 놓는 것은 자리 좌표로 제비를 뽑고**, 고치면 `node tools/checks/alleydress.mjs -1,-1,1`의 띠·달라진 구역이 0인지 봅니다. CC BY 모델을 더하면 `web/public/data/credits.json`에도 적습니다. 끄기 `?noalleydress`
- **거리 시설(벤치·화분·쓰레기통·우체통·제설함·게시판·바리케이드 등)은 `render/streetset.ts` 표 `CITY`가 도로 등급별로 놓습니다**(2026-12-25, 문서 (121)). 아는 자리에 놓을 것은 `render/streetsites.ts`의 `PLACED`·`THINGS`에 한 줄 더합니다. 끄기 `?nostreetset`
- 도로 노면 표시(간선)와 맨홀·배수 그레이팅
- 실제 GPU에서 프레임 시간 측정

### 표면 요철 (변위 매핑 대체, 2026-12-18, `web/src/render/relief.ts`, `render/surfacedecals.ts`, 문서 (67))
- WebGL2에는 테셀레이션이 없어 픽셀 셰이더의 시차 추적(POM)과 해석식 요철로 대신합니다. 품질 필드 `relief`(낮음·기본 0, 높음 2, 최상 3)가 기존 도로·지면·외벽 프로그램 안의 `#define KTA_RELIEF`로 들어가 **프로그램 수가 늘지 않고, 0이면 전처리기가 모두 지워 예전과 같습니다.** 새 셰이더 코드도 `#if KTA_RELIEF >= n`으로 감쌉니다. 끄기 `?qo=relief:0`, 설정 화면 '표면 요철'
- 300 mm 보도블록은 텍스처 없이 블록 단면(블록별 ±2 mm 높이·기울기, 6 mm 모따기, 9 mm 아래 모래 줄눈, `kPaveH`)을 시선으로 추적합니다. 벽돌·타일·화강석·금속 판 외벽과 사진 포장(벽돌·인터로킹 블록)은 Poly Haven 높이 지도(`web/public/textures/relief/*.png`, 첫 프레임 뒤 받음, `tools/asset-pipeline/fetch_heights.py`)로 POM을 합니다. 사진 조회 좌표만 옮기고 창·층선·판 줄눈(`fU`, `fV`)은 그대로입니다. 최상은 해 쪽으로 다시 재서 줄눈·벽돌 윗모서리 밑 그림자를 넣습니다(`kPomShadow`, `kPaveSun`)
- 젖으면 물이 줄눈부터 차고(`rJoint`), 눈은 줄눈에 남고 솟은 블록에서 먼저 녹습니다(`SURFACE_WEATHER`의 `rH`·`rJoint`)
- 높음·최상에서는 아스팔트 마모 데칼(실링 선·균열·기름·둥근 보수·배수 쪽 모래·타이어 자국·포장 이음, `surface:decals`)을 플레이어 55 m 안에 깝니다. 코어의 `roads_near`로 놓고 고가 밑·위는 건너뜁니다
- 최상 단계 조절(`main.ts` `LADDER` 네 번째 값)은 해상도보다 먼저 시차 단계를 줄입니다(1 → 0.5 → 0). 디버그 `__kta.relief(k)`, `__kta.surfDecals.stats`, `__kta.roadsNear(x, z, r)`
- 한계: 깊이 버퍼·그림자 지도·GTAO는 평평한 면 그대로라 실루엣과 면 가장자리에서 평평함이 보입니다. 진짜 정점 변위 패치(가로수 뿌리 들림)는 하지 않았습니다. 실제 GPU 비용은 재지 못했습니다(SwiftShader에서는 최상 벽돌 포장 근접 장면이 한 프레임 약 30 % 느렸고, 시차를 꺼도 그대로라 분기를 양쪽 다 실행하는 소프트웨어 렌더러의 특성으로 봅니다)

### 시비·방관 시스템
- 새 대사 음성 생성(`tools/voice/lines.json`). Chatterbox TTS가 있는 환경에서 합니다.
- 휴대폰 촬영 동작 만들기
- 열차 안 목격자가 그 자리에 나타나지 않고 걸어오게 하기

### 종로·시청 (2026-12-09 일부 반영, `props.rs` `Downtown`, `render/plazas.ts`)
- 청계천: 물길과 석축은 보이기만 합니다(`render/cheonggye.ts`). 산책로를 걸을 수 있게 하고 행인이 물길 위에 뜨지 않게 하기
- 세종대로: 화면에서는 중앙버스차로를 없앴지만 교통 시뮬레이션은 아직 그 차로를 버스 전용으로 봅니다
- 랜드마크: 광화문, 세종문화회관, 교보빌딩, 종로타워. 최근 건축물은 신청사처럼 단순형으로
- 중앙버스차로는 모두 일반 아스팔트에 파란 실선 한 줄(일반 차로 쪽)·노란 선(맞은편 쪽)으로 그립니다(2026-12-11). 사진으로 본 종로·양화로·통일로(서울역~서대문)·한강대로(서울역~삼각지)가 모두 회색이었고 나머지 길은 그 넷을 따른 추정입니다. 붉은 포장인 길이 사진으로 확인되면 코어 `mesh.rs` `RED_BUS_STREETS`에 넣습니다. 길 목록: `examples/buslanes.rs`
- 중앙버스차로 옆(2026-12-18, 문서 (68)): 일반 차로와 버스차로 사이 OSM 폭이 남긴 빈 띠(10.5 m까지)는 아스팔트로 채우고(`mesh.rs` `median_fill`, 판정 `streets.rs` `median_gap`, 4 m 간격 표본), 그 자리 일반 차로 가장자리의 노란선은 흰 차선(빈 띠 0.8 m 이상) 또는 없음으로 바꿉니다(`lanes.rs`). 버스차로 옆 중앙 쪽 인도는 짓지 않고(`kerb.rs`), 중앙 정류장 섬은 버스차로 밖으로 가장 짧게 옮기되 일반 차로에 닿으면 원래 자리에 둡니다(`props.rs` `off_bus_lanes`). 검사: `examples/busoverlap.rs`(버스차로 위 솟은 바닥 표본, 0.51 → 0.16 %), `examples/roadsat.rs x z`(그 자리 도로와 단면)
- 광화문광장 나무 수(실제 약 5,000그루), 바닥분수 효과
- 종각 남동쪽 빈 땅: OSM에 건물 윤곽이 없음. 실제 상태 확인 필요

### 지도·성능
- 새 지도의 메모리 줄이기. 2026-12-11에 다시 쟀습니다(`docs/implementation-plan.md` (42)에 재는 방법과 표). 전체 지도 wasm은 235 MB(옛 메모의 512~531 MB는 맞지 않음)이고, 가장 큰 덩어리였던 역 내부 메시 배열 688 MB는 2026-12-11에 없앴습니다. 역 내부는 플레이어 근처 대합실만 짓고 지나온 것은 내려놓습니다(`render/station.ts`의 관리자: `PEEK` 90·`AHEAD` 130·`SHOW` 700·`MUST` 420·`DROP` 90 m, 프레임당 6 ms, 캔버스는 `render/paintlater.ts`가 한 장씩 칠함. 문서 (43)). 전체 지도 JS 힙 1,965 → 1,078 MB, `stationMs` 64.7 → 32.1초. 남은 것: 시작 때 모든 역 배치를 한 번 도는 데이터 단계 32초(배경), 순간 이동으로 대합실 앞에 나타나면 80~270 ms 멈춤, 9 ms 넘는 조각(점포 배치 8~22 ms, 개찰구 12~14 ms). 간판 46만 개는 코어 배열을 읽는 뷰(`render/signs.ts` `SignView`, `{ ...s }`로 복사되지 않으니 `own(s)`를 씁니다), 점포 영업시간은 표본별 공유 객체(`sim/hours.ts`, 읽기 전용), 한강 거리장은 텍스처와 같은 바이트를 씁니다(2026-12-11). 코어 부팅(전체 지도 wasm 약 4.4초)은 거리 소품 배치(거리 650·잡동사니 560·횡단보도 마감 750 ms, 네이티브 측정)가 대부분이고 줄이지 못했습니다
- 외벽·바닥 사진 텍스처는 높음·최상에서 첫 화면 뒤 고해상도 묶음(2K UASTC 알베도에 AO를 구움, 1K 법선, 층마다 파일 하나 `web/public/textures/hd/`, 합계 66 MiB)으로 바뀝니다(2026-12-18, `render/textures.ts` `upgradeTextures`, 문서 (69)). 낮음·기본은 예전 1K 파일 그대로입니다. 외벽·바닥 재질은 공유 유니폼 `TextureSet.u`를 쓰므로 **새 외벽·바닥 재질도 `tex.u.tWallA` 등을 그대로 넣습니다**(`{ value: tex.wallA }`로 복사하면 교체가 닿지 않음). 층을 더하면 `textures.json`과 두 묶음을 함께 다시 만듭니다. GPU 21.7 → 86.7 MB(BC7). 끄기 `?qo=hdTex:false`, 디버그 `__kta.surfTex()`, 시험 `?hdnow`(시작 중에 받음)
- 지도 전체를 한 메시로 만들지 않습니다. 한 덩어리 메시나 InstancedMesh는 컬링되지 않아 어디서든 매 프레임·매 그림자 패스에 통째로 그려집니다. 정적인 것은 `render/lean.ts`의 `splitByCell`·`splitSegmentsByCell`(512 m 구역)로 자르고 `dropAfterUpload`로 업로드 뒤 사본을 놓습니다(전선·출입구·신호등 기둥에 적용). 구역을 192 m로 잘게 하면 그리기 호출이 늘어 손해였습니다. 인스턴스는 `instancedByCell`(한강 교각·버드나무, 가로등 빛 웅덩이)로 나눕니다. 가까이에서만 보이는 것(밤 가로등 빛기둥)은 격자에서 카메라 근처 것만 골라 작은 InstancedMesh에 다시 채웁니다(`props.ts` `updateLampCones`). 아직 통째인 것: 횡단보도·점자블록 인스턴스(합쳐 2만 6천 삼각형이라 그대로 둠), 지면 평면
- 랜드마크 모델은 1.5 km 안에서 받고 2.6 km 밖에서 내려놓습니다(`render/landmarks.ts` `LOAD`·`DROP`, 받은 모델은 `main.ts` `lms.onModel`이 조명 네 조합으로 미리 컴파일). 디버그: `__kta.landmarks()`. 새 랜드마크도 이 길로 넣습니다
- 지하 깊은 곳(지하이고 카메라가 -5 m 아래)에서는 시야 끝이 320 m이고 해 그림자를 다시 그리지 않습니다(`main.ts` `DEEP_FAR`). 320 m보다 긴 지하 공간(환승 통로 355 m 등)을 만들면 이 값을 늘립니다. 터널 안(열차·선로 걷기)에서는 하늘 돔을 꺼서 시야 끝 너머가 어둡게 보입니다
- 지하와 지상은 서로를 그리지 않습니다(2026-12-17, `render/viewcull.ts` `PlaceCull`, 문서 (54)). 지하(-2.5 m 아래)에서 시야에 거리 계단 구멍(`station.holes`)이 없으면 지상 묶음을 통째로 숨기고 해 그림자도 다시 그리지 않으며(올라오면 바로 다시 그림), 구멍이 보이면 구멍을 화면에 투영한 사각형(포털) 밖의 지상 물체만 숨깁니다. 지상(+0.5 m 위)에서는 반대로 역 묶음을 숨기거나 포털로 자릅니다. 지상 묶음은 장면 최상위 물체의 이름 접두어(`SURFACE_NAMES`, `surface:`) 또는 `markSurface(o)`로 정합니다. **지상에 새 층을 장면에 더하면 이름을 `surface:…`로 하거나 `markSurface`를 붙입니다**(빼먹어도 화면은 같고 절약만 줄어듭니다). 지하 높이에 걸친 물체(예: 지하차도 깎기)는 지상 묶음에 넣지 않습니다. 끄기 `?nocull`, 디버그 `__kta.placeCull.counts/last/openings(x, z)/audit(y)`(`audit`은 지상 묶음에서 y보다 내려간 메시 목록)
- 인스턴스 0개·그리기 범위 0인 그리기는 셰이더·유니폼 설정 전에 건너뜁니다(`render/drawskip.ts`, 거리에서 프레임당 80~130번). 미리 컴파일의 워밍업 그리기만 건너뛰지 않습니다(빈 메시의 그림자 프로그램을 미리 만들기 위해). 끄기 `?noskip`, 디버그 `__kta.drawSkip`
- 재질의 `onBeforeCompile` 같은 클로저를 만드는 긴 빌드 함수는 끝에서 큰 색인·목록을 비웁니다(클로저가 함수의 변수를 전부 붙듭니다. 출입구 도로 색인 29 MB가 이렇게 남아 있었습니다)
- 예산 측정(2026-12-18, 문서 (66)): `__kta.budget()`이 화소당 셰이딩 횟수, 패스별 최소 메모리 이동량과 노트북(76.8 GB/s)·RX 9070 XT(640 GB/s)에서의 메모리 하한 시간, GL 그리기·셰이더 전환, 층별 삼각형을 냅니다(`render/budget.ts`, `Post.traffic`). 스트리밍 끊김은 `?prof`의 `profLast`를 프레임마다 모아 p99로 봅니다(`scratchpad/opt68/stream.mjs` 방식). 최상 기준값(`tc=0,0`, 2000×1125): 셰이딩 2.32회/화소, 427 MB/프레임(해 그림자 192), 삼각형 메인 190만·그림자 26만
- 최상은 느린 기기에서 기능을 끄지 않고 단계로 내립니다(`main.ts` `LADDER`: 내부 해상도는 고른 값에서 '동적 해상도 하한'까지(최상 75 %), 그림자 지도 4096→2048, 그림자 격 프레임). 낮춘 해상도는 TAA가 출력 해상도 이력으로 되살립니다(TAAU, `post-ultra.ts` `uUp`). TAA 재투영은 이번 프레임의 흔들림을 뺍니다(`uJitVel`, 빼지 않으면 이력이 흐려짐). 소프트웨어 렌더러에서는 단계가 고정입니다(`?dynres`로 켬). 디버그 `__kta.rung(i)`, `renderScale(s)`
- 무거운 짓기는 조각내어 프레임당 1.5 ms씩 합니다(공원 `parks.ts` `steps`, 가게 실내 `interiors.ts` `buildInteriorSteps`). 새로 짓는 층도 생성기로 나눕니다. 가게 실내는 나눴지만 p99 12 ms로 거의 그대로입니다(한 단계가 큼). 아직 한 번에 짓는 것: 고층 로비(p99 4~4.8 ms), 옥상(3.2~3.4), 쓰임새(2.3~2.8), 래그돌(7.5)
- **움직이지 않고 재질이 하나인 조각 여럿은 `render/pool.ts` `Pool`에 담습니다**(2026-12-31, 문서 (156), 지금은 건물 조각·기초 벽). 정점이 세계 좌표이고 높이가 `ktaPad`로 정해져 있어야 합니다. 거리 밖에서 사라지는 칸은 `THREE.LOD` 대신 `farCell`을 씁니다. 강·`surface:cityface`(`scenewalk.ts` `STILL`)에는 나중에 움직이는 물체를 넣지 않습니다. 확인은 `__kta.walk.check()`의 `bad`
- 플레이어 근처를 짓는 새 층은 `main.ts`에서 `turns.run(이름, dt, …)`으로 부릅니다(`render/turns.ts`, 2026-12-31, 문서 (152)). 새 재질은 셰이더가 준비될 때까지 그 물체만 빠져 보입니다(`render/drawskip.ts`, 끄기 `?nogate`). 메인 스레드 시간은 `tools/softgl/perf.mjs`로 재고, 견줄 때는 두 빌드를 연달아 잽니다
- 헬기는 `sim/helipads.ts`의 자리에 서고 `play/helifly.ts`가 몹니다(문서 (154)). 옥상 자리를 더하면 코어 `massing.rs` `ROOF_PADS`도 고칩니다. 그림 높이로 놓는 물체(받침 0)는 `ktaDrawn`을 켜야 화면 밖 판정에 걸려 사라지지 않습니다
- 전철은 맨 앞 칸 운전실에서 F로 빼앗아 몹니다(`sim/drivecab.ts`, `sim/metro.ts` `take`·`pre`, 문서 (153)). 열차의 시각표(`station.trainPhase`)를 건드리는 새 코드는 `ride.taken`이면 비켜 갑니다. 연기 시험은 `tools/softgl/run.sh act`(`view`·`key`)
- 옛 지도 로딩이 8초 느려진 문제
- 새 구역 랜드마크 모델

### 외벽·거리 (2026-12-09 반영분의 나머지, `crates/kta-core/src/facade.rs`, `web/public/data/seoul.facades.json`)
- 사진을 보고 짓는 자리(분수·전광판 등)는 `render/photoplaces.ts` 목록의 파일(`place….ts`)로 만듭니다. 공원 자료의 시설과 겹치면 `parks.ts` `TAKEN`에 자리를 더합니다(2026-12-31, 문서 (144)). 외벽 표(`seoul.facades.json`)에 고층 건물을 더하면 코어 `massing_rows.rs` `OWN`에도 같은 자리를 넣습니다(문서 (144)·(145))
- 건물별 외벽 표는 111동입니다(최대 255). 사진을 못 찾은 큰길가 건물 13곳과 홍대·신촌 쪽 건물별 지정
- 다세대·빌라(2026-12-18, 문서 (63)): 필로티 1층은 셰이더가 들여다보는 주차 공간(밝은 천장·LED 판·바닥 블록과 주차선·바퀴 멈춤·코를 내민 차·안쪽 벽의 공동현관 유리문과 우편함)으로 그리고, 근경 키트(`render/kit/facade.ts`)가 기둥 덮개(화강석·타일)·보·이름판·주소판, 필로티 아닌 빌라에 공동현관(유리문·비밀번호 단말·센서등·차양·우편함), 이름판(가상 이름 `docs/brand-bible.md` 3.12), 차고 셔터, 발코니 현수막, 층마다 가스 분기관을 답니다. 모두 벽에 붙고 충돌체가 없습니다. 남은 것: 담장·대문(길과의 여유를 알 자료가 클라이언트에 없음), 반지하 창, 빨래 건조대, 복도식 아파트
- 필로티 주차장(2026-12-19, 문서 (83), `render/piloti.ts`·`pilotitex.ts`·`pilotimask.ts`): 플레이어 근처(최상 125 m·높음 100 m·그 밖 80 m) 필로티 1층을 실제 공간(바닥·주차선·천장 LED·보·기둥·계단실·게임 차 모델 주차)으로 짓고, 외벽 셰이더는 마스크로 그 건물 열린 칸을 그리지 않습니다. 셰이더와 같은 해시(소금 209·211·212·219). 열린 면은 `gaps` 'piloti'(걷기·차 모두 통과), 기둥·계단실·차는 `add_obstacles`, 차는 `CarLayer` 주차 목록(F로 탐). 끄기 `?nopiloti`, 디버그 `__kta.piloti.stats/list/buildNow/probe/inside`. 코어 벽 틈(`set_wall_gaps`)은 `resolve_circle`을 쓰는 차도 통과합니다. 새 '방' 층(가게·로비·필로티)은 `freedom.ts`의 `taken`/`blocks`로 서로 비켜 갑니다. 남은 것: 먼 필로티(셰이더)의 모서리 갈라짐, 필로티 안 차가 어두움, 비탈 필지·계단실 안
- 근경 외벽 입체 부품(2026-12-18, 문서 (70), `render/kit/facade.ts`·`parts.ts` `bay`·`edgeProfile`, 텍스처 층 `WINGLASS`·`BPANEL`·`FROST`·`BASE`·`ACM`·`ACM2`): 저층 주택·상가주택에 돌출창(각진·모따기·둥근 모서리, 1층부터 2~3개 층 또는 전부, 셰이더 창 칸·층선에 맞춤), 열린 발코니 난간 채움(쇠살·타공 강판·반투명 유리), 공동현관 포털(짙은 금속·화강석)과 반지하 현관 두 단 계단(걸어 오르는 표면, `FacadeKit.attach`), 1층 화강석 띠, 상가 간판대(1층 위, 큰 상가는 2층 창 위에 하나 더), 평지붕 난간벽 두겁석, 셰이더가 코니스 띠를 칠하는 건물(크라운 1)의 3단 코니스, 창 차양과 깊은 창틀 몰딩을 붙입니다. 돌출창·닫힌 발코니 유리는 밤에 집 켜짐 비율(`uNightMix.y`)대로 커튼이 빛납니다(`layer.ts` `KIT_EMIT`). 판정은 모두 정수 해시 `kHs`(소금 711~763)라 셰이더 창 칸과 맞고, 덮은 칸(`covered`)에는 창틀·방범창·실외기를 달지 않습니다. 두겁석·화강석 띠는 안쪽 고리 안에서만 답니다(인스턴스 수). 건물 계획(`planRaw`)은 구역·벽마다 멈추는 생성기라 프레임 예산(1.5 ms)을 넘으면 다음 프레임에 이어 가고, 인스턴스 목록은 형식별로 프레임당 0.6 ms씩 넘깁니다. 끄기 `?norelief`(비교용), 디버그 `__kta.kitNear(x, z, r)`의 `bay`·`entry`·`balcony`·`fascia`, `__kta.kit()`의 `planMaxMs`·`assembleMaxMs`·`frameMaxMs`·`updateMs`. 셰이더(`world.ts`)와 프로그램 수는 바꾸지 않았습니다
- **층 높이는 코어 `storey.rs` 한 곳에서 나옵니다**(2026-12-23, 문서 (106)): 1층과 위층 높이를 타일의 층수에 맞춰 셰이더(`aStorey`)와 `facade_cell`(건물 머리 `BLD_HEAD` 14칸)에 넘깁니다. 벽의 층에 맞추는 새 물체는 3.3을 쓰지 않고 `render/storey.ts`의 `storeyY`를 씁니다. 검사 `examples/storeys`(끝줄 0)
- **집의 위층 창은 `storey::home`과 `homeWin`이 정합니다**(2026-12-24, 문서 (112)): 셰이더 `fHome`·키트 `kit/facade.ts` `homeWin`(깨지는 유리도 씀)·코어 `bay_width`가 같은 해시(소금 825~833)를 쓰니 함께 고칩니다. 외벽 종류를 고르는 코드를 더하면 `examples/homewindows`가 0인지 봅니다
- **상점 없는 1층은 코어 `groundfloor.rs`가 계획합니다**(2026-12-24, 문서 (110)): 출입문 벽·칸·셔터·로비를 정하고, 창은 셰이더 `kGround`와 `render/groundfloor.ts`가 같은 해시로 셉니다. 한쪽을 고치면 셋을 함께 고칩니다. 1층 벽에 새로 다는 것은 `groundClear`로 창·문을 피합니다. 검사 `signcheck`의 `ground`·`plan`이 0, 자리 찾기 `LIST=office`
- **가게 앞과 간판은 표에서 나옵니다**(2026-12-24, 문서 (117)): 가게 앞 물건 `render/frontage.ts` `SETS`, 창틀 `kit/facade.ts` `FRONTS`, 간판 불빛 `signs.ts` `lightOf`, 보행자 거리 위층 `signfill.ts` `LET_WALK`입니다. **밤에 켜지는 것의 밝기는 `render/nightlook.ts` `NIGHT_GLOW` 한 표에서 정합니다**(장면 빛 0.45를 넘으면 하얗게 타니 LED 관·네온·등만 넘깁니다). 고치면 `ENTRY=frontcheck.entry.ts node tools/checks/signcheck.mjs -1,0,1`을 돌립니다. 최상은 가까운 간판을 게임 안에서 다시 그리니, 간판 아틀라스를 다시 만들면 `tools/signgen/hd_data.mjs`·`hd_fonts.py`도 돌립니다. 끄기 `?nofront`·`?qo=signHd:0`, 촬영용 `?nowarm`(미리 컴파일 건너뜀), `__kta.signHdSettle()`
- 간판에 실존 대학·회사 이름을 넣지 않습니다. 간판 자료를 다시 만들면 `node tools/signgen/real_names.mjs`를 돌리고 `CHECK=1`이 0인지 봅니다. 거리 모델(`models.ts`)에 새 GLB를 더하면 금속 지도가 1인지 봅니다(낮에 새까맣게 나옵니다)
- **셰이더와 키트가 맞춰야 하는 판정은 정수 해시 `kHs`/`kHc`로 합니다**(2026-12-18, `world.ts` HASH, `kit/facade.ts`, `play/glass.ts`). 칸 폭·층고·창 크기·필로티와 기둥 간격·계단 칸·방범창·포디움·크라운·상점 칸·실외기가 그렇습니다. 부동소수 `kH1(seed * x)`는 GPU마다 값이 달라(실제 외벽 셰이더에서 키트 기둥과 셰이더 기둥이 어긋나는 것을 화면으로 봤습니다) 쓰지 않습니다. 새 판정을 더하면 셰이더와 `look()`에 같은 소금(salt) 번호로 넣고, 문턱 비교는 JS에서 `Math.fround(문턱)`과 합니다
- 위층 세입자 간판·옥상 틀 간판·두 번째 외장(2026-12-18, 문서 (74)): 지도 간판은 상가 벽 2~4층의 3.3 %만 덮어(`examples/signcover.rs`), 간판 칸을 지을 때 코어 건물(`facade_cell`)로 층마다 간판판·유리 시트 글자·창 덮는 큰 판과 일부 옥상의 임대·광고 틀 간판을 더합니다(`render/signfill.ts`, 로딩 뒤 연결, 끄기 `?nosignfill`, 디버그 `__kta.signLayer.cover(x, z, r)`·`.fill`). 외벽 셰이더는 일부 3층 이상 건물에 석재 기단·모서리 세로 띠를 다른 재료로 칠합니다(`world.ts` `fMatW`, 소금 401~411, 표면만 바꾸고 창·칸은 `fMat` 그대로, 끄기 `?nofacmix`). 남은 것: 낡은 지도 자료(을지로 3가 재개발 탑 없음), 커튼월 반사, 띠가 길가 모서리인지 고르지 못함
- **건물의 실제 쓰임새는 `web/public/data/seoul.realuse.json` 한 곳에서 나옵니다**(2026-12-24, 문서 (114), 코어 `realuse.rs`): 부팅 맨 앞에서 읽어 건물 종류를 바로잡고, 정부·역·학교 같은 건물에는 상점을 두지 않습니다(`shopsense::own_use`). 상점이 잘못 붙은 건물이 보이면 그 건물만 고치지 말고 `tools/world/realuse.py`의 규칙을 고칩니다. **타일의 건물을 고치면 이 도구를 다시 돌리고**, `examples/realuse web/public/data seoul tools/world/realuse_known.tsv`가 0으로 끝나는지 봅니다
- **공공 건물의 창 모양은 코어 `realuse.rs` `forms`가 정합니다**(2026-12-24, 문서 (116)): 셰이더 `fForm`·키트·`play/glass.ts`가 같은 해시(소금 837·839)를 쓰니 함께 고칩니다. 정면은 `fronts`가 도로 쪽 긴 벽으로 정합니다
- **전주를 세우지 않는 부지**(국회·관공서·학교·병원·궁궐·공원·광장·역 앞)도 같은 파일의 `grounds`입니다(2026-12-24, 문서 (115), 코어 `realuse::Areas`). 검사 `examples/poles`(0이어야 함)
- 상점 없는 길가 벽과 간선(2026-12-19, 문서 (75), 코어 `streetwall.rs`): `facade_cell` 벽 값 3(상점 없는 길가 벽, 간선)·4(이면도로), `wall_roads`(벽마다 보는 길, 상점 벽 포함), `looks_rev`(쓰임새·단지·캠퍼스가 건물을 바꾸면 늘어남, 간판 층이 다시 읽음). 간판 채우기는 상점 없는 벽에 구역·건물 종류 계수로(주거 골목·공공·아파트 0), 간선 벽은 따로 된 층 확률표·두 줄 간판판·유리 글자 겹치기로 답니다. 끄기 `?nosignwide`, 디버그 `__kta.signLayer.cover(x, z, r, 'all')`, 검사 `signcover WALLS=main|minor|shopmain`, `COUNT=1`. 간선 상가 벽 2~4층 덮임 17~30 %(사진 40 %에 못 미침)
- 버스 정류장 이름도 가상 이름을 씁니다(`docs/brand-bible.md` 3.15). 타일·단지·시설·쓰임새 자료를 다시 만들면 `node tools/world/stop_names.mjs`를 돌리고 `CHECK=1`로 확인합니다. 화면에서는 `game.stop_name` 대신 `sim/stopnames.ts`의 `stopName`을 씁니다
- 간판 자리(2026-12-23, 문서 (101)): 위 두 줄의 '로딩 뒤 연결'과 `looks_rev`로 다시 읽기, `?nosignwide`는 이제 없습니다. 코어 `shopsense.rs`가 부팅 때 지어낸 상점을 줄이고, `World::settle_signs`가 쓰임새·단지·캠퍼스 몫을 첫 프레임 전에 정하며, `render/signfill.ts`가 건물마다 간판을 통째로 계획합니다. **건물을 바꾸는 층을 새로 더하면 `settle_signs`에도 넣습니다**(그러지 않으면 간판이 눈앞에서 바뀌거나 잘못 남습니다). 고치면 `node tools/checks/signcheck.mjs 0,0,1`이 모두 ok인지 봅니다
- 가게 골목의 배기관·전선 다발·전구 줄·벽화는 `render/lanelife.ts`가 규칙으로 만들고(2026-12-27, 문서 (127)), 벽화가 이어지는 길은 그 파일의 `MURALS`, 바닥을 돌로 깐 골목은 `streets.rs`의 `SETT_LANES`, 고층 건물의 글자 간판·광고판·옥상과 보도의 매대는 `render/cityface.ts`(문서 (128)), 한 업종이 모인 길은 `streettrade.ts`의 `STREETS`에 줄을 더합니다. 끄기 `?nolanelife`
- 땅에서 떠 있는 보행로는 코어 `skywalk.rs` `DECKS` 표(폭, 점마다 높이)에 줄을 더합니다(2026-12-31, 문서 (147), 지금은 서울로 7017). 위의 바닥·난간·화분은 `render/placeseoullo.ts`가 그리고, 그 위의 충돌은 `boxes`가 아니라 `climb.ts` 표면으로 넣습니다. 고치면 `examples/rampwalk`(끝까지 걷는지)와 `levelwalk`를 돌립니다
- 공원 안을 사진대로 따로 짓는 곳은 `parkground.ts` `laidElsewhere`에 윤곽을 더해 공원 층이 비우게 합니다(2026-12-31, 문서 (148), 지금은 숭례문 `render/placesungnye.ts`). 지도에 표시된 횡단보도가 그려졌는지는 `examples/crossings`로 봅니다
- 차 없는 거리는 코어 `streets.rs` `CAR_FREE` 표에 줄을 더하면 보행자 길이 되고, 그 길을 보는 상업 건물의 1층은 `shopsense.rs` `line_walks`가 가게로 채웁니다(2026-12-31, 문서 (146), 지금은 명동). 가게가 없어야 할 벽은 `WALK_NOT`에 넣습니다. 명동의 치안센터·노점은 `render/placemd.ts`입니다
- 이면도로에 자기 포장·거리 시설을 주려면 코어 `streets.rs` `BACK_STREETS`와 `render/streetset.ts`의 `SETS`·`SITES`에 줄을 더합니다(2026-12-24, 문서 (118), 지금은 어울마당로). 가로수가 역 출구를 막지 않는지는 `examples/exittrees`(0이어야 함), 화면은 `tools/checks/streetpage.mjs`로 봅니다
- 연남동 숲길의 남은 레일, 망원시장 아치 지붕
- 참고 사진은 Mapillary 공식 API와 웹에서 찾은 사진만 봅니다. 구글 스트리트뷰·카카오 로드뷰·네이버 거리뷰는 약관 때문에 쓰지 않습니다

### 길찾기 (2026-12-19, `web/src/sim/nav.ts`·`navhook.ts`, `render/navmarks.ts`, 문서 (81))
- 지도 화면에서 누르면 목적지, 단추로 자동(모두 견줘 가장 빠른 길)·도보·차(앞뒤 걷기 포함)·대중교통(걷기 + 지하철 또는 버스). 버스 구간은 길가 정류장 사이를 차로로 짜고, 탄 버스를 그 길로 보냅니다(문서 (85)). 도보는 길 중심선 그래프(고속·전용도로·중앙버스차로 제외), 차는 교통 차로 그래프, 지하철은 `LINE_SEQ`·`LINE_BRANCH`(한 역 2분, 환승 4분)와 `station.stops`·출구 위치입니다. **새 노선·역을 더하면 길찾기도 이 표를 씁니다.** 휴대폰 앱의 `setWaypoint`도 따라갑니다. 디버그 `__kta.nav.go(x, z, mode)/state/graph/clear`
- 남은 것: 보도·횡단보도를 모르는 도보 경로, 환승 통로 길이·배차 시간, 버스와 지하철을 섞은 길, 음성 안내

### 지하철 주행·안내방송·상가 (2026-12-09 반영분의 나머지)
- 열차를 타는 동안 코어의 플레이어 좌표는 지도 밖 객차 방에 그대로 있습니다(실제 위치는 `__kta.ride.where()`). 위치로 무엇을 고르는 코드는 `mapAt()`(열차의 실제 자리)을 씁니다
- 칸 사이 관통문으로 옆 칸에 걸어갑니다(2026-12-19, `render/gangway.ts`, `sim/metro.ts` 'through the cars', 문서 (77)). 가까운 쪽 옆 칸 하나만 실내까지 그리고, 통로 가운데를 넘으면 객차 방을 20 m 옮깁니다(`carryAdj`). 내린 승객은 역 보행자(`commuters.alight`)가 넘겨받습니다. 일반 역의 중국어·일본어·영어 방송 조각은 아직 없습니다(생성 환경 필요). 디버그 `__kta.ride.trace/stops/gang/toEnd/watchArrive`
- 안내방송은 2026-12-10부터 한국어·일본어를 MeloTTS(MIT) 내장 음성, 중국어를 Kokoro-82M v1.1-zh(Apache-2.0)가 대본을 직접 읽습니다(`tools/voice/announce_direct.py`, 설정 `announce_voices.json`의 `direct`, 검수 기록 `announce_report_direct.tsv`). 영어만 Chatterbox 그대로입니다(`announce_gen.py`). '모든 언어에서 영어 억양' 보고의 원인은 네 언어 목소리가 모두 영어권 Supertonic 기본 음성에서 나온 것으로 봤습니다(추정). 이 컨테이너에서는 소리를 들어 볼 수 없어 음성 인식 점수·언어 판별 확률·길이로만 검수했으니, 어색한 역명은 사용자가 알려 주면 `--only id --takes 6`으로 다시 만듭니다. 조각 주소에는 내용 해시(`index.json`의 `v`)가 붙어 다시 만든 소리가 옛 캐시에 가리지 않습니다. 생성 환경(MeloTTS·sherpa-onnx)과 모델은 커밋하지 않습니다(`$KTA_TTS_MODELS`). 실제 방송 음악·실제 사람 목소리는 쓰지 않습니다
- 대사 음성(`audio/voice` 103개)도 같은 원인(Chatterbox가 Supertonic 음성을 흉내)으로 영어 억양이 의심됩니다. 측정만 했고 다시 만들지 않았습니다
- 상가 점원은 말풍선뿐이고 음성이 없습니다

### 입체교차·차선·철도·길가 (2026-12-11 병합, 코어 `roadlevel.rs`·`lanes.rs`·`railway.rs`·`roadside.rs`, `web/src/render/overpass.ts`·`lanemarks.ts`·`railway.ts`·`roadside.ts`)
- 땅을 떠나는 길(고가·램프·지하차도)은 코어가 부팅 때 높이 단면을 풀고, 상판·교각·깎기 구간·터널을 그립니다. 차와 걷는 사람이 램프를 타고 오르내립니다(`World::on_level`, `vehicle_deck`). 전체 지도에 올린 길 1,004개, 내린 길 1,622개이고, 엇갈림 1,249곳 가운데 110곳은 머리 위 여유가 모자랍니다
- 차선은 코어의 차선 계획 하나에서 나오고 교통과 노면 표시가 같이 씁니다(확인 도구 `examples/lanes_svg.rs`). 노면 표시 데칼은 플레이어 주변 2×2 구역에만 그립니다
- 지상·고가 철도(자갈 바닥·침목·레일·전주·전차선·고가 슬래브·건널목·펜스)가 생겼습니다(`examples/railcheck.rs`). 지상 열차는 없고, 차단기는 올린 채이며 경보등은 깜박이지 않습니다
- 도시고속도로·자동차전용도로와 램프에는 보도·행인이 없고 방호벽(가드레일·콘크리트·방음벽)이 섭니다. 판정은 OSM 태그와 거리 규칙이고, 사람이 사진으로 한 곳씩 확인한 것은 아닙니다
- 타일을 다시 받거나 다른 가지의 타일이 들어오면 순서대로 `kta-datatool --patch-roads web/public/data/tiles seoul <OSM 조각 폴더>`(조각은 커밋 금지), `--patch-roadgaps <타일 폴더> seoul <roads.osm>`(빠진 도로 조각 채우기, 더한 것이 0이 될 때까지 되풀이, 2026-12-22), `--patch-roadclear`, 맨 끝에 `--patch-passages <타일 폴더> seoul data-src/gis/seoul_buildings.tsv data-src/osm/seoul_passages.json`을 다시 돌립니다(두 번째 실행은 0개여야 함). 만나는 길은 같은 점 높이를 쓰고, 상판은 땅 위에 팽팽하게 놓이며(`lay_over_land`, 부팅 때 `GameBoot.set_land`), 낮은 상판과 끝은 옆벽·끝 벽으로 막습니다(`overpass.ts` `flanks`). 검사 `examples/roadgaps.rs`·`levelspots.rs`·`deckwave.rs`, `LAND=web/public/data/seoul.terrain.bin`을 붙인 `levelcheck`. 부팅 단계 1의 부분별 시간은 `examples/levelcheck.rs`(`PROPS=1`)로 봅니다
- 남은 것: 램프를 차로 오르는 장면은 화면으로 보지 못했습니다(코어 시험만). 회전교차로의 원형 섬, 선로 바닥에 걸친 건물 59동, 상판을 뚫는 나무, 건널목 자갈 높이 차 0.27 m. 상판 높이 6.5 m/층·경사 6 %·교각 간격 30 m 등은 실측이 아닌 추정입니다
- 이 기계는 에이전트 여럿이 돌면 부하가 높아 `steptime` 편차가 300 ms를 넘습니다. 부팅 시간 비교는 옛 바이너리와 번갈아 여러 번 잽니다
- 노면 색깔 유도선(분홍·연한녹색 띠와 흰 갈매기, 2026-12-18, 코어 `guide.rs` `SITES`, 화면 `render/guidelines.ts`가 `lanemarks.ts` 아틀라스 8~17번 칸을 칠함, 문서 (71)): 사진으로 확인한 3곳(서울역 교차로 한강대로 북행, 삼각지 보훈청 앞 좌회전, 삼일대로 명동)만 있습니다. 자리는 표의 위경도·진행 방위·왼쪽부터 차로 번호로 정하고, 코어가 차로 계획 위 차로 중심에 정지선 앞까지 실선(갈매기 50 km/h 3 m 간격), 교차로 안은 교통과 같은 3차 곡선의 점선(3 m + 1.2 m)으로 놓습니다. 방향 화살표 앞뒤 1 m·횡단보도·중앙버스차로는 비웁니다. 다른 노면 표시와 같은 데칼 층이라 프로그램이 늘지 않습니다. 새 곳을 더할 때는 `lanes_svg`(분홍으로 그림)로 먼저 봅니다. 서울시 목록의 다른 곳(숭례문·한국은행·녹사평·영등포로터리·서빙고)은 사진이 없어 넣지 않았습니다

### 운전·길 (2026-12-09 반영분의 나머지, `crates/kta-core/src/setback.rs`, `examples/lanecheck.rs`)
- 평범한 주행 중 충돌 오판정을 고쳤습니다(2026-12-10, `crates/kta-core/src/roadclear.rs`, `props.rs`, `web/src/play/play.ts`의 충돌 부분, `play/crashlog.ts`). 차도에 걸친 건물 윤곽은 `kta-datatool --patch-roadclear web/public/data/tiles seoul`이 잘라 냅니다(멱등. 건물 윤곽을 다시 받거나 병합으로 다른 가지의 타일이 들어오면 다시 돌립니다). 얕게 스치면 '스침'(소리만), 충돌 이벤트는 0.6초에 한 번입니다. 실제 GPU에서 또 오판정이 나면 주소에 `?crashlog`를 붙여 왼쪽 위에 뜨는 줄(무엇에·몇 km/h·좌표)을 받습니다
- 남은 것: 골목 주차 차량 충돌 0.091/km(2026-12-24)
- 건물 밑으로 지나는 길(2026-12-23, 문서 (99), 코어 `passage.rs`, `render/passages.ts`, 데이터 도구 `--patch-passages`): 타일의 `passages` 42곳이 길 위 3.8 m(낙원상가 4.6 m) 위에 위층을 덮고, 통로 양쪽 부분과 받침 하나를 같이 씁니다. 다른 막힌 길은 윤곽을 자르거나 진입로를 벽 앞에서 끝냈습니다. 검사 `examples/passages`(low 0), `lanecheck`의 service 줄(막힌 단면 0이어야 함), `spans`. 끄기 `?nopassages`, 디버그 `__kta.passages`.
- 골목 주차(2026-12-24, 문서 (108), 코어 `props.rs` `place_parking`)는 자리마다 그 자리 좌표로 제비를 뽑고(`place_key`), 벽·전주·다른 차와 함께 2.8 m(`PASS_LANE`)를 남기지 못하면 벽 쪽으로 붙이거나 비웁니다. 대수는 `PARK_MAIN`·`PARK_OTHER`로 조절합니다. **거리에 새 물체를 놓을 때 도로·건물 번호로 난수를 뽑지 않습니다**(`road_key`·`place_key`를 씁니다). `lanecheck`를 그냥 돌린 결과와 `ORDER=back`의 결과가 같아야 합니다
- 타일이 바뀐 가지를 병합하면 `git diff`로 고치려던 타일만 바뀌었는지 봅니다. 다른 가지가 옛 자료로 패치를 다시 돌리면 홍대입구 출구처럼 되돌아갑니다(2026-12-24)
- 역 출구가 벽에 막혔는지는 `examples/exitwalk`(막힌 곳 0이어야 함)로 봅니다. 타일의 건물을 고치면 `--patch-buildings` → `--patch-roadclear` → `--patch-passages` 뒤에 `kta-datatool --patch-mouths <타일 폴더> seoul`을 돌립니다(두 번째 실행은 0개)
- **코어 좌표는 32비트 실수입니다.** `resolve_circle` 같은 코어 호출의 결과를 입력과 비교할 때는 `Math.fround(x)`와 비교합니다. 그냥 비교하면 원점에서 2 km 넘게 떨어진 곳에서 왕복 오차(0.1~1 mm)가 '벽에 밀림'으로 읽혀, 빈 공간에서 차가 계속 부딪혔습니다(2026-12-19 고침, 문서 (78))
- `geom::closest_on_segment`의 두 번째 값은 거리가 아니라 선분 위 위치(0~1)입니다. 거리는 돌려받은 점으로 따로 잽니다
- **고층 건물이 가는 탑 다발로 서 있으면** 헐린 옛 필지가 남은 것입니다: `tools/world/mapcheck/stalelots.py`로 찾아 고칩니다(2026-12-30, 문서 (143)). 간선의 이름판·방향 표지는 `streetsigns.rs`, 중앙 난간은 사진으로 확인한 길만 `lanes.rs` `RAIL_STREETS`에 넣습니다
- 건물 윤곽을 다시 받으면 이 순서로 한 번 돌립니다: `kta-datatool --patch-buildings <타일 폴더> seoul tools/world/mapcheck/seoul.buildings.json`(철거된 건물 빼기, 빠진 건물·높이·부푼 주거 고치기) → `--patch-setback <타일 폴더> seoul`(더 움직이는 것이 없을 때까지) → `--patch-roadclear` → `--patch-passages`. 그 뒤 `examples/complex_geo`(`KEEP=<옛 단지 파일>`), `tools/world/mapcheck/complexes.py uses`, `tools/world/bodyshop_sites.mjs`도 다시 돌립니다
  - **`--patch-setback`은 `--patch-roadclear`를 거친 타일(커밋된 타일)에 다시 돌리지 않습니다.** 잘라 낸 모서리를 또 밀고, 다시 자르기를 되풀이하며 건물이 매번 조금씩 깎입니다. 나머지 셋은 두 번째 실행이 0개여야 합니다
- 차 다루기와 충돌은 `web/src/play/handling.ts`의 `SPEC`(차종별: 질량·축간거리·출력·타이어·조향·자세 제어)·`KNOCK`(충돌) 표 하나에서 조절합니다(2026-12-19, 문서 (82)). 앞뒤 축 타이어 힘·마찰원·하중 이동, 1/240초 조각 계산, 접점 충격량 충돌입니다. 주차 차량은 충돌로 속도가 3.5 m/s 넘게 바뀌면 밀려나 잔해가 됩니다(`knockLoose`). 확인 `__kta.handling.report()`. 실제 GPU에서 몰아 보는 느낌은 아직 사용자 확인이 필요합니다
- **차를 빼앗으면 주인공이 운전자를 끌어내 던집니다**(2026-12-31, `play/oust.ts`, 문서 (151)): 운전자가 있는 새 탈것은 `Oust`에 좌석·서는 자리·던질 방향을 주어 같은 방식으로 합니다. 손의 길은 `oust.ts` `PATH`와 `tools/asset-pipeline/humans/use.mjs` `yank` 두 곳을 함께 고칩니다. 걷기·달리기 동작은 `tools/asset-pipeline/people/gait.mjs`에서 만듭니다. 움직이는 장면은 `tools/softgl/run.sh act`로 연속 그림을 찍어 봅니다
- 사람이 날아가는 세기(2026-12-19 줄임): 차에 치인 주인공은 32 km/h부터 래그돌(`durable.ts` `ragKmh`), 두 바퀴는 9 m/s 넘는 충돌에서 튕겨 나감, 행인은 22 km/h부터 들림(`play.ts` 보행자 충돌)
- 점프가 안 된다는 보고는 휴대폰을 켠 상태에서 스페이스가 막혀 있던 것이 원인이었고 고쳤습니다(2026-12-10, `main.ts` `afoot`). 휴대폰과 지도 창을 모두 닫고도 안 되는 곳이 있으면 위치를 들어야 합니다. 소프트웨어 렌더러는 전체 지도에서 초당 1프레임쯤이라 점프 높이는 가벼운 지도에서만 쟀습니다(0.52 m)

### 승객·행인·시민 저항 (2026-12-10 반영분의 나머지, `crates/kta-core/src/folk.rs`, `sim/carfolk.ts`, `sim/streetlife.ts`, `render/carried.ts`, `play/resist.ts`)
- 승객은 맞고 다치며, 앉은·선 승객마다 하는 일이 있고(휴대폰·졸기·책·손잡이 등), 선 자리는 코어 `folk::car_slots`가 겹치지 않게 고릅니다. 시민 역할은 도망·얼어붙기·촬영·112 신고·맞서기·뒤에서 덮치기입니다
- 화면으로 보지 못한 것: 총 든 사람을 뒤에서 덮치기(코어 테스트만), 열차 안 제압 뒤 다음 역 인계, 우산·백팩 장면
- 빠진 것: 아이와 걷는 어른, 벤치에 앉기, 횡단보도에서 신호 기다리기. 동작은 IK로 설계한 것이라 모션캡처만큼 자연스럽지 않고, 소품은 카메라 가까이 48명까지만 붙습니다
- 가벼운 지도 시작점은 기본 군중 수로 길에 4명쯤만 나옵니다. 거리 장면 확인은 `&crowd=320`으로 합니다. 디버그: `__kta.npcTally()`, `carFolk()`, `resist`, `carAttack()`

### 한강 (2026-12-10 반영분의 나머지, `web/src/render/hanriver.ts`, `hantex.ts`, `riverground.ts`, `tools/world/river_geo.py`, `web/public/data/seoul.river*.{json,png}`)
- 물길(물 높이 -8.5 m)·둔치·한강공원 잔디·섬·다리(도로 다리, 당산철교, 한강철교)가 첫 화면 뒤에 지어집니다. 걸어서 물 위에 있게 되면 가장 가까운 둔치로 옮겨집니다. 다리는 건널 수 있습니다
- 강을 건너는 도로 다리는 한강공원 위에서 둑이 아니라 교각으로 섭니다(2026-12-24, 코어 `riverdeck.rs`, 화면 `render/riverdecks.ts`·`hanriver.ts`, 문서 (103)). 땅은 공원 높이 그대로이고 상판 높이는 코어가 정하며(`Levels`, 상판은 옆으로 수평), 그 다리에서 이어지는 접속 고가·램프도 함께 풉니다. **강 다리의 상판은 `overpass.ts`가 아니라 `hanriver.ts`가 그립니다.** 그 위에 서는 것은 `onDeck(x, z, pad, except, at)`에 발 높이를 줍니다. 교각은 `river_piers()`, 다리 목록은 `river_decks()`입니다. 검사 `LAND=web/public/data/seoul.terrain.bin examples/riverdecks`(어긋난 이음매와 모자란 여유가 0이어야 함). 물가 계단은 보이기만 합니다
- 짓지 않은 것: 서강·양화·한강·동작대교의 아치, 잠수교와 분수, 한강철교의 나머지 선로 3개, 샛강의 물. 수영·보트·차가 물에 빠지는 처리는 2026-12-11에 들어왔습니다(아래 '자유도 A')
- 마포대교 남단 보도 경사로 (790, 3121)는 물 위에서 끊긴 토막으로 보입니다. 밤에 가로등이 물에 비친 빛줄기가 높은 데서 보면 물 위에 선 막대처럼 보입니다. 둔치 정점이 약 30만 개라 줄여야 합니다
- 차를 몰아 다리를 건너는 시험과 전체 지도 시험은 하지 못했습니다(장애물 검사로 대신)

### 하천 (2026-12-23, 코어 `channel.rs`, `web/src/render/streams.ts`, `web/public/data/seoul.streams.json`, 문서 (102))
- 도림천·불광천·홍제천·안양천 17.8 km가 거리보다 낮게 파여 있고 산책로와 계단으로 걸어 내려갑니다. **타일이나 역 출구를 바꾸면 `examples/stream_dump` → `tools/world/streams_geo.py` → `examples/streamcheck <타일 폴더> seoul web/public/data/seoul.streams.json`(물길 안 건물 0) → `examples/levelwalk`를 다시 돌립니다.** 검사 도구는 하천을 기본으로 불러옵니다(`STREAMS=off`로 끔). 끄기 `?nostreams`, 디버그 `__kta.streams.stats/buildNow`
- 샛강·구파발천·창릉천·난지천은 2026-12-24에 넣었습니다. 남은 것: 안양천 하구, 다시 오르지 못하는 계단 1곳(-3581, 4827), 신도림역 임시 상자가 물길 바닥에 닿는 곳. 홍제천·불광천은 브라우저 화면으로 보지 못했습니다

### 깨지는 유리 (2026-12-10 반영분의 나머지, `web/src/play/glass.ts` `KINDS`, `render/world.ts`의 `// [glass damage]`, `audio/glass.ts`, `tools/sfx/glass.py`)
- 유리 다섯 종류(일반 판유리·강화·접합·망입·방범 접합)가 표 하나로 강도와 깨지는 모양을 정합니다. 건물 창·상점 정면, 스크린도어, 열차 옆 창, 차 유리에 적용됐습니다. 디버그: `__kta.glass.hit/probe/samples/blast/carShot/carCrash/stats/repairAll`
- 아직 안 깨지는 유리: 버스 정류장 지붕·스마트 쉼터, 역 안 점포·편의점 유리, 에스컬레이터 옆 유리, 근경 키트 창. 역 점포 유리는 판 등록만 하면 됩니다
- 주차 차량은 총알 판정에 들지 않아 유리가 충돌·폭발로만 깨집니다. 던진 물건은 유리에 연결되지 않았고, 방망이 무기가 없습니다
- 깨진 스크린도어 틈으로 선로에 내려갈 수 있습니다(2026-12-11, `play/track.ts`). 목격자 수배('재물손괴')가 실제로 오르는지는 확인하지 못했습니다

### 프레임 간격·WebGL 컨텍스트 (2026-12-10 반영분의 나머지, `web/src/platform/pacing.ts`, `platform/glcontext.ts`, `render/singlepass.ts`)
- 144 Hz 같은 빠른 화면에서는 화면 주사율의 정수분의 1로 프레임 간격을 고르게 맞춥니다(F3의 `pacing` 줄, `?fps=0`으로 끔). 실제 GPU에서의 체감은 듣지 못했습니다
- WebGL 컨텍스트를 못 만들면 설정을 바꿔 세 번 다시 시도하고, 안 되면 안내 화면을 띄웁니다. 플레이 중 컨텍스트를 잃으면 한 단계 낮은 품질로 다시 불러옵니다(`sessionStorage 'kta.ctxLost'`). 사용자 기기에서 왜 실패했는지는 모릅니다

### 밤 풍경·최상 화질 (2026-12-10 반영분의 나머지, `web/src/render/nightlight.ts`, `carlights.ts`, `post-ultra.ts`, `settings.ts`의 `CUSTOM`·`guessGpu`)
- 밤에는 창(시각별 켜짐 비율 `uNightMix`)·간판·점포 앞·가로등·차 전조등이 빛을 냅니다. 하늘과 주변광은 더 올리지 않았습니다. 창 켜짐 비율은 실측이 아닌 추정입니다
- 높음·최상의 낮 노출과 그늘 톤은 `render/tonecurve.ts`의 `TONE` 표 하나에서 나옵니다(2026-12-24, 문서 (105)). 끄기 `?qo=tone:false`
- 고사양 카드(RX 9070 XT 등)는 자동으로 최상을 고릅니다. 화면이 이상하면 설정 화면의 '항목별 설정'이나 `?qo=taa:false,gtao:false`로 하나씩 꺼서 범인을 찾습니다(`?quality`가 주소에 있으면 사용자 지정은 적용되지 않습니다)
- 그래픽 설정(2026-12-19, 문서 (79)): 네 단계는 프리셋이고, 설정 화면 '항목별 설정'에서 `QualitySpec` 필드 51개를 하나씩 정합니다(`settings.ts` `CUSTOM` 표: 묶음·이름·고를 값, 저장은 `settings.custom`, 옛 `techOff`는 읽을 때 옮김). 적용하면 다시 불러오고 `Q`에 덮어씁니다(`customized`). 컨텍스트를 잃어 한 단계 내린 시작에서는 쓰지 않습니다. **새 품질 필드를 만들면 `CUSTOM`에 한 줄 더합니다.** 디버그 `__kta.Q`
- 최상 창 너머 실내(2026-12-19, 문서 (80)): `render/interiors-ultra.ts`가 외벽 `kRoom`을 구운 방 24종(`tools/interiors`, `web/public/textures/interiors`, 8.6 MiB, GPU 16 MB, 첫 프레임 뒤 받음)의 깊이 따라가기로 바꿉니다. 품질 필드 `interiors`(최상만 1, `#define KTA_INTERIOR`, 0이면 예전 그대로), 끄기 `?qo=interiors:0`, 디버그 `__kta.roomHQ()`. 방을 더하면 `rooms.js` 순서와 `ROOM_IDS`를 함께 고치고 `node tools/interiors/bake.mjs <작업 폴더> --samples 64`로 다시 굽습니다(포트 5196 정적 서버). 간판 지도 바이트는 아래 세 비트가 계획 번호, 위 비트가 세부 업종입니다(`planOf`). 남은 것: 가게 유리를 가까이 비스듬히 보면 가구가 끌림, 사람 없음
- 실제 GPU에서 무엇이 잘못 보였는지는 듣지 못했습니다. 의심되는 것(NaN 번짐, TAA 잔상, 화면 가장자리 GTAO)을 미리 막았을 뿐이고, 소프트웨어 렌더러로만 확인했습니다
- 못 한 것: 유리·젖은 노면 반사 개선, AgX 톤매핑과 자동 노출, 하늘, 피사계 심도·모션 블러, 물체별 움직임 벡터
- 2층 이상 가로 간판 옆에 세로 돌출 간판을 62 % 확률로 더합니다(2026-12-18, `render/signs.ts` `withBlades`, 지도 자료는 그대로이고 간판 구역을 지을 때 더함, 같은 인스턴스 메시라 그리기 호출이 늘지 않음). 이면도로(주거 도로)는 2026-12-18 거리 사진 대조(약 80장)에 맞춰 폭 6 m 미만은 선이 없고, 7 m 이상(지도의 골목 기본 폭 6.0 m는 실제 3~5 m 골목이 많아 제외)은 양쪽 가장자리 안쪽에 노란 실선(주정차 금지), 폭 4 m 이상에 140 m마다 '천천히' 글자가 있습니다(`world.ts`, 문서 (72)). 남은 것: 네온·LED 띠 같은 움직이는 빛, 랜드마크와 지하철 출입구의 밤 조명, 돌출 간판 그림이 작은 아틀라스(16 px 폭)라 가까이서 흐림
- 최상의 첫 프레임 프로그램 수가 130 → 141로 늘었습니다(낮음·기본·높음은 그대로). 측정 스크립트는 `scratchpad/night/shoot.mjs` 방식입니다
- 높음 이상에서는 밤을 전체적으로 밝히지 않고 가로등·점포 앞·전조등 빛으로만 밝힙니다(2026-12-10, `render/nightlook.ts` `NIGHT_FILL`, `headbeams.ts` `GAIN`, `lampgrid.ts`). 낮음·기본은 예전 그대로입니다. 설정 화면의 '자연스러운 밤 조명'(`nightLight`)·'전조등 실광원'(`beams`)이나 `?qo=nightLight:false`, `?qo=beams:false`로 끕니다. 사용자 화면에서 너무 어둡거나 전조등이 너무 밝으면 위 두 상수를 고칩니다. 가로등·전조등 빛에는 그림자가 없고, 가로등 격자가 없는 공원·둔치는 아주 어둡습니다

### 폭발 파편·래그돌 (2026-12-10 반영분의 나머지, `web/src/render/debris.ts`, `render/jolt.ts`, `play/ragdoll.ts`, `render/humans.ts`)
- 차가 터지면 파편 40여 개가 튀고 차체 앞이 들렸다가 출렁이며 내려앉습니다. 파편은 코어 물리에 들지 않아 차·행인에게는 부딪히지 않고(플레이어만 맞음), 차체 들썩임은 보이기만 합니다. 디버그: `__kta.boom.car(i)`, `boom.c4(x, z)`, `boom.stats()`
- 쓰러지는 사람은 뼈 20개짜리 위치 기반 래그돌입니다(90 Hz, 프레임당 최대 8스텝, 동시 계산 16명·자세 유지 72명). 맞은 부위로 힘을 받고, 누운 몸·시신도 다시 쏘거나 차로 밀거나 폭발로 날릴 수 있습니다. 조절 값은 `ragdoll.ts`의 `RAG` 표 하나에 있습니다. 지하 충돌은 코어 `World::under_point`를 씁니다. 디버그: `__kta.ragdoll.stats/drop/blast/list/tops/paused/RAG`
- 화면으로 보지 못한 것: 경찰·승객·점원이 쓰러지는 장면, 주인공이 몬 차가 사람을 치는 장면, 계단에서 구르는 화면(위치 값으로만 확인)
- 몸끼리는 부딪히지 않아 겹쳐 쓰러지면 서로 통과합니다. 일어나기는 누운 자세에서 선 자세로 섞기만 합니다. 60프레임에서 넘어지는 느낌은 사용자 확인이 필요합니다

### 교통카드·개찰구 (2026-12-10 반영분의 나머지, `web/src/play/tcard.ts`, `play/gates.ts`, `render/faregates.ts`, 코어 `subway.rs` `resolve_gates`)
- 티마니 카드(시작 잔액 18,000원)로 모든 역 개찰구를 걸어서 지나면 자동으로 태그됩니다. 날개는 평소 열려 있다가 태그하지 않은 사람이 들어서면 닫힙니다(`FLAPS_IDLE_OPEN`). 충전은 개찰구 옆 충전기에서 E, 숫자 1~4입니다. 닫힌 날개를 점프로 넘으면 부정승차이고 근처에 2명 이상 있으면 부가금 48,050원입니다(`FARE.surchargeX`)
- 운임·환승 규칙은 `tcard.ts`의 `FARE` 표 하나에 있습니다(지하철 1,550원, 시내버스 1,500원, 10 km 넘으면 5 km마다 100원, 환승 30분). 최소 잔액 규칙과 부가금 액수, 함체 치수·통로 방향 배분은 조사에서 확인된 자료를 찾지 못해 추정입니다
- 디버그: `__kta.card.tap/balance/set/state`, `__kta.gates.near/stats/paid/topUp/reader/lanes/machines`
- 화면으로 보지 못한 것: 열차로 다른 역에 내린 뒤의 하차 운임(코드 경로만), 승객이 날개를 여는 횟수. 소리는 들어 보지 못했습니다(`tools/sfx/tcard.py` 합성, 길이·주파수만 확인)
- 빠진 것: 편의점 충전, 1회용 카드, 우대 카드, 역무원. 손 뻗기는 구운 동작이라 단말기를 정확히 겨누지 않습니다. 환승 통로가 유료 구역 밖인 역은 다른 노선 개찰구로 다시 들어가야 합니다

### 버스 걸어 타기 (2026-12-10 반영분의 나머지, `web/src/sim/busride.ts`, `render/busshell.ts`, `render/traffic.ts`)
- 정류장에 선 버스의 열린 문으로 걸어 들어가 타고, 다음 정류장에서 걸어 내립니다. 키·페이드 없이 세계 좌표 위의 움직이는 바닥으로 처리합니다(지하철처럼 지도 밖 방으로 옮기지 않습니다). 앞문 단말기에서 승차, 가운데 문 단말기에서 하차가 티마니 카드로 찍힙니다(`main.ts`의 `busRide.onTap`). 안에서 E로 앉고, 운전석 옆에서 F로 빼앗습니다. 디버그: `__kta.bus`
- 길가 정류장은 플레이어가 타고 있거나 9 m 안에서 기다릴 때만 섭니다. 승객은 타고 내리지 않습니다
- 좁은 차 안이라 3인칭 카메라가 주인공·옆 승객에 가려지는 때가 많습니다. 내린 뒤 1~2초는 카메라가 버스 안에 남습니다. 급정거 때 몸이 쏠리지 않습니다
- 중앙차로 쉼터 유리벽이 가운데 문 앞을 막는 정류장이 있습니다(쉼터 모델 문제). 마을버스(0.84배)는 화면으로 시험하지 않았습니다. '승차입니다/하차입니다' 음성은 없습니다
- 시험은 초당 0.6~2.7프레임의 소프트웨어 렌더러에서만 했습니다. 60프레임에서 타고 내리는 느낌은 사용자 확인이 필요합니다(`scratchpad/busride/scripts/bus-test.mjs` 방식)

### 총격·조준 (2026-12-10 반영분의 나머지, `web/src/play/play.ts` `attack`·`aimDir`·`hipTarget`·`shootRay`, `render/bulletfx.ts`, `main.ts` `fire`)
- 탄은 총구에서 나갑니다. 우클릭 조준 중에는 조준선 아래 첫 물체로, 조준하지 않으면 카메라가 보는 쪽에서 가장 가까운 사람(화면에 괄호 표시)에게 갑니다. 탄마다 줄과 탄착 효과(먼지·불꽃·피)가 보입니다. 총에 맞아 체력이 절반 이하면 쓰러집니다(`Victims.hit`의 `wound`). 디버그: `__kta.arm(w)`, `fire()`, `rounds()`, `hipTarget()`, `bulletFx.speed`
- 위 보기(시야 기울기), 운전 중 사격(`DRIVE_BY`: 권총·리볼버·기관단총), 총소리만으로는 별 2개(`gunHeat`)를 넣었습니다
- 없는 것: 벽 탄흔, 탄착 소리, 차 안 사격 팔 동작. 실제 GPU·60프레임에서의 느낌은 확인하지 못했습니다
- 켜졌다 꺼지는 조명은 밤 보조광(`main.ts`의 `fill`)과 헬기 탐조등(`policegear.ts`의 그림자 있는 SpotLight) 둘이고, 둘 중 하나만 바뀌어도 조명을 받는 셰이더가 전부 다시 컴파일됩니다. 로딩 뒤 워밍업(`main.ts` `precompile`)이 네 조합을 모두 미리 컴파일합니다(2026-12-10 고침. 전에는 탐조등이 켜진 조합만 준비해 해 질 때 64개가 그 자리에서 컴파일됐습니다). **보였다 숨겼다 하는 three.js 조명을 새로 더하면 이 조합에 넣거나, 항상 켜 둔 채 세기만 바꿉니다.** 확인: `scratchpad/progs/dusk.mjs` 방식(해 질 때·헬기 등장 때 새 프로그램 수). 높음에서는 헬기 등장 때 9개, 다시 낮이 될 때 7개가 아직 새로 생깁니다
- "자유도 침해"는 구체적인 장면을 듣지 못했습니다. 코드에서 찾은 제한 가운데 수영·선로·지하철 안 C4·오르기·편의점 출입은 2026-12-11에 풀었습니다(아래 '자유도 A'·'자유도 B'). 남은 제한: 편의점·역·암시장 말고는 건물에 못 들어감, 시민 제압, 5층 넘는 건물 옥상

### 지하철 노선 표 (2026-12-10 반영분의 나머지, `web/src/sim/stations.ts` `LINES`·`LINE_SEQ`·`LINE_BRANCH`·`seqOf`)
- 노선 표에 3·7·9호선·신림선(지도 자료의 노선 번호 0)이 없어 그 역들이 2호선으로 나오던 것, 역 순서표가 옛 좁은 지도 것이라 새 구역 열차가 다음 역을 못 찾던 것을 고쳤습니다. 새 노선·역을 지도에 더하면 이 두 표에도 꼭 넣습니다
- 역은 '지도 원점에서 가장 가까운 2호선 역'에서 짓기 시작합니다(`subway.rs` `Underground::halls`). 그래서 2호선 역이 없는 가벼운 지도(예: `tc=0,4` 여의도)는 역이 하나도 지어지지 않습니다. 전체 지도는 문제없습니다. 9호선 시험은 당산(2호선)이 든 `tc=-2,3`에서 국회의사당 → 여의도로 합니다(2026-12-10 통과: 도착, 화면 가림 0, 오류 0, 역명판 9호선 금색)
- 지도 범위 안인데 승강장이 없는 역: 남영, 노량진, 종로5가, 동대문, 을지로4가, 충무로, 동대문역사문화공원, 경복궁, 안국, 독립문, 홍제, 무악재, 독바위, 수색, 한남, 마포구청(상자만 있고 출입구 없음), 종로3가 5호선, 당산 9호선 등. 커밋된 역 노드 자료(`data-src/osm/seoul_subway.json`)는 45개뿐입니다. 전체 역 노드와 출입구를 다시 받아 `--patch-stations`로 채웁니다(Overpass 공개 서버는 502가 잦아 공식 OSM API `/api/0.6/map` 조각 받기가 됐다고 조사 에이전트가 보고했습니다)
- 전체 역 노드·출입구 자료는 2026-12-10에 다시 받았습니다(`data-src/osm/world_subway.json`, 커밋 금지. 역 노드 212개·출입구 1,039개. Overpass는 `maps.mail.ru/osm/tools/overpass`만 응답했습니다. 스크립트 `scratchpad/stations-ref/scripts/ovp.py`). `--patch-stations`를 사본에 돌려 보면 승강장 18개(안국·경복궁·독립문·종로3가 5호선·노량진 1·9호선·신대방·노들·흑석·동작·약수·금호·옥수·구로·오목교·염창·지축)가 더해지지만 **출입구는 생기지 않고** 절반은 건물이 없는 가장자리 타일이라 아직 적용하지 않았습니다. 출입구 노드를 넣는 patch 도구를 먼저 만들고, 더한 역을 `stations.ts`의 두 표에 넣어야 합니다. 종로5가·동대문·을지로4가·충무로·동대문역사문화공원·홍제·무악재는 타일 자체가 없습니다. 남영·수색·한남·독바위·마포구청은 이 patch로 바뀌지 않습니다(원인 미확인)
- 6호선 응암 순환은 구산에서 되돌아 나옵니다. 신림선은 승강장이 하나뿐입니다

### 자유도 A: 물과 선로 (2026-12-11 병합, `web/src/play/swim.ts`, `play/track.ts`, `sim/boats.ts`, `render/boats.ts`, `render/swimclips.ts`, `render/splash.ts`, `audio/water.ts`)
- 둔치 난간·다리 상판 가장자리에서 강 쪽을 보고 Space로 넘어가 헤엄칩니다(Shift 힘껏, Ctrl 잠수, 숨이 떨어지면 체력 감소). 선착장 4곳(여의도·망원·잠두봉·이촌)의 모터보트·오리 보트는 F로 탑니다. 차를 몰고 선착장으로 들어가면 떴다가 가라앉습니다
- 선로는 깨진 스크린도어 틈이나 승강장 끝 출입문(E)으로 내려가고(수배 별 1개), 터널을 걸어 다음 역까지 갑니다. 열차에 3 m/s 넘게 부딪히면 죽고, 대피 통로 위에서는 열차가 지나갑니다. 열차·역 안에서 모든 무기와 C4를 쓸 수 있습니다(수배 별 4개, 열차는 다음 역에서 문을 연 채 90초 정차)
- 디버그: `__kta.swim.state/dunk`, `__kta.boat.list/board/docks`, `__kta.track.drop/state/hike/hikeTo/train/breakPane`. 시험: `scratchpad/freeA/*.mjs <port> <tag>`(수영은 `tc=0,3`)
- 남은 것: 스크린도어 앞 선로 바닥에 처음 내려선 화면이 거의 검습니다. 정차를 붙잡으면 같은 승강장 반대 선로 열차도 멈춥니다. 역 밖 터널 열차는 곧은 연장선을 달려 굽은 터널에서 벽을 벗어나 보일 수 있습니다. 열차를 떠난 뒤 남은 C4는 객차 좌표에 남습니다. 수류탄 없음. 보트·부잔교는 참고 사진을 10장 이상 보지 못하고 만든 추정 모양입니다. 소리는 합성만 했고 들어 보지 못했습니다

### 자유도 B: 오르기·옥상·편의점·두 바퀴 (2026-12-11 병합, `web/src/play/climb.ts`, `play/freedom.ts`, `play/stores.ts`, `render/rooftops.ts`, `render/storefront.ts`, `sim/twowheel.ts`, 코어 `climb.rs`, `World::floor`, `SegGrid.gaps`)
- 주차 차량·상자·낮은 지붕·버스와 트럭 지붕에 Space로 올라서고, 높은 데서 떨어지면 다칩니다. 5층 이하 건물 일부에는 바깥 철계단이 있어 걸어서 옥상(옥탑방·물탱크·평상)에 오릅니다
- 거리의 GG24·CUZ·SIX-TEN 간판 뒤 편의점에 문으로 걸어 들어가 E로 사고, 조준하면 강도(수배 2개와 현금)가 됩니다. 정면 강화유리를 깨면 그 폭이 열립니다. 벽의 문은 코어 벽 격자의 틈 목록(`set_wall_gaps`)이고 격자를 새로 지으면 비므로 클라이언트가 1초마다 다시 보냅니다
- 골목에 세워 둔 스쿠터·자전거·오토바이를 F로 탑니다. 세게 부딪히면 탄 사람이 튕겨 떨어집니다
- 디버그: `__kta.roof.goto(i)`, `__kta.store.rob()` 등(`play/freedom.ts`의 `api`). 시험: `scratchpad/freeB/{climb,roof,store,bike}-test.mjs <port> <tag>`
- 남은 것: 옆 옥상에 착지하는 장면은 화면으로 보지 못했습니다. 강도 시험은 디버그 호출로만 했습니다. 점원 손들기는 막기 동작을 빌려 썼고 음성이 없습니다. 깨진 점포 유리는 한꺼번에 사라집니다. 전동 킥보드 없음. 옥상 소품 배치는 추정입니다

### 자유도 C: 가게 출입·고층 로비·낙하산 (2026-12-17, `web/src/play/walkin.ts`, `render/interiors.ts`, `render/intex.ts`, `play/towers.ts`, `play/chute.ts`, `play/gaps.ts`, 문서 (56))
- 1층 가게 12업종(분식·식당·고깃집·카페·호프·미용실·PC방·노래방·약국·옷가게·아웃도어·부동산)에 문으로 걸어 들어갑니다. 가까이서 짓고 멀어지면 내려놓습니다. 영업시간 밖이면 셔터가 내려가고, 유리를 깨고 들어가면 무단 침입 수배입니다. 이웃 가게 방이 겹치지 않게 골라 가벼운 지도 `tc=0,0`에서 간판 29,518개 가운데 9,256곳입니다
- 17.5 m 넘는 건물에 로비(경비 데스크·안내판·이름판)와 실제로 움직이는 승강기, 옥상(기계실·난간·실외기·물탱크, 11층 이상 헬기 착륙장 표시)을 냅니다. 건물 이름은 가상(`docs/brand-bible.md` 3.9)
- 낙하산 '하늘결 BASE 낙하산'(아웃도어 가게·암시장)은 공중 5 m 넘게 남았을 때 Space/E로 펼칩니다. 펼친 동안 낙하 피해·래그돌 없음
- 벽의 문 목록은 `play/gaps.ts`가 편의점·가게·타워 것을 합쳐 코어에 보냅니다. 새로 문을 내는 층은 여기에 더합니다. 새 층은 시작 7초 뒤 동적 import로 불러옵니다
- 남은 것: 로비 한쪽 벽 밑에 휜 땅이 좁은 띠로 비침(미리내빌딩), 계단실·중간층 없음, 손님은 앉은 자세뿐, 점원 음성 없음, 바람 없음, 승강기 안 3인칭 카메라가 칸 밖으로 나감. 실내 배치와 방 크기는 추정이고 분식·호프·미용실·노래방·부동산·아웃도어·로비·옥상은 사진을 거의 못 보고 지었습니다

- **방 안에 있는지, 계산대·문 앞에 있는지는 높이까지 봅니다**(2026-12-25): 길가 가게·로비·새 실내는 `play/level.ts`의 `level.room(바닥 높이)`를 씁니다. `level.with(0)`은 위아래 2.5 m를 같은 층으로 보므로 '가까이 있다'에만 씁니다. 고치면 `node tools/checks/shopheight.mjs`(약 1초)가 0이어야 하고, 새 실내 층은 이 검사에 더합니다

### 암시장·버스·역 편의점 (2026-12-09 반영분의 나머지, `render/blackmarket.ts`, `play/bmguard.ts`, `render/businterior.ts`, `render/cvsstore.ts`)
- 암시장은 골목의 진짜 문 뒤 건물 밑에 있고 걸어서 드나듭니다(코어 `Underground::set_rooms`). 문 찾기는 역이 열린 뒤 조각내어 돕니다. 전체 지도에서의 문 수·문 찾기 시간, 실제 GPU에서의 동작은 재지 못했습니다
- 동교동 진짜 문 왼쪽 1.2 m·앞 3.2 m 지점에 보이지 않는 충돌체가 있어, 그 자리에서 시작하면 움직이지 못합니다(원인 미확인)
- 사장의 새 대사는 말풍선뿐입니다(`tools/voice/lines.json`에 문장만 있음)
- 객차 안 3인칭 카메라가 선반에 파고듭니다(`sim/metro.ts`의 카메라 제한)
- 주인공 기본 차림은 모델 그대로의 흰 민소매입니다(사용자 지시 2026-12-10). 얼굴·체형·이름·말투는 독자 디자인을 유지하고, 원작 캐릭터 고유 요소(문신·목걸이·특정 색 조합 등)는 넣지 않습니다

### 옷 (2026-12-10 반영분의 나머지, `web/src/play/clothes.ts`, `render/garment/`, `render/outfit.ts`, `hud/goodsPanel.ts`)
- 옷은 표 하나(`clothes.ts`)에서 나옵니다. 칸은 모자·겉옷·상의·하의·신발 다섯이고, 옷마다 형태(밑단·소매·목선·두께·후드 등)·옷감·색이 있습니다. 화면의 옷은 몸 메시에서 잘라 띄운 셸(`garment/shell.ts`)이라 몸과 같은 뼈로 움직입니다. 옷장은 가방 패널(M)의 칸별 줄입니다. 기본 차림인 새 게임은 옷 코드를 불러오지 않습니다
- 행인은 몸 종류마다 8벌을 담은 셸 메시를 공유하고 사람마다 씨앗으로 고릅니다(`garment/crowd.ts`, 나이·성별·역할·시각). 가까운 LOD에만 옷 메시가 있고 멀리서는 몸에 옷 색만 칠합니다. 디버그: `__kta.give(id)`, `useGood(id)`, `bag()`, `crowdWear.stats()`
- 화면으로 보지 못한 것: 구르기·쪼그려 앉기·열차 좌석 자세의 뚫림, 역 점원 앞치마, 경찰 조끼, 열차 승객 옷. 롱패딩 자락은 다리를 크게 벌리면 가운데가 벌어지고, 슬리퍼 위 흰 양말이 굵게 보입니다
- 없는 옷: 교복·과잠·등산복·몸빼·중절모·편의점 조끼·배달 조끼·반사 조끼·정장 재킷·치마·바람막이. 롱패딩 길이와 누빔 칸 폭은 추정입니다
- 행인 옷은 소프트웨어 렌더러에서 다 짓는 데 몇 분 걸립니다(아틀라스 24~33초, 몸 하나에 4~30초). 실제 GPU에서의 시간은 재지 못했습니다

### 지도 화면·그리기 절약 (2026-12-10 반영분의 나머지, `web/src/hud/worldmap.ts`, `render/station.ts` `PEEK`, `main.ts` `mapFrames`)
- 지도 화면(P)은 길·건물을 확대 단계별 512 px 래스터 타일에 한 번만 그려 두고 복사합니다. 타일 그리기는 프레임당 약 9 ms로 조각나고, 다시 그리기는 프레임당 한 번입니다. 지도가 열린 동안 3D는 가만히 있을 때 8프레임에 한 번, 조작 중에는 그리지 않습니다. 디버그: `__kta.map.open()`, `__kta.map.stats()`. 시험: `scratchpad/mapbench/bench.mjs`(전체 지도 자료를 지도 화면에만 넣은 페이지) 방식
- 지상에 있을 때 역 내부는 그 역의 계단 구멍이 90 m 안에 있을 때만 켭니다. 지하를 찍는 디버그 촬영은 `station.showAll`을 씁니다. 옥상에 오르면 이 거리가 발 높이 1 m마다 6 m씩 늘어납니다(`station.update`의 `up`, 자유도 B)
- 지하에 있을 때 지상 도시·한강·랜드마크 끄기는 2026-12-17에 했습니다(위 '지도·성능'의 `PlaceCull`). 하지 않은 것: 가벼운 지도에서도 JS 힙이 850 MB쯤인 원인 줄이기, 간판 구역(128 m)을 키워 그리기 호출 줄이기

- 지도에 보이는 공원·철길·터널·노선·역 이름·캠퍼스·주유소 등은 `web/src/hud/maplayers.ts`가 각 층에서 받아 그립니다(2026-12-23, 문서 (98)). **지도에 보여야 할 새 층(하천 등)을 만들면 여기에 넘깁니다.** 디버그 `__kta.map.stats().layers`

- 기관·단지 이름은 하나씩만 씁니다(2026-12-23, 문서 (100)). `seoul.uses.json`이나 `seoul.places.json`을 다시 만들면 `python3 -I tools/world/public_names.py <OSM 폴더> web`을 돌립니다(`seoul.names.json`·`seoul.dongs.json`). 단지를 다시 만들면 `examples/housing`으로 봅니다. 동 이름은 `dongAt`(행정동 경계)이고, 불러오기 전에 필요하면 `loadDongs`를 기다립니다

### 계절·날씨 (2026-12-11, `web/src/sim/climate.ts`, `render/environment.ts` `setAir`, `render/weather.ts`, `render/surface.ts`, `tools/climate/`, 문서 (49))
- 게임에 날짜가 있고(새 게임은 실제 오늘, 게임 하루마다 7일), 날씨는 서울 평년값(기상청 한국기후표 1991~2020)을 따르는 시간의 함수 하나에서 나옵니다. 구름양·강수 세기·눈 비율·기온·바람·안개·미세먼지·황사·뇌우가 연속 값이고, 땅은 젖음·물웅덩이·적설·빙판을 기억합니다. 해의 길도 날짜를 따릅니다
- 날씨에 반응하는 것을 새로 만들면 `main.ts`의 `climate`(`climate.air`, `climate.ground`, `climate.season`, `climate.ahead(h)`)를 읽습니다. `env.weather`(맑음·흐림·비·눈 네 가지)는 옛 코드용 요약일 뿐입니다. 노면 셰이더는 `SURFACE`의 `uWet`·`uPuddle`·`uRain`·`uSnow`·`uSnowRoad`를 씁니다
- 기후 표나 생성식을 고치면 `node --experimental-strip-types tools/climate/calib.mts 30 12`로 `FIX`를 다시 구해 넣고 `check.mts 30 5`로 평년값과 견줍니다(`FIX`를 1과 0으로 되돌린 뒤 돌립니다)
- 키: F7 날씨 고정(한 바퀴 돌면 자동), F8 다음 계절. 디버그: `__kta.climate.state()`, `.date(m, d)`, `.season(s)`, `.forecast(h, step)`, `.strike()`, `.snap()`(화면이 공기를 바로 따라감: 촬영용), `__kta.setWeather(w)`. 촬영: `scratchpad/climate/run.sh <dist> <tag> [quality] [장면,…]`
- 날씨가 사람·소리·주행에 닿는 곳은 `sim/weatherlife.ts` 하나입니다(2026-12-17, 문서 (55)). 접지 `TRACTION`, 행인 수 `crowdFactor`, 우산 `umbrellaShare`, 옷 세트·체감온도 `DressClimate`가 모두 추정값 표입니다. 행인 옷은 cold/warm 두 옷장(`clothes.ts` `CROWD_SETS`, 16열 아틀라스)이고, 소리는 합성(`audio/weathergen.ts`, 워커에서 만듦)이라 들어 보지 못했습니다. 휴대폰 날씨 앱 '하늘기별', 설정의 달력 속도·날씨 고정이 있습니다. 디버그: `__kta.seasonLife.state()`, `.brake(kmh, 접지)`, `crowdWear.stats()`, `npcNear(n)`
- 나무·잔디·공원·단지·한강 둔치는 날짜를 따릅니다(2026-12-17, `sim/phenology.ts` 날짜표, `render/seasonveg.ts` 셰이더 패치, 문서 (60)). 새 나무·잔디 재질은 `vegCards`·`vegGround`·`vegTint`로 계절에 넣습니다. 11월 28일은 예전 그림과 같게 맞춰 두었습니다. 디버그 `__kta.veg()`
- 차 지붕·보닛·앞유리, 벤치·볼라드·실외기·차양·간판 상자 윗면, 가드레일, 전선(절반)에 눈이 쌓입니다(2026-12-18, `render/topsnow.ts`, 문서 (65)). 셰이더 청크 두 개의 글자만 바꾸고 재질은 유니폼으로 참여하므로 프로그램이 늘지 않습니다. **눈을 받을 새 바깥 재질은 `snowTop(m)`을 붙입니다**(실내·역 재질에는 붙이지 않습니다). 차도 가장자리에는 치운 눈 더미 띠가 생기고(`world.ts` 노면 `snowMask`), 영하 가까이에서는 주인공과 카메라 가까운 행인 40명의 입김이 보입니다(`render/breath.ts`, 시작 20초 뒤 처음 추울 때 지음). 눈 오는 낮은 푸른 회색·낮은 대비로 보정합니다(`environment.ts` `TINT_SNOW`). 디버그 `__kta.winter()`
- 남은 것: 날리는 꽃잎, 공원·단지 나무 밑 낙엽, 버드나무·줄기 위 눈, 종별 잎 모양, 강풍 간판 흔들림, 샌들·치마·민소매. 공원 바닥(잔디 재질)의 눈, 눈 오는 낮에 가로등 켜기, 입김의 실제 입 위치(뼈가 아니라 발 높이 + 1.5 m), 구름 그림자, 미세먼지 월평균(추정값), 눈 녹는 속도(추정). 실제 GPU에서 하늘 LUT 다시 굽기의 끊김은 재지 못했습니다

### 하늘·낮 화면 (2026-12-11, `web/src/render/clouds.ts`, `environment.ts`의 `DAY`·`VIVID`, 문서 (47))
- 구름은 네 겹(권운, 중간 판=층적운·고적운·흐린 날 덮개, 지평선 적운 탑, 머리 위 적운)이고 실제 초 단위 시계로 천천히 흐릅니다. 무엇이 떠 있는지는 `cloudState`가 날씨와 시간으로 정합니다. 디버그: `__kta.clouds([적운, 판, 권운, 탑], [두께, 밑 어둡기, 판 종류])`
- 높음·최상의 낮만 더 밝고 선명하게 보정합니다(`DAY` 표). 사용자 화면에서 너무 밝거나 쨍하면 이 표를 고칩니다. 낮음·기본과 밤은 그대로입니다
- `__kta.shot`은 후처리(노출·채도)를 거치지 않습니다. 화면 색·밝기를 볼 때는 `__kta.frame(...)` 뒤 캔버스를 읽습니다(`scratchpad/aq360/tone.mjs` 방식)
- 구름은 땅에 그림자를 드리우지 않습니다(햇빛 세기는 구름양을 따릅니다). 해의 길은 날짜를 따릅니다(위 '계절·날씨'). 겨울에는 한낮에도 큰길이 그늘에 듭니다
- 캔버스 텍스처는 JS 힙 밖 메모리를 붙듭니다(2048×256 한 장 2 MB). 많이 만드는 것은 `render/bmtex.ts` `lazyCanvasTexture`(처음 보일 때 칠하고 업로드 뒤 놓음)를 쓰고, 생김새가 같은 재질은 `render/grounds.ts` `sharedMat`으로 같이 씁니다

### 홍대입구 복합 타워와 주변 (2026-12-11, `web/src/render/aqtower.ts`·`aqtex.ts`·`aqsite.ts`, 문서 (44)·(44 이어서))
- 4·5번 출구 위 타워(가상 이름 애겸타워·AQ플라자)는 모델 파일 없이 코드로 짓고 가까이 갈 때 불러옵니다. 사용자가 보낸 현장 사진 11장(보기만 함)에 맞춰 정면(회백색 석재 벽, 전광판 액자, 처마 밑 입점 상표 두 줄, 띠창 탑), 이웃 건물 셋(`seoul.facades.json`에 `at` 좌표로 4줄), 건너편 경의선숲길 들머리(소나무·난간·볼라드)를 고쳤습니다. 같은 자리 8방향 촬영: `scratchpad/aq360/run.sh <dist> <tag> high`
- **데이터 도구(`crates/kta-datatool/src/main.rs` `ground_kind`)는 공원·잔디를 학교·대학 부지 안에서만 타일에 넣습니다.** 타일은 그대로 두고 공원을 따로 만든 자료로 그립니다(아래 '공원·녹지'). 숲길 들머리는 여기서 손으로 지은 것을 씁니다
- **타워 1~5층 쇼핑몰과 7층 호텔 로비에 걸어 들어갑니다**(2026-12-25, 문서 (119)): 배치는 `render/aqsite.ts`(`GROUND`·`FLOORS`)와 `aqmall.ts`(`UNITS`·`LIFTS`), 움직임은 `play/mall.ts`입니다. 1층과 포장은 땅을 따르고(`fitY`, `onLand`) 위층은 `aqPad` 받침에 평평합니다. 고치면 `node tools/checks/mallcheck.mjs`가 ok인지 봅니다
- 타워 석재는 밝은 회색입니다(`aqtex.ts` `STONE`). 흰색에 가까운 바탕색(sRGB 220 이상)은 높음 이상의 낮 노출에서 하얗게 날아가니 쓰지 않습니다. 화면 확인은 후처리를 거친 `scratchpad/aq360/runar.sh <dist> <tag> [quality] [extra] [views]`로 합니다(타워가 지어질 때까지 기다린 뒤 찍음)
- 남은 것: 남서쪽 이웃은 실제로 저층부+탑 두 덩어리인데 지도 윤곽이 하나입니다. 건물별 층수 덮어쓰기는 없습니다(코어 타일 읽기 단계에 표가 필요). 공원 퍼걸러·자전거 거치대, 3번 출구 캐노피, 북쪽 골목 2층 가게, 공원 60 m 너머

### 공원·녹지 (2026-12-11 병합, `web/src/render/parks.ts`, `web/public/data/seoul.parks.json`, `tools/world/park_osm.py`, `crates/kta-core/examples/park_geo.rs`, 문서 (48))
- 타일에는 학교 부지 밖 공원이 없어서, 공원·숲·잔디를 따로 만든 자료(250 m 구역 1,608개)로 그립니다. OSM 공원 1,103곳 가운데 495곳(나머지는 대부분 타일 밖)과 숲·잔디·놀이터 등 1,595개 영역입니다. 플레이어 근처 구역만 짓고 멀어지면 내려놓습니다. 벤치·가로등·퍼걸러·정자·운동기구·놀이터·울타리와 나무 줄기는 충돌합니다
- 다른 층이 그리는 곳(학교, 아파트 단지, 한강공원, 광장, 청계천, 덕수궁, 애겸타워 앞 숲길 들머리)은 자료에서 뺍니다. 그래서 **단지나 학교 자료를 다시 만들면 `park_osm.py` → `park_geo`도 다시 돌립니다.** `lanecheck`·`drivecheck`에 `PARKOBS=<park_geo가 낸 상자 파일>`을 붙이면 공원 장애물을 넣고 검사합니다(넣기 전과 결과 같음, 0.080회/km)
- 공원 이름은 가상입니다(`docs/brand-bible.md` 3.8). 디버그: `__kta.parks`
- 남은 것: 땅 높이가 하나라 산(안산·와우산)은 평평한 숲입니다. 숲 나무는 교차 카드라 가까이서 납작합니다. 시설 위치·개수·나무 간격·잔디 색은 규칙으로 정한 추정이고(OSM에 점이 있는 시설만 실제 위치), 마른 잔디가 누렇게 보입니다. 공원 안 행인·앉기·움직이는 기구 없음. 공원 가로등은 땅을 비추지 않아 밤에 아주 어둡습니다. 실제 GPU에서의 프레임 시간은 재지 못했습니다

### 아파트 단지·주유소 (2026-12-11 병합, 코어 `complex.rs`, `web/src/render/complexes.ts`, `render/fuel.ts`, `web/public/data/seoul.complexes.json`·`seoul.uses.json`, 문서 (46))
- 단지 420곳(OSM 이름 있는 폴리곤 332, 군집 규칙 88)을 찾아 동 외벽을 시대별(70~80년대 판상·90~2000년대·2010년대 탑상·복도식)로 칠하고, 380 m 안에서 울타리·문주·경비실·주차·놀이터·나무를 짓습니다. 아파트 동의 1층 상점과 간판은 지웁니다. 이름은 가상 24개(`docs/brand-bible.md` 3.7)
- 주유소는 가상 상표 SQ에너지로 47곳(OSM 점 193곳 가운데)
- 다시 만들기: `tools/world/complex_osm.py` → `examples/complex_geo.rs`, `tools/world/uses_osm.py` → `examples/uses_geo.rs`. `lanecheck`·`drivecheck`에 `COMPLEXES=web/public/data/seoul.complexes.json`을 붙이면 단지를 지은 상태로 검사합니다. 디버그: `__kta.complexes.stats()`, `.list(x, z)`, `__kta.fuel.nearest(x, z)`
- 남은 것: 시대별 칠 색·배치 규칙은 추정이고 단지마다 사진과 맞춰 보지 않았습니다. 탑상 동이 어둡게 보입니다. 정문은 단지마다 하나, 나무 800그루 넘는 단지, 주유소 146곳 미배치. 다세대·빌라 세부는 '외벽·거리'의 다세대 줄을 봅니다
- 교회·성당·병원·의원·구청·주민센터·우체국·도서관·호텔·모텔·전통시장 아케이드는 2026-12-17에 넣었습니다(코어 `World::set_uses`, `web/src/render/uses.ts`, 같은 `seoul.uses.json`의 `restyle`·`sites`·`arcades`, 문서 (61), 이름 `docs/brand-bible.md` 3.11). 쓰임새가 외벽 칠을 고르고(957동), 1,031곳에 종탑·옥상 십자가·간판·차양·깃대(가운데 태극기)·조각상을, 시장 8곳 56구간에 아케이드 지붕과 좌판을 300 m 안에서 짓습니다. 끄기 `?nouses`, 디버그 `__kta.uses.stats/near/buildNear/views/arcs`. 경찰서·소방서는 `render/facilities.ts` 그대로입니다
- **외벽 색 고르기(`world.ts` FACADE `pr`)는 정수 해시입니다**(2026-12-17). 옛 부동소수 해시는 GPU마다 값이 달라(SwiftShader에서 24 %가 CPU와 다름) 색을 지정할 수 없었습니다. CPU 쪽 같은 식은 `examples/uses_geo.rs` `paint_pick`이고, 셰이더를 고치면 함께 고칩니다
- 남은 것(쓰임새): 병원·호텔·모텔 꾸밈이 멀리서 약하게 보임, 시장 골목 갈림목에서 아케이드 겹침, 타일에 건물이 없는 시장 63곳(망원 포함) 제외, 꾸밈 크기·칠은 추정
- `World::add_obstacles`의 상자 방향은 local x = (cos, −sin), local z = (sin, cos)입니다

### 튼튼한 주인공·래그돌 (2026-12-17, `web/src/play/durable.ts`, `play/tumble.ts`, 문서 (50))
- 주인공이 받는 피해는 표 하나(`DURABLE`)에 있습니다. 떨어짐 4 m부터, 10 m 30·20 m 70, 30 m 넘으면 즉사. 물은 훨씬 관대하고, 차·폭발은 체력이 남으면 살아서 일어납니다. 지붕·물·차·폭발·충돌 피해를 새로 만들면 이 표에 넣습니다
- 6 m 넘는 낙하(공중에서), 32 km/h 넘는 차, 가까운 폭발, 두 바퀴 충돌, 70 km/h 넘는 충돌의 앞유리 이탈(확률)에서 주인공이 행인과 같은 래그돌로 날아가고, 멈추면 1.3초 뒤 일어섭니다. 그동안 조작 잠금(`tumble.locked`), 카메라는 몸을 돕니다. `tumble.ts`는 60프레임 뒤에 불러오고, 그 전에는 `play.ts`가 옛 방식(기절)으로 넘어뜨립니다
- 래그돌 `RAG`에 튕김(`bounce`, `wallBounce`)과 빠른 미끄럼의 쿨롱 마찰(`mu`)이 생겼습니다. 행인도 같이 바뀝니다. 주인공 래그돌은 지붕·상자 위에 내려앉습니다(`Ragdoll.over`)
- 디버그: `__kta.tumble.state/log/drop(h)/car(kmh)/blast(d)/bike(kmh)/eject(kmh)`. 시험: `scratchpad/tumble/run.sh <tag> <장면,…> open`
- 남은 것: 실제 GPU·60프레임 느낌 미확인, 실제 교통 차량에 치이는 장면은 디버그 호출로만 재현, 던져지는 거리가 실제보다 깁니다(40 km/h 16 m), 강 둔치 낙하는 래그돌 없음

### 고도차 (2026-12-17, `web/src/render/terrain.ts`·`terrainground.ts`, 코어 `terrain.rs`, `tools/world/terrain_geo.py`, 문서 (51))
- 물리·코어는 평평한 지역 좌표 그대로이고 **화면만 세로로 휩니다.** three.js 셰이더 청크(`project_vertex`·`worldpos_vertex`)를 고쳐 모든 정점을 W만큼 올립니다(프로그램 수 늘지 않음). 거리(y ≥ -2)는 T, 깊은 지하는 Tu(150 m 흐림, 단 40 m 흐린 T와 T+0.5보다 높지 않음), 그 사이는 선형 띠입니다. 건물·랜드마크·옥상 소품은 받침 하나로 통째로 들고(`ktaPad` 속성, 코어 `set_terrain`), 지붕 물리는 `h + 받침 - T`입니다. 받침은 코어가 정합니다: 길을 보는 벽은 0.1 m, 그 밖의 벽은 1.0 m까지만 묻힙니다(2026-12-22, `terrain.rs` `SINK_STREET`·`SINK_BACK`, 문서 (88), 검사 `examples/seatcheck.rs`). 화면은 `padOf(윤곽)`·`game.pad_at(x, z)`로 같은 값을 읽습니다. **벽에 다는 것은 T가 아니라 받침을 따르게 합니다**(간판은 `terrain.ts` `wallLift`). 벽에 문을 내는 층은 깊이 가림판을 쓰지 않고 `render/openings.ts` `setOpening`(한 번에 12곳)으로 외벽 화소를 버립니다. 2.8 m 넘는 내리막 쪽 벽은 가게 정면이 있는 아래층으로 그리고, 그보다 낮은 벽 밑에는 기초 벽(`render/plinths.ts`, 코어 `World::plinths`, 현장 타설 콘크리트·화강석 쌓기 두 텍스처)이 땅까지 내려갑니다(문서 (57)). 지도 밖 지평선 채움 상자(`world.ts` `buildSkylineFiller`)는 T 90 m 넘는 곳이나 15 % 넘는 비탈에 세우지 않습니다
- 카메라·조명은 그리는 동안만 W만큼 올렸다 내립니다(`liftDuring(renderer)`). 절두체 컬링·`Vector3.project`·조준(`play.ts` `aimBent`)은 휜 화면에 맞췄습니다. 손으로 쓴 ShaderMaterial은 `#include <kta_warp_vertex>`와 `ktaMV(position)`/`ktaBend(w)`를 쓰고, 카메라와의 거리는 `cameraPosition` 대신 `ktaCam`(지역 카메라)으로 잽니다. **새 셰이더를 쓸 때 이 둘을 지킵니다**
- 긴 변(xz 8 m 넘고 T가 직선에서 2 cm 넘게 벗어나는 변)은 장면에 더해질 때 자동으로 나눕니다(`Object3D.add` 훅, 첫 40프레임 뒤에는 프레임당 6 ms). 움직이는 것·인스턴스·스킨·받침 메시는 나누지 않으니, 크고 평평한 것을 행렬로 옮겨 그리면 직접 `splitLong`을 부릅니다
- 높이 자료는 국토지리정보원 1:5,000 수치지형도의 등고선(N3L_F001)·표고점(N3P_F002)입니다(2026-12-17 사용자 제공, 새 판 R21과 옛 판 2015001 두 벌, 문서 (57)). 등고선이 닿지 않는 한강 물 위와 서울 밖 일부만 GEDTM30(CC BY 4.0)으로 채웁니다. 공공누리 유형은 확인하지 못했습니다(`docs/licenses.md`)
- 다시 만들기(원자료 SHP·10 m 격자는 커밋 금지): `python3 -I tools/world/contour_dem.py <출력 접두어> --like <GEDTM30 10 m json> --new <새 판 폴더> --old <옛 판 폴더> --fill <GEDTM30 접두어>`(약 11분, scipy·pyshp·pyproj 필요) → `python3 -I tools/world/terrain_geo.py web/public/data seoul <출력 접두어>`(기준 높이 기본 9.6 m). 원본 좌표는 EPSG:5174(Bessel)이고 PROJ로 WGS 84로 옮깁니다. 끄기 `?flat`, 디버그 `__kta.terrain.T/W/slope/split/near/hide`
- 한강 가(2026-12-23, `tools/world/river_banks.py`, 문서 (103)): 강에서 220 m 안을 0으로 누르던 것을 되돌렸습니다. 0은 물과 한강공원뿐이고, 강변북로·올림픽대로·여의도 윤중로(해발 15.7 m)와 다리가 땅을 정합니다. **`terrain_geo.py`는 이제 `--out <land.bin>`으로 내고, 위의 `--patch-railland`(land.bin에) → `examples/landways` → `river_banks.py lay` 순서로 `seoul.terrain.bin`을 만듭니다**(`lay` 뒤에 `--patch-railland`를 돌리면 다리 끝이 깎입니다). 강변의 도로·타일·`seoul.riversdf.png`를 바꾸면 `landways`와 `lay`를 다시 돌립니다. `lay`는 강 가까운 간선의 가파른 곳도 고릅니다(`ease`, 간선 5.5 %·3차로급 8 %까지). `terrain.bin` 끝의 'RIVR' 비트는 들어 올린 다리 밑에서 물을 제 높이에 두는 표시이고 코어는 읽지 않습니다. 다리 길의 T는 6.4 m를 넘기지 않습니다(물 높이를 되돌릴 수 있는 한도 6.5 m)
- 한계: 물리가 평평해서 축대·절벽 같은 끊긴 높이가 없고 계단길은 경사로로 걸립니다. 비탈에서 건물 오르막 뒤쪽은 최대 1 m쯤 땅에 묻히고 큰 건물 밑 기초 벽은 20 m를 넘기도 합니다. 움푹한 길 밑의 역은 길을 따라 기웁니다. 언덕 위 대합실은 띠 안에서 최대 2배까지 높아질 수 있습니다. 실제 GPU 프레임 시간은 재지 못했습니다

### 북아현동 시범 구역 (2026-12-17, 코어 `hill.rs`, `web/src/render/hillside.ts`·`hilltex.ts`, `web/public/data/seoul.hillside.json`, `tools/compare/`, 문서 (52))
- 북아현동 113 일대 300×300 m(지역 x 2850~3150, z -600~-300)에만 작은 단차가 물리까지 있습니다. 작은 집(높이 16 m·면적 400 m² 이하)은 자기 마당 단 위에 앉고(받침을 `terrain.ts` `padOverride`로 덮어씀), 단 둘레의 축대는 코어 벽(`contact::WALL`)입니다. 가파른 생활도로(12 % 이상 14 m 넘게) 옆에는 수평 디딤판 계단길(중심선에서 2.4~3.5 m), 길에는 돌블록 포장·노랑검정 과속방지턱이 있습니다. 구역 밖은 그대로입니다
- 걷기는 `climb.ts` 표면 제공자(단: 서기·밀어내기·난간, 디딤판: 0.45 m 단 오르기)이고, 코어는 `World::hill_top`으로 소품·행인 높이를 맞춥니다. 시범 구역을 넓히거나 옮기면 json의 `box`와 `flat` 앞 네 값을 함께 고칩니다. 끄기 `?nohill`, 디버그 `__kta.hill.stats/top/list/buildNow`
- 차로와 겹치지 않게 생활도로는 max(폭/2, 2.2)+0.1 m를 마당에서 비우고, 디딤판이나 마당 위에 세워진 주차 차량은 불러올 때 치웁니다(`Hillside.unpark`). `lanecheck`·`drivecheck`에 `HILL=web/public/data/seoul.hillside.json`을 붙이면 시범 구역을 넣고 검사합니다(넣기 전과 drivecheck 0.080회/km 같음, lanecheck 막힌 표본 +5)
- 같은 자리 비교: `node tools/compare/compare.mjs <config.json> --port <p> --out <dir>`(예시 `tools/compare/example.json`). 참고 사진·영상 프레임은 스크래치패드에만 둡니다
- 남은 것: 영상의 정확한 촬영 지점은 찾지 못했고 비교는 '비슷한 자리'입니다. 녹청 기와 모임지붕(지붕 색은 셰이더 무작위라 녹색은 약 10 %), 옥상 증축, 변압기 전주는 하지 못했습니다. 집 받침이 들리면 벽에 붙은 간판·근경 키트가 조금 어긋날 수 있습니다. 실제 GPU 프레임 시간은 재지 못했습니다

### 무악대학교와 캠퍼스 (2026-12-17, 코어 `campus.rs` `World::set_campus`, `web/src/render/campus.ts`·`campustex.ts`, `web/public/data/seoul.campus.json`, `tools/world/campus_osm.py`, 문서 (58))
- 연세대·이화여대·서강대·경기대 서울캠 자리는 가상 대학 무악대학교의 연희·이화·서강·조양캠입니다. 홍예대학교는 그대로입니다. 대학·건물 이름과 근거는 `docs/brand-bible.md` 3.10에 있고, 새 이름은 거기에 먼저 올립니다. 게임 화면에 실존 대학 이름을 쓰지 않습니다(역 영문은 Idae·Seogangdae·Sukdae-ipgu·Hongdae-ipgu, 충정로 부기명은 '무악대 조양캠입구', `sim/stations.ts` `SUBNAME`)
- 코어는 캠퍼스 윤곽 안 건물 외벽을 캠퍼스별로 칠하고 랜드마크 자리의 타일 건물 7동을 메시·키트·소품에서 뺍니다(벽 충돌은 남김). 랜드마크(무악관·솔숲관·느릅관·잔디 마당·은행나무길 / 하늘골 복합관·정림관 / 돛탑·노고관·강마루관 / 이름 돌)는 클라이언트가 조각마다 420 m 안에서 짓고 620 m 밖에서 내려놓습니다. 돛탑·이름 돌 둘레는 공원 숲 나무를 비우므로(`parks.ts` `forestClear`) 캠퍼스는 공원보다 먼저 불러옵니다. 끄기 `?nocampus`, 디버그 `__kta.campus.stats/list/buildNear`
- 하늘골은 물리가 평평해 날개가 땅 위 9 m로 섭니다. 옥상 정원·경사로·대계단·참은 `climb.ts` 표면입니다. 자료를 다시 만들면(`python3 -I tools/world/campus_osm.py <OSM 폴더들> <site_dump 폴더> web/public/data --obs <상자 파일>`) `lanecheck`·`drivecheck`를 `PARKOBS=<상자 파일>`로 다시 돌립니다(2026-12-17 넣기 전과 같음, 0.080회/km)
- 남은 것: 조양캠(사진 없음)과 다른 대학 7곳은 외벽·이름 돌뿐입니다. 건물 안에 못 들어갑니다. 하늘골이 땅에 묻히지 않습니다. 지도 밖 대학 12곳은 이름만 있습니다. 실제 GPU 프레임 시간은 재지 못했습니다

### 화질 기법과 최적화 (2026-12-30, `render/{motionblur,subsurface,skypano,mirror,drift}.ts`, `audio/space.ts`, `platform/fastmath.ts`, 문서 (137))
- 품질 필드 다섯: `motionBlur`(차 속도 8 m/s부터, 26 m/s에서 최대. 걸을 때는 0), `sss`(사람 피부·잎), `skyHdr`(0 셰이더 하늘, 1·2 그린 하늘의 해상도), `planar`(거울 그림의 해상도 비율, 최상만), `drift`(날리는 잎·물보라·연기).
- 하늘(`skypano.ts`): 입체 구름까지 그린 반구 그림 세 장(반정밀도)을 한 프레임에 한 조각씩 다시 그려 둘 사이를 섞습니다. `climate.snap()`은 전체를 한 번에 다시 그리므로 검사에서 연달아 부르지 않습니다(소프트웨어 렌더러에서 멈춘 듯 느림). 사진 HDRI를 쓰지 않는 까닭: 해와 날씨가 한 가지로 굳습니다.
- 거울(`mirror.ts`): 한 프레임에 평면 하나. 한강(보이는 물, 오클루전 쿼리로 확인)이 먼저고, 없으면 젖은 길. `LAYERS`에 이름이 있는 층만 비칩니다. **땅 위의 새 층이 물에 비쳐야 하면 거기에 넣습니다.** 물의 반사율은 잔물결을 평균한 프레넬(Bruneton)이라 `kF`를 1에 가깝게 올리지 않습니다.
- 젖은 길의 화면 공간 반사는 땅에서 잰 높이로 가립니다(`ktaLocal`). 예전에는 화면의 높이로 재서 지대가 0.3 m보다 높은 거리에는 반사가 전혀 없었습니다. 후처리에서 높이를 볼 때는 언제나 `kta_warp_common`의 `ktaLocal`을 씁니다.
- 정점(`lean.ts` `packVertices`): 장면에 넣은 모든 메시의 법선·색·uv를 처음 그리기 전에 줄입니다(`terrain.ts` `maybeSplit`). 넣은 **뒤에** `getAttribute('normal').array`를 Float32로 읽거나 다른 지오메트리와 합치지 않습니다. 값은 `getX`로 읽습니다. 매 프레임 고치는 속성은 `DynamicDrawUsage`로 두면 건드리지 않습니다. `?nopack`: 끔.
- 하늘이 보이는 몫(`skyopen.ts`)은 지붕 지도가 바뀔 때 288×288×16 볼륨에 구워 두고 화소는 두 번만 읽습니다. `?nobake`: 화소마다 재기.
- `Math.hypot`은 `platform/fastmath.ts`가 바꿔 놓았습니다(인자 네 개까지). 매 프레임 도는 코드에서 배열을 `length = 0`으로 비우고 다시 채우지 않습니다(쓰레기가 됨).
- 부착물 키트의 요철은 그린 텍스처의 밝기에서 냅니다(`kit/layer.ts` `KIT_RELIEF`). 글자·유리처럼 평평해야 하는 층은 `FLAT`에 넣습니다.

### 맑은 하늘, 흰 건물의 등, 눈 위의 자국 (2026-12-30, `render/{skycolor,cloudshade,floodlight,snowtracks}.ts`, 문서 (138)~(140))
- 모든 구현은 실제 사진을 먼저 확인합니다(사용자 규칙 2026-12-30). 사진이 없는 것은 추측으로 고치지 않고 목록에 남깁니다.
- 맑은 날 하늘은 `clouds.ts` `moodAt`이 날짜와 시각으로 고르는 일곱 가지(`MOODS`)이고 색은 `skycolor.ts` 표입니다. 표는 화면에 나올 색이라 `environment.ts` `GRADE.noon`을 바꾸면 `GAIN`·`SAT`를 다시 맞춥니다. 고정: `__kta.sky('banks')`.
- 구름 그림자(`cloudshade.ts`)는 해의 빛이 들어가는 모든 재질의 공통 청크에 있습니다. 새 재질에 따로 넣지 않습니다.
- 벽을 자체 발광(emissive)으로 밝히지 않습니다. 밤 조명은 `floodlight.ts` `FLOOD`에 사진에서 읽은 등의 자리로 적습니다.
- 눈 위의 자국은 `snowtracks.ts`의 지도 두 장입니다. 땅에 놓는 새 표시(차선, 블록)는 `snowOver`를, 땅이 아닌 물체는 `snowTop`을 부릅니다. 새로 움직이는 탈것은 `SnowTracks.update`의 `cars`에 넣습니다.
- GLSL에서 `packed`, `half`, `sample`은 예약어입니다(변수 이름으로 쓰면 컴파일이 깨짐).

### 공식 도면으로 역 맞추기 (2026-12-17, 코어 `station_plan.rs`·`subway.rs` `plan_for`·`BoxPlan`·`PLAN_LIMIT`, `tools/world/flrpln_layout.py`, 문서 (62))
- 서울교통공사 역사 도면(1~5·7·8호선 2D SHP·3D GLB, 사용자가 받아 준 참고 자료라 커밋 금지)에서 잰 승강장 중심·축·길이·섬식/상대식·승강장 계단 자리·대합실 범위를 생성 표 `STATION_PLAN`(34역)으로 넣었습니다. 표에 있는 역은 승강장이 지도 역 노드 대신 도면 자리에 서고, 한 번에 내려가는 역은 계단을 도면 자리에 놓고 개찰구·대합실 길이를 계단에 맞춥니다. 표에 없는 역은 예전 생성기 그대로입니다(표를 비우면 `station_dump`가 바이트 단위로 같음)
- 다시 만들기: `python3 -I tools/world/flrpln_layout.py <도면 폴더> <station_dump JSON> crates/kta-core/src/station_plan.rs <보고 JSON>`. 다시 만든 뒤 `stairwalk`가 깨지면 그 역을 `PLAN_LIMIT`에 넣어 낮춥니다(1 = 자리·축·길이만, 0 = 안 씀. 지금 을지로입구·불광 1, 신도림·합정·명동 0). 도면 이용 조건은 `docs/licenses.md`에 '확인 필요'입니다
- 빠진 것: 5호선(모형에 스크린도어·계단 이름이 없음), 고가역, 6·9호선·공항철도·경의중앙선(도면 없음), 층을 여럿 거치는 깊은 역의 계단, 대합실 모양(직사각형 그대로)·도면 출입구 계단. 개찰구 자리(계단 끝 2.5 m 밖)는 추정입니다. 역사 3D 구조 뷰어 산출물은 옛 배치 그대로입니다

### 그 밖
- 캠퍼스 경비실·고깔·차단기, 포장(회색 화강석 블록 + 적갈색 벽돌)
- #67 모든 모델에 실제 이미지 텍스처. 최소한 GTA SA 수준을 목표로 합니다.
- 문서 갱신과 최종 보고(한계를 솔직하게 적기)
