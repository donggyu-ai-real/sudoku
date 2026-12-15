# 판정 로직 회귀 테스트: python3 tests/logic.py  (몇 초)
# 숙달·경지·패배 원인·도움 감점처럼 화면만 봐서는 놓치기 쉬운 계산을 직접 확인해요.
import json, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "file://" + os.path.join(ROOT, "index.html") + "#dev"
fails = []
def check(ok, msg):
    print(("  ok  " if ok else "  FAIL ") + msg)
    if not ok: fails.append(msg)

def games(level, scores, grade=lambda s: "S" if s >= 95 else "A"):
    import time
    now = int(time.time() * 1000)
    return [{"l": level, "s": s, "g": grade(s), "t": 300, "ts": now - i * 3600_000, "clean": True, "solo": True, "foe": ""} for i, s in enumerate(scores)]

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    pg.goto(URL); pg.wait_for_timeout(800)
    def setmr(patch):
        pg.evaluate("p=>{ const m=JSON.parse(localStorage.getItem('sdk2-mr')); Object.assign(m,p); localStorage.setItem('sdk2-mr',JSON.stringify(m)); }", patch)
        pg.reload(); pg.wait_for_timeout(600)
    allwon = {f"f{i}": {"s": 1, "n": 1, "best": 96, "at": "2026-12-01"} for i in range(1, 16)}

    # 숙달: 10판이 안 되면 S가 7번이어도 숙달 아님
    setmr({"games": games(5, [96]*7), "f": allwon, "ng": 400})
    check(pg.evaluate("()=>__mr.isMastered(5)") is False, "전문가 7판 모두 S여도 10판 전에는 숙달 아님")
    check(pg.evaluate("()=>__mr.mrRankCan()") == 5, "그 상태에서 현경 아님 (화경까지)")
    setmr({"games": games(5, [96]*7 + [90]*3), "f": allwon, "ng": 400})
    check(pg.evaluate("()=>__mr.isMastered(5)") is True, "10판 중 S 7번이면 숙달")
    check(pg.evaluate("()=>__mr.mrRankCan()") == 6, "숙달과 내공이 있으면 현경")
    setmr({"games": games(5, [96]*6 + [90]*4), "f": allwon, "ng": 400})
    check(pg.evaluate("()=>__mr.isMastered(5)") is False, "10판 중 S 6번이면 숙달 아님")
    setmr({"games": games(5, [96]*7 + [90]*3), "f": allwon, "ng": 250})
    check(pg.evaluate("()=>__mr.mrRankCan()") == 5, "숙달이어도 내공 5갑자 전이면 현경 아님")

    # 패배 원인: 감점 하나를 없앴다면 이겼는지로 판단
    f = "__mr.FOES.find(x=>x.c.g==='S'&&!x.c.solo&&!x.c.clean)"
    lc = lambda x: pg.evaluate("x=>__mr.lossCause(" + f + ",x)", x)
    check(lc({"s": 93, "tm": 39, "ac": 30, "ind": 24, "clean": True, "solo": False}) == "help", "시간 1점 + 힌트 6점 → 힌트가 원인")
    check(lc({"s": 93, "tm": 33, "ac": 30, "ind": 30, "clean": True, "solo": True}) == "time", "시간만 7점 부족 → 시간")
    check(lc({"s": 92, "tm": 38, "ac": 30, "ind": 24, "clean": True, "solo": False}) == "help", "힌트를 빼면 이김 → 힌트")
    check(lc({"s": 84, "tm": 30, "ac": 30, "ind": 24, "clean": True, "solo": False}) == "mix", "어느 하나만 빼서는 못 이김 → 복합")
    check(lc({"s": 97, "tm": 40, "ac": 30, "ind": 27, "clean": True, "solo": False}) is None, "95점 이상이면 원인 없음")
    fs = "__mr.FOES.find(x=>x.c.solo)"
    check(pg.evaluate("x=>__mr.lossCause(" + fs + ",x)", {"s": 99, "tm": 40, "ac": 30, "ind": 29, "clean": True, "solo": False}) == "help", "도움 금지 상대는 점수가 높아도 도움이 원인")
    fc = "__mr.FOES.find(x=>x.c.clean)"
    check(pg.evaluate("x=>__mr.lossCause(" + fc + ",x)", {"s": 92, "tm": 40, "ac": 22, "ind": 30, "clean": False, "solo": True}) == "wrong", "제출 오답 금지 상대는 오답이 원인")

    # 전성기: 연속 10판 평균
    pk = pg.evaluate("()=>__mr.peakOf([96,95,100,90,97,99,92,95,96,98].map((s,i)=>({s,g:s>=95?'S':'A',t:330,clean:true,ts:i})))")
    check(abs(pk["avg"] - 95.8) < 0.01 and pk["s"] == 8, "전성기 평균 95.8점 · S 8번")
    b.close()
print("\n실패 %d개" % len(fails) if fails else "\n모두 통과"); sys.exit(1 if fails else 0)
