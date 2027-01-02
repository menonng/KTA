# 성능, 메모리, 그리기 절약, 그림자, 밤, 하늘, 후처리, 그래픽 설정, 지도 화면

`CLAUDE.md`의 '남은 일'에서 글자 그대로 옮겼습니다(2027-01-01). 적힌 날짜 뒤로 바뀐 것이 있을 수 있으니 코드와 견주어 봅니다.

### 시작 (2027-01-01)
- **코어의 시작 상태는 빌드 때 만듭니다.** `web/scripts/bakecore.mjs`가 Node에서 같은 wasm으로 지도를 다 세운 뒤 메모리 331 MB를 조각 39개(합계 103 MB, gzip)로 남기고, `index.html`이 워커로 받아 풀며 `src/corestate.ts`가 새 wasm 메모리에 넣습니다. 지도·역·wasm을 바꾸면 빌드할 때마다 저절로 다시 만들어집니다. 주소에 `tiles`·`noplans`·`nocore` 등이 있거나 조각을 못 받으면 예전처럼 브라우저가 계산합니다. **코어의 시작 순서(main.ts `setUp`, `set_terrain`, `settle_signs`)를 바꾸면 `bakecore.mjs`도 같이 고치고** `node --max-old-space-size=6000 tools/checks/bakedcore.mjs web/dist`로 두 결과가 같은지 봅니다
- **거리가 서는 순간 한 장을 먼저 그리고 덮개를 걷습니다**(main.ts `firstLook`). 사람·차·출구·간판·지도는 그 뒤입니다. 새 층을 시작 과정에 넣을 때 첫 화면에 꼭 필요하지 않으면 `render/afterstart.ts`의 `afterStart`(함수나 생성기)·`nearFirst`(가까운 것 먼저, 나머지는 칸마다)에 맡깁니다. 도구의 `teleport`·`shot`은 남은 일을 한꺼번에 끝냅니다
- 벽과 바닥은 셰이더가 준비될 때까지 몇 줄짜리 대신 재질로 그립니다(`render/standin.ts`, 늘 보기 `?standin`). 다른 물체는 전처럼 빠져 있습니다
- 첫 프레임 뒤 6~10.5초를 기다리던 층들은 이제 바로 차례로 들어옵니다(main.ts `inTurn`)
- 칸 솎기(`render/cellcull.ts`)는 96 m와 512 m 두 가지 칸을 쓰고, 꺼진 칸의 물체는 그리는 동안 묶음의 `children`에서 빠집니다. 그리는 도중에 `children`을 읽는 코드를 넣지 않습니다
- 높음은 그래픽 시간이 모자라면 필요한 해상도 단계로 한 번에 내려갑니다(main.ts `LADDER`, 54 %까지). 최상의 단계는 그대로입니다
- **WebGL 버퍼는 처음 묶은 용도로만 쓸 수 있습니다.** `pool.ts`가 색인 버퍼를 `COPY_WRITE_BUFFER`로 먼저 묶어 진짜 브라우저에서 모든 건물 벽이 사라졌고, `tools/softgl`은 이 규칙을 몰라 드러나지 않았습니다. **배포 전에 `node tools/checks/browserstart.mjs web/dist <폴더>`를 돌립니다**(1분, 오류가 있으면 종료 코드 1. `Q=ultra`, 드라이버가 느린 경우 `PAR=4000`)
- **셰이더 프로그램은 한 번에 몇 개씩만 드라이버에 보냅니다**(`render/programline.ts`). 브라우저는 WebGL 부탁을 한 줄로 처리하므로, 무거운 것 수십 개를 먼저 보내면 그 뒤의 짧은 물음 하나가 몇 초씩 기다립니다(첫 그림이 이것 때문에 4~5초 늦었습니다). 첫 그림 전에는 새 재질을 미리 컴파일하지 않습니다
- 후처리 프로그램이 준비될 때까지는 짧은 셰이더 하나로 화면을 마무리합니다(`post.ts` `plain`, 밝기는 본 화면과 맞춰 둠). `tonecurve.ts`의 값을 바꾸면 `LATER=45`로 찍은 두 화면(그대로, `&nogate`)을 견줍니다
- 첫 그림에는 카메라 앞에 있는 건물과 길만 짓습니다(main.ts `ahead`). 나머지 고리와 먼 스카이라인은 바로 뒤에 짓습니다. 구름 무늬는 `data/puffs.bin`에 미리 계산해 두었습니다(`node tools/checks/puffs.mjs`)
- 코어 조각은 되풀이되는 간격만큼 앞 값을 뺀 차이를 담아 103 MB에서 80 MB로 줄었습니다(`bakecore.mjs` `stepsOf`)
- 걸린 시간(2027-01-01, 이 컨테이너의 Chromium, 높음, 두 번째 접속, `DRAW=0 PAR=15`로 그리기를 뺀 값): 첫 그림 7.5초 → 1.8초, `loadMs` 12.6초 → 4.5초, 첫 프레임 13.4초 → 5.0초. 실제 기기의 시간은 F3의 `coverMs`·`loadMs`로 봅니다. 재는 도구는 `tools/checks/browserstart.mjs`이고 기다린 WebGL 호출을 적어 줍니다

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

### 하늘·낮 화면 (2026-12-11, `web/src/render/clouds.ts`, `environment.ts`의 `DAY`·`VIVID`, 문서 (47))
- 구름은 네 겹(권운, 중간 판=층적운·고적운·흐린 날 덮개, 지평선 적운 탑, 머리 위 적운)이고 실제 초 단위 시계로 천천히 흐릅니다. 무엇이 떠 있는지는 `cloudState`가 날씨와 시간으로 정합니다. 디버그: `__kta.clouds([적운, 판, 권운, 탑], [두께, 밑 어둡기, 판 종류])`
- 높음·최상의 낮만 더 밝고 선명하게 보정합니다(`DAY` 표). 사용자 화면에서 너무 밝거나 쨍하면 이 표를 고칩니다. 낮음·기본과 밤은 그대로입니다
- `__kta.shot`은 후처리(노출·채도)를 거치지 않습니다. 화면 색·밝기를 볼 때는 `__kta.frame(...)` 뒤 캔버스를 읽습니다(`scratchpad/aq360/tone.mjs` 방식)
- 구름은 땅에 그림자를 드리우지 않습니다(햇빛 세기는 구름양을 따릅니다). 해의 길은 날짜를 따릅니다(위 '계절·날씨'). 겨울에는 한낮에도 큰길이 그늘에 듭니다
- 캔버스 텍스처는 JS 힙 밖 메모리를 붙듭니다(2048×256 한 장 2 MB). 많이 만드는 것은 `render/bmtex.ts` `lazyCanvasTexture`(처음 보일 때 칠하고 업로드 뒤 놓음)를 쓰고, 생김새가 같은 재질은 `render/grounds.ts` `sharedMat`으로 같이 씁니다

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

### 지도 화면·그리기 절약 (2026-12-10 반영분의 나머지, `web/src/hud/worldmap.ts`, `render/station.ts` `PEEK`, `main.ts` `mapFrames`)
- 지도 화면(P)은 길·건물을 확대 단계별 512 px 래스터 타일에 한 번만 그려 두고 복사합니다. 타일 그리기는 프레임당 약 9 ms로 조각나고, 다시 그리기는 프레임당 한 번입니다. 지도가 열린 동안 3D는 가만히 있을 때 8프레임에 한 번, 조작 중에는 그리지 않습니다. 디버그: `__kta.map.open()`, `__kta.map.stats()`. 시험: `scratchpad/mapbench/bench.mjs`(전체 지도 자료를 지도 화면에만 넣은 페이지) 방식
- 지상에 있을 때 역 내부는 그 역의 계단 구멍이 90 m 안에 있을 때만 켭니다. 지하를 찍는 디버그 촬영은 `station.showAll`을 씁니다. 옥상에 오르면 이 거리가 발 높이 1 m마다 6 m씩 늘어납니다(`station.update`의 `up`, 자유도 B)
- 지하에 있을 때 지상 도시·한강·랜드마크 끄기는 2026-12-17에 했습니다(위 '지도·성능'의 `PlaceCull`). 하지 않은 것: 가벼운 지도에서도 JS 힙이 850 MB쯤인 원인 줄이기, 간판 구역(128 m)을 키워 그리기 호출 줄이기

- 지도에 보이는 공원·철길·터널·노선·역 이름·캠퍼스·주유소 등은 `web/src/hud/maplayers.ts`가 각 층에서 받아 그립니다(2026-12-23, 문서 (98)). **지도에 보여야 할 새 층(하천 등)을 만들면 여기에 넘깁니다.** 디버그 `__kta.map.stats().layers`

- 기관·단지 이름은 하나씩만 씁니다(2026-12-23, 문서 (100)). `seoul.uses.json`이나 `seoul.places.json`을 다시 만들면 `python3 -I tools/world/public_names.py <OSM 폴더> web`을 돌립니다(`seoul.names.json`·`seoul.dongs.json`). 단지를 다시 만들면 `examples/housing`으로 봅니다. 동 이름은 `dongAt`(행정동 경계)이고, 불러오기 전에 필요하면 `loadDongs`를 기다립니다

### 가로 소나무의 솔잎 (2027-01-01, `sim/phenology.ts` `tree`, `render/seasonveg.ts` `k == 5`)
- 소나무는 상록이라 `leaf: 0`(카드에 그려 둔 솔잎만)이었는데, 가는 솔잎은 밉맵에서 알파가 0.5 아래로 떨어져 20 m만 떨어져도 맨가지가 됐습니다. 솔잎 다발 셰이더는 `A.w > 0.003`일 때만 돌아서 한 번도 그려지지 않았습니다. 이제 `leaf: 1`이고, 멀어질수록 바늘을 굵게(`fw * 4.0`) 그립니다. 숲 카드(격자 50×75)는 그림의 솔잎을 그대로 씁니다
- 소나무 때문에 겨울에 그림자 셰이더가 하나 더 생기지 않도록 `leafy`에서 소나무는 셈하지 않습니다(그림자는 그려 둔 솔잎만)

## 실제 그래픽 카드에서 연결이 끊김, 바닥이 안 나옴 (2027-01-02, 사용자 기기 9600X + RX 9070 XT, Chrome)

컨테이너에서는 둘 다 재현되지 않습니다(GPU 없음). 사용자가 지난 배포 주소(`<해시>.kta-245.pages.dev`, 커밋의 check-runs 요약에 있음)를 차례로 열어 좁혔습니다. 이 방법을 다시 씁니다.

- **연결 끊김**("Web page caused context loss and was blocked", 기본 화질은 괜찮음): 창문 안 방 셰이더 `kRoom`(`world.ts`)에서 서 있는 사람 모양을 지운 배포(1d96b3ca)부터 끊겼습니다. 그 모양을 코드에 되돌리고 유니폼 `uKtaFolk`(늘 0)로 꺼 두니 최상에서 다시 뜹니다(사용자 확인). 왜 덜어 낸 쪽이 끊기는지는 모릅니다. **`kRoom`의 그 갈래를 지우지 않습니다**
- **바닥이 안 나옴**(`useProgram: program not valid`, 사용자 콘솔 `__kta.broken()`: "FRAGMENT shader texture image units count exceeds MAX_TEXTURE_IMAGE_UNITS(16)"): 주 지면 프로그램의 조각 셰이더가 텍스처 17개를 썼습니다(지면 12 + envMap·tKtaLamps·tKtaBeams·dfgLUT + directionalShadowMap). Mesa(softgl)는 안 쓰는 `tBusText`를 덜어 내 16으로 통과해 여기서는 보이지 않았습니다. three의 `dfgLUT`를 계산식으로 바꿔(`render/dfg.ts`, 모든 조명 재질에서 한 장 덜어 냄) 16이 됐습니다. 경찰 헬기 탐조등(`policegear.ts`)의 그림자도 뺐습니다(켜지면 `spotShadowMap`이 하나 더 붙음). **여유는 0입니다: 지면에 텍스처를 더하거나 그림자 있는 조명을 더하려면 먼저 하나를 합쳐 덜어야 합니다**(후보: `tTrackN`+`tTrackF`, `tStreet`+`tDowntown`, `tKtaLamps`+`tKtaBeams`). 세는 법: 콘솔에서 `__kta.samplers()`(링크된 것), `__kta.broken()`(링크에 실패한 것과 드라이버의 말)
- 실내 질감 `hkStuff`의 `fwidth`를 조건문 밖으로 뺀 것은 원인이 아니었지만 그대로 둡니다. 새 셰이더에서 미분·`texture()`는 반복문뿐 아니라 조건문 안에서도 쓰지 않습니다
- 차단된 뒤에는 `chrome://restart`를 해야 다시 시험할 수 있습니다
