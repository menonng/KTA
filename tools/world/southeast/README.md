# 강남·잠실을 만드는 차례

작업 폴더(커밋하지 않음)에서 돌립니다. `REPO`는 저장소입니다. Python에 scipy·shapely·duckdb·scikit-learn·rasterio·pillow가 필요합니다. 설명은 `docs/notes/southeast.md`에 있습니다.

1. 받기(로그인 없이 됩니다): OSM은 `python3 -I $REPO/tools/world/fetch_extent.py <범위보다 넉넉한 사각형.json> se osm-chunks`로 `data-src/osm/se.osm`. 한강·탄천 관계 152336·3769500·9035438(`river/`). Overture 건물 `overture.py`(`ov_b.parquet`). 3D-GloBFP 격자 2423·2426(figshare 28906499, `glo/a`·`glo/b`)을 `globfp.py`로 `glo.parquet`. 상가정보(data.go.kr 15083033, `biz/x/`). 구 경계 Nominatim(`boundary/`), 행정동 Overpass(`adm/admin.json`). 생활인구(OA-14991)
2. `extent_se.py`: 강의 윤곽과 짓는 범위(`se_extent.json` → `tools/world/extent_southeast.json`)
3. `fuse.py`: 건물(윤곽·높이·층수·쓰임새)과 상가 표. `tame.py`: 학교·절·공원·가는 집의 추정 층수를 낮추고, 확인한 높이(`SURE`)를 넣기. `trees.py`: 가로수. `ways.py`: 길을 JSON으로
4. `kta-datatool`을 `KTA_TILE=1000 KTA_EXTENT=se_extent.json KTA_BIZ=se_stores.tsv`로 돌리고, `tools/world/signreuse.py`로 간판 도안을 고릅니다
5. `stage.sh`: `examples/mapjoin`(지도에 있는 것 빼기) → `--patch-roads` → `--patch-roadgaps` → `--patch-roadclear` → `--patch-passages` → `--patch-mouths` → `mapjoin` 한 번 더. (`all.sh`가 4~5를, `derive.sh`가 8~9의 대부분을 합니다) `install.py`: 타일을 넣고 `seoul.tiles.json` 끝에 적기
6. 강: `tools/world/river_geo.py` → `riversplice.py`(x 8,900 서쪽은 옛것 그대로)
7. 땅: `demfit.py` → `landmake.py 1` → `--patch-railland` → `examples/landways` → `tools/world/river_banks.py lay` → `landmake.py 2`
8. `ovp.py`로 OSM을 도구들이 읽는 꼴로 바꾸고 `complex_geo`·`uses_geo`·`park_geo`·`realuse`를 새 타일에만 돌린 뒤 `merge.py`·`plains.py`로 옛 자료 뒤에 붙입니다. `places.py`, `dongs.py`, `tools/world/areas.py … <옛 west_areas.json>`, `region_stats.py`, `tools/world/wildground.py`
9. 탄천·양재천: `streamsin.py` → `examples/stream_dump` → `tools/world/streams_geo.py --southeast <옛 streams.json> …`
10. 역 통로: `examples/linkplan`. 검사: `stairwalk`·`exitwalk`·`lanecheck`·`drivecheck`·`streamcheck`
