# KTA 작업 안내 (새 세션 인수인계)

서울 마포·서대문·중구·종로·용산·영등포·은평 일대를 실제 지도 자료로 짓는 브라우저 오픈월드 게임입니다. 엔진 코어는 Rust(`crates/kta-core`, WASM은 `crates/kta-wasm`), 화면은 TypeScript + three.js(`web/`)입니다. 설계와 날짜별 작업 기록은 `docs/implementation-plan.md`, 가상 브랜드 목록은 `docs/brand-bible.md`, 맵 표준 체크리스트는 `docs/map-standard.md`, 자산 라이선스는 `docs/licenses.md`에 있습니다.

**새 세션은 `docs/handover.md`를 먼저 읽고 거기 적힌 일부터 이어 갑니다.**

## 주제별 기록 (필요한 것만 읽습니다)

이 파일은 매 턴 통째로 읽히므로 짧게 둡니다. 아래 주제를 고칠 때 그 파일을 먼저 읽고, 새로 알게 된 것도 그 파일에 적습니다.

| 파일 | 고치려는 것 |
|---|---|
| `docs/notes/stations.md` | 역, 지하철, 승강장, 환승, 안내방송, 교통카드 |
| `docs/notes/facades.md` | 건물 외벽, 간판, 가게 앞, 근경 키트, 표면 요철, 손으로 지은 홍대 타워 |
| `docs/notes/graphics.md` | 성능, 메모리, 그리기 절약, 그림자, 밤, 하늘, 후처리, 그래픽 설정, 지도 화면 |
| `docs/notes/roads.md` | 차도, 차선, 고가·램프, 철도, 교통, 운전, 주차, 길찾기, 버스 |
| `docs/notes/people.md` | 행인, 승객, 시비, 옷 |
| `docs/notes/land.md` | 땅 높이, 한강, 하천, 공원, 계절·날씨, 북아현 비탈 |
| `docs/notes/places.md` | 종로·시청, 아파트 단지·주유소·쓰임새 시설, 대학 캠퍼스 |
| `docs/notes/play.md` | 수영·보트·선로, 오르기·가게 출입·낙하산, 유리, 폭발·래그돌, 총, 암시장, 그 밖 |
| `docs/notes/southeast.md` | 강남·잠실 쪽 지도(한강 남동쪽 타일 65개), 그 자료와 재는 방법, 손으로 지을 건물 목록 |
| `docs/notes/browser.md` | 브라우저로 게임 띄우기, 메모리 주의 |
| `docs/notes/old-sessions.md` | 사용자 PC(진짜 GPU)에서 재기, 지난 인수인계 |
| `docs/districts/README.md` | 손으로 짓는 건물 |

## 새 층·셰이더를 더할 때 늘 지킬 것

- 지상에 더하는 것은 이름을 `surface:…`로 하거나 `markSurface`를 붙이고, 움직이는 묶음은 `main.ts`의 `installFarShadow` 목록에 넣습니다. 움직이지 않는 층은 `matrixAutoUpdate = false`와 `cellcull.ts` `STATIC`입니다
- 지도 전체를 한 메시로 만들지 않습니다(`render/lean.ts`, `render/pool.ts` `Pool`). 무거운 짓기는 프레임당 1.5 ms 조각으로 나눕니다
- 땅은 화면에서만 세로로 휩니다. 새 셰이더는 `#include <kta_warp_vertex>`와 `ktaMV`를 쓰고 카메라 거리는 `ktaCam`으로 잽니다
- 반복문 안에서 `texture()`·`dFdx`·`fwidth`를 쓰지 않습니다(`textureLod`·`textureGrad`). GLSL 템플릿 문자열의 주석에 백틱을 쓰지 않습니다
- 셰이더와 CPU가 맞춰야 하는 판정은 정수 해시 `kHs`/`kHc`입니다. 코어 좌표는 32비트라 `Math.fround`로 견줍니다
- 새 품질 필드는 `settings.ts` `CUSTOM`에 한 줄 더합니다. 최상의 화질을 낮추는 최적화는 하지 않습니다
- 보였다 숨겼다 하는 three.js 조명은 더하지 않습니다(모든 셰이더가 다시 컴파일됩니다). 세기만 바꿉니다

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

- 끝내고 검사한 작업은 `claude/korea-gta-implementation-plan-cu0rom`(게임 주소 kta-245.pages.dev)에 올리고, 같은 커밋을 `claude/visual-quality-perf`에도 올립니다(사용자 지시 2026-12-31). `bash tools/heroes/deploy.sh`가 둘 다 합니다. 빨리 감기(fast-forward)만 하고 강제로 올리지 않습니다. PR은 요청이 있을 때만 만듭니다.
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

## 서브에이전트 배분 (사용자 지시)

- 조사와 구현 모두 세션과 같은 모델(Opus 5.6)로, 잘게 나눠 동시에 맡깁니다(2026-12-22 사용자 지시, 모델을 따로 지정하지 않으면 물려받습니다). 구현은 worktree에서 일하게 합니다.
- worktree마다 Rust 빌드 캐시가 3 GB까지 늘어납니다. 끝난 worktree는 바로 지웁니다.
- 병합·검사·push는 메인 세션이 합니다.
- 서브에이전트가 같은 에러를 반복하면 메인 세션이 개입합니다(사용자 지시 2026-12-10). 완료 알림만 기다리지 말고 진행 기록에서 반복 오류·멈춤을 살피고, 원인과 다른 방법을 알려 주거나 그 부분을 직접 맡습니다. 워크트리 에이전트는 heredoc·`sed -i`처럼 복잡한 셸 명령이 거절되니 파일은 Edit/Write 도구로 고치게 합니다.
- 서브에이전트에게도 위 규칙을 그대로 전달합니다: 원자료·참고 사진 커밋 금지, 팔레트 금지, 브라우저 하나, 합니다체.

## 산출물

- 역사 3D 구조 뷰어(역별 층 구성·깊이 비교): https://claude.ai/artifact/PDknzDpV7yERm6LkbsFTAd
  - 데이터를 바꾸려면 `station_dump` JSON을 페이지의 `__DATA__` 자리에 넣어 다시 게시합니다.
