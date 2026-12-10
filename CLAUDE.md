# KTA 작업 안내 (새 세션 인수인계)

서울 마포·서대문·중구·종로·용산·영등포·은평 일대를 실제 지도 자료로 짓는 브라우저 오픈월드 게임입니다. 엔진 코어는 Rust(`crates/kta-core`, WASM은 `crates/kta-wasm`), 화면은 TypeScript + three.js(`web/`)입니다. 설계와 날짜별 작업 기록은 `docs/implementation-plan.md`, 가상 브랜드 목록은 `docs/brand-bible.md`, 맵 표준 체크리스트는 `docs/map-standard.md`, 자산 라이선스는 `docs/licenses.md`에 있습니다.

## 소통

- 대화와 문서는 한국어 존댓말 합니다체로 씁니다. 코드 주석은 영어로 씁니다.
- 사용자가 지정한 8색 팔레트(#FF0045, #FF7E00, #FFCC11, #55BB44, #39C5BB, #3355BB, #660099, #FFB4CC)는 쓰지 않습니다. 색은 직접 정합니다. 지하철 노선 공식 색은 그대로 씁니다.
- 한계는 숨기지 않습니다. 이 컨테이너에는 GPU가 없어 화면 확인은 소프트웨어 렌더러(swiftshader)로만 합니다. 실제 GPU 프레임 시간은 잴 수 없다고 밝힙니다.
- 사용자가 한동안 소식을 못 들었으면 무엇을 하는지 짧게 알립니다.

## 꼭 지킬 규칙

- **실제처럼, 근거를 보고 만듭니다.** 공간 하나를 짓기 전에 실제 사진을 10장 이상 봅니다. 랜드마크는 고품질로 사실적으로 만듭니다. 지붕은 위성사진, 외벽은 로드뷰 사진을 따릅니다. 배경 건물이 길이나 공간을 침범하지 않게 하고, 건물 모양은 동네 성격(용도지역)을 따릅니다.
- **모든 오브젝트에는 고유 텍스처가 있습니다.** 새로 만드는 물체는 단색 재질로 두지 않고, 그 물체만의 텍스처(절차적 생성이나 CC0 이미지)를 줍니다. 기존 단색 물체는 눈에 많이 띄는 것부터 바꿉니다. 텍스처는 지연 로딩해 첫 화면 다운로드를 늘리지 않습니다.
- **역은 실제 구조를 따릅니다.** 역 내부 사진과 3D 구조 자료를 찾아서 참고합니다. 승강장 깊이는 서울교통공사 역사심도정보를 따르고, 층 구성은 승강기 높이 자료(OA-12514)와 구내도를 따릅니다(`tools/world/station_route.py`, `crates/kta-core/src/station_route.rs`). 역 안에는 빵집·옷가게 같은 점포를 둡니다.
- **원작 자료를 쓰지 않습니다.** GTA 파일·음악을 쓰지 않고, CJ 등 원작 캐릭터를 재현하지 않습니다. 주인공은 독자 디자인입니다.
- **브랜드는 가상·패러디만 씁니다.** 예: GG24, CUZ, 홍예대학교(弘藝大學校), 동네 영상 앱 '웅성'. 실존 이름(弘益大學校 등)은 쓰지 않습니다. 새 이름은 `docs/brand-bible.md`에 먼저 올립니다.
- **자산은 CC0·MIT·오픈소스 라이선스만 씁니다.** 출처는 `docs/licenses.md`에 적습니다.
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
cargo test -q -p kta-core                                      # 코어 테스트 (현재 51개)
cargo build --release -q -p kta-wasm --target wasm32-unknown-unknown \
  && wasm-bindgen target/wasm32-unknown-unknown/release/kta_wasm.wasm --target web --out-dir web/src/wasm
cargo run --release -q -p kta-core --example stairwalk -- web/public/data/tiles seoul    # 모든 역 계단·참 도달 검사 (stuck 0이어야 함)
cargo run --release -q -p kta-core --example station_dump -- web/public/data/tiles seoul > out.json   # 역 구조 덤프
cargo run --release -q -p kta-core --example lanecheck -- web/public/data/tiles seoul   # 모든 차로를 차 크기 원으로 훑어 막힌 곳 세기 (건물·주차·전주)
cargo run --release -q -p kta-core --example steptime -- web/public/data/tiles seoul   # 부팅 단계·프레임별 코어 시간·지면 셀 생성 시간·소품/지면 결과 체크섬
cd web && npx vite --host 127.0.0.1 --port 5173                # 개발 서버
```

- **배포는 Cloudflare Pages**가 `claude/korea-gta-implementation-plan-cu0rom` 푸시마다 `npm run build`로 합니다. 파일 하나가 25 MiB를 넘으면 배포 전체가 실패합니다(2026-12-07 옛 서울역 모델 31 MB로 하루 넘게 실패했습니다). `npm run build`가 먼저 `scripts/check-sizes.mjs`로 검사하니 푸시 전에 돌립니다. 배포 결과는 `gh api repos/menonng/kta/commits/<sha>/check-runs`의 "Cloudflare Pages"로 확인합니다.
- Blender로 랜드마크를 다시 내보내면 `cd tools/asset-pipeline && npm ci && node compress_landmarks.mjs ../../web/public/models`로 양자화·meshopt 압축합니다(로더가 MeshoptDecoder를 씁니다).

- 코어(`crates/`)를 바꾸면 wasm을 다시 빌드해 `web/src/wasm`을 함께 커밋합니다. 병합할 때 wasm 바이너리가 충돌하면 다시 빌드해서 해결합니다.
- 브라우저 확인은 Playwright로 합니다. 불러오기는 `createRequire('/usr/lib/node_modules/')('playwright')`이고, 실행 인자는 `['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']`입니다.
- 쓸 만한 URL 인자는 다음과 같습니다.
  - `?tiles=1&tc=ix,iz`: 가벼운 지도. 타일 하나와 그 주변만 불러옵니다.
  - `?fresh&nosave`: 저장된 진행 상태를 쓰지 않습니다.
  - `?quality=low|basic|high|ultra`(주지 않으면 그래픽 카드로 자동 선택, 소프트웨어 렌더러는 낮음), `?time=13`, `?nokit`, `?prof`(구간별 프레임 시간 `__kta.prof`, `__kta.spikes`)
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
  - 브라우저 잠금(`flock scratchpad/browser.lock`)은 한 번에 8분 이내로 잡습니다. 시간 제한은 잠금 안쪽에 둡니다(`flock <잠금> timeout 470 node ...`). 바깥에 두면 잠금을 기다린 시간까지 세어 시험이 중간에 끊깁니다. 에이전트 여럿이 30분씩 잡으면 서로 한 시간씩 기다립니다.

## 서브에이전트 배분 (사용자 지시)

- 웹에서 실제 참고 사진·자료를 찾는 조사 역할은 sonnet, 노력 high로 맡깁니다.
- 구현 역할은 opus, 노력 high로 맡기고, worktree에서 일하게 합니다.
- 병합·검사·push는 메인 세션이 합니다.
- 서브에이전트가 같은 에러를 반복하면 메인 세션이 개입합니다(사용자 지시 2026-12-10). 완료 알림만 기다리지 말고 진행 기록에서 반복 오류·멈춤을 살피고, 원인과 다른 방법을 알려 주거나 그 부분을 직접 맡습니다. 워크트리 에이전트는 heredoc·`sed -i`처럼 복잡한 셸 명령이 거절되니 파일은 Edit/Write 도구로 고치게 합니다.
- 서브에이전트에게도 위 규칙을 그대로 전달합니다: 원자료·참고 사진 커밋 금지, 팔레트 금지, 브라우저 하나, 합니다체.

## 산출물

- 역사 3D 구조 뷰어(역별 층 구성·깊이 비교): https://claude.ai/artifact/PDknzDpV7yERm6LkbsFTAd
  - 데이터를 바꾸려면 `station_dump` JSON을 페이지의 `__DATA__` 자리에 넣어 다시 게시합니다.

## 남은 일 (2026-12-09 기준)

빠진 노선 역 보충은 `cargo run --release -p kta-datatool -- --patch-stations <tiles_dir> seoul <stations.json> [x,z ...]`로 기존 타일만 고칩니다(OSM 역 노드 JSON 필요, 원자료는 커밋하지 않습니다).

### 역
- 고가·지상역의 실제 구조. 대상은 당산·대림 2호선, 코레일 1호선 대방·신길·영등포·신도림·용산, 경의중앙선 서울역·신촌입니다. 지금은 지하에 임시 상자로 있습니다.
  - 도로 위에 선 역사 5동(당산 등)은 기둥 위로 올렸습니다(`crates/kta-core/src/overroad.rs`, `web/src/render/elevated.ts`). 승강장·선로를 그 위로 옮기고 출입구 계단을 잇는 일이 남았습니다.
- 9호선 실측 깊이 찾기
- 대합실이 나뉜 역(광화문·신촌·명동) 나누기
- 엘리베이터 칸과 이대 경사형 엘리베이터
- 실제 환승 통로 길이. 합정 75 m, 홍대입구 2호선↔공항철도 355 m, 2호선↔경의중앙선 305 m, 시청 101 m
- 출구 번호를 문자열로 바꾸기("1-1"). 출구 표지가 간판 아틀라스에 구워져 있어 함께 바꿔야 합니다.
- 데이터 도구의 출입구 폭을 약 40 m로 넓히기
- 을지로입구 광장(relation 16492469)을 보도로 처리하기

### 근경 디테일 (키트배시)
- 변압기가 붙는 기기주를 16 m로. 지금은 코어의 전선 높이가 하나라 모든 전주 높이가 같습니다.
- 의류수거함을 파란 드럼형으로 바꾸기
- 종량제 봉투 더미, 간이 의자, 배달 오토바이 추가
- 노면 표시와 맨홀·배수 그레이팅
- 실제 GPU에서 프레임 시간 측정

### 시비·방관 시스템
- 새 대사 음성 생성(`tools/voice/lines.json`). Chatterbox TTS가 있는 환경에서 합니다.
- 휴대폰 촬영 동작 만들기
- 열차 안 목격자가 그 자리에 나타나지 않고 걸어오게 하기

### 종로·시청 (2026-12-09 일부 반영, `props.rs` `Downtown`, `render/plazas.ts`)
- 청계천: 물길과 석축은 보이기만 합니다(`render/cheonggye.ts`). 산책로를 걸을 수 있게 하고 행인이 물길 위에 뜨지 않게 하기
- 세종대로: 화면에서는 중앙버스차로를 없앴지만 교통 시뮬레이션은 아직 그 차로를 버스 전용으로 봅니다
- 랜드마크: 광화문, 세종문화회관, 교보빌딩, 종로타워. 최근 건축물은 신청사처럼 단순형으로
- 종로 말고 다른 중앙버스차로의 실제 색 확인, 광화문광장 나무 수(실제 약 5,000그루), 바닥분수 효과
- 종각 남동쪽 빈 땅: OSM에 건물 윤곽이 없음. 실제 상태 확인 필요

### 지도·성능
- 새 지도의 메모리 줄이기. 지금 wasm이 512~531 MB로 목표 300 MB를 넘습니다. 방법은 셀 단위 소품 배치, 성긴 경로 격자, 역별 지하, 구별 간판 아틀라스입니다.
- 옛 지도 로딩이 8초 느려진 문제
- 새 구역 랜드마크 모델

### 외벽·거리 (2026-12-09 반영분의 나머지, `crates/kta-core/src/facade.rs`, `web/public/data/seoul.facades.json`)
- 건물별 외벽 표는 30동뿐입니다. 사진을 못 찾은 큰길가 건물 13곳과 홍대·신촌 쪽 건물별 지정
- 필로티 주차·방범창·실외기 같은 주택가 세부, 복도식 아파트
- 홍대 레드로드(적갈색 노면·붉은 볼라드), 연남동 숲길의 남은 레일, 망원시장 아치 지붕
- 참고 사진은 Mapillary 공식 API와 웹에서 찾은 사진만 봅니다. 구글 스트리트뷰·카카오 로드뷰·네이버 거리뷰는 약관 때문에 쓰지 않습니다

### 지하철 주행·안내방송·상가 (2026-12-09 반영분의 나머지)
- 열차를 타는 동안 코어의 플레이어 좌표는 지도 밖 객차 방에 그대로 있습니다(실제 위치는 `__kta.ride.where()`)
- 안내방송은 2026-12-10부터 한국어·일본어를 MeloTTS(MIT) 내장 음성, 중국어를 Kokoro-82M v1.1-zh(Apache-2.0)가 대본을 직접 읽습니다(`tools/voice/announce_direct.py`, 설정 `announce_voices.json`의 `direct`, 검수 기록 `announce_report_direct.tsv`). 영어만 Chatterbox 그대로입니다(`announce_gen.py`). '모든 언어에서 영어 억양' 보고의 원인은 네 언어 목소리가 모두 영어권 Supertonic 기본 음성에서 나온 것으로 봤습니다(추정). 이 컨테이너에서는 소리를 들어 볼 수 없어 음성 인식 점수·언어 판별 확률·길이로만 검수했으니, 어색한 역명은 사용자가 알려 주면 `--only id --takes 6`으로 다시 만듭니다. 조각 주소에는 내용 해시(`index.json`의 `v`)가 붙어 다시 만든 소리가 옛 캐시에 가리지 않습니다. 생성 환경(MeloTTS·sherpa-onnx)과 모델은 커밋하지 않습니다(`$KTA_TTS_MODELS`). 실제 방송 음악·실제 사람 목소리는 쓰지 않습니다
- 대사 음성(`audio/voice` 103개)도 같은 원인(Chatterbox가 Supertonic 음성을 흉내)으로 영어 억양이 의심됩니다. 측정만 했고 다시 만들지 않았습니다
- 상가 점원은 말풍선뿐이고 음성이 없습니다. 옷은 색만 바뀝니다

### 운전·길 (2026-12-09 반영분의 나머지, `crates/kta-core/src/setback.rs`, `examples/lanecheck.rs`)
- 길이 건물 한가운데를 지나는 곳 가운데 100 m² 미만 974동은 지웠고, 100 m² 이상 196동(완전히 막힌 단면 약 184곳)은 그대로입니다. 필로티·통로로 만들지, 길을 끊을지 정해야 합니다(`examples/spans.rs`로 목록)
- `geom::closest_on_segment`의 두 번째 값은 거리가 아니라 선분 위 위치(0~1)입니다. 거리는 돌려받은 점으로 따로 잽니다
- 건물 윤곽을 다시 받으면 `kta-datatool --patch-setback web/public/data/tiles seoul`을 다시 돌립니다(전체 빌드에는 들어 있습니다)
- 운전 감각(가속·조향·충돌 반응)은 사용자 확인이 필요합니다. 어디서 어떻게 안 되는지 구체적으로 듣지 못했습니다
- 점프가 안 된다는 보고는 휴대폰을 켠 상태에서 스페이스가 막혀 있던 것이 원인이었고 고쳤습니다(2026-12-10, `main.ts` `afoot`). 휴대폰과 지도 창을 모두 닫고도 안 되는 곳이 있으면 위치를 들어야 합니다. 소프트웨어 렌더러는 전체 지도에서 초당 1프레임쯤이라 점프 높이는 가벼운 지도에서만 쟀습니다(0.52 m)

### 승객·행인·시민 저항 (2026-12-10 반영분의 나머지, `crates/kta-core/src/folk.rs`, `sim/carfolk.ts`, `sim/streetlife.ts`, `render/carried.ts`, `play/resist.ts`)
- 승객은 맞고 다치며, 앉은·선 승객마다 하는 일이 있고(휴대폰·졸기·책·손잡이 등), 선 자리는 코어 `folk::car_slots`가 겹치지 않게 고릅니다. 시민 역할은 도망·얼어붙기·촬영·112 신고·맞서기·뒤에서 덮치기입니다
- 화면으로 보지 못한 것: 총 든 사람을 뒤에서 덮치기(코어 테스트만), 열차 안 제압 뒤 다음 역 인계, 우산·백팩 장면
- 빠진 것: 아이와 걷는 어른, 벤치에 앉기, 횡단보도에서 신호 기다리기. 동작은 IK로 설계한 것이라 모션캡처만큼 자연스럽지 않고, 소품은 카메라 가까이 48명까지만 붙습니다
- 가벼운 지도 시작점은 기본 군중 수로 길에 4명쯤만 나옵니다. 거리 장면 확인은 `&crowd=320`으로 합니다. 디버그: `__kta.npcTally()`, `carFolk()`, `resist`, `carAttack()`

### 한강 (2026-12-10 반영분의 나머지, `web/src/render/hanriver.ts`, `hantex.ts`, `riverground.ts`, `tools/world/river_geo.py`, `web/public/data/seoul.river*.{json,png}`)
- 물길(물 높이 -8.5 m)·둔치·한강공원 잔디·섬·다리(도로 다리, 당산철교, 한강철교)가 첫 화면 뒤에 지어집니다. 걸어서 물 위에 있게 되면 가장 가까운 둔치로 옮겨집니다. 다리는 건널 수 있습니다
- 높이가 실제와 다릅니다. 코어 땅 높이가 하나라 공원이 거리 높이에 있고 상판 밑 여유가 약 6 m입니다(실제 10 m 넘음). 물가 계단은 보이기만 합니다
- 짓지 않은 것: 서강·양화·한강·동작대교의 아치, 잠수교와 분수, 한강철교의 나머지 선로 3개, 샛강의 물. 수영·보트·차가 물에 빠지는 처리도 없습니다
- 마포대교 남단 보도 경사로 (790, 3121)는 물 위에서 끊긴 토막으로 보입니다. 밤에 가로등이 물에 비친 빛줄기가 높은 데서 보면 물 위에 선 막대처럼 보입니다. 둔치 정점이 약 30만 개라 줄여야 합니다
- 차를 몰아 다리를 건너는 시험과 전체 지도 시험은 하지 못했습니다(장애물 검사로 대신)

### 깨지는 유리 (2026-12-10 반영분의 나머지, `web/src/play/glass.ts` `KINDS`, `render/world.ts`의 `// [glass damage]`, `audio/glass.ts`, `tools/sfx/glass.py`)
- 유리 다섯 종류(일반 판유리·강화·접합·망입·방범 접합)가 표 하나로 강도와 깨지는 모양을 정합니다. 건물 창·상점 정면, 스크린도어, 열차 옆 창, 차 유리에 적용됐습니다. 디버그: `__kta.glass.hit/probe/samples/blast/carShot/carCrash/stats/repairAll`
- 아직 안 깨지는 유리: 버스 정류장 지붕·스마트 쉼터, 역 안 점포·편의점 유리, 에스컬레이터 옆 유리, 근경 키트 창. 역 점포 유리는 판 등록만 하면 됩니다
- 주차 차량은 총알 판정에 들지 않아 유리가 충돌·폭발로만 깨집니다. 던진 물건은 유리에 연결되지 않았고, 방망이 무기가 없습니다
- 깨진 스크린도어로 선로에 내려갈 수 없습니다(코어 벽이 따로 막음, 의도한 선택). 목격자 수배('재물손괴')가 실제로 오르는지는 확인하지 못했습니다

### 밤 풍경·최상 화질 (2026-12-10 반영분의 나머지, `web/src/render/nightlight.ts`, `carlights.ts`, `post-ultra.ts`, `settings.ts`의 `TECHS`·`guessGpu`)
- 밤에는 창(시각별 켜짐 비율 `uNightMix`)·간판·점포 앞·가로등·차 전조등이 빛을 냅니다. 하늘과 주변광은 더 올리지 않았습니다. 창 켜짐 비율은 실측이 아닌 추정입니다
- 고사양 카드(RX 9070 XT 등)는 자동으로 최상을 고릅니다. 화면이 이상하면 설정 화면의 기법별 체크 상자나 `?qo=taa:false,gtao:false`로 하나씩 꺼서 범인을 찾습니다(`?quality`가 주소에 있으면 끄기는 적용되지 않습니다)
- 실제 GPU에서 무엇이 잘못 보였는지는 듣지 못했습니다. 의심되는 것(NaN 번짐, TAA 잔상, 화면 가장자리 GTAO)을 미리 막았을 뿐이고, 소프트웨어 렌더러로만 확인했습니다
- 못 한 것: 52 m 너머 단계 그림자, 유리·젖은 노면 반사 개선, AgX 톤매핑과 자동 노출, 하늘, 피사계 심도·모션 블러, 물체별 움직임 벡터
- 2층 위 돌출·네온 간판이 실제 홍대·을지로보다 성깁니다. 랜드마크와 지하철 출입구의 밤 조명도 없습니다
- 최상의 첫 프레임 프로그램 수가 130 → 141로 늘었습니다(낮음·기본·높음은 그대로). 측정 스크립트는 `scratchpad/night/shoot.mjs` 방식입니다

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

### 암시장·버스·역 편의점 (2026-12-09 반영분의 나머지, `render/blackmarket.ts`, `play/bmguard.ts`, `render/businterior.ts`, `render/cvsstore.ts`)
- 암시장은 골목의 진짜 문 뒤 건물 밑에 있고 걸어서 드나듭니다(코어 `Underground::set_rooms`). 문 찾기는 역이 열린 뒤 조각내어 돕니다. 전체 지도에서의 문 수·문 찾기 시간, 실제 GPU에서의 동작은 재지 못했습니다
- 동교동 진짜 문 왼쪽 1.2 m·앞 3.2 m 지점에 보이지 않는 충돌체가 있어, 그 자리에서 시작하면 움직이지 못합니다(원인 미확인)
- 사장의 새 대사는 말풍선뿐입니다(`tools/voice/lines.json`에 문장만 있음)
- 객차 안 3인칭 카메라가 선반에 파고듭니다(`sim/metro.ts`의 카메라 제한)
- 주인공 기본 차림은 모델 그대로의 흰 민소매입니다(사용자 지시 2026-12-10. 하루 동안 기본값이던 체크 셔츠는 되돌렸습니다, `render/humans.ts` `heroPlainTop`). 얼굴·체형·이름·말투는 독자 디자인을 유지하고, 원작 캐릭터 고유 요소(문신·목걸이·특정 색 조합 등)는 넣지 않습니다

### 그 밖
- 캠퍼스 경비실·고깔·차단기, 포장(회색 화강석 블록 + 적갈색 벽돌)
- #67 모든 모델에 실제 이미지 텍스처. 최소한 GTA SA 수준을 목표로 합니다.
- 문서 갱신과 최종 보고(한계를 솔직하게 적기)
