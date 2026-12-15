# PC 배치 확인: python3 tests/pc.py
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "file://" + os.path.join(ROOT, "index.html")
fails = []
def check(ok, msg):
    print(("  ok  " if ok else "  FAIL ") + msg)
    if not ok: fails.append(msg)
R = "e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}"
with sync_playwright() as p:
    b = p.chromium.launch()
    for W, H in [(1280, 800), (1440, 900), (1920, 1080), (1000, 800)]:
        pg = b.new_page(viewport={"width": W, "height": H}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(900)
        pc = pg.evaluate("()=>document.documentElement.classList.contains('pc')")
        if W < 1100:
            check(not pc, f"{W}×{H} 휴대폰 배치 유지"); pg.close(); continue
        check(pc, f"{W}×{H} PC 배치")
        nav = pg.eval_on_selector("#mnav", R); check(nav[2] <= 100 and nav[3] - nav[1] > H * .9, f"{W} 왼쪽 세로 메뉴")
        pan = pg.eval_on_selector(".mpanel", R); check(pan[2] <= W and pan[0] > W * .5, f"{W} 홈 정보 패널 오른쪽")
        pg.click("[data-m=go]"); pg.wait_for_timeout(2200)
        bd = pg.eval_on_selector("#board", R); bn = pg.eval_on_selector("#mrBand", R); ky = pg.eval_on_selector("#keys", R)
        check(bd[3] <= H and ky[3] <= H, f"{W} 판과 숫자 패드가 한 화면에")
        check(bd[2] - bd[0] >= min(520, H - 220), f"{W} 판 크기 {int(bd[2]-bd[0])}px")
        check(bn[2] <= bd[0] and bd[2] <= ky[0], f"{W} 상대 · 판 · 숫자 패드 겹치지 않음")
        check(not errs, f"{W} 페이지 오류 없음")
        pg.close()
    b.close()
print("\n실패 %d개" % len(fails) if fails else "\n모두 통과"); sys.exit(1 if fails else 0)
