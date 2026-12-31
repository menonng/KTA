# 이태원·녹사평·경리단·한남·해방촌

`web/src/render/heroes/districts/itaewon/`. 손으로 지은 건물은 15동입니다. 사진은 보기만 했고 커밋하지 않았습니다. 견주기는 `hero.sh` 그림(낮·밤·눈높이 1.7 m)으로만 했고 게임 전체는 띄우지 않았습니다.

## 1. 건물

'도면'은 건축가가 공개한 평면·입면·단면에서 읽은 것, '지도'는 타일의 건물 윤곽입니다. 큰길 이태원로의 건물번호는 길 시작(4268, 2393)에서 잰 거리 ÷ 10 m와 맞아서(179번으로 확인) 주소로 자리를 찾을 때 썼습니다.

| 번호 | id | 무엇 (가상 이름) | 주소·자리 | 본 사진 (게시일) | 잰 것 | 어림 |
|---|---|---|---|---|---|---|
| 1 | `itaewon_wave` | 흰 물결 콘크리트 사옥, 1층 물레다방 | 한남대로 104 | archdaily.com/610002 (2015-03-17) | 평면·층 높이 (도면) | 실내 |
| 2 | `itaewon_helix` | 검은 유리와 바깥 계단의 상가 MORROW ITEMS | 이태원로45길 모퉁이 | archdaily.com/946671 (2019년 준공) | 층 높이·정면 (도면) | 자리 ±1 m |
| 3 | `itaewon_fins` | 벽돌 기둥 사옥 '6' | (7455, 2888) | archdaily.com/1021888 (2024-10-03) | 평면·높이 (도면). 1.2 m 뒤로 물림 | 뒷면 |
| 4 | `itaewon_spiral` | 붉은 집과 나선 계단 | 신흥로25길 | archdaily.com/1189340 (2026-11-30) | 평면·높이 (도면) | 서쪽으로 약 0.7 m |
| 5 | `itaewon_burrow` | 구리빛 조개 계단의 상가 | 소월로20길 | archdaily.com/995373 (2023-01-24) | 폭 (지도) | 높이·부품 모두 사진에서 어림 (도면 없음) |
| 6 | `itaewon_soyo` | 금빛 띠 호텔 SOYO | 장문로 | archdaily.com/973794 (2021-12-18) | 폭 (지도 + 기준층 평면) | 높이 54.7 m, 옥탑 60.7 m (지도 60.1 m) |
| 7 | `itaewon_drum` | 테라코타 원통 미술관 | 이태원로55길 | oma·seoul.go.kr/storyw/architecture·news.samsungcnt.com (2026-05-15)·tatlerasia.com (2026-05-05) | 평면 (지도) | 원통 15 m, 네모 동 16.6 m |
| 8 | `itaewon_rust` | 녹슨 강판 상자 미술관 | 위와 같음 | 위와 같음 | 평면 (지도), 높이 10.25 m (지도 10.9 m와 비슷) | 판 배치, 세 옆면과 뒷면 |
| 9 | `itaewon_fold` | 접힌 경사 바닥 미술관 | 위와 같음 | 위와 같음 | 평면 (지도) | 바닥 높이 6.75·10.75 m, 안쪽 배치 |
| 10 | `itaewon_hall` | 초록 유리 공연장 HANNAM HALL | 이태원로 294 | ktriptips.com/eng/culture/1452335, traveldestinationkorean.blogspot.com (2017-04-13), en.prnasia.com (2026-12-21) | 평면 (지도) | 높이 18.5 m (지도 17 m), 남동쪽 덩어리와 낮은 날개 |
| 11 | `itaewon_yun` | 네거리 벽돌 호텔과 쇼핑몰 YOONSEUL | 이태원로 179 | info.koreacharts.com/tour/142767 (찍은 때 없음) | 폭 (지도), 정면 사진 원근으로 호텔 30.3 m·몰 18.6 m·광고판 15~20.4 m | 뒤쪽 낮은 집 (사진 없음) |
| 12 | `itaewon_mosque` | 언덕 위 모스크 | 우사단로 | theseoulguide.com/seoul-central-mosque (2013-09-02), nomadotravel.app (2026-08-12), codecorea.github.io (2020-02-22) | 평면 (지도) | 첨탑 약 31 m, 난간 13.4 m, 현관 바닥 4.2 m. 정면이 남쪽이라는 것은 해와 배경에서 미룸. 계단이 윤곽 안에 들도록 7.4 m 물림 |
| 13 | `itaewon_music` | 빈 틀 속 유리 음악 도서관 ODD MUSIC ROOM | 이태원로 246 | thespaces.com (2015-05-28), wallpaper.com (2015-06-15) | 틀의 폭 17.7 m·깊이 20 m (지도) | 높이 11 m, 유리 상자 자리, 바닥 기울기 |
| 14 | `itaewon_wax` | 철골 유리 레코드 가게 WAX & SLEEVE | 이태원로 248 | wallpaper.com (2016-08-09), thevinylfactory.com (2016-08-11) | 정면 폭 22.9 m (지도) | 높이 7.8 m, 옆면과 뒷면. **두 사진이 같은 정면이라 다른 각도로 확인하지 못했습니다** |
| 15 | `itaewon_punkt` | 유리막 뒤 점무늬 벽의 매장 PUNKT | 이태원로 261 | wallpaper.com (2010-09-01), ashadedviewonfashion.com (2010-10-22) | 폭 39 m (지도) | 높이 16.4 m, 점 배치. 자리는 번호 거리로 찾은 후보. **2010년 모습입니다**(2023년에 고쳤다는 기사가 있으나 사진을 보지 못함) |

삼각형은 한 동이 모두 합쳐 3,997~19,349개이고 그 가운데 작은 부품이 2,066~17,554개입니다. 늘 그리는 것은 가장 많은 `itaewon_wave`가 10,079개입니다.

일부러 뺀 것: 12의 아랍어 글씨(글자꼴이 없고 틀리면 안 되는 글), 9의 띠에 붙은 네온 작품과 옥상 조각들, 10의 조각과 컨테이너, 13 천장의 인쇄 그림, 6의 지하 벽돌 마당.

## 2. 새 이름

| 이름 | 어디 |
|---|---|
| 물레다방 | 1, 카페 |
| MORROW ITEMS | 2, 편집숍 |
| 6 | 3, 건물 번호판 |
| SOYO | 6, 호텔 |
| HANNAM HALL (한남공연장) | 10 |
| YOONSEUL HOTEL·윤슬호텔, YOONSEUL MALL | 11 |
| Maple Griddle House, DINER, RUNWELL, BUBBLE MOSS, SOON GLOW, ISEUL | 11의 식당·신발·비누·화장품·광고판 |
| ODD MUSIC ROOM | 13, 음악 도서관 |
| WAX & SLEEVE | 14, 레코드 가게 |
| PUNKT | 15, 옷 매장 |

메인이 `docs/brand-bible.md`에 옮겨 적어야 합니다.

## 3. 짓지 않은 건물

- **용산구청** (녹사평대로): 사진은 충분합니다(ktriptips.com/kor/culture/3013174, Mapillary 2025-03-11 `1757754778415158`·`679624784744747`). 그런데 사진에서 푼 평면(기운 평행사변형, 양 끝이 밖으로 기욺)이 지도 윤곽과 맞지 않고, 높이도 카메라 자리를 어떻게 두느냐에 따라 25~34 m로 갈렸습니다. 지도에는 24.3 m와 33.6 m 조각이 섞여 있습니다. 자리를 어림으로 두지 않으려고 외벽 줄만 냈습니다.
- 이태원로 272의 제과점 건물: 실내 사진만 찾았습니다.
- 이태원로 221의 디자인 호텔: 2019년 사진 한 장뿐이고 윤곽을 확정하지 못했습니다.
- 그랜드 하얏트 (남산 쪽): 곡면 유리 탑의 일부만 보이는 사진이라 외벽 줄만 냈습니다.
- 일신빌딩, 제일기획 별관, 경리단길 들머리 상가: 쓸 만한 바깥 사진을 찾지 못했습니다.
- 한남동 흰 임대 건물(vmspace.com Nzk4)과 유리블록 매장(design.co.kr/article/138691, 2025-11-10): 사진은 있으나 자리를 확정하지 못했습니다.
- Mapillary에는 이태원로 (6050, 2525) 동쪽과 한남동 안길 사진이 없습니다.

## 4. 지도와 다른 것

- (6010, 2500) 네거리 호텔: 35 m 윤곽이 앞쪽 4층 쇼핑몰까지 덮습니다. 14 m 윤곽과 겹칩니다.
- (6516, 2357), (7455, 2888): 지도는 헐린 옛 집입니다. 1절의 2와 3이 새 건물입니다.
- (6473, 2076) 원통 미술관: 지도 10.5 m, 사진 어림 15~16.6 m.
- (5793, 2938) h10과 (5801, 2953) h16: 2025-03-11 사진에는 밝은 석재 격자와 유리로 된 7층 넘는 새 건물 하나가 있습니다(`1214328920265708`). 꼭대기가 사진 밖이라 높이는 모릅니다.
- 용산구청 남쪽 바로 옆: 2025-03-11에 공사 가림막과 빈터입니다(`1175141587294166`).
- (5836, 3042) h7과 그 남쪽: 사진에는 공사장 가림막이 이어집니다(`947745474226418`). 이 집이 남아 있는지는 확인하지 못했습니다.

## 5. 외벽 줄

사진으로 본 13동입니다. 폭과 층 높이는 칸을 세어 어림한 값입니다. 보광로는 2016년 사진입니다.

```json
[
  { "at": [5764, 2863], "win": "curtain", "tint": "dark_blue", "color": "#2f5068", "accent": "#5d4a42", "bay": 1.5, "caps": true, "podium": "glass", "podiumStoreys": 1, "crown": "band", "src": "1757754778415158, 679624784744747, web:ktriptips.com/kor/culture/3013174", "conf": "observed" },
  { "at": [5733, 2824], "mat": "granite", "win": "fins", "color": "#c9c0a8", "accent": "#33383a", "bay": 3.0, "winW": 0.2, "podium": "stone", "podiumStoreys": 1, "crown": "none", "src": "1757754778415158", "conf": "observed" },
  { "at": [5778, 2899], "mat": "granite", "win": "punch", "color": "#c3bcab", "accent": "#4a5a60", "bay": 2.6, "winW": 0.55, "winH": 0.45, "crown": "coping", "src": "645248171440063, 679624784744747", "conf": "observed-approx" },
  { "at": [5778, 2922], "mat": "red_brick", "win": "ribbon", "color": "#87564a", "accent": "#33474a", "bay": 1.8, "winH": 0.4, "crown": "coping", "src": "645248171440063, 1214328920265708", "conf": "observed" },
  { "at": [5828, 2997], "win": "curtain", "tint": "dark_blue", "color": "#3d6a8c", "accent": "#7d8c96", "bay": 1.4, "podium": "glass", "podiumStoreys": 1, "crown": "none", "src": "685821770439494, 503157662621380", "conf": "observed-approx" },
  { "at": [5829, 3012], "mat": "buff_brick", "win": "ribbon", "color": "#8d7a5e", "accent": "#2f3130", "bay": 1.8, "winH": 0.45, "crown": "coping", "src": "685821770439494, 503157662621380", "conf": "observed-approx" },
  { "at": [5834, 3024], "mat": "metal", "win": "punch", "color": "#3a3a3b", "accent": "#26282a", "bay": 4.2, "winW": 0.4, "winH": 0.35, "podium": "glass", "podiumStoreys": 1, "crown": "none", "src": "685821770439494, 1625463071663998", "conf": "observed-approx" },
  { "at": [5886, 3162], "mat": "tile", "win": "punch", "color": "#857b6f", "accent": "#3d5258", "bay": 3.4, "winW": 0.5, "winH": 0.42, "podium": "glass", "podiumStoreys": 2, "crown": "coping", "src": "1201905981564228, 674349405030583", "conf": "observed-approx" },
  { "at": [6328, 1985], "win": "curtain", "tint": "dark_blue", "color": "#4a6377", "accent": "#7f8f99", "bay": 1.5, "crown": "none", "src": "web:tatlerasia.com/homes/architecture-design/chaebol-architecture-korea", "conf": "observed-weak" },
  { "at": [6067, 2495], "mat": "metal", "win": "ribbon", "color": "#a0623f", "accent": "#5b4436", "bay": 3.0, "winH": 0.6, "podium": "glass", "podiumStoreys": 1, "crown": "band", "src": "web:info.koreacharts.com/tour/142767", "conf": "observed-approx" },
  { "at": [6107, 2698], "mat": "granite", "win": "punch", "color": "#a59d8f", "accent": "#2c2f30", "bay": 3.0, "winW": 0.55, "winH": 0.5, "podium": "stone", "podiumStoreys": 1, "crown": "cornice", "src": "811659133102529, 309102344064931", "conf": "observed-approx" },
  { "at": [6123, 2771], "mat": "red_brick", "win": "punch", "color": "#8a4a3c", "accent": "#c4c2ba", "bay": 3.0, "winW": 0.5, "winH": 0.45, "podium": "glass", "podiumStoreys": 1, "crown": "coping", "src": "460195741752185", "conf": "observed-approx" },
  { "at": [6105, 2836], "mat": "concrete", "win": "ribbon", "color": "#a3a29b", "accent": "#4c5f5c", "bay": 1.8, "winH": 0.42, "podium": "glass", "podiumStoreys": 1, "crown": "none", "src": "276979407442951", "conf": "observed-approx" }
]
```

## 6. 공용에 바라는 것, 남은 것

- 아랍어 글자꼴(`tools/letters/glyphs.py`)이 있으면 모스크 문 위 글씨를 달 수 있습니다. 글은 아는 사람이 확인해야 합니다.
- `Face.wall`이 구멍 값을 소수 셋째 자리로 반올림해, 반올림하지 않은 띠와 맞대면 하늘이 새는 틈이 생깁니다. 주석에 적어 두면 좋겠습니다.
- 13의 지하 공연장과 지하 카페, 9의 바깥 테라스 바닥은 짓지 않았습니다. 걸을 수 있는 바닥도 지도 윤곽 그대로라 13의 틀 안으로는 들어갈 수 없습니다.
- 확인하지 못한 것: 게임 안에서의 모습과 비탈에 앉은 높이, 실제 GPU, 외벽 줄을 적용한 모습.
