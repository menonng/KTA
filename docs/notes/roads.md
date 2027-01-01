# 차도, 차선, 고가·램프, 철도, 교통, 운전, 주차, 길찾기, 버스

`CLAUDE.md`의 '남은 일'에서 글자 그대로 옮겼습니다(2027-01-01). 적힌 날짜 뒤로 바뀐 것이 있을 수 있으니 코드와 견주어 봅니다.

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

### 길찾기 (2026-12-19, `web/src/sim/nav.ts`·`navhook.ts`, `render/navmarks.ts`, 문서 (81))
- 지도 화면에서 누르면 목적지, 단추로 자동(모두 견줘 가장 빠른 길)·도보·차(앞뒤 걷기 포함)·대중교통(걷기 + 지하철 또는 버스). 버스 구간은 길가 정류장 사이를 차로로 짜고, 탄 버스를 그 길로 보냅니다(문서 (85)). 도보는 길 중심선 그래프(고속·전용도로·중앙버스차로 제외), 차는 교통 차로 그래프, 지하철은 `LINE_SEQ`·`LINE_BRANCH`(한 역 2분, 환승 4분)와 `station.stops`·출구 위치입니다. **새 노선·역을 더하면 길찾기도 이 표를 씁니다.** 휴대폰 앱의 `setWaypoint`도 따라갑니다. 디버그 `__kta.nav.go(x, z, mode)/state/graph/clear`
- 남은 것: 보도·횡단보도를 모르는 도보 경로, 환승 통로 길이·배차 시간, 버스와 지하철을 섞은 길, 음성 안내

### 버스 걸어 타기 (2026-12-10 반영분의 나머지, `web/src/sim/busride.ts`, `render/busshell.ts`, `render/traffic.ts`)
- 정류장에 선 버스의 열린 문으로 걸어 들어가 타고, 다음 정류장에서 걸어 내립니다. 키·페이드 없이 세계 좌표 위의 움직이는 바닥으로 처리합니다(지하철처럼 지도 밖 방으로 옮기지 않습니다). 앞문 단말기에서 승차, 가운데 문 단말기에서 하차가 티마니 카드로 찍힙니다(`main.ts`의 `busRide.onTap`). 안에서 E로 앉고, 운전석 옆에서 F로 빼앗습니다. 디버그: `__kta.bus`
- 길가 정류장은 플레이어가 타고 있거나 9 m 안에서 기다릴 때만 섭니다. 승객은 타고 내리지 않습니다
- 좁은 차 안이라 3인칭 카메라가 주인공·옆 승객에 가려지는 때가 많습니다. 내린 뒤 1~2초는 카메라가 버스 안에 남습니다. 급정거 때 몸이 쏠리지 않습니다
- 중앙차로 쉼터 유리벽이 가운데 문 앞을 막는 정류장이 있습니다(쉼터 모델 문제). 마을버스(0.84배)는 화면으로 시험하지 않았습니다. '승차입니다/하차입니다' 음성은 없습니다
- 시험은 초당 0.6~2.7프레임의 소프트웨어 렌더러에서만 했습니다. 60프레임에서 타고 내리는 느낌은 사용자 확인이 필요합니다(`scratchpad/busride/scripts/bus-test.mjs` 방식)

### 골목과 마당의 아스팔트 (2027-01-01, `render/lanefield.ts` `kLaneRoad`)
- 덧씌운 자리를 노이즈의 섬으로 그렸더니 위에서 보면 대리석 무늬 같았습니다. 이제 네모나게 잘라 메운 자리(`kCutPatch`, 11 m와 5.5 m 칸)이고 가장자리에 메움 줄이 있습니다. 얼룩과 먼지는 옅게 했습니다
