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
    for _ in range(4):
        pg.wait_for_timeout(2600)
        if pg.locator("#mrVs").is_visible(): pg.locator("#mrVs").click(); pg.wait_for_timeout(600)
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
    check(pg.locator("#resBody .loot2 .lkbig").count() == 1 and pg.locator("#resBody [data-ba]").count() == 2, "장비 착용 전후 그림")
    pg.click("#resBody [data-ba=b]"); pg.wait_for_timeout(200)
    check(pg.locator("#resBody [data-ba=b].on").count() == 1, "착용 전 보기 전환")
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
    # 4-2) 새 판에서도 확인창이 다시 뜨고, 키보드 H도 확인창을 거침
    pg.click("#result [data-r=retry]"); pg.wait_for_timeout(2200)
    fill(pg, upto=3); pg.click("#bHint"); pg.wait_for_timeout(400)
    check(pg.locator("#mrSheet [data-gate=yes]").is_visible(), "새 판에서도 힌트 확인창")
    pg.click("#mrSheet [data-gate=no]"); pg.wait_for_timeout(300)
    pg.keyboard.press("h"); pg.wait_for_timeout(400)
    check(pg.locator("#mrSheet [data-gate=yes]").is_visible(), "키보드 H도 확인창")
    pg.click("#mrSheet [data-gate=no]"); pg.wait_for_timeout(300)
    # 4-3) 마지막 칸을 틀린 채 제출 → 오답 복습에서 정답을 미리 보여주지 않음
    g = game(pg); cells = pg.query_selector_all("#board .cell")
    vals = pg.evaluate("()=>JSON.parse(localStorage.getItem('sdk2-game')).val")
    empt = [i for i, ch in enumerate(g["puz"]) if ch == "0" and str(vals[i]) in ("0", "")]
    for i in empt[:-1]:
        cells[i].click(); pg.keyboard.press(g["sol"][i]); pg.wait_for_timeout(650)
    last = empt[-1]; cells[last].click(); pg.keyboard.press(str(int(g["sol"][last]) % 9 + 1)); pg.wait_for_timeout(1500)
    pg.locator("#veil button").first.click(); pg.wait_for_timeout(600)
    cells = pg.query_selector_all("#board .cell"); cells[last].click(); pg.keyboard.press(g["sol"][last]); pg.wait_for_timeout(2500)
    for _ in range(6):
        if pg.locator("#result").is_visible(): break
        if pg.locator("#mrVs").is_visible(): pg.locator("#mrVs").click()
        if pg.locator("#evo").is_visible(): pg.locator("#evo button").last.click()
        pg.wait_for_timeout(1500)
    check(verdict(pg) == "격파 실패", "제출 오답으로 격파 실패 (" + verdict(pg) + ")")
    pg.screenshot(path=SH + "/5b-wrong.png", full_page=True)
    if pg.locator("#resBody [data-r=miss]").count():
        pg.click("#resBody [data-r=miss]"); pg.wait_for_timeout(800)
        tx = pg.locator("#qText").inner_text()
        check("정해지는 자리" not in tx and "정답은" not in tx, "오답 복습이 정답을 미리 말하지 않음")
        pg.screenshot(path=SH + "/5c-review.png")
        pg.click("#qHead [data-q=back]"); pg.wait_for_timeout(600)
    else: check(False, "오답 복습 버튼")

    # 5) 기록 화면
    pg.click("#mnav button[data-t=Home]"); pg.wait_for_timeout(400)
    pg.click("#mnav button[data-t=Rec]"); pg.wait_for_timeout(500)
    check(pg.locator("#rec .glist .gi").count() >= 4, "실전 기록 목록")
    w = pg.evaluate("()=>document.querySelector('#rec .glist .gi .w').getBoundingClientRect().width")
    check(w > 100, "기록 이름이 보임 (%dpx)" % w)
    pg.locator("#rec .glist .gi[data-rid]").first.click(); pg.wait_for_timeout(500)
    check(pg.locator("#mrSheet .gsheet").is_visible(), "지난 판 상세 열기")
    pg.evaluate("()=>document.querySelector('#mrSheet [data-gs=rep]').click()"); pg.wait_for_timeout(700)
    check(pg.locator("#report").is_visible(), "지난 판 코치 분석 열기")
    pg.screenshot(path=SH + "/6b-oldrep.png")
    pg.evaluate("()=>document.querySelector('#repBody [data-p=close]').click()"); pg.wait_for_timeout(400)
    pg.click("#vRec [data-rl='2']"); pg.wait_for_timeout(400)
    check("보통 기준" in pg.locator("#vRec").inner_text() or "보통" in pg.locator("#vRec .skl").evaluate("e=>e.previousElementSibling.innerText"), "보통 선택 시 기량도 보통 기준")
    pg.click("#vRec [data-rl='1']"); pg.wait_for_timeout(400)
    check(pg.locator("#rec .rfilt button").count() == 2, "기록 목록 난이도 필터")
    check(not pg.locator(".rec-total").first.is_visible() if pg.locator(".rec-total").count() else True, "누적 포인트 숨김")
    pg.screenshot(path=SH + "/6-rec.png", full_page=True)
    pg.click("#mnav button[data-t=Hero]"); pg.wait_for_timeout(700); pg.screenshot(path=SH + "/7-hero.png")
    pg.click("#vHero [data-ht=road]"); pg.wait_for_timeout(400)
    check(pg.locator("#vHero .chron .ce").count() + pg.locator("#vHero .ccard").count() >= 3, "연대기에 기록 남음")
    pg.screenshot(path=SH + "/7b-road.png", full_page=True)
    pg.click("#vHero [data-ht=tech]"); pg.wait_for_timeout(300); pg.screenshot(path=SH + "/7c-tech.png", full_page=True)
    pg.click("#vHero [data-ht=me]"); pg.wait_for_timeout(300)
    pg.click("#mnav button[data-t=Train]"); pg.wait_for_timeout(400)
    pg.click("#vTrain [data-tk=pointing]"); pg.wait_for_timeout(300)
    check(pg.locator("#mrSheet .tsheet").is_visible(), "미습득 초식도 눌러서 설명 보기")
    pg.screenshot(path=SH + "/7d-techsheet.png")
    pg.evaluate("()=>document.querySelector('#mrSheet [data-x]').click()"); pg.wait_for_timeout(200)
    pg.click("#mnav button[data-t=Home]"); pg.wait_for_timeout(700); pg.screenshot(path=SH + "/8-home2.png")
    pg.click("#vHome [data-m=foerev]"); pg.wait_for_timeout(400)
    check(pg.locator("#mrSheet .frev").is_visible(), "비무 복기 화면")
    pg.screenshot(path=SH + "/9-foerev.png")
    pg.evaluate("()=>document.querySelector('#mrSheet [data-x]').click()"); pg.wait_for_timeout(300)
    pg.click("#mnav button[data-t=Hero]"); pg.wait_for_timeout(500); pg.click("#vHero [data-ht=me]"); pg.wait_for_timeout(300)
    pg.locator("#vHero [data-rp='3']").click(); pg.wait_for_timeout(500)
    check(pg.locator("#mrSheet .rprev").is_visible(), "경지 미리보기")
    pg.screenshot(path=SH + "/9b-rank.png")
    check(not errs, "페이지 오류 없음" + ("" if not errs else ": " + " | ".join(errs[:3])))
    b.close()
print("\n실패 %d개" % len(fails) if fails else "\n모두 통과"); sys.exit(1 if fails else 0)
