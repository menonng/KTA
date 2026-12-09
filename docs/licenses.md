# 라이선스 목록

| 대상 | 출처 | 라이선스 | 의무 |
|---|---|---|---|
| 지도 데이터 (`data-src/osm/hongdae.osm`, 중구는 `tools/world/fetch_region.py`로 받는 `junggu.osm`, `web/public/data/*`) | © OpenStreetMap contributors | ODbL 1.0 | 게임 화면에 출처 표기(HUD 오른쪽 아래), 가공한 데이터베이스를 배포하면 ODbL로 공개 |
| 건물 윤곽·높이·층수 (`data-src/gis/hongdae_buildings.tsv`, `junggu_buildings.tsv`, 지도 범위로 자른 것) | 국토교통부 GIS건물통합정보 (AL_D010_11, 2026-11-09 기준) | 공공데이터포털 표기: 이용허락범위 제한 없음 | 출처 표기 유지. 원본 SHP(140MB)는 저장소에 넣지 않음 |
| 가로수 위치·수종 (지도 바이너리에 그루별로 들어감) | 서울특별시 「서울시 가로수 위치정보」 2026 (data.seoul.go.kr OA-23040) | 공공누리 제4유형: 출처표시 + 상업적 이용금지 + 변경금지 | 출처 표기 유지. 원본 XLSX와 추출본은 저장소에 넣지 않음(`tools/asset-pipeline/fetch_trees.sh`). 상업적으로 배포하려면 이 데이터를 대체해야 함 |
| 점포 업종·위치·층 (`data-src/biz/hongdae_stores.tsv`, `junggu_stores.tsv`, 지도 범위로 자른 것) | 소상공인시장진흥공단 「상가(상권)정보」 (공공데이터포털) | 공공데이터포털 표기: 이용허락범위 제한 없음 | 출처 표기 유지. 실제 상호는 업종을 가르는 데만 쓰고 게임 화면에는 지어낸 이름만 냄. 상업 배포 전에 표기를 다시 확인 |
| 행정동별 시간대·연령대 인구 (`web/src/data/regions.json`에 집계값만) | 서울특별시 「서울 생활인구(내국인)」 2025-11 (data.seoul.go.kr OA-14991) | 공공누리 제1유형: 출처표시 | 출처 표기 유지. 원본 CSV는 저장소에 넣지 않음 |
| 매장 위치 2곳 좌표 | Nominatim(OpenStreetMap) 지오코딩 | ODbL 1.0 | OSM 출처 표기에 포함 |
| 구 경계(영등포구·용산구·은평구·마포구, `tools/world/extent.json`, `world.json` districts) | OpenStreetMap 경계 관계(Nominatim으로 받음, `tools/world/extent.py`) | ODbL 1.0 | OSM 출처 표기에 포함. 받은 원본 JSON은 저장소에 넣지 않음 |
| 서울광장·광화문광장 윤곽 좌표 (`web/src/render/plazas.ts`) | OpenStreetMap 웨이(서울광장 둘레 보도, 광화문광장 화단·잔디(육조마당 1293019248 등), 바닥분수 259850108)를 월드 좌표로 바꿔 코드에 적음 | ODbL 1.0 | OSM 출처 표기에 포함. 받은 원본 OSM은 저장소에 넣지 않음. 목재 길·소나무 간격·역사물길 위치는 공개 설명을 보고 추정함 |
| 서쪽 구역 행정동 중심·업종 비율 (`web/src/data/west_areas.json`, 집계값만) | 소상공인시장진흥공단 「상가(상권)정보」 2026-09-30 서울 (공공데이터포털) | 공공데이터포털 표기: 이용허락범위 제한 없음 | 출처 표기 유지. 원본 CSV와 추출본(`data-src/world/`)은 저장소에 넣지 않음 |
| 한글 폰트 Pretendard | orioncactus/pretendard | SIL Open Font License 1.1 | 폰트 단독 판매 금지, 라이선스 고지 |
| three.js | mrdoob/three.js | MIT | 저작권 고지 |
| wasm-bindgen | rustwasm/wasm-bindgen | MIT / Apache-2.0 | 저작권 고지 |
| roxmltree | RazrFalcon/roxmltree | MIT / Apache-2.0 | 저작권 고지 (데이터 변환 도구에만 사용) |
| Binaryen (wasm-opt) | WebAssembly/binaryen | Apache-2.0 | 빌드 도구로만 사용 |
| 벽·바닥 사진 텍스처 (`web/public/textures/walls_*`, `ground_*`) | Poly Haven (red_brick_03, brick_wall_10, beige_wall_001, rectangular_facade_tiles(_02), granite_tile_03, concrete_wall_004, exterior_wall_cladding, concrete_floor_02, asphalt_02, brick_pavement_02, interlocking_concrete_pavers, concrete_pavers_03) | CC0 1.0 | 의무 없음(출처 기록만 유지) |
| 3D 모델 (`web/public/models/*.glb`) | Poly Haven (exterior_aircon_unit, utility_box_02, plastic_monobloc_chair_01, plastic_crate_02, water_manhole_cover, rollershutter_door, covered_car) — 폴리곤 감소·텍스처 압축해 사용 | CC0 1.0 | 의무 없음(출처 기록만 유지) |
| 암시장·공공시설·캠퍼스 재질 사진 (`web/public/textures/bm/*`) | Poly Haven (concrete_wall_006, damaged_concrete_floor, green_metal_rust, corrugated_iron_02, metal_grate_rusty, old_planks_02, metal_plate, brick_wall_001, granite_tile, painted_metal_shutter, blue_metal_plate, brushed_concrete, playground_sand, rubberized_track, sparse_grass, 운동장·캠퍼스용 baseball_playground, patterned_concrete_pavers, painted_concrete, rubber_tiles, 랜드마크용 stone_block_wall, granite_wall, grey_roof_tiles_02, roof_slates_02, plastered_wall_04, wood_planks_grey) — 512px로 줄여 사용(`tools/asset-pipeline/fetch_blackmarket.py`) | CC0 1.0 | 의무 없음(출처 기록만 유지) |
| 중구 랜드마크 모델 (`web/public/models/lm_*.glb`, `lm_*.json`) | 직접 제작(Blender, `tools/asset-pipeline/blender/landmarks.py`): 숭례문, 대한문, 옛 서울시청사, 옛 서울역사, 한국은행 옛 본관, 명동성당, 신청사. 크기와 방향은 OpenStreetMap 윤곽, 높이는 공개된 수치를 따랐고 사진을 본뜨지 않았습니다. **신청사는 최근 건축물(건축저작물)이므로 실제 형태를 따르지 않은 단순한 유리 건물**이고, 나머지는 1898~1926년 준공 건물과 조선 시대 문입니다 | 프로젝트 자체 (위치: © OpenStreetMap contributors, ODbL) | — |
| 공공시설·대학 정문 모델 (`web/public/models/fac_*.glb`) | 직접 제작(Blender, `tools/asset-pipeline/blender/facilities.py`). 글자는 Pretendard(OFL 1.1)를 입체로 바꾼 것이며 폰트 파일은 넣지 않습니다. 대학은 가상의 '홍예대학교'입니다 | 프로젝트 자체 | — |
| 대사 음성 (`web/public/audio/voice/*.mp3`) | Chatterbox Multilingual (Resemble AI)로 합성. 음색 기준 음성은 Supertonic-3(Supertone Inc.)로 만든 합성 낭독문이며 실제 사람의 목소리를 본뜨지 않습니다. 검수에 faster-whisper 사용(`tools/voice/gen2.py`) | Chatterbox MIT · Supertonic-3 모델 BigScience Open RAIL-M · faster-whisper MIT | 기계 합성임을 표기: 게임 화면 하단, `web/public/audio/CREDITS.md` |
| 나무껍질 텍스처 (`web/public/textures/tree_bark_n.ktx2`, `tree_bark_sp.ktx2`의 일반 수피 칸) | Poly Haven (bark_brown_02) | CC0 1.0 | 의무 없음 |
| 수종별 잔가지·잎 카드, 양버즘·벚·소나무 수피 (`web/public/textures/tree_cards.ktx2`, `tree_bark_sp.ktx2`) | 직접 제작(`tools/asset-pipeline/build_species.mjs`가 그림) | 프로젝트 자체 | — |
| 사람 모델 (`web/public/models/people.*`, `web/public/textures/person_*`) | Microsoft Rocketbox Avatar Library (github.com/microsoft/Microsoft-Rocketbox) — 아바타 15종을 머리 교체·피부톤·옷 색 보정해 사용(`tools/asset-pipeline/people/build_people.mjs`) | MIT | 저작권·라이선스 고지 유지: `web/public/licenses/Microsoft-Rocketbox-LICENSE.txt` (Copyright (c) 2020 Microsoft) |
| 사람 얼굴 동아시아인 형상 통계 (`tools/asset-pipeline/people/face_stats.json`의 `mean_*`·`delta`·`pooled_sd`) | FairFace (Kärkkäinen & Joo 2021, huggingface.co/datasets/HuggingFaceM4/FairFace) 사진에서 MediaPipe로 얼굴 랜드마크를 뽑아 낸 집단 평균값만 보관(사진은 저장·배포하지 않음, `face_stats.py`) | CC BY 4.0 | 출처·라이선스·가공 사실 표기: `web/public/licenses/people-face-CREDITS.txt` |
| 사람 얼굴 깊이 차이 (`face_stats.json`의 `mh_delta`) | MakeHuman 1.x `macrodetails` asian/caucasian 타깃 (github.com/makehumancommunity/makehuman, `face_mh.py`) | CC0 1.0 | 의무 없음 |
| MediaPipe Face Landmarker 모델 | google-ai-edge/mediapipe | Apache-2.0 | 빌드 도구로만 사용(배포하지 않음) |
| 사람 동작 (걷기 35_01, 달리기 35_17, 서 있기 77_02, Rocketbox 골격에 리타깃) | CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), BVH 변환본(cgspeed / una-dinosauria/cmu-mocap) | 연구·상업 모두 자유 사용 | 감사 문구 권장: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." |
| 자동차·버스 모델 (`web/public/models/vehicles.glb`) | Sketchfab 업로드본(Objaverse 데이터셋 경유): DanielZhabotinsky 「Generic sedan 2010」·「City Compact '95」·「Generic SUV」, razor24 「2015 Hyundai Tucson」, yunho98 「Hyundai - Pother II (Bongo III)」, PolyLabs 「City Bus」 — 실제 치수로 맞추고 텍스처를 한 장으로 합치고 폴리곤을 줄여 사용(`tools/asset-pipeline/vehicles/`) | CC BY 4.0 | 저작자·원본 주소·라이선스·변경 사실 표기: `web/public/licenses/vehicles-CREDITS.txt`. 투싼·포터 모델에는 현대 로고가 남아 있어 상업 배포 전 지워야 함 |
| 앉은 자세 동작 (운전 drive, 승객 sit) | 직접 제작(`tools/asset-pipeline/humans/motion.mjs`의 `designedSit`) | 프로젝트 자체 | — |
| glTF Transform, meshoptimizer | donmccurdy/glTF-Transform, zeux/meshoptimizer | MIT | 빌드 도구로만 사용(모델 감소·압축). 게임은 three.js에 포함된 meshopt 디코더(MIT)를 씁니다 |
| Basis Universal 트랜스코더 (`web/public/basis/`) | BinomialLLC/basis_universal (three.js 배포본) | Apache-2.0 | 저작권 고지 |
| ktx2-encoder | gz65555/ktx2-encoder | MIT | 빌드 도구로만 사용 |
| 간판 이미지 제작용 폰트 61종 — 한글·라틴 44종 (Black Han Sans, Do Hyeon, Jua, Nanum Pen/Brush Script, Noto Sans/Serif KR, Nanum Myeongjo, Gugi, Yeon Sung, Sunflower, Song Myung, East Sea Dokdo, Gaegu, Dongle, Hi Melody, Gothic A1, Dokdo, Gamja Flower, Single Day, Stylish, Black And White Picture, Kirang Haerang, Cute Font, Poor Story, Gowun Batang/Dodum, Hahmlet, Orbit, Bebas Neue, Pacifico, Lobster, Oswald, Anton, Righteous, Monoton, Playfair Display, Abril Fatface, Great Vibes, Montserrat, Archivo Black, Permanent Marker, Bungee, Noto Emoji), 일본어 8종 (Noto Sans/Serif JP, Yuji Syuku, Yuji Boku, Zen Antique, Dela Gothic One, Shippori Mincho, RocknRoll One), 중국어 6종 (Noto Sans/Serif TC, Noto Serif SC, Ma Shan Zheng, ZCOOL XiaoWei, LXGW WenKai TC), 태국어 3종 (Noto Sans Thai, Kanit, Sriracha) | Google Fonts (@fontsource 패키지) | SIL Open Font License 1.1 | 빌드 때 간판 그림을 그리는 데만 쓰고 폰트 파일은 배포하지 않습니다. OFL은 폰트로 만든 결과물(이미지)에 제한을 두지 않습니다 |
| 렌즈 빗방울 셰이더 (`web/src/render/post.ts`의 `lensHash`·`lensLayer`·`lensHeight`)와 비 오는 밤 조명 기법 참고 | MengTo/skills (github.com/MengTo/skills, `game-development/build-lens-raindrops`, `procedural-film/light-photorealistic-threejs-sets`) — 셰이더를 옮겨 후처리에 맞게 고침 | MIT | 저작권·라이선스 고지 유지: `web/public/licenses/MengTo-skills-LICENSE.txt` (Copyright (c) 2026 Meng To), 코드 주석에 출처 표기 |
| 간판 이미지 제작용 폰트 Kosugi Maru (일본어 둥근고딕) | Google Fonts (@fontsource 패키지) | Apache License 2.0 | 위와 같이 빌드 때만 쓰고 배포하지 않습니다. 결과 이미지에 제한 없음 |
| 구급차·소방차 도장과 경광등 (`web/src/render/vehicleModels.ts`의 `serviceLivery`) | 직접 그림(캔버스). 차체는 위 자동차 모델의 1톤 트럭 | 자체 제작 | 없음. '119'와 기관 일반 명칭만 쓰고 특정 기관의 표장은 쓰지 않음 |

에셋을 추가할 때마다 이 표에 출처와 라이선스를 기록합니다. 무료 도구만 사용하는 결정(계획서 6.5)에 따라 CC0·오픈소스를 우선하고, CC BY는 출처 표기 파일을 함께 둘 때만 추가합니다.
