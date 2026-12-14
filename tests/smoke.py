# 기본 동작 확인: python3 tests/smoke.py
# 필요: pip install playwright && playwright install chromium
# 먼저 python3 build.py 로 index.html 을 만든 뒤 실행하세요.
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "file://" + os.path.join(ROOT, "index.html")
fails = []

def check(ok, msg):
    print(("  ok  " if ok else "  FAIL ") + msg)
    if not ok: fails.append(msg)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 390, "height": 844})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.goto(URL); pg.wait_for_timeout(1500)

    check(pg.locator(".mrhud .mfoe .n").count() == 1, "홈에 다음 상대가 보임")
    pg.click("[data-m=go]"); pg.wait_for_timeout(2200)
    check(not pg.locator("#vPlay").is_hidden(), "비무 시작 후 실전 화면")
    g = json.loads(pg.evaluate("()=>localStorage.getItem('sdk2-game')"))
    check(bool(g.get("foe")), "진행 중인 판에 상대가 저장됨")

    cells = pg.query_selector_all("#board .cell")
    for i, ch in enumerate(g["puz"]):
        if ch == "0":
            cells[i].click(); pg.keyboard.press(g["sol"][i]); pg.wait_for_timeout(60)
    pg.wait_for_timeout(2600)
    if not pg.locator("#evo").is_hidden():
        pg.click("#evo [data-e=ok]"); pg.wait_for_timeout(500)
    check(not pg.locator("#result").is_hidden(), "완주 후 결과 화면")
    check(pg.locator("#resBody.mrres").count() == 1, "무협 결과 화면")

    for t in ["Train", "Hero", "Rec", "Home"]:
        pg.click("#result [data-r=home]") if not pg.locator("#result").is_hidden() else None
        pg.click("#mnav button[data-t=%s]" % t); pg.wait_for_timeout(400)
        check(not pg.locator("#v" + t).is_hidden(), t + " 화면 열림")

    pg.evaluate("()=>{const o=JSON.parse(localStorage.getItem('sdk2-opts')||'{}');o.office=true;localStorage.setItem('sdk2-opts',JSON.stringify(o));}")
    pg.reload(); pg.wait_for_timeout(1000)
    check(not pg.evaluate("()=>document.documentElement.classList.contains('mr')"), "회사 모드에서 무협 화면 꺼짐")

    check(not errs, "페이지 오류 없음" + ("" if not errs else ": " + " | ".join(errs[:3])))
    b.close()

print("\n실패 %d개" % len(fails) if fails else "\n모두 통과")
sys.exit(1 if fails else 0)
