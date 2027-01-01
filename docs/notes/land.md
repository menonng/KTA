# 땅 높이, 한강, 하천, 공원, 계절·날씨, 북아현 비탈

`CLAUDE.md`의 '남은 일'에서 글자 그대로 옮겼습니다(2027-01-01). 적힌 날짜 뒤로 바뀐 것이 있을 수 있으니 코드와 견주어 봅니다.

### 한강 (2026-12-10 반영분의 나머지, `web/src/render/hanriver.ts`, `hantex.ts`, `riverground.ts`, `tools/world/river_geo.py`, `web/public/data/seoul.river*.{json,png}`)
- 물길(물 높이 -8.5 m)·둔치·한강공원 잔디·섬·다리(도로 다리, 당산철교, 한강철교)가 첫 화면 뒤에 지어집니다. 걸어서 물 위에 있게 되면 가장 가까운 둔치로 옮겨집니다. 다리는 건널 수 있습니다
- 강을 건너는 도로 다리는 한강공원 위에서 둑이 아니라 교각으로 섭니다(2026-12-24, 코어 `riverdeck.rs`, 화면 `render/riverdecks.ts`·`hanriver.ts`, 문서 (103)). 땅은 공원 높이 그대로이고 상판 높이는 코어가 정하며(`Levels`, 상판은 옆으로 수평), 그 다리에서 이어지는 접속 고가·램프도 함께 풉니다. **강 다리의 상판은 `overpass.ts`가 아니라 `hanriver.ts`가 그립니다.** 그 위에 서는 것은 `onDeck(x, z, pad, except, at)`에 발 높이를 줍니다. 교각은 `river_piers()`, 다리 목록은 `river_decks()`입니다. 검사 `LAND=web/public/data/seoul.terrain.bin examples/riverdecks`(어긋난 이음매와 모자란 여유가 0이어야 함). 물가 계단은 보이기만 합니다
- 짓지 않은 것: 서강·양화·한강·동작대교의 아치, 잠수교와 분수, 한강철교의 나머지 선로 3개, 샛강의 물. 수영·보트·차가 물에 빠지는 처리는 2026-12-11에 들어왔습니다(아래 '자유도 A')
- 마포대교 남단 보도 경사로 (790, 3121)는 물 위에서 끊긴 토막으로 보입니다. 밤에 가로등이 물에 비친 빛줄기가 높은 데서 보면 물 위에 선 막대처럼 보입니다. 둔치 정점이 약 30만 개라 줄여야 합니다
- 차를 몰아 다리를 건너는 시험과 전체 지도 시험은 하지 못했습니다(장애물 검사로 대신)

### 하천 (2026-12-23, 코어 `channel.rs`, `web/src/render/streams.ts`, `web/public/data/seoul.streams.json`, 문서 (102))
- 도림천·불광천·홍제천·안양천 17.8 km가 거리보다 낮게 파여 있고 산책로와 계단으로 걸어 내려갑니다. **타일이나 역 출구를 바꾸면 `examples/stream_dump` → `tools/world/streams_geo.py` → `examples/streamcheck <타일 폴더> seoul web/public/data/seoul.streams.json`(물길 안 건물 0) → `examples/levelwalk`를 다시 돌립니다.** 검사 도구는 하천을 기본으로 불러옵니다(`STREAMS=off`로 끔). 끄기 `?nostreams`, 디버그 `__kta.streams.stats/buildNow`
- 샛강·구파발천·창릉천·난지천은 2026-12-24에 넣었습니다. 남은 것: 안양천 하구, 다시 오르지 못하는 계단 1곳(-3581, 4827), 신도림역 임시 상자가 물길 바닥에 닿는 곳. 홍제천·불광천은 브라우저 화면으로 보지 못했습니다

### 공원·녹지 (2026-12-11 병합, `web/src/render/parks.ts`, `web/public/data/seoul.parks.json`, `tools/world/park_osm.py`, `crates/kta-core/examples/park_geo.rs`, 문서 (48))
- 타일에는 학교 부지 밖 공원이 없어서, 공원·숲·잔디를 따로 만든 자료(250 m 구역 1,608개)로 그립니다. OSM 공원 1,103곳 가운데 495곳(나머지는 대부분 타일 밖)과 숲·잔디·놀이터 등 1,595개 영역입니다. 플레이어 근처 구역만 짓고 멀어지면 내려놓습니다. 벤치·가로등·퍼걸러·정자·운동기구·놀이터·울타리와 나무 줄기는 충돌합니다
- 다른 층이 그리는 곳(학교, 아파트 단지, 한강공원, 광장, 청계천, 덕수궁, 애겸타워 앞 숲길 들머리)은 자료에서 뺍니다. 그래서 **단지나 학교 자료를 다시 만들면 `park_osm.py` → `park_geo`도 다시 돌립니다.** `lanecheck`·`drivecheck`에 `PARKOBS=<park_geo가 낸 상자 파일>`을 붙이면 공원 장애물을 넣고 검사합니다(넣기 전과 결과 같음, 0.080회/km)
- 공원 이름은 가상입니다(`docs/brand-bible.md` 3.8). 디버그: `__kta.parks`
- 남은 것: 땅 높이가 하나라 산(안산·와우산)은 평평한 숲입니다. 숲 나무는 교차 카드라 가까이서 납작합니다. 시설 위치·개수·나무 간격·잔디 색은 규칙으로 정한 추정이고(OSM에 점이 있는 시설만 실제 위치), 마른 잔디가 누렇게 보입니다. 공원 안 행인·앉기·움직이는 기구 없음. 공원 가로등은 땅을 비추지 않아 밤에 아주 어둡습니다. 실제 GPU에서의 프레임 시간은 재지 못했습니다

### 고도차 (2026-12-17, `web/src/render/terrain.ts`·`terrainground.ts`, 코어 `terrain.rs`, `tools/world/terrain_geo.py`, 문서 (51))
- 물리·코어는 평평한 지역 좌표 그대로이고 **화면만 세로로 휩니다.** three.js 셰이더 청크(`project_vertex`·`worldpos_vertex`)를 고쳐 모든 정점을 W만큼 올립니다(프로그램 수 늘지 않음). 거리(y ≥ -2)는 T, 깊은 지하는 Tu(150 m 흐림, 단 40 m 흐린 T와 T+0.5보다 높지 않음), 그 사이는 선형 띠입니다. 건물·랜드마크·옥상 소품은 받침 하나로 통째로 들고(`ktaPad` 속성, 코어 `set_terrain`), 지붕 물리는 `h + 받침 - T`입니다. 받침은 코어가 정합니다: 길을 보는 벽은 0.1 m, 그 밖의 벽은 1.0 m까지만 묻힙니다(2026-12-22, `terrain.rs` `SINK_STREET`·`SINK_BACK`, 문서 (88), 검사 `examples/seatcheck.rs`). 화면은 `padOf(윤곽)`·`game.pad_at(x, z)`로 같은 값을 읽습니다. **벽에 다는 것은 T가 아니라 받침을 따르게 합니다**(간판은 `terrain.ts` `wallLift`). 벽에 문을 내는 층은 깊이 가림판을 쓰지 않고 `render/openings.ts` `setOpening`(한 번에 12곳)으로 외벽 화소를 버립니다. 2.8 m 넘는 내리막 쪽 벽은 가게 정면이 있는 아래층으로 그리고, 그보다 낮은 벽 밑에는 기초 벽(`render/plinths.ts`, 코어 `World::plinths`, 현장 타설 콘크리트·화강석 쌓기 두 텍스처)이 땅까지 내려갑니다(문서 (57)). 지도 밖 지평선 채움 상자(`world.ts` `buildSkylineFiller`)는 T 90 m 넘는 곳이나 15 % 넘는 비탈에 세우지 않습니다
- 카메라·조명은 그리는 동안만 W만큼 올렸다 내립니다(`liftDuring(renderer)`). 절두체 컬링·`Vector3.project`·조준(`play.ts` `aimBent`)은 휜 화면에 맞췄습니다. 손으로 쓴 ShaderMaterial은 `#include <kta_warp_vertex>`와 `ktaMV(position)`/`ktaBend(w)`를 쓰고, 카메라와의 거리는 `cameraPosition` 대신 `ktaCam`(지역 카메라)으로 잽니다. **새 셰이더를 쓸 때 이 둘을 지킵니다**
- 긴 변(xz 8 m 넘고 T가 직선에서 2 cm 넘게 벗어나는 변)은 장면에 더해질 때 자동으로 나눕니다(`Object3D.add` 훅, 첫 40프레임 뒤에는 프레임당 6 ms). 움직이는 것·인스턴스·스킨·받침 메시는 나누지 않으니, 크고 평평한 것을 행렬로 옮겨 그리면 직접 `splitLong`을 부릅니다
- 높이 자료는 국토지리정보원 1:5,000 수치지형도의 등고선(N3L_F001)·표고점(N3P_F002)입니다(2026-12-17 사용자 제공, 새 판 R21과 옛 판 2015001 두 벌, 문서 (57)). 등고선이 닿지 않는 한강 물 위와 서울 밖 일부만 GEDTM30(CC BY 4.0)으로 채웁니다. 공공누리 유형은 확인하지 못했습니다(`docs/licenses.md`)
- 다시 만들기(원자료 SHP·10 m 격자는 커밋 금지): `python3 -I tools/world/contour_dem.py <출력 접두어> --like <GEDTM30 10 m json> --new <새 판 폴더> --old <옛 판 폴더> --fill <GEDTM30 접두어>`(약 11분, scipy·pyshp·pyproj 필요) → `python3 -I tools/world/terrain_geo.py web/public/data seoul <출력 접두어>`(기준 높이 기본 9.6 m). 원본 좌표는 EPSG:5174(Bessel)이고 PROJ로 WGS 84로 옮깁니다. 끄기 `?flat`, 디버그 `__kta.terrain.T/W/slope/split/near/hide`
- 한강 가(2026-12-23, `tools/world/river_banks.py`, 문서 (103)): 강에서 220 m 안을 0으로 누르던 것을 되돌렸습니다. 0은 물과 한강공원뿐이고, 강변북로·올림픽대로·여의도 윤중로(해발 15.7 m)와 다리가 땅을 정합니다. **`terrain_geo.py`는 이제 `--out <land.bin>`으로 내고, 위의 `--patch-railland`(land.bin에) → `examples/landways` → `river_banks.py lay` 순서로 `seoul.terrain.bin`을 만듭니다**(`lay` 뒤에 `--patch-railland`를 돌리면 다리 끝이 깎입니다). 강변의 도로·타일·`seoul.riversdf.png`를 바꾸면 `landways`와 `lay`를 다시 돌립니다. `lay`는 강 가까운 간선의 가파른 곳도 고릅니다(`ease`, 간선 5.5 %·3차로급 8 %까지). `terrain.bin` 끝의 'RIVR' 비트는 들어 올린 다리 밑에서 물을 제 높이에 두는 표시이고 코어는 읽지 않습니다. 다리 길의 T는 6.4 m를 넘기지 않습니다(물 높이를 되돌릴 수 있는 한도 6.5 m)
- 한계: 물리가 평평해서 축대·절벽 같은 끊긴 높이가 없고 계단길은 경사로로 걸립니다. 비탈에서 건물 오르막 뒤쪽은 최대 1 m쯤 땅에 묻히고 큰 건물 밑 기초 벽은 20 m를 넘기도 합니다. 움푹한 길 밑의 역은 길을 따라 기웁니다. 언덕 위 대합실은 띠 안에서 최대 2배까지 높아질 수 있습니다. 실제 GPU 프레임 시간은 재지 못했습니다

### 계절·날씨 (2026-12-11, `web/src/sim/climate.ts`, `render/environment.ts` `setAir`, `render/weather.ts`, `render/surface.ts`, `tools/climate/`, 문서 (49))
- 게임에 날짜가 있고(새 게임은 실제 오늘, 게임 하루마다 7일), 날씨는 서울 평년값(기상청 한국기후표 1991~2020)을 따르는 시간의 함수 하나에서 나옵니다. 구름양·강수 세기·눈 비율·기온·바람·안개·미세먼지·황사·뇌우가 연속 값이고, 땅은 젖음·물웅덩이·적설·빙판을 기억합니다. 해의 길도 날짜를 따릅니다
- 날씨에 반응하는 것을 새로 만들면 `main.ts`의 `climate`(`climate.air`, `climate.ground`, `climate.season`, `climate.ahead(h)`)를 읽습니다. `env.weather`(맑음·흐림·비·눈 네 가지)는 옛 코드용 요약일 뿐입니다. 노면 셰이더는 `SURFACE`의 `uWet`·`uPuddle`·`uRain`·`uSnow`·`uSnowRoad`를 씁니다
- 기후 표나 생성식을 고치면 `node --experimental-strip-types tools/climate/calib.mts 30 12`로 `FIX`를 다시 구해 넣고 `check.mts 30 5`로 평년값과 견줍니다(`FIX`를 1과 0으로 되돌린 뒤 돌립니다)
- 키: F7 날씨 고정(한 바퀴 돌면 자동), F8 다음 계절. 디버그: `__kta.climate.state()`, `.date(m, d)`, `.season(s)`, `.forecast(h, step)`, `.strike()`, `.snap()`(화면이 공기를 바로 따라감: 촬영용), `__kta.setWeather(w)`. 촬영: `scratchpad/climate/run.sh <dist> <tag> [quality] [장면,…]`
- 날씨가 사람·소리·주행에 닿는 곳은 `sim/weatherlife.ts` 하나입니다(2026-12-17, 문서 (55)). 접지 `TRACTION`, 행인 수 `crowdFactor`, 우산 `umbrellaShare`, 옷 세트·체감온도 `DressClimate`가 모두 추정값 표입니다. 행인 옷은 cold/warm 두 옷장(`clothes.ts` `CROWD_SETS`, 16열 아틀라스)이고, 소리는 합성(`audio/weathergen.ts`, 워커에서 만듦)이라 들어 보지 못했습니다. 휴대폰 날씨 앱 '하늘기별', 설정의 달력 속도·날씨 고정이 있습니다. 디버그: `__kta.seasonLife.state()`, `.brake(kmh, 접지)`, `crowdWear.stats()`, `npcNear(n)`
- 나무·잔디·공원·단지·한강 둔치는 날짜를 따릅니다(2026-12-17, `sim/phenology.ts` 날짜표, `render/seasonveg.ts` 셰이더 패치, 문서 (60)). 새 나무·잔디 재질은 `vegCards`·`vegGround`·`vegTint`로 계절에 넣습니다. 11월 28일은 예전 그림과 같게 맞춰 두었습니다. 디버그 `__kta.veg()`
- 차 지붕·보닛·앞유리, 벤치·볼라드·실외기·차양·간판 상자 윗면, 가드레일, 전선(절반)에 눈이 쌓입니다(2026-12-18, `render/topsnow.ts`, 문서 (65)). 셰이더 청크 두 개의 글자만 바꾸고 재질은 유니폼으로 참여하므로 프로그램이 늘지 않습니다. **눈을 받을 새 바깥 재질은 `snowTop(m)`을 붙입니다**(실내·역 재질에는 붙이지 않습니다). 차도 가장자리에는 치운 눈 더미 띠가 생기고(`world.ts` 노면 `snowMask`), 영하 가까이에서는 주인공과 카메라 가까운 행인 40명의 입김이 보입니다(`render/breath.ts`, 시작 20초 뒤 처음 추울 때 지음). 눈 오는 낮은 푸른 회색·낮은 대비로 보정합니다(`environment.ts` `TINT_SNOW`). 디버그 `__kta.winter()`
- 남은 것: 날리는 꽃잎, 공원·단지 나무 밑 낙엽, 버드나무·줄기 위 눈, 종별 잎 모양, 강풍 간판 흔들림, 샌들·치마·민소매. 공원 바닥(잔디 재질)의 눈, 눈 오는 낮에 가로등 켜기, 입김의 실제 입 위치(뼈가 아니라 발 높이 + 1.5 m), 구름 그림자, 미세먼지 월평균(추정값), 눈 녹는 속도(추정). 실제 GPU에서 하늘 LUT 다시 굽기의 끊김은 재지 못했습니다

### 북아현동 시범 구역 (2026-12-17, 코어 `hill.rs`, `web/src/render/hillside.ts`·`hilltex.ts`, `web/public/data/seoul.hillside.json`, `tools/compare/`, 문서 (52))
- 북아현동 113 일대 300×300 m(지역 x 2850~3150, z -600~-300)에만 작은 단차가 물리까지 있습니다. 작은 집(높이 16 m·면적 400 m² 이하)은 자기 마당 단 위에 앉고(받침을 `terrain.ts` `padOverride`로 덮어씀), 단 둘레의 축대는 코어 벽(`contact::WALL`)입니다. 가파른 생활도로(12 % 이상 14 m 넘게) 옆에는 수평 디딤판 계단길(중심선에서 2.4~3.5 m), 길에는 돌블록 포장·노랑검정 과속방지턱이 있습니다. 구역 밖은 그대로입니다
- 걷기는 `climb.ts` 표면 제공자(단: 서기·밀어내기·난간, 디딤판: 0.45 m 단 오르기)이고, 코어는 `World::hill_top`으로 소품·행인 높이를 맞춥니다. 시범 구역을 넓히거나 옮기면 json의 `box`와 `flat` 앞 네 값을 함께 고칩니다. 끄기 `?nohill`, 디버그 `__kta.hill.stats/top/list/buildNow`
- 차로와 겹치지 않게 생활도로는 max(폭/2, 2.2)+0.1 m를 마당에서 비우고, 디딤판이나 마당 위에 세워진 주차 차량은 불러올 때 치웁니다(`Hillside.unpark`). `lanecheck`·`drivecheck`에 `HILL=web/public/data/seoul.hillside.json`을 붙이면 시범 구역을 넣고 검사합니다(넣기 전과 drivecheck 0.080회/km 같음, lanecheck 막힌 표본 +5)
- 같은 자리 비교: `node tools/compare/compare.mjs <config.json> --port <p> --out <dir>`(예시 `tools/compare/example.json`). 참고 사진·영상 프레임은 스크래치패드에만 둡니다
- 남은 것: 영상의 정확한 촬영 지점은 찾지 못했고 비교는 '비슷한 자리'입니다. 녹청 기와 모임지붕(지붕 색은 셰이더 무작위라 녹색은 약 10 %), 옥상 증축, 변압기 전주는 하지 못했습니다. 집 받침이 들리면 벽에 붙은 간판·근경 키트가 조금 어긋날 수 있습니다. 실제 GPU 프레임 시간은 재지 못했습니다

### 멀리 있는 들과 숲 (2027-01-01, `render/wildground.ts`, `tools/world/wildground.py`)
- 공원과 빈터는 380 m 안에서만 지으므로 그 밖의 산과 들은 도시의 포장 무늬로 보였습니다. 지도 전체의 땅 종류를 12 m 칸으로 줄인 `seoul.wild.binz`(62 KB)를 첫 화면 뒤에 읽어 땅 셰이더가 풀·숲·흙·물을 칠합니다. 숲 옆 260 m 안에서 집과 길에서 먼 땅은 '들'로 칩니다
- `parks.json`·`plains.json`이나 지도 타일을 바꾸면 `python tools/world/wildground.py <mapdump> web/public/data/seoul`을 다시 돌립니다
