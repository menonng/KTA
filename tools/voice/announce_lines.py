#!/usr/bin/env python3
"""Subway announcement script: every spoken fragment the game splices into announcements.

Built from the real announcements' sentence frames (Seoul Metro, Line 9, AREX, Korail; see
docs/implementation-plan.md 2026-12-09 (4)) and the operators' multilingual station names.
Station names that contain a real university's name in their official English or Chinese form
are read by the Korean station name instead (Hongdae-ipgu, Idae, Seogangdae, Sukdae-ipgu; 梨大),
following docs/brand-bible.md.

`clips()` returns (id, lang, text, tier). Tier 1: what a ride on the lines the game runs today
hears most; 2: the rest of the built stations; 3: optional extras.
`meta()` is the table the game reads (written into web/public/audio/announce/index.json).
"""

# key, Korean, English, Chinese (None: not announced / no reliable official form), Japanese,
# real lines (1-9, 30 Gyeongui-Jungang, 31 AREX, 0 Sillim Line)
STATIONS = [
    ('hongdae', '홍대입구', 'Hongdae-ipgu', '弘大入口', 'ホンデイック', [2, 31, 30]),
    ('gajwa', '가좌', 'Gajwa', None, 'カジャ', [30]),
    ('eungam', '응암', 'Eungam', None, 'ウンアム', [6]),
    ('yeokchon', '역촌', 'Yeokchon', None, 'ヨクチョン', [6]),
    ('gusan', '구산', 'Gusan', None, 'クサン', [6]),
    ('yeonsinnae', '연신내', 'Yeonsinnae', None, 'ヨンシンネ', [3, 6]),
    ('gupabal', '구파발', 'Gupabal', None, 'クパバル', [3]),
    ('sangsu', '상수', 'Sangsu', None, 'サンス', [6]),
    ('yeouido', '여의도', 'Yeouido', '汝矣岛', 'ヨイド', [5, 9]),
    ('gukhoe', '국회의사당', 'National Assembly', None, 'クッケウィサダン', [9]),
    ('daebang', '대방', 'Daebang', '大方', 'テバン', [1, 0]),
    ('singil', '신길', 'Singil', '新吉', 'シンギル', [1, 5]),
    ('byeongmu', '서울지방병무청', 'Seoul Regional Military Manpower Administration', None, 'ソウルチバンビョンムチョン', [0]),
    ('boramae', '보라매', 'Boramae', None, 'ポラメ', [7, 0]),
    ('jeungsan', '증산', 'Jeungsan', None, 'チュンサン', [6]),
    ('saejeol', '새절', 'Saejeol', None, 'セジョル', [6]),
    ('hapjeong', '합정', 'Hapjeong', '合井', 'ハプチョン', [2, 6]),
    ('mangwon', '망원', 'Mangwon', None, 'マンウォン', [6]),
    ('ydpmarket', '영등포시장', 'Yeongdeungpo Market', None, 'ヨンドゥンポシジャン', [5]),
    ('yeongdeungpo', '영등포', 'Yeongdeungpo', None, 'ヨンドゥンポ', [1]),
    ('sinpung', '신풍', 'Sinpung', None, 'シンプン', [7]),
    ('worldcup', '월드컵경기장', 'World Cup Stadium', None, 'ワールドカップキョンギジャン', [6]),
    ('dmc', '디지털미디어시티', 'Digital Media City', '数码媒体城', 'デジタルメディアシティ', [6, 30, 31]),
    ('seonyudo', '선유도', 'Seonyudo', None, 'ソニュド', [9]),
    ('dangsan', '당산', 'Dangsan', '堂山', 'タンサン', [2, 9]),
    ('ydpoffice', '영등포구청', 'Yeongdeungpo-gu Office', '永登浦区厅', 'ヨンドゥンポグチョン', [2, 5]),
    ('mullae', '문래', 'Mullae', None, 'ムルレ', [2]),
    ('sindorim', '신도림', 'Sindorim', '新道林', 'シンドリム', [1, 2]),
    ('guro', '구로디지털단지', 'Guro Digital Complex', None, 'クロディジトルダンジ', [2]),
    ('daerim', '대림', 'Daerim', '大林', 'テリム', [2, 7]),
    ('sinmokdong', '신목동', 'Sinmok-dong', None, 'シンモクトン', [9]),
    ('yangpyeong', '양평', 'Yangpyeong', None, 'ヤンピョン', [5]),
    ('dorimcheon', '도림천', 'Dorimcheon', None, 'トリムチョン', [2]),
    ('nokbeon', '녹번', 'Nokbeon', None, 'ノクポン', [3]),
    ('bulgwang', '불광', 'Bulgwang', '佛光', 'プルグァン', [3, 6]),
    ('seogangdae', '서강대', 'Seogangdae', None, 'ソガンデ', [30]),
    ('gwangheungchang', '광흥창', 'Gwangheungchang', None, 'クァンフンチャン', [6]),
    ('yeouinaru', '여의나루', 'Yeouinaru', None, 'ヨイナル', [5]),
    ('saetgang', '샛강', 'Saetgang', None, 'セッカン', [9, 0]),
    ('sinchon', '신촌', 'Sinchon', None, 'シンチョン', [2]),
    ('idae', '이대', 'Idae', None, 'イデ', [2]),
    ('daeheung', '대흥', 'Daeheung', None, 'テフン', [6]),
    ('mapo', '마포', 'Mapo', None, 'マポ', [5]),
    ('ahyeon', '아현', 'Ahyeon', None, 'アヒョン', [2]),
    ('aeogae', '애오개', 'Aeogae', None, 'エオゲ', [5]),
    ('gongdeok', '공덕', 'Gongdeok', '孔德', 'コンドク', [5, 6, 30, 31]),
    ('chungjeongno', '충정로', 'Chungjeongno', '忠正路', 'チュンジョンノ', [2, 5]),
    ('seodaemun', '서대문', 'Seodaemun', None, 'ソデムン', [5]),
    ('seoul', '서울역', 'Seoul Station', '首尔站', 'ソウル駅', [1, 4, 30, 31]),
    ('hyochang', '효창공원앞', 'Hyochang Park', '孝昌公园前', 'ヒョチャンコンウォンアプ', [6, 30]),
    ('yongsan', '용산', 'Yongsan', '龙山', 'ヨンサン', [1, 30]),
    ('sinyongsan', '신용산', 'Sinyongsan', None, 'シニョンサン', [4]),
    ('hoehyeon', '회현', 'Hoehyeon', None, 'フェヒョン', [4]),
    ('cityhall', '시청', 'City Hall', '市厅', 'シチョン', [1, 2]),
    ('gwanghwamun', '광화문', 'Gwanghwamun', '光化门', 'クァンファムン', [5]),
    ('sukdae', '숙대입구', 'Sukdae-ipgu', None, 'スクテイック', [4]),
    ('samgakji', '삼각지', 'Samgakji', '三角地', 'サムガクチ', [4, 6]),
    ('ichon', '이촌', 'Ichon', '二村', 'イチョン', [4, 30]),
    ('myeongdong', '명동', 'Myeong-dong', '明洞', 'ミョンドン', [4]),
    ('euljiro1', '을지로입구', 'Euljiro il-ga', None, 'ウルチロイック', [2]),
    ('jonggak', '종각', 'Jonggak', None, 'チョンガク', [1]),
    ('noksapyeong', '녹사평', 'Noksapyeong', None, 'ノクサピョン', [6]),
    ('seobinggo', '서빙고', 'Seobinggo', None, 'ソビンゴ', [30]),
    ('hangangjin', '한강진', 'Hangangjin', None, 'ハンガンジン', [6]),
    ('itaewon', '이태원', 'Itaewon', '梨泰院', 'イテウォン', [6]),
    ('beotigogae', '버티고개', 'Beotigogae', None, 'ポティゴゲ', [6]),
    # On the lines' station lists (sim/stations.ts LINE_SEQ) but not built yet.
    ('jongno5', '종로5가', 'Jongno o-ga', None, 'チョンノオガ', [1]),
    ('jongno3', '종로3가', 'Jongno sam-ga', '钟路三街', 'チョンノサムガ', [1, 3, 5]),
    ('euljiro3', '을지로3가', 'Euljiro sam-ga', '乙支路三街', 'ウルチロサムガ', [2, 3]),
    ('ddp', '동대문역사문화공원', 'Dongdaemun History and Culture Park', '东大门历史文化公园', 'トンデムンヨクサムナコンウォン', [2, 4, 5]),
    ('chungmuro', '충무로', 'Chungmuro', '忠武路', 'チュンムロ', [3, 4]),
    ('namyeong', '남영', 'Namyeong', None, 'ナミョン', [1]),
    ('susaek', '수색', 'Susaek', None, 'スセク', [30]),
    ('mapogu', '마포구청', 'Mapo-gu Office', None, 'マポグチョン', [6]),
]
# On LINE_SEQ but without a built station box on the map yet (2026-12-09).
NOT_BUILT = {'jongno5', 'jongno3', 'euljiro3', 'ddp', 'chungmuro', 'namyeong', 'susaek', 'mapogu'}
# The stations of the lines rides run on today (tier 1 for their arrival sentences).
RIDE_LINES = {1, 2, 4, 5, 6, 30, 31}
TIER1 = {'hongdae', 'hapjeong', 'sinchon', 'idae', 'ahyeon', 'chungjeongno', 'cityhall', 'euljiro1', 'dangsan',
         'seoul', 'gongdeok', 'dmc', 'myeongdong', 'hoehyeon', 'jonggak', 'gwanghwamun', 'seodaemun', 'aeogae',
         'mapo', 'sangsu', 'mangwon', 'gwangheungchang', 'daeheung', 'gajwa', 'seogangdae', 'sukdae'}
# Major stations announced in Chinese and Japanese besides the transfer stations.
MAJOR = {'myeongdong', 'gwanghwamun', 'itaewon'}
# Korail station numbers (Gyeongui-Jungang Line), read out in English.
KORAIL_NO = {'hongdae': 'K314', 'gajwa': 'K315', 'seogangdae': 'K313', 'gongdeok': 'K312', 'hyochang': 'K311',
             'yongsan': 'K110', 'ichon': 'K111', 'seobinggo': 'K112', 'dmc': 'K316', 'susaek': 'K317'}

LINE_KO = {0: '신림선', 30: '경의중앙선', 31: '공항철도', **{n: f'{n}호선' for n in range(1, 10)}}
NUM_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
LINE_EN = {0: 'the Sillim Line', 30: 'the Gyeongui-Jungang Line', 31: 'the Airport Railroad', **{n: f'Line number {NUM_EN[n]}' for n in range(1, 10)}}

# Destinations: key, Korean, English. Which line and direction uses which is in the game (announce.ts).
DESTS = [
    ('soyosan', '소요산', 'Soyosan'), ('incheon', '인천', 'Incheon'), ('jinjeop', '진접', 'Jinjeop'), ('oido', '오이도', 'Oido'),
    ('banghwa', '방화', 'Banghwa'), ('hanam', '하남검단산', 'Hanam Geomdansan'), ('eungam', '응암', 'Eungam'), ('sinnae', '신내', 'Sinnae'),
    ('munsan', '문산', 'Munsan'), ('yongmun', '용문', 'Yongmun'), ('seoul', '서울역', 'Seoul Station'),
    ('airport2', '인천공항2터미널', 'Incheon International Airport Terminal two'),
    ('daehwa', '대화', 'Daehwa'), ('ogeum', '오금', 'Ogeum'), ('jangam', '장암', 'Jangam'), ('seongnam', '석남', 'Seongnam'),
    ('gaehwa', '개화', 'Gaehwa'), ('vhs', '중앙보훈병원', 'VHS Medical Center'), ('saetgang', '샛강', 'Saetgang'), ('gwanaksan', '관악산', 'Gwanaksan'),
]
DEST_TIER = {k: (1 if k in ('soyosan', 'incheon', 'jinjeop', 'oido', 'banghwa', 'hanam', 'eungam', 'sinnae', 'munsan', 'yongmun', 'seoul', 'airport2') else 3) for k, _, _ in DESTS}


def has_batchim(s):
    c = ord(s[-1]) - 0xAC00
    return 0 <= c < 11172 and c % 28 != 0


def ko_pair(name):
    """'홍대입구, 홍대입구역' — a name already ending in 역 (서울역) is not given a second 역."""
    return f'{name}, {name}' if name.endswith('역') else f'{name}, {name}역'


def order(lines, key):
    """Announcement order of transfer lines: numbered lines, Gyeongui-Jungang, AREX, Sillim
    (홍대입구 alone calls AREX before the Gyeongui-Jungang Line)."""
    rank = lambda n: (n if 1 <= n <= 9 else {30: 20, 31: 21, 0: 22}[n])
    out = sorted(lines, key=rank)
    if key == 'hongdae' and 30 in out and 31 in out:
        out.remove(31)
        out.insert(out.index(30), 31)
    return out


def ko_lines(lines):
    names = [LINE_KO[n] for n in lines]
    last = names[-1]
    tail = '으로' if has_batchim(last) else '로'
    if len(names) == 2:
        return f'{names[0]}{"과" if has_batchim(names[0]) else "와"} {last}{tail}'
    return ', '.join(names) + tail


def en_lines(lines):
    names = [LINE_EN[n] for n in lines]
    if len(names) == 1:
        return names[0]
    return ', '.join(names[:-1]) + ', and ' + names[-1]


def xfer_id(lines):
    return '-'.join(str(n) for n in lines)


def ja_arr(ja):
    return f'まもなく、{ja}です。' if ja.endswith('駅') else f'まもなく、{ja}、{ja}駅です。'


def zh_arr(zh):
    return f'前方到站是，{zh}。' if zh.endswith('站') else f'前方到站是，{zh}，{zh}站。'


def clips():
    out = []
    add = lambda i, lang, text, tier: out.append((i, lang, text, tier))
    en_sets = {}
    for key, ko, en, zh, ja, lines in STATIONS:
        t = 1 if key in TIER1 else 2
        # Korean arrival: plain, and per line ridden in from at a transfer station (the other lines named).
        add(f'ko_arr_{key}', 'ko', f'이번 역은 {ko_pair(ko)}입니다.', t if len(lines) == 1 or t == 2 else 2)
        if len(lines) > 1:
            for n in lines:
                other = order([m for m in lines if m != n], key)
                tt = 1 if (t == 1 and n in RIDE_LINES) else 2
                add(f'ko_xarr_{key}_{n}', 'ko', f'이번 역은 {ko_lines(other)} 갈아타실 수 있는 {ko_pair(ko)}입니다.', tt)
                en_sets.setdefault(xfer_id(other), (other, tt))
                if tt < en_sets[xfer_id(other)][1]:
                    en_sets[xfer_id(other)] = (other, tt)
        add(f'en_arr_{key}', 'en', f'This stop is {en}, {en}.' if en != 'Seoul Station' else 'This stop is Seoul Station.', t)
        add(f'ko_next_{key}', 'ko', f'다음 역은 {ko_pair(ko)}입니다.', 3)
        if key in KORAIL_NO:
            no = KORAIL_NO[key]
            add(f'en_no_{key}', 'en', f'The station number is {no[0]}, {" ".join(NUM_EN[int(d)] for d in no[1:])}.', t)
        if len(lines) > 1 or key in MAJOR or 31 in lines:
            tz = 1 if (key in TIER1 or key in MAJOR) else 2
            if zh:
                add(f'zh_arr_{key}', 'zh', zh_arr(zh), tz)
            add(f'ja_arr_{key}', 'ja', ja_arr(ja), tz)
    for xid, (lines, tt) in en_sets.items():
        add(f'en_xfer_{xid}', 'en', f'You can transfer to {en_lines(lines)}.', tt)
    for key, ko, en in DESTS:
        t = DEST_TIER[key]
        add(f'ko_bound_{key}', 'ko', f'이 열차는 {ko}행 열차입니다.', t)
        add(f'en_bound_{key}', 'en', f'This train is bound for {en}.', t)
        add(f'ko_pbound_{key}', 'ko', f'지금 {ko}행 열차가 들어오고 있습니다.', t)
        add(f'en_pbound_{key}', 'en', f'The train for {en} is approaching.', t)
    for key in ('gaehwa', 'vhs'):
        ko = dict((k, v) for k, v, _ in DESTS)[key]
        en = dict((k, e) for k, _, e in DESTS)[key]
        add(f'ko9_pbound_{key}', 'ko', f'지금, {ko}행, 일반열차가 들어오고 있습니다.', 3)
        add(f'en9_pbound_{key}', 'en', f'The all stop train for, {en}, is now arriving.', 3)
    for key in ('seoul', 'airport2'):
        ko = dict((k, v) for k, v, _ in DESTS)[key]
        en = dict((k, e) for k, _, e in DESTS)[key]
        add(f'ko_arexbound_{key}', 'ko', f'이 열차는 {ko}행 일반열차입니다.', 1)
        add(f'en_arexbound_{key}', 'en', f'This train is an all-stop train bound for {en}.', 1)
    G = [
        # in the car
        ('ko_door_l', 'ko', '내리실 문은 왼쪽입니다.', 1),
        ('ko_door_r', 'ko', '내리실 문은 오른쪽입니다.', 1),
        ('en_door_l', 'en', 'The doors are on your left.', 1),
        ('en_door_r', 'en', 'The doors are on your right.', 1),
        ('en9_door_l', 'en', 'You may exit on the left.', 2),
        ('en9_door_r', 'en', 'You may exit on the right.', 2),
        ('ko_close', 'ko', '출입문 닫습니다.', 1),
        ('ko9_close', 'ko', '열차 출입문 닫습니다. 출입문 닫습니다.', 2),
        ('en_close', 'en', 'The doors are closing.', 1),
        ('ko_arex_close', 'ko', '열차가 곧 출발합니다. 출입문 닫습니다.', 1),
        ('en_arex_close', 'en', 'Train is ready to depart. The doors are closing.', 1),
        ('ko_korail_close', 'ko', '열차가 출발하오니 한 걸음 물러서 주시기 바랍니다. 출입문 닫겠습니다.', 1),
        ('ko_last', 'ko', '우리 열차의 마지막 역입니다. 내리실 때에는 차 안에 두고 내리는 물건이 없는지 다시 한번 살펴보시기 바랍니다.', 1),
        ('en_last', 'en', 'This is the last station. Please make sure you have all your belongings with you when you leave the train. Thank you.', 1),
        ('zh_last', 'zh', '本次列车的终点站到了。', 2),
        ('ja_last', 'ja', '終点です。', 2),
        ('ko_arex_hello', 'ko', '오늘도 공항철도를 이용해 주셔서 고맙습니다.', 1),
        ('ko_inner', 'ko', '이 열차는 내선순환 열차입니다.', 1),
        ('ko_outer', 'ko', '이 열차는 외선순환 열차입니다.', 1),
        ('en_inner', 'en', 'This is an inner circle train.', 1),
        ('en_outer', 'en', 'This is an outer circle train.', 1),
        ('ko_ktx', 'ko', '빠르고 편안한 케이티엑스와 일반열차를 이용하실 고객께서는 이번 역에서 내리시기 바랍니다.', 2),
        ('ko_gap', 'ko', '이 역은 전동차와 승강장 사이가 넓으니, 내리실 때 발 빠짐에 주의하시기 바랍니다.', 3),
        ('en_gap', 'en', 'Please watch your step.', 3),
        # on the platform
        ('ko_p_inner', 'ko', '지금 내선순환 열차가 들어오고 있습니다.', 1),
        ('ko_p_outer', 'ko', '지금 외선순환 열차가 들어오고 있습니다.', 1),
        ('en_p_inner', 'en', 'The inner circle train is approaching.', 1),
        ('en_p_outer', 'en', 'The outer circle train is approaching.', 1),
        ('ko_p_board', 'ko', '승객 여러분께서는 내리는 사람이 모두 하차한 다음, 안전하게 승차하시기 바랍니다.', 1),
        ('ko_p_term', 'ko', '지금 이 역까지만 운행하는 열차가 들어오고 있습니다.', 1),
        ('en_p_term', 'en', 'The train arriving terminates here.', 1),
        ('ko_psd_open', 'ko', '안전문이 열립니다.', 1),
        ('ko_psd_close', 'ko', '안전문이 닫힙니다. 한 걸음 물러나 주시기 바랍니다.', 1),
        ('ko_end', 'ko', '지금 우리 역의 모든 열차 운행이 끝났습니다.', 3),
    ]
    for g in G:
        add(*g)
    return out


def meta():
    """What announce.ts needs: station name → key, its lines, which languages it has."""
    st = {}
    for key, ko, en, zh, ja, lines in STATIONS:
        st[ko] = {'k': key, 'l': lines}
    return {'stations': st, 'xfer': {key: order([m for m in lines], key) for key, _, _, _, _, lines in STATIONS if len(lines) > 1},
            'dests': {ko: key for key, ko, _ in DESTS}}


if __name__ == '__main__':
    import collections, sys
    c = clips()
    ids = [x[0] for x in c]
    assert len(ids) == len(set(ids)), [k for k, v in collections.Counter(ids).items() if v > 1]
    by = collections.Counter((x[3], x[1]) for x in c)
    for k in sorted(by):
        print(k, by[k])
    print('total', len(c))
    if '-v' in sys.argv:
        for x in c:
            print(*x, sep='\t')
