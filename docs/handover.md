# 인수인계 (2027-01-01)

새 세션은 이 문서와 `docs/districts/README.md`를 읽고 바로 이어 갑니다. 사용자는 작업을 중간에 묻지 말고 스스로 판단해 이어 가기를 바랍니다.

## 지금 하는 일

사용자 지시(2026-12-31): **"홍대입구식 건물 디테일화 작업을 현재 구현된 장소 전범위로 확장"**, 이어서(2027-01-01) **"지금 결과물은 좀 애매애매함. 이제까지 고퀄리티를 위해 할애한 요소들을 앞으로의 작업에서는 총동원"**. 그래서 손으로 지은 건물을 구역마다 에이전트 하나씩 붙여 `docs/districts/README.md`의 '빠짐없이 쓰는 것' 목록을 다 채울 때까지 다시 짓습니다.

| 구역 | 상태 |
|---|---|
| 용산구청, 합정, 영등포, 신촌, 이태원, 연남, 여의도, 은평, 용산, 종로, 광화문, 공덕, 서울역 둘레, 홍대입구(22동), 을지로 | 끝나고 배포됨 |
| 현 서울역 역사·광장·버스환승센터 | 끝, 배포함(2027-01-01). 버스 차로와 서쪽 입구도 지음. 두 쪽 계단은 보이기만 하고 오르지 못함. 전에는 지도의 일반 건물로만 서 있었음 |

- 홍대입구 건물 코드는 `web/src/render/heroes/hongdae/`와 `{hongik,corner,station}.ts`입니다. 둘레 땅 높이 표는 `hongdae/land.ts`이고, 지형이나 `on`을 바꾸면 다시 만듭니다. `hoodTower`는 사진을 못 구해 대부분 어림입니다
- 나머지 구역의 약한 순서는 `tools/heroes/check.sh`가 남기는 `count.txt`(가까이에서 그리는 삼각형이 적은 순)로 봅니다. 을지로는 curtain·tilt·silver, 광화문은 corner·gov·museum, 공덕은 bluebank·arches부터입니다
- 다시 지은 구역에서 남은 것: 합정 아파트 네 동(`hapjeong_flats_*`)의 창틀·난간·창 깊이, 여의도 나무(잎 지는 나무 부품이 없어 소나무로 대신함)

## 하는 방법

1. 작업 사본: `git worktree add -b up/<구역> <스크래치>/wt/up-<구역> HEAD`, `web/node_modules`와 `tools/softgl/node_modules`는 링크합니다. 에이전트는 한 번에 3~4개가 알맞습니다(CPU 4개, 6개를 돌리면 게임 화면 찍기가 시간 제한에 걸렸습니다)
2. 에이전트에게는 `docs/districts/agent-brief.md`를 읽히고 작업 사본, 스크래치 폴더, 구역, 약한 건물 목록, 커밋 끝줄만 알려 줍니다. 에이전트는 자기 구역 파일만 고치고, 공용 파일은 메인 세션이 고칩니다
3. 끝나면 사진과 나란히 둔 그림을 직접 보고 병합한 뒤 `bash tools/heroes/check.sh <폴더>`, `node tools/checks/browserstart.mjs web/dist <폴더>`(진짜 브라우저), 게임 안 화면, 커밋, `bash tools/heroes/deploy.sh`, Cloudflare 결과 확인, 작업 사본 삭제 순서입니다
4. 게임 안 화면(기본이 높음이니 `Q=ultra`를 꼭 붙입니다): `Q=ultra SIZE=1200x800 GV='이름,ex,ey,ez,tx,ty,tz,fov;…' TC=ix,iz timeout 560 tools/softgl/run.sh act <폴더>/dist tools/softgl/acts/place.mjs <출력>`. `TC`는 약 1.1 km 타일 번호입니다(홍대입구 0,0 · 합정 -1,0 · 여의도 0,3 · 영등포 -3,4 · 용산구청 5,2)

새 컨테이너에서 한 번 준비할 것(`$S`는 스크래치 폴더):

```sh
(cd web && npm ci); (cd tools/softgl && npm install --no-audit --no-fund)
cargo run --release -q -p kta-core --example mapdump -- web/public/data/tiles seoul > $S/map.jsonl     # 이웃 건물 윤곽
# 간판 글자 윤곽(names.json을 고칠 때만)
mkdir -p $S/fonts && (cd $S/fonts && npm init -y >/dev/null && npm i pretendard @fontsource/barlow-condensed @fontsource/graduate @fontsource/jost @fontsource/noto-serif-tc)
python3 -m venv $S/py && $S/py/bin/pip install fonttools brotli skia-pathops
```

글꼴 묶음이 더 필요하다고 나오면 `tools/letters/glyphs.py` 머리의 목록을 봅니다. 참고 사진은 옮기지 못했습니다. 구역 기록에 적힌 사진 번호와 주소로 다시 받습니다(Mapillary는 `tools/heroes/mapillary.py`).

## 지킬 것 (CLAUDE.md에 없는 것)

- 사용자 기기: 9600X + RX 9070 XT. 홍대입구 최상에서 느리다고 했습니다(로딩 초기에는 더). 두 번 줄여 배포했고 새 F3 화면을 기다립니다. 새 작업이 그리기 호출을 늘리지 않게 합니다(공용 재질만 씁니다). 이 컨테이너의 속도를 실제 속도처럼 말하지 않습니다
- 사용자가 보낸 사진·영상은 보기만 하고 커밋·텍스처로 쓰지 않으며, 찍힌 사람을 재현하지 않습니다
- **자유롭게 쓸 수 없는 역 평면은 저장소 이력에 남기지 않습니다.** 이전 세션 가지 `claude/local-session-gpu-setup-0092b0-mv92nz`에 끝나지 않은 `fin/*` 백업이 있습니다. 그대로 병합하지 말고, 필요한 파일만 가져온 뒤 `withdrawn.py`를 돌립니다
- 거리 사진으로 잰 높이 보정(CC BY-SA)은 사용자가 정하기 전에는 게임에 넣지 않습니다
- 다시 시도하지 않을 곳: rideseoul 서버의 스크립트, Wikimedia 사진(429), hi-eut.com(429), gadoarchitecture.com(403), V-World 3D 모델. 소리는 Freesound·BigSoundBank·OpenGameArt·Kenney·Wikimedia에서 받지 않습니다
- 사용자에게 오래 소식이 없으면 몇 단어로 짧게 알리고 이어 갑니다. 결과는 실제 사진 옆에 게임 화면을 두고 보입니다

## 사용자가 새로 준 목록 (2027-01-01, 먼저 합니다)

"각 구별 구현 안된 곳과 외교부 청사 건너편, 현실 조선호텔 있는 곳의 문화재와 다른 건물들, 현실과의 일치 여부, 숙정여대 부근, 용산역 옆 부지, 서울역(npc도 수정), 아이파크몰 구현, 파크원 백화점쪽 구현"

- [됨] 외교부 둘레(`gwanghwamun_{doryeom,point,church,annex,bridge,court,wall,gov2}`), 환구단과 둘레(`sogong_{shrine,court,gate,hotel…}`), 용산역 복합몰·광장·정비창 빈 터(`yongsan_{mall,drum,steps,south,…,yard*}`)
- [됨] 서울역: 두 쪽 계단을 오르내림, 역 안 사람(여행 가방·배낭), 사람끼리 겹침 없애기(`sim/apart.rs`)
- [됨] 파크원 백화점 쪽(`yeouido_store*` 여덟)과 호텔, 숙명여대 부근(새 구역 `sookdae`, 이름은 숙정여자대학교)
- [됨] 상암 DMC(새 구역 `sangam`, 열한 동과 광장). 지도가 끝나던 곳이라 길과 집 508채를 타일 하나(`seoul_x_sangam.bin`)로 더했습니다. 방법은 `docs/districts/README.md` '지도 밖에 지을 때'
- [됨] 한국은행 옛 본관·본관, 롯데·신세계 자리, 소공로(`sogong_*`, 기록 `docs/districts/sogong.md` 6절). 옛 모델 `lm_bok`은 뺐습니다
- [됨] 여의도 금융가와 방송사(`yeouido_{krx*,bitdeul*,pension,post,teachers,tv_*,statebank,green_*,phone,sail}`), 신촌 대학병원·백화점·통일로(`sinchon_{hosp*,store*,pipe,police*,rib_*,bent}`), 은평한옥마을과 혁신파크(`eunpyeong_{hanok*,gate,twintop,…}`)
- [됨] 종각·신문로·을지로입구·회현·통일로(25 id), 용산 박물관 둘레·전자상가·한남동(16 id), 합정·공덕·당산(25 id). 사진이 없어 못 지은 곳은 각 구역 기록의 '남은 것'
- [됨] **걸어 들어가는 실내**(사용자 2027-01-01 "백화점, 용산 아이파크몰, 서울역 내부도 구현해줘"): 파크원 백화점 1~6층, 용산역 몰 1~6층과 옥상 정원, 서울역 대합실·3·4층·아울렛·승강장. 틀과 규칙은 `docs/districts/README.md` '걸어 들어가는 실내'. 둘째 손질(밀도)도 세 곳 모두 끝났습니다: 상품은 제 모양, 표지·가구·천장 설비를 사진의 목록대로 채웠고, 플레이어가 있는 층과 위아래 한 층의 물건만 그립니다. 바닥 조각 사이 틈은 `climb.ts` `CRACK`이 건너뛰고, `herowalk`가 한 걸음에 1 m 넘게 떨어지면 실패로 봅니다. 남은 것: 몰 1층 원통과 동쪽 블록이 아직 성김, 지하층(코어 바닥이 땅보다 낮을 수 없음), 다른 백화점
- **사용자 2027-01-02 "일단 가만히 서있는 가짜 npc모두 없애. 모자란 것 이어서 진행하고, 모두 끝낸 뒤에는 강남과 잠실로."**
  - [됨] 굳은 사람 모형을 모두 지웠습니다(`guest`, `insiders.ts`, 벽 셰이더의 사람, 가게의 제자리 손님). 다시 넣지 않습니다. 행인이 멈춰 있는지는 `examples/crowdstill`로 봅니다
  - [됨] 용산역 몰 1층, 문래·양평·구로디지털단지 13동(`guro`), 신길·대방·보라매역 11곳(`boramae`), 파크원 백화점 지하 1·2층(땅 밑 바닥: README '지하층')
  - [됨] 사용자 "새로 만든 곳들이 단색 도형을 쓰고 텍스쳐 질감을 전혀 안쓰는 문제 수정해줘. 무조건 텍스쳐를 입혀야 해": 실내 재질 `inn`이 색을 보고 질감을 입힙니다(`mats.ts` `hkStuff`). 바깥벽(`stone`·`conc`·`metal`)의 밝은 색이 하얗게 타 질감이 묻히는 것은 아직 손대지 않았습니다
  - [됨] 강남·잠실 지도 바탕(타일 65개 `seoul_se_*`, 기록 `docs/notes/southeast.md`). 이 타일은 다시 만들지 않습니다(번호가 바뀜)
  - **사용자 2027-01-02 "서브 에이전트는 규칙이 있고 반복적인 일에만 위임하고 수 좀 줄여. 나머지는 너가해. 라떼월드타워 좀 아쉬움."**: 랜드마크는 메인 세션이 직접 짓습니다. 에이전트는 둘만 남겼습니다(강남역 `up/gangnam`, 삼성역·테헤란로 `up/samsung`: 사무실 탑처럼 같은 방식이 되풀이되는 일). 끝나면 더 늘리지 않습니다
  - [됨] 강남역 둘레 10 id(`gangnam`, 국기원·사거리 모퉁이 가게는 아직), 삼성역·테헤란로 20 id(`samsung`, 선큰 입구와 몰 안은 아직). 에이전트는 이제 없습니다
  - [됨] 라떼월드타워(`jamsil_tower`, `jamsil_crown`, 기록 `docs/districts/jamsil.md`). 남은 잠실: 몰, 놀이공원 돔과 호수의 섬, 호텔, 석촌호수(물 위를 걸을 수 있음), 종합운동장, 고속터미널, 압구정 백화점. 빈 작업 사본 `wt/jamsil`, `wt/jamsil2`는 지워도 됩니다
  - **사용자 2027-01-02 "롯데월드타워의 꽃은 곡률과 꼭대기임. 3d정보도 찾아보고 최대한 원본과 동일하게 구현"**: [됨] 탑 겉모양을 오픈스트리트맵 3D 건물 조각에서 뽑아 다시 지었습니다(`tools/heroes/towershape.py` → `jamsil/towershape.ts`, `towerplan.ts`, `tower.ts`). 솔기는 마주 보는 두 모서리(서북서–동남동)를 타고 내려옵니다. 어림한 것: 층 덩어리에 준 높이, 갈래 머리 0.9배, 유리 색
  - **사용자 2027-01-02 "실제 롯데월드타워 안에는 백화점이랑 전망대 같은게 있음. 실내 시진도 구해봐."**: [됨] 로비와 전망대(466 m), 그 사이 승강기(`HeroWalk.lifts`, E 키). 기록 `docs/districts/jamsil.md` '탑 실내'. [안 됨] 발치의 몰(`se_15_4#77`, 아트리움 사진은 모았습니다), 승강기 타는 움직임
  - **사용자 2027-01-02 "지금은 아랫쪽이 너무 사각기둥임. 실제 근접 사진이나 단면도 같은거 참고해봐. 아래 몰 부분도 내가 준 사진이랑 외형 사진 보고 수정."**: [됨] 탑 아랫부분의 배흘림과 둥근 모서리, 꼭대기, 몰 두 동의 겉(`malls.ts`). [안 됨] 몰 실내, 공연장 지붕, 밤 모습 확인
  - 그다음: 강남역과 테헤란로, 삼성역, 잠실의 이름난 건물을 구역마다 손으로 짓기
- 그다음: `docs/districts/gaps.md`의 순서대로(⑨ 안양천 건너·보라매·구로디지털단지)

## 그다음 할 일

1. 구역마다 아직 손대지 않은 건물(사진 있음): 당인동 발전소 공원 탱크, 창천 공원 옆 색 판 건물, 충정로 붉은 판 사무실, 한남동 흰 임대 건물과 유리블록 가게. 각 구역 기록 4절의 지도 오류
2. 공용 부품: 잎 지는 나무, `pane`에 색, 밤에 켜진 방이 조금 하얗게 탐, 소나무·깃대·볼라드에 충돌 없음, 용산구청 삼각형이 6만을 조금 넘음
3. 시작 시간: 목표는 9600X+9070 XT 최상에서 로딩 창 0.5초·전체 2초, i5-1240P 높음에서 합계 5초·평균 50 fps입니다(사용자 2027-01-01). 한 일은 `docs/notes/graphics.md` '시작'. 사용자의 F3 `coverMs`·`loadMs`를 기다립니다. 남은 것: 첫 방문의 103 MB, 차 모델 읽기, 차로, 가비지 정리
4. 성능: 사람 층 그리기, 먼 상자, 간판, 메모리 정리(GC)
5. 눈에 보이는 것 목록 `docs/visual-elements.md`의 남은 줄, 종로 가로수 철제 덮개와 조업 주차 칸, 명동 수레 옆 행인, 횡단보도 (-1225, -890)
6. 대림역 주변: 사용자가 고증 오류로 꼽았지만 사진을 찾지 못했습니다. 망원시장 타일이 없습니다
7. 계획서: Claude Doc 'KTA 비주얼 기반 개편 계획' https://claude.ai/artifact/CZskySZaLWn1Z2CybhJy58
