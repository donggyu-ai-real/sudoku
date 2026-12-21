# 오늘의 방문객·방문록 화면 검사: python3 tests/visit.py  (qa.html 필요)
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
ST="(()=>{const S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'kwae',ng:20});S.sch.kwae.dan=1;S.master.met=1;return S})()"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for w,h in [(390,844),(1280,800)]:
        p=b.new_page(viewport=dict(width=w,height=h)); err=[]; p.on('pageerror',lambda x:err.append(str(x))); e=p.evaluate
        p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(300)
        e(f"localStorage.clear();localStorage.setItem('{K}',JSON.stringify({ST}))"); p.reload(); p.wait_for_timeout(1800)
        T(f'{w} 켜자 손님 도착: 안내 줄',p.locator('[data-guests]').count()==1 and '손님이 들었다' in p.inner_text('[data-guests]'))
        T(f'{w} 지도에 손님 인물 (원화 전엔 코드 그림)',p.locator('.scene .who-guest').count()==1)
        T(f'{w} 지도 위 손님 누르는 자리',p.locator('.spot.gspot').count()==1)
        p.locator('.spot.gspot').click(force=True); p.wait_for_selector('#sheet .gsheet')
        T(f'{w} 만나기 전: 이름 없이 상황 묘사',"낯선 손님" in p.inner_text('#sheet h2') and '찻잎' in p.inner_text('#sheet .arr'))
        p.locator('#sheet [data-meet]').click(); p.wait_for_selector('[data-start]:not([disabled])'); p.wait_for_timeout(300)
        T(f'{w} 다가가면: 전용 인물 이름·방식',"찻잎 파는 노파" in p.inner_text('.vs .nm') and '추월전' in p.inner_text('.vs .nm'))
        T(f'{w} 얻는 것: 이야기·인장·내공','이야기' in p.inner_text('.key3'))
        puz0=e("UI.st.S.visit.wait[0].puz")
        p.locator('[data-start]').click(); p.wait_for_timeout(300)
        T(f'{w} 손님 판: 도착 때 저장한 판',e("PLAY.P.puz.join('')")==puz0 and e("PLAY.P.kind")=='visit')
        T(f'{w} 손님 판: 판 위 상반신 두 사람',e("[...document.querySelectorAll('.duel canvas.av')].filter(c=>c.offsetParent).length")>=2)
        end=e("PLAY.P.plan.end"); e(f"__v50.fill({{total:{end*.6}}})"); p.wait_for_timeout(1500)
        e("document.querySelector('#moment')&&document.querySelector('#moment').click()"); p.wait_for_timeout(300)
        T(f'{w} 결과: 승리 + 손님 이야기',p.locator('.vs.win').count()==1 and p.locator('.vstory').count()==1)
        T(f'{w} 결과: 방문록 등록 줄','방문록' in p.inner_text('.glines'))
        T(f'{w} 결과: 공식 기록 아님','공식 기록 아님' in p.inner_text('details.more summary'))
        T(f'{w} 다음: 방문록을 펼친다',p.locator('[data-n1][data-book]').count()==1)
        p.locator('[data-n1]').click(); p.wait_for_timeout(600)
        T(f'{w} 방문록: 8칸, 1명 이김, 나머지 먹빛 윤곽',p.locator('.bcard').count()==8 and p.locator('.bcard.won,.bcard.perfect').count()==1 and p.locator('.bcard.unknown').count()==7)
        T(f'{w} 방문록: 차림 목표 (넷·여덟)','넷' in p.inner_text('.bgoal') or '4명' in p.inner_text('.bgoal'))
        p.wait_for_timeout(400)
        T(f'{w} 방문록: 이긴 손님 상세에 이야기',p.locator('#sheet .vstory').count()==1 or (p.locator('.bcard.won,.bcard.perfect').first.click() or p.wait_for_selector('#sheet .vstory')) is not None)
        T(f'{w} 방문록: 그때 그 판으로 다시',p.locator('#sheet [data-re]').count()==1)
        e("UI.sheetOff()")
        T(f'{w} 손님은 대기에서 빠짐',e("UI.st.S.visit.wait.length")==0)
        # 같은 날 다시: 손님 없음 / 다음 날: 탁발승
        e("REGION.render()"); p.wait_for_timeout(600)
        T(f'{w} 같은 날엔 새 손님 없음',p.locator('[data-guests]').count()==0)
        e("__v50.days(1)"); e("REGION.render()"); p.wait_for_timeout(1200)
        T(f'{w} 다음 날: 두 번째 손님',e("UI.st.S.visit.wait.map(x=>x.id).join()")=='v_monk')
        # 탁발승: 지고 같은 판으로 다시
        e("REGION.guest('v_monk')"); p.wait_for_selector('#sheet [data-meet]'); p.locator('#sheet [data-meet]').click(); p.wait_for_selector('[data-start]:not([disabled])')
        T(f'{w} 탁발승: 조건 줄 (메모 없이)',"메모 없이" in p.inner_text('[data-condrow]'))
        monk=e("UI.st.S.visit.wait[0].puz"); p.locator('[data-start]').click(); p.wait_for_timeout(300)
        # 자정 넘김 + 새로고침: 같은 판으로 이어진다
        e("__v50.fill({count:6,total:30})"); e("__v50.days(2)"); p.reload(); p.wait_for_timeout(1500)
        T(f'{w} 자정 넘겨 새로고침: 풀던 판 이어 풀기 제안',not e("document.getElementById('veil').hidden") and '풀던 판' in p.inner_text('#veil'))
        p.locator('#veil button').first.click(); p.wait_for_timeout(500)
        T(f'{w} 이어 푼 판 = 그 손님의 판',e("PLAY.P.puz.join('')")==monk and e("PLAY.P.vid")=='v_monk')
        e("__v50.fill({total:2000,sub:2})"); p.wait_for_timeout(500)
        if not e("document.getElementById('veil').hidden"): p.locator('#veil button').first.click(); p.wait_for_timeout(200)
        e("__v50.fixRest(20)"); p.wait_for_timeout(1500)
        T(f'{w} 결과: 패배',p.locator('.vs.lose').count()==1 and p.locator('.verdict .vtag').count()==0)
        p.locator('[data-n1]').click(); p.wait_for_selector('[data-start]:not([disabled])')
        T(f'{w} 다시 겨룬다: 같은 판',e("UI.st.S.visit.wait.find(x=>x.id==='v_monk').puz")==monk and "탁발승" in p.inner_text('.vs .nm'))
        # 나중에
        p.locator('[data-later]').click(); p.wait_for_timeout(600)
        T(f'{w} 나중에: 대기에서 빠지고 다음 순서',e("UI.st.S.visit.wait.some(x=>x.id==='v_monk')")==False and e("UI.st.S.visit.next[0]")=='v_monk')
        T(f'{w} 방문록: 행장 탭에서',(p.locator('#tabs [data-tab="hang"]').click(),p.wait_for_timeout(300),p.locator('[data-r="book"]').count()==1)[-1])
        T(f'{w} 가로 넘침 없음',e('document.documentElement.scrollWidth')<=w+1)
        T(f'{w} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
