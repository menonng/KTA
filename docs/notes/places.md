# 종로·시청, 아파트 단지·주유소·쓰임새 시설, 대학 캠퍼스

강남·잠실(지도 동남쪽)은 `docs/notes/southeast.md`에 있습니다.

`CLAUDE.md`의 '남은 일'에서 글자 그대로 옮겼습니다(2027-01-01). 적힌 날짜 뒤로 바뀐 것이 있을 수 있으니 코드와 견주어 봅니다.

### 종로·시청 (2026-12-09 일부 반영, `props.rs` `Downtown`, `render/plazas.ts`)
- 청계천: 물길과 석축은 보이기만 합니다(`render/cheonggye.ts`). 산책로를 걸을 수 있게 하고 행인이 물길 위에 뜨지 않게 하기
- 세종대로: 화면에서는 중앙버스차로를 없앴지만 교통 시뮬레이션은 아직 그 차로를 버스 전용으로 봅니다
- 랜드마크: 광화문, 세종문화회관, 교보빌딩, 종로타워. 최근 건축물은 신청사처럼 단순형으로
- 중앙버스차로는 모두 일반 아스팔트에 파란 실선 한 줄(일반 차로 쪽)·노란 선(맞은편 쪽)으로 그립니다(2026-12-11). 사진으로 본 종로·양화로·통일로(서울역~서대문)·한강대로(서울역~삼각지)가 모두 회색이었고 나머지 길은 그 넷을 따른 추정입니다. 붉은 포장인 길이 사진으로 확인되면 코어 `mesh.rs` `RED_BUS_STREETS`에 넣습니다. 길 목록: `examples/buslanes.rs`
- 중앙버스차로 옆(2026-12-18, 문서 (68)): 일반 차로와 버스차로 사이 OSM 폭이 남긴 빈 띠(10.5 m까지)는 아스팔트로 채우고(`mesh.rs` `median_fill`, 판정 `streets.rs` `median_gap`, 4 m 간격 표본), 그 자리 일반 차로 가장자리의 노란선은 흰 차선(빈 띠 0.8 m 이상) 또는 없음으로 바꿉니다(`lanes.rs`). 버스차로 옆 중앙 쪽 인도는 짓지 않고(`kerb.rs`), 중앙 정류장 섬은 버스차로 밖으로 가장 짧게 옮기되 일반 차로에 닿으면 원래 자리에 둡니다(`props.rs` `off_bus_lanes`). 검사: `examples/busoverlap.rs`(버스차로 위 솟은 바닥 표본, 0.51 → 0.16 %), `examples/roadsat.rs x z`(그 자리 도로와 단면)
- 광화문광장 나무 수(실제 약 5,000그루), 바닥분수 효과
- 종각 남동쪽 빈 땅: OSM에 건물 윤곽이 없음. 실제 상태 확인 필요

### 아파트 단지·주유소 (2026-12-11 병합, 코어 `complex.rs`, `web/src/render/complexes.ts`, `render/fuel.ts`, `web/public/data/seoul.complexes.json`·`seoul.uses.json`, 문서 (46))
- 단지 420곳(OSM 이름 있는 폴리곤 332, 군집 규칙 88)을 찾아 동 외벽을 시대별(70~80년대 판상·90~2000년대·2010년대 탑상·복도식)로 칠하고, 380 m 안에서 울타리·문주·경비실·주차·놀이터·나무를 짓습니다. 아파트 동의 1층 상점과 간판은 지웁니다. 이름은 가상 24개(`docs/brand-bible.md` 3.7)
- 주유소는 가상 상표 SQ에너지로 47곳(OSM 점 193곳 가운데)
- 다시 만들기: `tools/world/complex_osm.py` → `examples/complex_geo.rs`, `tools/world/uses_osm.py` → `examples/uses_geo.rs`. `lanecheck`·`drivecheck`에 `COMPLEXES=web/public/data/seoul.complexes.json`을 붙이면 단지를 지은 상태로 검사합니다. 디버그: `__kta.complexes.stats()`, `.list(x, z)`, `__kta.fuel.nearest(x, z)`
- 남은 것: 시대별 칠 색·배치 규칙은 추정이고 단지마다 사진과 맞춰 보지 않았습니다. 탑상 동이 어둡게 보입니다. 정문은 단지마다 하나, 나무 800그루 넘는 단지, 주유소 146곳 미배치. 다세대·빌라 세부는 '외벽·거리'의 다세대 줄을 봅니다
- 교회·성당·병원·의원·구청·주민센터·우체국·도서관·호텔·모텔·전통시장 아케이드는 2026-12-17에 넣었습니다(코어 `World::set_uses`, `web/src/render/uses.ts`, 같은 `seoul.uses.json`의 `restyle`·`sites`·`arcades`, 문서 (61), 이름 `docs/brand-bible.md` 3.11). 쓰임새가 외벽 칠을 고르고(957동), 1,031곳에 종탑·옥상 십자가·간판·차양·깃대(가운데 태극기)·조각상을, 시장 8곳 56구간에 아케이드 지붕과 좌판을 300 m 안에서 짓습니다. 끄기 `?nouses`, 디버그 `__kta.uses.stats/near/buildNear/views/arcs`. 경찰서·소방서는 `render/facilities.ts` 그대로입니다
- **외벽 색 고르기(`world.ts` FACADE `pr`)는 정수 해시입니다**(2026-12-17). 옛 부동소수 해시는 GPU마다 값이 달라(SwiftShader에서 24 %가 CPU와 다름) 색을 지정할 수 없었습니다. CPU 쪽 같은 식은 `examples/uses_geo.rs` `paint_pick`이고, 셰이더를 고치면 함께 고칩니다
- 남은 것(쓰임새): 병원·호텔·모텔 꾸밈이 멀리서 약하게 보임, 시장 골목 갈림목에서 아케이드 겹침, 타일에 건물이 없는 시장 63곳(망원 포함) 제외, 꾸밈 크기·칠은 추정
- `World::add_obstacles`의 상자 방향은 local x = (cos, −sin), local z = (sin, cos)입니다

### 무악대학교와 캠퍼스 (2026-12-17, 코어 `campus.rs` `World::set_campus`, `web/src/render/campus.ts`·`campustex.ts`, `web/public/data/seoul.campus.json`, `tools/world/campus_osm.py`, 문서 (58))
- 연세대·이화여대·서강대·경기대 서울캠 자리는 가상 대학 무악대학교의 연희·이화·서강·조양캠입니다. 홍예대학교는 그대로입니다. 대학·건물 이름과 근거는 `docs/brand-bible.md` 3.10에 있고, 새 이름은 거기에 먼저 올립니다. 게임 화면에 실존 대학 이름을 쓰지 않습니다(역 영문은 Idae·Seogangdae·Sukdae-ipgu·Hongdae-ipgu, 충정로 부기명은 '무악대 조양캠입구', `sim/stations.ts` `SUBNAME`)
- 코어는 캠퍼스 윤곽 안 건물 외벽을 캠퍼스별로 칠하고 랜드마크 자리의 타일 건물 7동을 메시·키트·소품에서 뺍니다(벽 충돌은 남김). 랜드마크(무악관·솔숲관·느릅관·잔디 마당·은행나무길 / 하늘골 복합관·정림관 / 돛탑·노고관·강마루관 / 이름 돌)는 클라이언트가 조각마다 420 m 안에서 짓고 620 m 밖에서 내려놓습니다. 돛탑·이름 돌 둘레는 공원 숲 나무를 비우므로(`parks.ts` `forestClear`) 캠퍼스는 공원보다 먼저 불러옵니다. 끄기 `?nocampus`, 디버그 `__kta.campus.stats/list/buildNear`
- 하늘골은 물리가 평평해 날개가 땅 위 9 m로 섭니다. 옥상 정원·경사로·대계단·참은 `climb.ts` 표면입니다. 자료를 다시 만들면(`python3 -I tools/world/campus_osm.py <OSM 폴더들> <site_dump 폴더> web/public/data --obs <상자 파일>`) `lanecheck`·`drivecheck`를 `PARKOBS=<상자 파일>`로 다시 돌립니다(2026-12-17 넣기 전과 같음, 0.080회/km)
- 남은 것: 조양캠(사진 없음)과 다른 대학 7곳은 외벽·이름 돌뿐입니다. 건물 안에 못 들어갑니다. 하늘골이 땅에 묻히지 않습니다. 지도 밖 대학 12곳은 이름만 있습니다. 실제 GPU 프레임 시간은 재지 못했습니다
