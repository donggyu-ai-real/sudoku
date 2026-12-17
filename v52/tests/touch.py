# 터치 검사: 알림(#toast)이 버튼을 가리거나 입력을 막지 않는지. python3 qa.py 뒤 python3 tests/touch.py
from playwright.sync_api import sync_playwright
from pathlib import Path
import os, sys
ROOT=Path(__file__).resolve().parent.parent
URL=(ROOT/'qa.html').as_uri(); K='sdk3-naru-preview54'
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    ok+=bool(c); bad+=(not c); print(('통과' if c else '실패')+' · '+n,'' if c else i)
ST="(()=>{let S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'jeong'});S.sch.jeong.dan=2;S.master.met=1;S.unlock={ferry:1};S.foes.oneArm={met:1,tries:1,wins:1,hist:[],firstWin:1,firstS:null,perfect:null,best:90};S.inv.push('s_long');return S})()"
with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
  for w,h in [(360,780),(390,844),(430,932)]:
    ctx=b.new_context(viewport=dict(width=w,height=h),has_touch=True,is_mobile=True,device_scale_factor=2); p=ctx.new_page()
    p.route('**/*',lambda r:r.abort() if r.request.url.startswith('http') else r.continue_())
    p.goto(URL); p.wait_for_timeout(300); p.evaluate("localStorage.clear();localStorage.setItem('"+K+"',JSON.stringify("+ST+"))"); p.reload(); p.wait_for_timeout(1200)
    T(f'{w} 알림은 입력을 가로채지 않음(pointer-events:none)',p.evaluate("getComputedStyle(document.getElementById('toast')).pointerEvents")=='none')
    # 나루의 주인 격파 → 보상 카드 착용(알림) → 바로 '강을 건넌다' 터치
    p.evaluate("PLACE.prep('ferry')"); p.wait_for_selector('[data-start]:not([disabled])'); p.tap('[data-start]'); p.wait_for_timeout(300)
    end=p.evaluate('__v50.P.plan.end'); p.evaluate(f'__v50.fill({{total:{end*0.78},sel:"focus",boxOrder:[6,7,8,3,4,5,0,1,2]}})'); p.wait_for_timeout(1500)
    p.evaluate("document.querySelector('[data-skip]')&&document.querySelector('[data-skip]').click()"); p.wait_for_timeout(300)
    wear=p.locator('[data-wear]').first
    if wear.count():
        wear.tap(); p.wait_for_timeout(200)
        T(f'{w} 착용 알림 표시',p.locator('#toast').is_visible())
        tb=p.evaluate("(()=>{const r=document.getElementById('toast').getBoundingClientRect();return [r.top,r.bottom]})()")
        btn=p.locator('.btns .act').first; bb=btn.bounding_box()
        T(f'{w} 알림이 아래 주요 버튼과 겹치지 않음',tb[1]<=bb['y'] or tb[0]>=bb['y']+bb['height'],(tb,bb))
        btn.tap(); p.wait_for_timeout(1200)
        T(f'{w} 알림이 떠 있는 동안 주요 버튼 터치가 먹힘',p.evaluate('UI.cur')!='res',p.evaluate('UI.cur'))
        T(f'{w} 화면이 바뀌면 이전 알림 사라짐',p.locator('#toast').is_hidden())
    # 같은 알림 연속 → 하나만
    p.evaluate("UI.toast('같은 알림');UI.toast('같은 알림');UI.toast('같은 알림')")
    T(f'{w} 같은 알림 연속 호출 → 한 개',p.evaluate("document.querySelectorAll('#toast').length")==1 and p.inner_text('#toast')=='같은 알림')
    ctx.close()
  b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
