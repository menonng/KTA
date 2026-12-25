"""Cuts the operator's lease register down to what the plans need: shops.tsv (name, line, shop no., m2, trade).

  python -I shops_register.py <register.csv> <web/public/data/stations> shops.tsv

Register: 서울교통공사_지하상가임대정보, data.seoul.go.kr OA-12927 (no limits on use), as of 2025-12-31. The CSV itself
is not kept in the repository. Lines 1-8 of the operator only. A unit that is empty or being let has the
trade "-"; offices and shared workrooms are no shops and are left out.
"""
import csv, glob, json, os, re, sys
TRADE = {"편의점": "convenience", "식음료": "food", "밀키트": "food", "패션": "clothes", "화장품": "cosmetics", "플라워": "flower",
         "의약업": "pharmacy", "무인프린트": "print", "기타": "goods", "": "-"}
OUT = ("사무실", "공유오피스", "화상면접")
want = set()
for p in glob.glob(os.path.join(sys.argv[2], "*.json")):
    if not p.endswith("index.json"):
        d = json.load(open(p)); want |= {(d["name"], l) for l in d["lines"]}
R = []
for r in csv.DictReader(open(sys.argv[1], encoding="cp949", newline="")):
    n = re.sub(r"\(.*?\)|역$", "", re.sub(r"\(.*?\)", "", r["역명"])); l = int(re.search(r"\d+", r["호선"]).group())
    if (n, l) not in want or r["영업업종"] in OUT: continue
    t = "-" if r["사업진행단계"] or r["상가유형"] == "공실" else TRADE[r["영업업종"]]
    R.append((n, l, r["상가번호"], round(float(r["면적(제곱미터)"] or 0), 1), t))
R.sort(key=lambda q: (q[0], q[1], q[2]))
open(sys.argv[3], "w").write("".join("\t".join(map(str, q)) + "\n" for q in R)); print(len(R), "units,", sum(q[4] != "-" for q in R), "of them let")
