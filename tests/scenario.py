# 시나리오 확인: python3 tests/scenario.py  (약 2분)
import json, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "file://" + os.path.join(ROOT, "index.html"); SH = os.path.join(ROOT, "tests", "shots")
fails = []
def check(ok, msg):
    print(("  ok  " if ok else "  FAIL ") + msg)
    if not ok: fails.append(msg)

def game(pg): return json.loads(pg.evaluate("()=>localStorage.getItem('sdk2-game')"))
def fill(pg, gap=650, wrong_at=None, upto=None):
    g = game(pg); cells = pg.query_selector_all("#board .cell"); n = 0
    for i, ch in enumerate(g["puz"]):
        if ch != "0": continue
        if upto is not None and n >= upto: break
        cells[i].click()
        if n == wrong_at:
            w = str(int(g["sol"][i]) % 9 + 1); pg.keyboard.press(w); pg.wait_for_timeout(gap)
        pg.keyboard.press(g["sol"][i]); pg.wait_for_timeout(gap); n += 1
def dismiss(pg):
    for _ in range(3):
        pg.wait_for_timeout(2600)
        if pg.locator("#evo").is_visible(): pg.locator("#evo button").last.click(); pg.wait_for_timeout(500)
        else: break
def verdict(pg): return pg.locator("#resBody .verdict").inner_text() if pg.locator("#resBody .verdict").count() else ""

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 390, "height": 844})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(1500)
    pg.screenshot(path=SH + "/1-home.png")

    # 1) 너무 빠른 입력 → 기록 제외
    pg.click("[data-m=go]"); pg.wait_for_timeout(2200)
    fill(pg, gap=40); dismiss(pg)
    check(verdict(pg) == "기록 제외", "빠른 입력은 기록 제외 (" + verdict(pg) + ")")
    pg.click("#result [data-r=home]"); pg.wait_for_timeout(600)

    # 2) 수련터 사범 정상 격파
    pg.click("[data-m=go]"); pg.wait_for_timeout(2200)
    pg.screenshot(path=SH + "/2-play.png")
    fill(pg); dismiss(pg)
    check(verdict(pg) == "격파", "첫 상대 격파 (" + verdict(pg) + ")")
    check(pg.locator("#resBody .loot2 canvas").count() == 2, "장비 착용 전후 그림")
    pg.screenshot(path=SH + "/3-win.png", full_page=True)
    pg.click("#result [data-r=home]"); pg.wait_for_timeout(600)

    # 3) 스스로 고친 오답이 있어도 떠돌이 검객 격파
    pg.click("[data-m=go]"); pg.wait_for_timeout(2200)
    check(game(pg).get("foe") == "f2", "다음 상대는 떠돌이 검객")
    fill(pg, wrong_at=3); dismiss(pg)
    check(verdict(pg) == "격파", "고친 오답은 감점 없이 격파 (" + verdict(pg) + ")")
    pg.click("#result [data-r=home]"); pg.wait_for_timeout(600)

    # 4) S 상대에게 힌트 → 확인창, 쓰면 패배 원인 표시
    pg.click("[data-m=go]"); pg.wait_for_timeout(2200)
    fill(pg, upto=5); pg.click("#bHint"); pg.wait_for_timeout(500)
    check(pg.locator("#mrSheet [data-gate=yes]").is_visible(), "S 상대에게 힌트 누르면 확인창")
    pg.screenshot(path=SH + "/4-gate.png")
    pg.click("#mrSheet [data-gate=yes]"); pg.wait_for_timeout(600)
    check(pg.locator("#sheetBg").is_visible(), "힌트 설명 열림")
    pg.screenshot(path=SH + "/4b-hint.png")
    pg.click("#sheetClose"); pg.wait_for_timeout(400)
    g = game(pg); cells = pg.query_selector_all("#board .cell")
    vals = pg.evaluate("()=>JSON.parse(localStorage.getItem('sdk2-game')).val")
    for i, ch in enumerate(g["puz"]):
        v = vals[i] if isinstance(vals, list) else vals[i]
        if ch == "0" and str(v) in ("0", ""):
            cells[i].click(); pg.keyboard.press(g["sol"][i]); pg.wait_for_timeout(650)
    dismiss(pg)
    check(verdict(pg) == "격파 실패", "힌트 사용으로 격파 실패 (" + verdict(pg) + ")")
    check(pg.locator("#resBody .moment").count() == 1, "패배 원인 카드")
    pg.screenshot(path=SH + "/5-lose.png", full_page=True)
    pg.click("#resBody [data-r=report]"); pg.wait_for_timeout(800)
    pg.locator("#repBody [data-p=close]").first.click(); pg.wait_for_timeout(500)
    check(pg.locator("#result").is_visible(), "리포트 닫으면 결과 화면으로")
    pg.click("#result [data-r=home]"); pg.wait_for_timeout(600)

    # 5) 기록 화면
    pg.click("#mnav button[data-t=Rec]"); pg.wait_for_timeout(500)
    check(pg.locator("#rec .rlist p").count() >= 3, "실전 기록 목록")
    check(not pg.locator(".rec-total").first.is_visible() if pg.locator(".rec-total").count() else True, "누적 포인트 숨김")
    pg.screenshot(path=SH + "/6-rec.png", full_page=True)
    pg.click("#mnav button[data-t=Hero]"); pg.wait_for_timeout(700); pg.screenshot(path=SH + "/7-hero.png")
    pg.click("#mnav button[data-t=Home]"); pg.wait_for_timeout(700); pg.screenshot(path=SH + "/8-home2.png")
    check(not errs, "페이지 오류 없음" + ("" if not errs else ": " + " | ".join(errs[:3])))
    b.close()
print("\n실패 %d개" % len(fails) if fails else "\n모두 통과"); sys.exit(1 if fails else 0)
