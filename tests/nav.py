# 휴대폰 뒤로 가기 검사: python3 tests/nav.py
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,time,re
ROOT=Path(__file__).resolve().parent.parent
srv=subprocess.Popen([sys.executable,'-m','http.server','8768','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
ok=bad=0
def T(n,c):
    global ok,bad
    ok+=c; bad+=(not c); print(('통과' if c else '실패')+' · '+n)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=__import__('os').getenv('CHROME'),args=['--no-sandbox']); p=b.new_page(viewport=dict(width=390,height=844))
    p.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.abort())
    p.goto('http://127.0.0.1:8768/index.html'); p.wait_for_timeout(300)
    p.evaluate("localStorage.clear();localStorage.setItem('sdk3-naru',JSON.stringify(Object.assign(GROW.fresh(),{seen:{intro:1}})))"); p.reload(); p.wait_for_timeout(1000)
    p.locator('.scene .spot[data-p="hall"]').click(force=True); p.locator('#sheet [data-detail]').click(); p.wait_for_timeout(300)
    T('장소 화면',UI_cur:=p.evaluate('UI.cur')=='place')
    p.go_back(); p.wait_for_timeout(600)
    T('뒤로 가기 → 지역 화면, 페이지는 그대로',p.evaluate('UI.cur')=='reg' and '/index.html' in p.url)
    p.locator('.scene .spot[data-p="hall"]').click(force=True); p.locator('#sheet [data-foe="oneArm"]').click(); p.wait_for_selector('[data-start]:not([disabled])'); p.locator('[data-start]').click(); p.wait_for_timeout(300)
    p.go_back(); p.wait_for_timeout(500)
    T('판 중 뒤로 가기 → 판 유지 + 그만둘지 묻기',p.evaluate('UI.cur')=='play' and '판을 접을까' in p.inner_text('#veil'))
    p.locator('#veil button',has_text='계속 푼다').click(); p.wait_for_timeout(200)
    T('계속 푼다 → 판 그대로',p.evaluate('UI.cur')=='play' and p.locator('#veil').is_hidden())
    p.locator('[data-x]').click(); p.locator('#veil button',has_text='그만둔다').click(); p.wait_for_timeout(600)
    T('그만둔다 → 지역 화면',p.evaluate('UI.cur')=='reg')
    p.locator('.scene .spot[data-p="bank"]').click(force=True); p.locator('#sheet [data-detail]').click(); p.wait_for_timeout(200); p.locator('[data-back]').click(); p.wait_for_timeout(600)
    T('앱 안 버튼으로 돌아온 뒤 히스토리가 쌓이지 않음',p.evaluate('history.state')==None)
    b.close()
finally: srv.terminate()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
