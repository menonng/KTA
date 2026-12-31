# 라이선스 목록

| 대상 | 출처 | 라이선스 | 의무 |
|---|---|---|---|
| 지도 데이터 (`data-src/osm/hongdae.osm`, 중구는 `tools/world/fetch_region.py`로 받는 `junggu.osm`, `web/public/data/*`) | © OpenStreetMap contributors | ODbL 1.0 | 게임 화면에 출처 표기(HUD 오른쪽 아래), 가공한 데이터베이스를 배포하면 ODbL로 공개 |
| 건물 윤곽·높이·층수 (`data-src/gis/hongdae_buildings.tsv`, `junggu_buildings.tsv`, 지도 범위로 자른 것) | 국토교통부 GIS건물통합정보 (AL_D010_11, 2026-11-09 기준) | 공공데이터포털 표기: 이용허락범위 제한 없음 | 출처 표기 유지. 원본 SHP(140MB)는 저장소에 넣지 않음 |
| 건물 보정표 (`tools/world/mapcheck/seoul.buildings.json`: 넣을 건물 윤곽·높이, 뺄 건물 자리, 고칠 높이. 이 표로 고친 지도 타일도 해당) | © OpenStreetMap contributors. Overture Maps 2026-12-16.0 배포본(OSM 2026-11-29 시점)에서 OSM 출처 행만 골라 씀. 뺄 건물은 OSM 공사장·주거지 구역과 아래 Sentinel-2 사진으로 판정. 캠퍼스 14동과 교육청의 층수는 학교 누리집·서울시 고시·보도에서 확인한 사실 | ODbL 1.0 | OSM 출처 표기에 포함. 가공한 데이터베이스는 ODbL로 공개(파일 안 `_doc`). 받은 원본은 저장소에 넣지 않음 |
| 빈터 바닥 자료 (`web/public/data/seoul.plains.json`, `tools/world/mapcheck/`) | © OpenStreetMap contributors(토지 이용·주차장·운동장·연못·공사장) + Copernicus Sentinel-2 L2A(2018~2026년 장면, AWS `sentinel-cogs`)로 잔디·나무·맨땅·포장을 나눈 것 | ODbL 1.0, Copernicus 자료는 무료·자유 이용(출처표시) | OSM 출처 표기에 포함. "Contains modified Copernicus Sentinel data 2018–2026" 표기(파일 안 `_doc`과 이 줄). 원본 영상은 저장소에 넣지 않음 |
| 건물 대조에만 쓴 자료 (게임에 넣지 않음) | East Asian Buildings / CLSM 건물 윤곽(Overture 배포본, 2020년 무렵 영상) | CC BY 4.0 | 있음·없음 대조에만 쓰고 윤곽·높이는 게임 자료에 넣지 않음 |
| 가로수 위치·수종 (지도 바이너리에 그루별로 들어감) | 서울특별시 「서울시 가로수 위치정보」 2026 (data.seoul.go.kr OA-23040) | 공공누리 제4유형: 출처표시 + 상업적 이용금지 + 변경금지 | 출처 표기 유지. 원본 XLSX와 추출본은 저장소에 넣지 않음(`tools/asset-pipeline/fetch_trees.sh`). 상업적으로 배포하려면 이 데이터를 대체해야 함 |
| 점포 업종·위치·층 (`data-src/biz/hongdae_stores.tsv`, `junggu_stores.tsv`, 지도 범위로 자른 것) | 소상공인시장진흥공단 「상가(상권)정보」 (공공데이터포털) | 공공데이터포털 표기: 이용허락범위 제한 없음 | 출처 표기 유지. 실제 상호는 업종을 가르는 데만 쓰고 게임 화면에는 지어낸 이름만 냄. 상업 배포 전에 표기를 다시 확인 |
| 행정동별 시간대·연령대 인구 (`web/src/data/regions.json`에 집계값만) | 서울특별시 「서울 생활인구(내국인)」 2025-11 (data.seoul.go.kr OA-14991) | 공공누리 제1유형: 출처표시 | 출처 표기 유지. 원본 CSV는 저장소에 넣지 않음 |
| 매장 위치 2곳 좌표 | Nominatim(OpenStreetMap) 지오코딩 | ODbL 1.0 | OSM 출처 표기에 포함 |
| 구 경계(영등포구·용산구·은평구·마포구, `tools/world/extent.json`, `world.json` districts) | OpenStreetMap 경계 관계(Nominatim으로 받음, `tools/world/extent.py`) | ODbL 1.0 | OSM 출처 표기에 포함. 받은 원본 JSON은 저장소에 넣지 않음 |
| 서울광장·광화문광장 윤곽 좌표 (`web/src/render/plazas.ts`) | OpenStreetMap 웨이(서울광장 둘레 보도, 광화문광장 화단·잔디(육조마당 1293019248 등), 바닥분수 259850108)를 월드 좌표로 바꿔 코드에 적음 | ODbL 1.0 | OSM 출처 표기에 포함. 받은 원본 OSM은 저장소에 넣지 않음. 목재 길·소나무 간격·역사물길 위치는 공개 설명을 보고 추정함 |
| 청계천 물길·덕수궁 담 (`web/public/data/seoul.downtown.json`, `tools/world/downtown_extras.py`), 광화문광장 바닥 윤곽(`plazas.ts` `GWH_PLAZA`) | OpenStreetMap: Overpass API(maps.mail.ru 미러, 2026-12-09)로 받은 청계천 waterway·옹벽·다리·징검다리·계단, 덕수궁 담(way 26658458)·대한문(way 377289797), 광화문광장(way 759569676) | ODbL 1.0 | OSM 출처 표기에 포함. 가공한 JSON은 ODbL로 공개(파일 안 `_source`). 받은 원본 Overpass JSON은 저장소에 넣지 않음. 물길 폭은 옹벽·보도·청계천로에서 추정, 광화문광장 서쪽 경계는 화단 줄로 추정 |
| 한강 물길과 섬 윤곽 (`web/public/data/seoul.river.json`, `tools/world/river.py`) | OpenStreetMap relation 152336(한강 multipolygon)을 공식 API(`api.openstreetmap.org/api/0.6/relation/152336/full`, 2026-12-09)로 받아 지도 범위로 자르고 3 m 간격으로 솎은 것. 원본 XML은 커밋하지 않습니다 | ODbL 1.0 | © OpenStreetMap contributors |
| 한강 둔치선·수심 거리장·한강공원 영역 (`web/public/data/seoul.riverbank.json`, `seoul.riversdf.png`, `tools/world/river_geo.py`) | 위 `seoul.river.json`(relation 152336)을 2 m 격자로 그려 열림·닫힘 연산으로 다듬고 윤곽을 뽑은 것, 그리고 한강공원 10곳(OpenStreetMap leisure=park: relation 7550666·8549518, way 299177417·330666503·416763235·418249072·474183720·769712608·815751336·981963451)을 OSM 공식 API로 받아 4 m 격자에 칠한 것. 받은 원본 OSM은 커밋하지 않습니다 | ODbL 1.0 | © OpenStreetMap contributors. 가공한 JSON·PNG는 ODbL로 공개(파일 안 `_doc`) |
| 지형 고도 (`web/public/data/seoul.terrain.bin`, `tools/world/contour_dem.py`, `tools/world/terrain_geo.py`) | 국토지리정보원 1:5,000 수치지형도의 등고선(N3L_F001)과 표고점(N3P_F002). 사용자가 2026-12-17에 파일로 제공(새 판 FMTA 'R21…', 옛 판 '2015001' 두 벌) | **확인 필요.** 내려받을 때 보인 이용 조건을 보지 못했습니다. 국토지리정보원 수치지도는 보통 공공누리로 공개되지만 유형(출처표시만인지, 변경금지·상업적 이용금지가 붙는지)은 확인하지 않았습니다 | 등고선 꼭짓점·표고점을 장력 스플라인으로 5 m 격자에 보간해 10 m로 줄이고(원본 좌표 EPSG:5174를 WGS 84로 바꿔 게임 지역 좌표로 옮김), 등고선과 9 m 넘게 어긋나는 표고점 446개를 빼고, 20 m로 줄여 기준 높이 9.6 m를 빼고 0 아래를 자르고 한강 쪽 220 m를 0으로 맞춰 **수정함**. 파생 격자(1.47 MB)만 저장소에 넣고, 원본 SHP와 10 m 격자(f32)는 넣지 않습니다. 게임 화면 출처 표기에 '지형 국토지리정보원 수치지형도(수정함)'을 둡니다. 공공누리 유형이 변경금지(제3·4유형)로 확인되면 파생 격자를 배포할 수 없으니 다시 판단해야 합니다 |
| 지형 고도의 빈 곳 채움 (위 격자 가운데 등고선 자료가 닿지 않는 곳: 한강 물 위, 서울 밖 북서쪽 일부. 지도 타일 안에서는 0.6 %) | GEDTM30 v1.2 (Global Ensemble Digital Terrain Model 30 m, OpenGeoHub Foundation, Ho 외 2025, PeerJ 13:e19673, https://doi.org/10.5281/zenodo.14900180) | CC BY 4.0 | 서울 서북부 창을 10 m 격자로 보간하고, 표고점과의 중앙값 차(-1.69 m)만큼 옮겨 자료에서 200~400 m 떨어진 곳부터 섞어 **수정함**. 원본 GeoTIFF와 10 m 보간본은 넣지 않습니다. 게임 화면 출처 표기에 'GEDTM30 CC BY 4.0(수정함)'과 DOI 링크를 둡니다 |
| 역 배치 표 (`crates/kta-core/src/station_plan.rs`, 생성 도구 `tools/world/flrpln_layout.py`) | 서울교통공사 공식 역사 도면(2D 평면도 SHP·3D 층별 GLB, 서울교통공사 도면 뷰어). 사용자가 2026-12-17에 1~5·7·8호선 역 ZIP으로 받아 제공 | **이용허락범위 제한 없음**(2026-12-24 확인). 공공데이터포털 15179304 '서울교통공사_2D 역사도면'(SHP)과 15179308 '서울교통공사_3D 역사도면'(GLB) 쪽에서 읽었습니다. 둘 다 2026-12-03에 등록됐고 내려받는 주소는 서울교통공사 도면 뷰어(api.seoulmetro.co.kr `viewer/public/flrpln`)입니다. 사용자가 받아 준 파일과는 제공 기관·형식·층별 구성이 같지만, 뷰어에 접속할 수 없어 파일끼리 맞춰 보지는 못했습니다 | 도면 자체(SHP·GLB)는 저장소에 넣지 않고 스크래치패드에만 둡니다. 저장소에는 도면에서 잰 수치만 넣습니다: 역마다 승강장 중심·축·길이, 승강장 형식(섬식·상대식), 스크린도어 간격, 대합실이 승강장 축을 따라 뻗은 범위, 승강장 계단의 위치·길이·오르는 방향(34역, 8.5 KB). 게임 안의 역 공간은 이 수치로 놓은 직사각형일 뿐 도면의 모양을 옮기지 않습니다. |
| 역 평면 자료 (`web/public/data/stations/*.json`, 읽은 값 `tools/world/stationplan/specs/`) | 서울교통공사의 역 이용 안내도에서 사람이 읽은 점, 서울교통공사 역사 도면과 공개 자료의 수치, OpenStreetMap. 자료마다 나눈 표는 아래 '역 평면 자료의 출처' | 자료마다 다름(아래 표). 자유롭게 쓸 수 없는 9호선·신림선·공항철도 안내도에 기댄 것은 2026-12-24에 뺐습니다 | 안내도·도면·사진은 저장소에 넣지 않고 텍스처로도 쓰지 않음. OSM에서 온 부분이 있어 가공한 자료는 ODbL로 공개 |
| 한강 다리·둔치·밤섬 모습 참고 (`web/src/render/hanriver.ts`, `hantex.ts`) | Wikimedia Commons 사진 19장(마포대교·양화대교·한강철교·한강대교·원효대교 야경·서강대교와 그 아래 구조·당산철교·밤섬·여의도 한강공원·얼어붙은 한강 등)과 Structurae의 당산철교 구조 형식 설명 | 사진마다 CC BY / CC BY-SA 등 | 사진은 보기만 하고 구조 형식·색 계열·둔치 단면만 참고함. 사진을 텍스처로 쓰거나 저장소에 넣지 않음(스크래치패드에만 둠). 물·호안·강철·난간·자갈·버드나무 텍스처는 모두 코드로 그린 절차적 텍스처(`hantex.ts`) |
| 종로·시청 거리 모습 참고 (보도 포장·가로수·볼라드·청계천 단면·덕수궁 담·중앙버스차로·정류장, `crates/kta-core/src/streets.rs`, `web/src/render/streetstyle.ts`·`cheonggye.ts`·`deoksu.ts`·`plazas.ts`) | Mapillary 거리 사진(공식 API) 약 100장. 작성자: alt9800, filipb, ruslan_fat, motov, mapconcierge, lisbethw1130, hcyen, zuraimi, AmarTT, kilburn, scangiano, xma, shogohirasawa | CC BY-SA 4.0 | 사진은 보기만 하고 구조 정보(포장 무늬·배치·높이·색 계열)만 참고함. 사진·텍스처를 저장소나 게임에 넣지 않음(스크래치패드에만 둠). 작성자 표기 유지 |
| 건물 외벽 유형·건물별 외벽 지정 (`crates/kta-core/src/facade.rs`, `web/src/render/world.ts` FACADE, `web/src/render/facadetable.ts`, `web/public/data/seoul.facades.json`) | Mapillary 거리 사진(공식 API) 약 250장(종로·시청 약 100장 + 큰길가 건물·홍대·합정·신촌·마포 약 145장). 작성자: alt9800, filipb, ruslan_fat, motov, mapconcierge, lisbethw1130, hcyen, zuraimi, AmarTT, kilburn, scangiano, xma, shogohirasawa, monotaxism, laye, eneerhut, Jerry_kr | CC BY-SA 4.0 | 사진은 보기만 하고 외벽 재질·색 계열·창 배열·층 구성만 참고함. 사진을 텍스처로 쓰거나 저장소에 넣지 않음(스크래치패드에만 둠). 표에는 위치·OSM way id·사진 id만 적고 건물 이름은 적지 않음. 작성자 표기 유지 |
| 서쪽 구역 행정동 중심·업종 비율 (`web/src/data/west_areas.json`, 집계값만) | 소상공인시장진흥공단 「상가(상권)정보」 2026-09-30 서울 (공공데이터포털) | 공공데이터포털 표기: 이용허락범위 제한 없음 | 출처 표기 유지. 원본 CSV와 추출본(`data-src/world/`)은 저장소에 넣지 않음 |
| 한글 폰트 Pretendard | orioncactus/pretendard | SIL Open Font License 1.1 | 폰트 단독 판매 금지, 라이선스 고지 |
| three.js | mrdoob/three.js | MIT | 저작권 고지 |
| wasm-bindgen | rustwasm/wasm-bindgen | MIT / Apache-2.0 | 저작권 고지 |
| roxmltree | RazrFalcon/roxmltree | MIT / Apache-2.0 | 저작권 고지 (데이터 변환 도구에만 사용) |
| Binaryen (wasm-opt) | WebAssembly/binaryen | Apache-2.0 | 빌드 도구로만 사용 |
| 벽·바닥 사진 텍스처 (`web/public/textures/walls_*`, `ground_*`) | Poly Haven (red_brick_03, brick_wall_10, beige_wall_001, rectangular_facade_tiles(_02), granite_tile_03, concrete_wall_004, exterior_wall_cladding, concrete_floor_02, asphalt_02, brick_pavement_02, interlocking_concrete_pavers, concrete_pavers_03) | CC0 1.0 | 의무 없음(출처 기록만 유지) |
| 높음·최상 고해상도 벽·바닥 텍스처 (`web/public/textures/hd/*_a.ktx2`, `*_n.ktx2`, `index.json`) | 위 13개 Poly Haven 재질의 2k Diffuse(JPG)에 같은 재질의 AO 지도를 60 % 곱해 2048 px UASTC로, 2k nor_gl을 1024 px UASTC로 압축한 것(`tools/asset-pipeline/fetch_textures_hd.py`, `encode_textures_hd.mjs`, 2026-12-18). 받은 원본 JPG는 커밋하지 않습니다 | CC0 1.0 | 의무 없음(출처 기록만 유지) |
| 최상 창 너머 실내 방 그림 (`web/public/textures/interiors/*.ktx2`, `index.json`) | 이 저장소에서 만든 것: `tools/interiors/rooms.js`의 방 24개(가구·조명을 three.js 상자·원기둥으로 지음)와 `tools/interiors/tex.js`의 절차적 캔버스 텍스처(벽지·장판·마루·타일·카펫·텍스·천·가죽·나무·상품 진열·책·화면·칠판·포스터·메뉴판)를 `bake.html`(three.js, MIT)로 구워 UASTC로 압축(`bake.mjs`, ktx2-encoder MIT·Basis Universal Apache-2.0) | 프로젝트 자체 저작물 | 외부 이미지 없음. 참고 사진(Wikimedia Commons 등)은 배치와 분위기만 보고 저장소에 넣지 않음. 포스터·메뉴판·화면에 읽히는 글자나 실존 상표가 없음 |
| 표면 요철 높이 지도 (`web/public/textures/relief/walls_h.png`, `ground_h.png`) | Poly Haven의 같은 재질 가운데 red_brick_03, brick_wall_10, rectangular_facade_tiles, granite_tile_03, exterior_wall_cladding, brick_pavement_02, interlocking_concrete_pavers, concrete_pavers_03의 Displacement 지도(1k PNG)를 512 px로 줄이고 넓은 굴곡을 빼(고역 통과) 0~1로 늘린 것(`tools/asset-pipeline/fetch_heights.py`, 2026-12-18). 받은 원본 PNG는 커밋하지 않습니다 | CC0 1.0 | 의무 없음(출처 기록만 유지) |
| 3D 모델 (`web/public/models/*.glb`) | Poly Haven (exterior_aircon_unit, utility_box_02, plastic_monobloc_chair_01, plastic_crate_02, water_manhole_cover, rollershutter_door, covered_car) — 폴리곤 감소·텍스처 압축해 사용 | CC0 1.0 | 의무 없음(출처 기록만 유지) |
| 암시장·공공시설·캠퍼스 재질 사진 (`web/public/textures/bm/*`) | Poly Haven (concrete_wall_006, damaged_concrete_floor, green_metal_rust, corrugated_iron_02, metal_grate_rusty, old_planks_02, metal_plate, brick_wall_001, granite_tile, painted_metal_shutter, blue_metal_plate, brushed_concrete, playground_sand, rubberized_track, sparse_grass, 운동장·캠퍼스용 baseball_playground, patterned_concrete_pavers, painted_concrete, rubber_tiles, 랜드마크용 stone_block_wall, granite_wall, grey_roof_tiles_02, roof_slates_02, plastered_wall_04, wood_planks_grey) — 512px로 줄여 사용(`tools/asset-pipeline/fetch_blackmarket.py`) | CC0 1.0 | 의무 없음(출처 기록만 유지) |
| 공원·녹지 바닥·시설·숲 (`web/public/data/seoul.parks.json`, `tools/world/park_osm.py`, `crates/kta-core/examples/park_geo.rs`, `web/src/render/parks.ts`) | OpenStreetMap leisure=park·garden·playground·pitch·fitness_station, landuse=grass·cemetery, natural=wood 등 녹지 다각형과 벤치·화장실·음수대·정자·운동기구·나무 노드를 Overpass(maps.mail.ru 미러, 2026-12-11)로 받아 1 m 격자로 그리고 시설을 규칙으로 배치한 것. 받은 원본 JSON은 커밋하지 않습니다. 잔디·낙엽·화단·관목·숲 카드·그물망·시설 아틀라스·이름판은 캔버스 절차 생성, 마사토·고무 칩·적벽돌·코트·우레탄 바닥은 위 Poly Haven `bm` 텍스처(CC0)에 색만 입힘. 나무는 기존 수종 모델 | ODbL 1.0(지도 자료), 자체 제작·CC0(텍스처) | © OpenStreetMap contributors. 가공한 JSON은 ODbL로 공개(파일 안 `_doc`). 공원 이름은 OSM 이름이 아니라 `docs/brand-bible.md` §3.8의 가상 이름. 참고 사진(서울시 미디어허브 기사 사진)은 보기만 하고 텍스처로 쓰거나 저장소에 넣지 않음 |
| 대학 캠퍼스 윤곽·랜드마크 자리 (`web/public/data/seoul.campus.json`, `tools/world/campus_osm.py`, `web/src/render/campus.ts`·`campustex.ts`) | OpenStreetMap amenity=university 다각형·관계와 길(백양로 way 123432894 등)을 공식 OSM API·Overpass로 받아(2026-12-17) 지역 좌표로 바꾼 것. 받은 원본 `.osm`은 커밋하지 않습니다. 석재·벽돌·창·문·슬레이트·담쟁이·콘크리트·유리·강철·포장·잔디·생울타리·물·청동·이름 돌의 텍스처는 모두 캔버스 절차 생성. 나무는 기존 수종 모델 | ODbL 1.0(지도 자료), 자체 제작(텍스처) | © OpenStreetMap contributors. 대학·건물 이름은 OSM 이름이 아니라 `docs/brand-bible.md` §3.9의 가상 이름. 참고 사진(연세대·이화여대·서강대 공개 웹 사진 50장)은 보기만 하고 텍스처로 쓰거나 저장소에 넣지 않음 |
| 건물 통로·진입로 목록 (`data-src/osm/seoul_passages.json`, `tools/world/passages_osm.py`) | OpenStreetMap에서 tunnel=building_passage·covered 길 69개와 access=private 진입로 190개만 뽑은 것. 받은 원본은 커밋하지 않습니다 | ODbL 1.0 | © OpenStreetMap contributors. 가공한 JSON은 ODbL로 공개 |
| 한강 선착장 4곳 위치 (`web/src/render/hanriver.ts` `DOCK_SITES`: 여의도·망원·잠두봉·이촌) | OpenStreetMap amenity=ferry_terminal / man_made=pier 노드·웨이(2026-12-10 받음)를 월드 좌표로 바꿔 코드에 적음. 받은 원본은 커밋하지 않습니다 | ODbL 1.0 | © OpenStreetMap contributors. 부잔교 크기·모양은 추정 |
| 보트·오리 보트·부잔교 모델과 텍스처 (`web/src/render/boats.ts`), 수영 동작 (`render/swimclips.ts`), 물보라 (`render/splash.ts`), 선로 출입문 표지 (`play/track.ts` `doorTex`), 물·덜컹 소리 (`audio/water.ts`) | 직접 제작(코드로 만든 형상·캔버스 텍스처·합성 소리) | 프로젝트 자체 | — |
| 중구 랜드마크 모델 (`web/public/models/lm_*.glb`, `lm_*.json`) | 직접 제작(Blender, `tools/asset-pipeline/blender/landmarks.py`): 숭례문, 대한문, 옛 서울시청사, 옛 서울역사, 한국은행 옛 본관, 명동성당, 신청사. 크기와 방향은 OpenStreetMap 윤곽, 높이는 공개된 수치를 따랐고 사진을 본뜨지 않았습니다. **신청사는 최근 건축물(건축저작물)이므로 실제 형태를 따르지 않은 단순한 유리 건물**이고, 나머지는 1898~1926년 준공 건물과 조선 시대 문입니다 | 프로젝트 자체 (위치: © OpenStreetMap contributors, ODbL) | — |
| 공공시설·대학 정문 모델 (`web/public/models/fac_*.glb`) | 직접 제작(Blender, `tools/asset-pipeline/blender/facilities.py`). 글자는 Pretendard(OFL 1.1)를 입체로 바꾼 것이며 폰트 파일은 넣지 않습니다. 대학은 가상의 '홍예대학교'입니다 | 프로젝트 자체 | — |
| 대사 음성 (`web/public/audio/voice/*.mp3`) | Chatterbox Multilingual (Resemble AI)로 합성. 음색 기준 음성은 Supertonic-3(Supertone Inc.)로 만든 합성 낭독문이며 실제 사람의 목소리를 본뜨지 않습니다. 검수에 faster-whisper 사용(`tools/voice/gen2.py`) | Chatterbox MIT · Supertonic-3 모델 BigScience Open RAIL-M · faster-whisper MIT | 기계 합성임을 표기: 게임 화면 하단, `web/public/audio/CREDITS.md` |
| 지하철 안내방송 음성 (`web/public/audio/announce/ko_*`, `en_*`, `zh_*`, `ja_*`) | 2026-12-10부터 한국어(`ko_*`, `ko9_*`)·일본어(`ja_*`)는 MeloTTS(MyShell.ai) 한국어·일본어 모델의 내장 합성 음성, 중국어(`zh_*`)는 Kokoro-82M v1.1-zh(hexgrad)의 기본 여성 음성(sherpa-onnx 변환본)이 대본을 직접 읽습니다(`tools/voice/announce_direct.py`, 설정 `announce_voices.json`의 `direct`, 검수 기록 `announce_report_direct.tsv`). 음성 복제를 쓰지 않으며 실제 성우·사람의 녹음이나 실제 안내방송 음원을 입력으로 쓰지 않습니다. 영어(`en_*`)는 Chatterbox Multilingual(Resemble AI)로 합성했고, 음색 기준은 Supertonic-3(Supertone Inc.)로 만든 합성 낭독문(도서관 안내문)입니다(`tools/voice/announce_gen.py`). 이전 판의 한국어 Supertonic-3 직접 낭독 도구(`announce_ko_direct.py`)는 기록으로 남깁니다. 검수에 faster-whisper, 중국어·일본어 대조에 pypinyin·pykakasi, 측정에 SpeechBrain VoxLingua107 언어 판별 모델 사용(배포하지 않음) | MeloTTS 코드·모델 MIT · Kokoro-82M v1.1-zh 모델 Apache-2.0 · sherpa-onnx Apache-2.0 · Chatterbox 코드·모델 MIT · Supertonic-3 모델 BigScience Open RAIL-M(패키지 MIT) · faster-whisper MIT · SpeechBrain·VoxLingua107 ECAPA 모델 Apache-2.0 · pypinyin MIT · pykakasi GPL-3.0(생성 도구 안에서만 쓰고 배포하지 않음; 결과 음성에는 영향 없음) | 기계 합성임을 표기: 게임 화면 하단, `web/public/audio/CREDITS.md` |
| 지하철 안내 음악·신호음 (`web/public/audio/announce/m_*.mp3`: 환승 음악, 승강장 진입 음악 2종, 9호선·공항철도·코레일·일반 차임, 출입문·안전문 신호음) | 직접 작곡하고 numpy로 합성(`tools/sfx/announce_music.py`; 가야금·소금·해금·장구·종·금관 등을 물리 모델·가산 합성으로 흉내 냄, 샘플 없음). 실제 방송 음악(환승 음악, 진입음)은 저작물이라 듣거나 옮기지 않았고 악기 구성과 분위기만 같습니다 | 프로젝트 자체 | — |
| 유리 소리 (`web/public/audio/glass/*.mp3`: 판유리 깨짐 2종, 강화유리 부서짐, 금 가는 소리, 총알 관통, 두드림 2종, 바닥 파편, 상점 경보 벨) | 직접 numpy로 합성(`tools/sfx/glass.py`; 감쇠 사인파 묶음·잡음 다발·입자 충돌을 더해 만듦, 녹음·샘플 없음) | 프로젝트 자체 | — |
| 교통카드·개찰구 소리 (`web/public/audio/tcard/*.mp3`: 카드 태그 "삑", 환승 두 번 "삑삑", 잔액 부족·오류음, 부정승차 경보, 개찰구 날개 모터, 충전 완료음) | 직접 numpy로 합성(`tools/sfx/tcard.py`; 사인파·감쇠 포락선·작은 잡음, 녹음·샘플 없음). 실제 단말기 소리는 듣거나 옮기지 않았고, "한 번은 일반, 두 번은 환승·우대" 같은 구분만 따랐습니다 | 프로젝트 자체 | — |
| 개찰구·충전기 텍스처 (`web/src/render/faregates.ts`의 캔버스 텍스처) | 직접 절차적으로 그림(스테인리스·노선 색 띠·단말기·화살표/X·날개·번호판·충전기 화면). 사진을 쓰지 않음 | 프로젝트 자체 | — |
| 던지는 물건·근접 무기·화염·택시 미터기 (`web/src/render/heldextra.ts`, `web/src/play/throw.ts`, `web/src/sim/taxi.ts`) | 직접 절차적으로 그림(물푸레나무 방망이·테이프 손잡이, 아연 도금 파이프, 비닐우산, 수류탄, 소주병과 '참아슬' 라벨, 헝겊, 돌, 착지 고리, 불꽃 원판·그을음). 사진·외부 모델을 쓰지 않음. 서울 택시 요금 체계는 서울시 교통 누리집·미디어허브 공고(2023-02-01 시행)의 수치만 옮김 | 프로젝트 자체 | — |
| 나무껍질 텍스처 (`web/public/textures/tree_bark_n.ktx2`, `tree_bark_sp.ktx2`의 일반 수피 칸) | Poly Haven (bark_brown_02) | CC0 1.0 | 의무 없음 |
| 수종별 잔가지·잎 카드, 양버즘·벚·소나무 수피 (`web/public/textures/tree_cards.ktx2`, `tree_bark_sp.ktx2`) | 직접 제작(`tools/asset-pipeline/build_species.mjs`가 그림) | 프로젝트 자체 | — |
| 사람 모델 (`web/public/models/people.*`, `web/public/textures/person_*`) | Microsoft Rocketbox Avatar Library (github.com/microsoft/Microsoft-Rocketbox) — 아바타 15종을 머리 교체·피부톤·옷 색 보정해 사용(`tools/asset-pipeline/people/build_people.mjs`) | MIT | 저작권·라이선스 고지 유지: `web/public/licenses/Microsoft-Rocketbox-LICENSE.txt` (Copyright (c) 2020 Microsoft) |
| 사람 얼굴 동아시아인 형상 통계 (`tools/asset-pipeline/people/face_stats.json`의 `mean_*`·`delta`·`pooled_sd`) | FairFace (Kärkkäinen & Joo 2021, huggingface.co/datasets/HuggingFaceM4/FairFace) 사진에서 MediaPipe로 얼굴 랜드마크를 뽑아 낸 집단 평균값만 보관(사진은 저장·배포하지 않음, `face_stats.py`) | CC BY 4.0 | 출처·라이선스·가공 사실 표기: `web/public/licenses/people-face-CREDITS.txt` |
| 사람 얼굴 깊이 차이 (`face_stats.json`의 `mh_delta`) | MakeHuman 1.x `macrodetails` asian/caucasian 타깃 (github.com/makehumancommunity/makehuman, `face_mh.py`) | CC0 1.0 | 의무 없음 |
| MediaPipe Face Landmarker 모델 | google-ai-edge/mediapipe | Apache-2.0 | 빌드 도구로만 사용(배포하지 않음) |
| 사람 동작 (걷기 35_01, 달리기 35_17, 서 있기 77_02, Rocketbox 골격에 리타깃) | CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), BVH 변환본(cgspeed / una-dinosauria/cmu-mocap) | 연구·상업 모두 자유 사용 | 감사 문구 권장: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." |
| 자동차·버스 모델 (`web/public/models/vehicles.glb`) | Sketchfab 업로드본(Objaverse 데이터셋 경유): DanielZhabotinsky 「Generic sedan 2010」·「City Compact '95」·「Generic SUV」, razor24 「2015 Hyundai Tucson」, yunho98 「Hyundai - Pother II (Bongo III)」, PolyLabs 「City Bus」 — 실제 치수로 맞추고 텍스처를 한 장으로 합치고 폴리곤을 줄여 사용(`tools/asset-pipeline/vehicles/`) | CC BY 4.0 | 저작자·원본 주소·라이선스·변경 사실 표기: `web/public/licenses/vehicles-CREDITS.txt`. 투싼·포터 모델에는 현대 로고가 남아 있어 상업 배포 전 지워야 함 |
| 앉은 자세 동작 (운전 drive, 승객 sit) | 직접 제작(`tools/asset-pipeline/humans/motion.mjs`의 `designedSit`) | 프로젝트 자체 | — |
| 먹기·마시기·점원 일 동작 (`web/public/models/people_more.*`: eat2·eat1·sip·straw·pick·lick·swig·open·toss·wipe·shelf·bow) | 직접 제작(`tools/asset-pipeline/humans/use.mjs`, 역기구학으로 손 위치를 정한 설계 동작) | 프로젝트 자체 | — |
| 역 상가 물건 아이콘·손에 든 물건·포장·옷 무늬·모자 텍스처 (`web/src/hud/goodIcons.ts`, `web/src/render/handheld.ts`, `web/src/render/outfit.ts`, `humans.ts`의 `TOP_FS`) | 직접 그림(캔버스·셰이더 절차 생성). 상표는 `docs/brand-bible.md`의 가상 이름만 씀 | 자체 제작 | 없음 |
| glTF Transform, meshoptimizer | donmccurdy/glTF-Transform, zeux/meshoptimizer | MIT | 빌드 도구로만 사용(모델 감소·압축). 게임은 three.js에 포함된 meshopt 디코더(MIT)를 씁니다 |
| Basis Universal 트랜스코더 (`web/public/basis/`) | BinomialLLC/basis_universal (three.js 배포본) | Apache-2.0 | 저작권 고지 |
| ktx2-encoder | gz65555/ktx2-encoder | MIT | 빌드 도구로만 사용 |
| 간판 이미지 제작용 폰트 61종 — 한글·라틴 44종 (Black Han Sans, Do Hyeon, Jua, Nanum Pen/Brush Script, Noto Sans/Serif KR, Nanum Myeongjo, Gugi, Yeon Sung, Sunflower, Song Myung, East Sea Dokdo, Gaegu, Dongle, Hi Melody, Gothic A1, Dokdo, Gamja Flower, Single Day, Stylish, Black And White Picture, Kirang Haerang, Cute Font, Poor Story, Gowun Batang/Dodum, Hahmlet, Orbit, Bebas Neue, Pacifico, Lobster, Oswald, Anton, Righteous, Monoton, Playfair Display, Abril Fatface, Great Vibes, Montserrat, Archivo Black, Permanent Marker, Bungee, Noto Emoji), 일본어 8종 (Noto Sans/Serif JP, Yuji Syuku, Yuji Boku, Zen Antique, Dela Gothic One, Shippori Mincho, RocknRoll One), 중국어 6종 (Noto Sans/Serif TC, Noto Serif SC, Ma Shan Zheng, ZCOOL XiaoWei, LXGW WenKai TC), 태국어 3종 (Noto Sans Thai, Kanit, Sriracha) | Google Fonts (@fontsource 패키지) | SIL Open Font License 1.1 | 빌드 때 간판 그림을 그리는 데만 쓰고 폰트 파일은 배포하지 않습니다. OFL은 폰트로 만든 결과물(이미지)에 제한을 두지 않습니다 |
| 렌즈 빗방울 셰이더 (`web/src/render/post.ts`의 `lensHash`·`lensLayer`·`lensHeight`)와 비 오는 밤 조명 기법 참고 | MengTo/skills (github.com/MengTo/skills, `game-development/build-lens-raindrops`, `procedural-film/light-photorealistic-threejs-sets`) — 셰이더를 옮겨 후처리에 맞게 고침 | MIT | 저작권·라이선스 고지 유지: `web/public/licenses/MengTo-skills-LICENSE.txt` (Copyright (c) 2026 Meng To), 코드 주석에 출처 표기 |
| 간판 이미지 제작용 폰트 Kosugi Maru (일본어 둥근고딕) | Google Fonts (@fontsource 패키지) | Apache License 2.0 | 위와 같이 빌드 때만 쓰고 배포하지 않습니다. 결과 이미지에 제한 없음 |
| 구급차·소방차 도장과 경광등 (`web/src/render/vehicleModels.ts`의 `serviceLivery`) | 직접 그림(캔버스). 차체는 위 자동차 모델의 1톤 트럭 | 자체 제작 | 없음. '119'와 기관 일반 명칭만 쓰고 특정 기관의 표장은 쓰지 않음 |
| 행인·승객이 손에 든 소품(휴대폰·종이컵·우산·책·담배·택배 상자·쇼핑백·이어폰·가방)의 텍스처 아틀라스 (`web/src/render/carried.ts`)와 상반신 동작 클립 17종(`tools/asset-pipeline/humans/use.mjs`의 `MODES`, 2-본 IK로 직접 설계) | 직접 그림(캔버스 절차 생성)·직접 설계. 컵·쇼핑백에 상표 없음 | 자체 제작 | 없음 |
| 애겸타워(홍대입구 4·5번 출구 복합 타워) 모형과 텍스처 (`web/src/render/aqtower.ts`, `aqtex.ts`, `aqsite.ts`) | 직접 만듦(코드로 짓는 모형, 커튼월·패널·석재·포장·간판 등 캔버스 절차 텍스처). 모양은 OpenStreetMap 윤곽(ODbL, way 618134177·1322110844·618132892·1322110843·1322110846)과 Panoramax 사진 1장(item 45f7af65…, CC BY-SA 4.0, Tehdastehdas)·Wikimedia Commons 출구·숲길 사진을 보고 따름. 북서 정면·이웃 건물 외벽 세부(오피스텔 루버·벽돌 코어·광고판, 영화관 간판)·경의선숲길 들머리(OSM way 477482749·605263243·605275470, ODbL)는 사용자가 2026-12-11에 준 현장 사진 11장을 보고 맞춤 | 자체 제작(윤곽 자료는 ODbL) | 사진은 보기만 하고 텍스처로 쓰거나 저장소에 넣지 않음(스크래치패드에만 둠). 간판은 `docs/brand-bible.md` §3.5의 가상 이름(애겸타워, AQ&홍대, 위크데이 인 익스프레스, 뭐신사 테라스)만 씀 |

에셋을 추가할 때마다 이 표에 출처와 라이선스를 기록합니다. 무료 도구만 사용하는 결정(계획서 6.5)에 따라 CC0·오픈소스를 우선하고, CC BY는 출처 표기 파일을 함께 둘 때만 추가합니다.

## 역 평면 자료의 출처

`web/public/data/stations/*.json`에 들어간 수치가 어디에서 왔는지 자료마다 적습니다(2026-12-24 확인). '확인함'은 그 자료를 내려받는 쪽의 이용 허락 표시를 직접 읽었다는 뜻입니다.

| 자료 | 무엇을 읽었나 | 쓰는 역 | 이용 조건 | 확인 |
|---|---|---|---|---|
| 서울교통공사 역 이용 안내도 (서울 열린데이터광장 OA-11984) | 층·통로·계단·개찰구·출구의 모양 | 아래 줄의 33역과 서강대를 뺀 나머지 | '공공누리 0유형 : 자유이용 (출처미표기)', 같은 쪽의 다른 표기 '이용제한없음 : 자유이용' | 확인함 |
| 서울시 지하철역 연계 지하도 공간정보 (서울 열린데이터광장 OA-21213, 2020년 상태) | 대합실과 출구 통로의 중심선 | 안내도 없이 다시 지은 역(국회의사당·선유도·신목동·샛강·대방)과 당산의 9호선 | 이용허락범위 제한 없음 | 확인함 |
| 국가철도공단 9호선 역구조·승강장 정보·승강장 이격거리·화장실 (공공데이터포털 15041160·15041202·15041522·15041262), 한국승강기안전공단 운수시설 승강기 (15176838) | 층, 화장실 자리, 칸 수, 승강기·에스컬레이터 대수 | 위와 같음 | 이용허락범위 제한 없음 | 확인함 |
| 국가철도공단 공항철도 역구조·승강장 정보·화장실·환승정보 (공공데이터포털 15041132·15041169·15041204·15041090) | 층, 승강장 구성, 화장실 자리, 환승에 가까운 문 | 서울역·공덕·디지털미디어시티의 공항철도(승강기 대수는 위의 15176838) | 이용허락범위 제한 없음 | 확인함 |
| 한국철도공사 역별승강기현황 (공공데이터포털 15171070), 국가철도공단 경의중앙선 화장실 (15041253) | 승강기·에스컬레이터의 수와 서는 층, 화장실 자리 | 디지털미디어시티의 경의중앙선 | 이용허락범위 제한 없음 | 확인함 |
| 서울교통공사_역이용안내도 2026-08-31판 (공공데이터포털 15004974) | 위와 같음 | 홍대입구·합정·신촌·충정로·명동·구파발·녹번·구로디지털단지·신대방·보라매·신풍·남구로, 서울역·공덕·디지털미디어시티의 공항철도와 공덕의 경의중앙선, 당산의 9호선, 광화문·서대문·애오개·마포·여의나루, 6호선 16역(역마다 JSON의 `source.map`에 적음) | '이용허락범위 제한 없음' | 확인함. 처음에는 서울교통공사 누리집의 그림을 보고 읽었는데, 33장 모두 이 자료의 파일과 내용이 한 바이트도 다르지 않습니다(SHA-256) |
| 서울교통공사 역사 도면 (2D SHP·3D GLB, 사용자 제공. 공공데이터포털 15179304·15179308) | '역 배치 표'의 승강장 중심·축·길이, 스크린도어 간격, 승강장 계단 자리, 대합실 범위 | `STATION_PLAN`의 역 가운데 평면이 있는 27역(파일의 `guess`나 `tools/world/stationplan/specs/`에 적음) | '이용허락범위 제한 없음' | 확인함(위 '역 배치 표' 줄의 단서와 함께) |
| 서울교통공사 역사심도정보 (2024-03-31 기준) | 승강장 깊이 | 1~8호선 역 | 공공누리 제1유형: 출처표시(`tools/world/station_depth.py`를 만들 때 적은 것이고 이번에 다시 보지 않음) | 전에 확인 |
| 서울교통공사 엘리베이터·에스컬레이터 길이·높이 (OA-12514) | 층 사이 높이 | 1~8호선 역 | '이용허락범위 제한 없음' | 확인함 |
| 서울교통공사 지하상가임대정보 (OA-12927, 2025-12-31 기준) | 역별 점포 수·면적·업종(`tools/world/stationplan/shops.tsv`, `docs/reference/station-shops.md`) | 1~8호선 역 | '이용허락범위 제한 없음' | 확인함 |
| 서울교통공사 환승역거리 소요시간 (OA-13290) | 환승 거리(맞춰 보기만 함) | 환승역 | '이용허락범위 제한 없음' | 확인함 |
| 서울교통공사 역간거리 (OA-12034) | 역 사이 거리(맞춰 보기만 함) | 5호선 몇 역 | '이용허락범위 제한 없음' | 확인함 |
| 철도산업정보센터(KRIC) 역 안내도 (station.kric.go.kr) | 경의중앙선 지상역의 맞이방·계단·승강기·개찰구 배치(아래 목록) | 이촌(경의중앙선)·신촌(경의중앙선)·디지털미디어시티(경의중앙선)·가좌·서빙고·한남·수색 | **자유 이용이 아님.** 안내도 쪽에는 'All rights reserved'만 있고 공공누리 표시가 없음. KRIC 이용약관 제17조는 사전 승낙 없이 얻은 정보를 복제·배포 등으로 영리 목적에 쓰지 못하게 하고, 다른 조항은 가공해 상업적으로 쓰는 것도 막음(kric.go.kr 이용약관, data.kric.go.kr 포털이용약관 제12조 뒤 회원 의무) | 확인함(2026-12-24). **승낙을 받거나 빼야 함** |
| OpenStreetMap | 출구·선로·승강장의 자리, 서강대역의 모양 | 모든 역 | ODbL 1.0 | 확인함 |
| 나무위키 미러 (namu.moe), 역 내부 사진 | 층수와 승강장 형식 확인, 사진은 보기만 함 | 서강대 | 글·사진을 옮기지 않음 | 해당 없음 |

- 저장소에 있는 것은 그림에서 읽어 미터로 바꾼 점과 수치뿐이고, 어디까지가 추정인지는 파일마다 `guess`에 적습니다
- JSON 파일이 없는 역은 예전 생성기의 모양으로 나옵니다

### 쓰지 않는 안내도 (2026-12-24에 뺌)

사용자가 자유롭게 쓸 수 있는 자료만 쓰기로 정해서, 아래 안내도에 기댄 평면을 뺐습니다. 새로 지을 때는 이 안내도를 본 적이 없는 사람이 공개 자료만 보고 짓습니다.

| 안내도 | 이용 조건 | 뺀 것 |
|---|---|---|
| 서울시메트로9호선 역 안내도 (metro9.co.kr) | 허락 표시가 없고 'All RIGHTS RESERVED' | 신목동·선유도·국회의사당·샛강 전부, 당산의 9호선 층 |
| 공항철도 역이용안내도 (airportrailroad.com PDF) | 허락 표시가 없고 'All rights reserved' | 서울·공덕·디지털미디어시티의 공항철도 층(공덕은 경의중앙선 층도 함께). 홍대입구는 서울교통공사 안내도만 보고 지은 뒤 이 그림과 눈으로 견주기만 했으므로 남김 |
| 신림선 역 이용 안내도 (sillimlrt.com) | 허락 표시가 없고 'All rights reserved' | 샛강·대방·서울지방병무청 전부, 보라매의 신림선 층 |

당산(2호선)·보라매(7호선)·공덕(5·6호선)·디지털미디어시티(6호선)·서울(1·4호선)은 서울교통공사 안내도에서 읽은 층만 남기고 환승 통로를 벽으로 막았습니다. 뒤에 공개 자료만으로 다시 지은 층은 위 표에 있습니다. 뺀 파일이 다시 들어오지 않았는지는 푸시 전에 `python3 tools/world/stationplan/withdrawn.py`로 봅니다(있으면 1로 끝남).

### 다시 지을 때 쓸 수 있는 공개 표

공공데이터포털(`https://www.data.go.kr/data/<번호>/fileData.do`)에서 '이용허락범위 제한 없음'을 직접 읽은 것입니다. 아직 게임 자료에 들어간 수치는 없습니다.

| 번호 | 자료 | 내용 |
|---|---|---|
| 15041132 | 국가철도공단_공항철도_역구조 | 역의 층, 지상·지하, 면적 |
| 15041169 | 국가철도공단_공항철도_승강장_정보 | 승강장 번호·방향·층, 연결 여부 |
| 15041090 | 국가철도공단_공항철도_환승정보 | 갈아타기 가까운 차량과 문 |
| 15041150 | 국가철도공단_코레일_역구조 | 역의 층, 지상·지하, 면적 |
| 15041187 | 국가철도공단_코레일_승강장_정보 | 승강장 번호·방향·층, 연결 여부 |
| 15171070 | 한국철도공사_차세대예약발매_역별승강기현황 | 승강기 이름과 위치 설명 |
| 15041682, 15041683, 15041691 (오픈API, 인증키 필요) | 국가철도공단_역사별 엘리베이터·에스컬레이터 현황, 인접 승강기 차량번호 | 모든 운영기관. 신림선 역이 들어 있는지는 보지 못함 |

### KRIC 안내도에 기대는 부분

`fin/surface-rows`의 `tools/world/surfaceplan/rows/<key>.json` 일곱 개(`ichon`은 30호선 층만, `dmc`는 30호선 층과 BR 층에서 오르는 계단만)입니다. 광고를 넣을 계획이 있어 영리 목적으로 볼 수 있으므로, 배포하기 전에 KRIC의 승낙을 받거나 아래 항목을 다른 근거로 바꿉니다.

| 항목 | 근거 | KRIC 안내도를 빼면 |
|---|---|---|
| 승강장·선로·역사 윤곽·출구 자리 | OpenStreetMap | 그대로 씁니다 |
| 맞이방의 층, 계단이 승강장의 어느 쪽에 있는지, 에스컬레이터 | KRIC 안내도 | 다시 찾아야 합니다 |
| 승강기 자리, 개찰구 줄, 유료 구역 | KRIC 안내도 | 다시 찾아야 합니다 |
| 사무실·화장실·닫힌 방 | KRIC 안내도와 추정 | 추정으로 둡니다 |
| 높이·지붕·기둥 | 추정과 사진 | 그대로 씁니다 |
