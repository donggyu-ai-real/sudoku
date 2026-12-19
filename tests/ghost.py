# 그때의 나와 대결 화면 검사: python3 tests/ghost.py  (qa.html 필요)
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent.parent
K='sdk3-naru-preview54'
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
ST="(()=>{const S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'kwae',ng:20});S.sch.kwae.dan=1;S.master.met=1;S.visit.day=VISIT.dayNum(new Date());return S})()"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for w,h in [(390,844),(1280,800)]:
        p=b.new_page(viewport=dict(width=w,height=h)); err=[]; p.on('pageerror',lambda x:err.append(str(x))); e=p.evaluate
        p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(300)
        e(f"localStorage.clear();localStorage.setItem('{K}',JSON.stringify({ST}))"); p.reload(); p.wait_for_timeout(1200)
        # 판 하나: 10칸 → 50초 멈춤 → 나머지
        e("PLACE.prep('oneArm')"); p.wait_for_selector('[data-start]:not([disabled])'); p.locator('[data-start]').click(); p.wait_for_timeout(200)
        e("__v50.fill({count:10,total:30})"); e("__v50.adv(50)"); e("__v50.fill({total:120})"); p.wait_for_timeout(1500)
        e("document.querySelector('#moment')&&document.querySelector('#moment').click()"); p.wait_for_timeout(200)
        n0=e(f"JSON.parse(localStorage.getItem('{K}-replays')||'[]').length")
        T(f'{w} 끝낸 판이 입력 기록과 함께 저장',n0==1)
        e("MISC.records()"); p.wait_for_timeout(400)
        T(f'{w} 기록 화면: 그때의 나와 다시 겨루기',p.locator('[data-ghost]').count()==1)
        p.locator('[data-ghost]').click(); p.wait_for_selector('[data-start]')
        T(f'{w} 준비: 그때 막혔던 순간','칸째에서' in p.inner_text('.key3') and '멈췄다' in p.inner_text('.key3'))
        T(f'{w} 준비: 보상 없음·공식 기록 아님 설명','보상 없음' in p.inner_text('.key3') and p.locator('details.more').count()==1)
        T(f'{w} 준비: 그림자 인물(먹빛)',p.locator('.vs canvas.r.ghost').count()==1)
        ng0=e("UI.st.S.ng")
        p.locator('[data-start]').click(); p.wait_for_timeout(400)
        T(f'{w} 판: 상대 이름 그때의 나',"그때의 나" in p.inner_text('.top .md'))
        T(f'{w} 판: 같은 퍼즐',e(f"PLAY.P.puz.join('')===JSON.parse(localStorage.getItem('{K}-replays'))[0].puz"))
        T(f'{w} 판: 그림자 상반신은 흐린 내 모습',e("[...document.querySelectorAll('.duel canvas.av.him')].some(c=>c.classList.contains('ghost'))"))
        e("__v50.fill({count:10,total:20})"); e("__v50.adv(6)"); e("__v50.fill({total:60})"); p.wait_for_timeout(1500)
        T(f'{w} 결과: 막혔던 순간 비교',p.locator('.gcmp li').count()>=1 and '그때' in p.inner_text('.gcmp') and '이번엔' in p.inner_text('.gcmp'))
        T(f'{w} 결과: 구간 비교',"처음 20칸" in p.inner_text('.gcmp .gsp'))
        T(f'{w} 결과: 공식 기록 아님','공식 기록 아님' in p.inner_text('details.more summary'))
        T(f'{w} 그림자 판은 내공 없음',e("UI.st.S.ng")==ng0)
        T(f'{w} 그림자 판은 다시 저장하지 않음',e(f"JSON.parse(localStorage.getItem('{K}-replays')||'[]').length")==n0)
        T(f'{w} 공식 기록 표시 아님',e("UI.st.S.games.slice(-1)[0].official")==False and e("UI.st.S.games.slice(-1)[0].kind")=='ghost')
        T(f'{w} 다음: 다시 그때의 나와 / 기록으로',p.locator('[data-n1][data-again]').count()==1 and p.locator('[data-n2][data-rec]').count()==1)
        T(f'{w} 가로 넘침 없음',e('document.documentElement.scrollWidth')<=w+1)
        T(f'{w} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
