# 거리 사진 3D 재구성 (MapAnything)

Mapillary 360° 사진으로 거리 한 블록을 재구성해 건물 높이·외벽선·도로 폭을 게임 자료와 견주는 스크립트입니다(2026-12-20 시범, `docs/implementation-plan.md` (86)). 결과를 게임 메시나 텍스처로 쓰지 않습니다.

## 지킬 것
- 가중치는 `facebook/map-anything-apache`(Apache-2.0)만 씁니다. `facebook/map-anything`은 CC BY-NC라 광고가 들어갈 이 게임에 쓰지 않습니다.
- 사진은 Mapillary 공식 API로만 받습니다. 구글·카카오·네이버 거리뷰와 구글 어스는 약관 때문에 쓰지 않습니다.
- 사진·점구름은 저장소 밖 폴더에 두고 커밋하지 않습니다.
- 토큰은 환경변수 `MAPILLARY_TOKEN`으로만 줍니다.

## 순서
```sh
pip install torch numpy pillow matplotlib   # 그리고 github.com/facebookresearch/map-anything 설치
python q.py meta.json                                              # 구역 사진 목록 (좌표는 파일 안)
python fetch_pano.py meta.json <시퀀스> pano/ preview/ 0,1,2        # 360° 사진과 네 방향 미리보기
python make_views.py meta.json <시퀀스> pano/ views/ 0:90:25:80,…   # 번호:방향:올려보기:시야각으로 잘라 냄 + 출처 기록
python run_ma.py views/ runC.npz KP                                # KP: 카메라 값과 자세를 함께 넣음
cargo run --release -q -p kta-core --example area_dump -- …        # 게임 건물 윤곽·높이
python analyze.py runC.npz views/ area.json out/                   # 좌표 맞추기, 건물별 높이, 그림
```
`section.py`(도로 단면), `elevation.py`(길가 입면, 동교로에 맞춘 값이 들어 있음), `overlay.py`(사진 위 높이 등고선), `bldgid.py`(화소별 건물 번호)는 `analyze.py` 결과를 읽습니다.

- 사진만 넣으면 미터 배율이 10~37 % 어긋납니다. 반드시 `KP`로 돌립니다(오차 약 ±1~3 m).
- `run_ma.py`는 CPU용입니다(스레드 4, bf16). GPU로 옮길 때는 모델과 입력을 장치로 보냅니다.
- `mapatch.py`는 DINOv2 코드가 torch hub 캐시에 이미 있을 때 GitHub 확인과 가중치 받기를 건너뜁니다. GitHub에 바로 닿는 기계에서는 `run_ma.py`의 `import mapatch`를 빼도 됩니다.
