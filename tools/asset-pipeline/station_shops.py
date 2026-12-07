#!/usr/bin/env python3
"""Shops inside subway stations, from the operator's lease register.

Source: 서울교통공사 「상가임대 현황」 (data.seoul.go.kr OA-12927, file of 2025-12-31; 이용허락범위
제한 없음). Download the CSV from the dataset page, then:

    python3 -I station_shops.py <서울교통공사_지하상가 임대정보_20251231.csv> ../../web/src/data/station_shops.json

Only the station, the line, the trade and the floor area are kept (no contract dates or rents).
A unit with no trade is vacant (공실, or out to tender). The game builds each station's shopfronts
from this list; shop names are invented.
"""
import csv, io, json, re, sys, collections

TRADE = {'패션': 'fashion', '식음료': 'food', '기타': 'misc', '편의점': 'cvs', '플라워': 'flower', '화장품': 'beauty',
         '의약업': 'pharmacy', '사무실': 'office', '공유오피스': 'office', '화상면접': 'office', '무인프린트': 'print', '밀키트': 'mealkit', '': 'vacant'}

def main(src, out):
    raw = open(src, 'rb').read()
    try:
        text = raw.decode('utf-8-sig')
    except UnicodeDecodeError:
        text = raw.decode('cp949')
    by = collections.defaultdict(list)
    for r in csv.DictReader(io.StringIO(text)):
        # "시청(1)역", "합정(6)역", "홍대입구역" -> station name without the line mark and 역
        name = re.sub(r'\(\d+\)', '', r['역명'].strip())
        name = name[:-1] if name.endswith('역') and name != '서울역' else name
        name = '서울역' if name == '서울' else name
        line = int(re.sub(r'\D', '', r['호선']) or 0)
        trade = TRADE.get(r['영업업종'].strip(), 'misc')
        try:
            area = round(float(r['면적(제곱미터)']))
        except ValueError:
            area = 0
        by[name].append([line, trade, area])
    for v in by.values():
        v.sort()
    json.dump({'source': '서울교통공사 상가임대 현황 (data.seoul.go.kr OA-12927), 2025-12-31', 'stations': dict(sorted(by.items()))},
              open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(by), 'stations,', sum(len(v) for v in by.values()), 'units')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
