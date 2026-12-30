# 브라우저 검사 스크립트

빌드 사본을 `vite preview`로 띄운 뒤 포트를 주고 실행합니다. Playwright가 필요합니다(`npm i -g playwright && npx playwright install chromium`).

```sh
cd web && npm run build && npx vite preview --host 127.0.0.1 --port 5184
node tools/checks/progs.mjs 5184 ultra 2,-1                 # 첫 화면 셰이더 프로그램 수 (낮음 110·높음 130·최상 133)
node tools/checks/shot.mjs 5184 after ultra                 # 같은 장면 밝기 재기와 사진 (T=21 밤, VARS로 비교)
node tools/checks/streetsim.mjs 5                          # 브라우저 없이 행인·신호·차를 같이 돌려 건넌 때와 차와 닿은 횟수 세기
node tools/checks/horn.mjs                                 # 브라우저 없이 차와 버스 앞을 막아 서서 멈추는지, 경적이 짧게에서 길게 울리는지, 비켜 주면 다시 가는지 보기 (끝줄 ok여야 함)
node tools/checks/lanes.mjs links                          # 브라우저 없이 차로 연결 검사: 막다른 차로·높이 튐·잘못된 차로에서 돌기 (0이어야 함). drive·fast는 달려 보고 겹침·속도, cost는 계산 시간
node --expose-gc tools/checks/lanesame.mjs merge 3000                          # 브라우저 없이, 주어진 git 판과 지금의 차로 망·교통을 나란히 돌려 차로는 바이트, 차는 걸음마다 같은지 보고 계산 시간을 견줌
node tools/checks/samepicture.mjs 5184 ultra 0,0 '[["street",0,0,0.6]]' 13,21   # 절약 스위치(render/savings.ts)를 켜고 끈 같은 프레임을 화소마다 견줌 (0이어야 함). ROUND=12는 한 자리에서 열두 방향
node tools/checks/nav.mjs 5184 0,0 t1                       # 길찾기 경로
node tools/checks/crashdrive.mjs 5184 t1 high 4,0 straight,turns,alley 45   # 자동 주행 충돌 기록
node tools/checks/handling.mjs 5184 t1 low 2,-1 straight,turns,alley 40     # 차 다루기 장면
KTA_GPU=1 node tools/checks/gpuperf.mjs 5184 t1 ultra full still,stream    # 진짜 GPU 프레임 시간 (패스별 GPU ms, 구간별 CPU ms)
KTA_GPU=1 node tools/checks/firstvisit.mjs 5184 high 0,0 90               # 처음 접속(빈 셰이더 캐시) 뒤 화면이 멈춘 시간
H2=1 node tools/checks/pages.mjs web/dist 5184 &                          # Cloudflare Pages처럼 답하는 서버 (압축·캐시 규칙·HTTP/2)
H2=1 REPEAT=1 NET=50,20 node tools/checks/loadline.mjs 5184 high 0,0 t1   # 시작 시간표: 받은 파일·50 ms 넘는 멈춤·단계별 시간 (NET=Mbit/s,지연 ms)
KTA_GPU=1 node tools/checks/views.mjs 5184 t1 ultra views.json              # 목록에 적은 자리들의 사진 (고치기 전후 비교)
KTA_GPU=1 node tools/checks/flatcheck.mjs 5184 ultra                       # 조건문 양쪽을 다 도는 셰이더 찾기 (Windows, 0이어야 함)
DIST=<빌드 폴더> node tools/checks/levels.mjs 5184 t1 station,deck   # 주인공이 선 층(역·고가·거리)을 게임이 제대로 아는지: F·총알·경찰·목격자·폭발·가게·길찾기 (WRONG이 0이어야 함. 장면 walk,transfer,station,train,above,deck,reload,save, above는 tc -2,3)
node tools/checks/stationhalls.mjs                           # 브라우저 없이 지도의 모든 역을 지어 오류·메시 수·꼭짓점·충돌 상자 세기 (failed 0이어야 함)
node tools/checks/stationpage.mjs <폴더> [views.json]         # 역만 있는 가벼운 화면으로 역과 출입구 사진 (소프트웨어 렌더러에서 한 장 약 12초, 사람·거리 없음)
node tools/checks/streetpage.mjs <폴더> <views.json> [ix,iz]     # 거리만 있는 가벼운 화면으로 바닥·거리 시설 사진 (HOURS=13,21, 사람·차·가게 안 없음. views에 `tc`·`q`를 줄 수 있고, DIST=<폴더>는 빌드를 두고 다시 씀, BEFORE=<옛 빌드>는 `_before` 짝을 같이 찍음, SIZE=1200x675. 노출이 앞 장면에서 이어지니 밝기는 HOURS 순서가 같은 것끼리만 견줌)

node tools/checks/signcheck.mjs 0,0,1                       # 간판이 달 수 있는 벽에만, 창과 서로를 가리지 않고, 다시 와도 그대로인지 (브라우저 없이 10초, 모두 ok여야 함. EG=1 예시, LIST=office 그 종류의 출입구 자리)

node tools/checks/alleydress.mjs -1,-1,1                     # 골목 소품·벽·바닥 배치 (브라우저 없이. 차 다니는 띠에 든 물건과 다시 지어 달라진 구역이 0이어야 함)
node tools/checks/alleypage.mjs <폴더> views.json -1,-1      # 골목만 있는 가벼운 화면의 사진 (HOURS=13,20, X='&noalleydress'로 끈 모습)
node tools/checks/slopecheck.mjs 2,-1,1                      # 비탈에서 벽에 붙은 간판·셔터·외벽 부품이 벽을 따르는지 (브라우저 없이 5초, 고친 뒤 모두 >0.3 m가 1.2 % 이하)
node tools/checks/streamcut.mjs 5173 -3,7                     # 하천 위 거리가 구간마다 열려 있는지 화면 픽셀로 봄 (가까이 1 m 창·멀리 4 m 창, 이동 직후 몇 프레임 만에 열리는지. 끝줄 ok여야 함. -1,-2는 불광천·홍제천, -4,2는 안양천)
node tools/checks/mallcheck.mjs                               # 애겸타워 쇼핑몰: 모든 층의 가게·문·에스컬레이터·승강기에 걸어서 닿는지, 짓는 한 걸음의 시간 (브라우저 없이 1분, 끝줄 ok여야 함)
node tools/checks/carheights.mjs                              # 차가 그려지는 높이와 그 자리에 그려진 노면을 전체 지도에서 비교 (브라우저 없이 약 40초, wasm을 먼저 다시 빌드). 차로·주차·뜀은 0, 교차로 안 연결 20점(16곳)과 바닥판 밑면 없음 2점은 알려진 것이니 이보다 늘지 않는지 봄
node tools/checks/streamsteps.mjs                             # 하천을 짓는 한 걸음마다 걸리는 시간 (브라우저 없이. 3 ms 넘는 걸음 수로 끝남, 기계가 바쁘면 몇 개가 넘을 수 있음. 한강에 맞춰 자르는 걸음은 재지 않음)
```

- `KTA_GPU=1`이면 진짜 그래픽 카드로 창을 띄워 그립니다(내 PC). 없으면 소프트웨어 렌더러입니다.
- `KTA_ADAPTER=0,<AdapterLuid>`를 붙이면 다른 그래픽 칩(내장 그래픽)으로 그립니다. 번호는 `HKLM:\SOFTWARE\Microsoft\DirectX`에 있고 다시 켜면 바뀝니다.
- 결과는 `KTA_OUT` 폴더(없으면 시스템 임시 폴더의 `kta-checks`)에 저장합니다.
- `mergedoc.py`: `docs/implementation-plan.md` 병합 충돌을 절 번호 순서로 정리합니다.
