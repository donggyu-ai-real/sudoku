# 사범 시험 화면 검사: python3 tests/exam.py  (qa.html 필요)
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
ST="(()=>{const S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'kwae',ng:120});S.sch.kwae.dan=3;S.sch.jeong.dan=3;S.master.met=1;S.visit.day=VISIT.dayNum(new Date());return S})()"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for w,h in [(390,844),(1280,800)]:
        p=b.new_page(viewport=dict(width=w,height=h)); err=[]; p.on('pageerror',lambda x:err.append(str(x))); e=p.evaluate
        p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(300)
        e(f"localStorage.clear();localStorage.setItem('{K}',JSON.stringify({ST}))"); p.reload(); p.wait_for_timeout(1200)
        e("TRAINUI.open()"); p.wait_for_timeout(500)
        T(f'{w} 사부 화면: 3단 문파의 사범 시험',p.locator('[data-mexam]').count()==2 and p.locator('[data-mexam="kwae"]').count()==1)
        p.locator('[data-mexam="kwae"]').click(); p.wait_for_selector('[data-start]:not([disabled])'); p.wait_for_timeout(200)
        T(f'{w} 쾌검 시험 준비: 사부·조건·보상','객잔의 사부' in p.inner_text('.vs .nm') and '3분의 1' in p.inner_text('.key3') and '쾌검 사범' in p.inner_text('.key3'))
        p.locator('[data-start]').click(); p.wait_for_timeout(300)
        T(f'{w} 판: 상대가 사부',"객잔의 사부" in p.inner_text('.top .md'))
        end=e("PLAY.P.plan.end"); emp=e("PLAY.P.puz.filter(v=>!v).length")
        e(f"__v50.fill({{count:{-(-emp//3)},total:{end*.15}}})"); e(f"__v50.fill({{total:{end*.5}}})"); p.wait_for_timeout(1600)
        e("document.querySelector('#moment')&&document.querySelector('#moment').click()"); p.wait_for_timeout(300)
        T(f'{w} 결과: 사범 시험 통과',"사범 시험 통과" in p.inner_text('.vtag'))
        T(f'{w} 결과: 칭호·낙관 줄 + 사범 차림 선물','쾌검 사범' in p.inner_text('.glines') and p.locator('.gift [data-wear="kwae4"]').count()==1)
        T(f'{w} 결과: 사부 원화 (승패 그림)',e("document.querySelector('.res canvas.r').dataset.pose")=='lose')
        T(f'{w} 다음: 사부에게',"사부에게" in p.inner_text('[data-n1]'))
        p.wait_for_timeout(500); T(f'{w} 사범 차림: 원화로 보이고 원화 준비 중 표시 없음',e("!document.querySelector('.gift[data-tmp]')") and e("!!document.querySelector('.gift img[data-skin=kwae4]:not(.tmp)')"))
        # 심검: 국면 비무
        e("(()=>{const S=UI.st.S;S.sch.sim.dan=3;UI.st.set(S)})()"); e("PLACE.exam('sim')"); p.wait_for_selector('[data-start]')
        T(f'{w} 심검 시험 준비: 국면 비무 설명','국면' in p.inner_text('.key3'))
        p.locator('[data-start]').click(); p.wait_for_timeout(500)
        T(f'{w} 국면 비무 화면: 다섯 점·사부 시간',p.locator('.exd i').count()==5 and '사부' in p.inner_text('.trk.him'))
        # 첫 국면: 틀린 수 → 잃음
        bad_i=e("(()=>{const P=EXAM.X.pos[0];const mv=TRAIN.moves(P.g);for(let i=0;i<81;i++){if(P.g[i])continue;for(let d=1;d<=9;d++){if(!mv.some(m=>m.i===i&&m.d===d))return [i,d];}}})()")
        e(f"EXAM.select({bad_i[0]})"); e(f"EXAM.pick({bad_i[1]})"); p.wait_for_timeout(300)
        T(f'{w} 확정되지 않는 수: 그 국면을 잃고 근거 표시','확정되지 않는' in p.inner_text('#veil') and e("EXAM.X.pos[0].res")=='lose')
        p.locator('#veil button').first.click(); p.wait_for_timeout(300)
        for k in range(1,4):
            mv=e(f"TRAIN.moves(EXAM.X.pos[{k}].g)[0]"); e(f"EXAM.select({mv['i']})"); e(f"EXAM.pick({mv['d']})"); p.wait_for_timeout(250)
            if k==1: T(f'{w} 사부보다 먼저 찾으면 이김',e("EXAM.X.pos[1].res")=='win')
            p.locator('#veil button').first.click(); p.wait_for_timeout(400)
        T(f'{w} 셋을 먼저 이기면 통과',"사범 시험 통과" in p.inner_text('.vtag'))
        T(f'{w} 세 문파 통과 전엔 마지막 이야기 없음',p.locator('.vstory').count()==0)
        # 정검까지 통과하면 마지막 이야기
        e("PLACE.exam('jeong')"); p.wait_for_selector('[data-start]:not([disabled])')
        T(f'{w} 정검 시험: 완벽 조건','한 번도' in p.inner_text('.key3'))
        p.locator('[data-start]').click(); p.wait_for_timeout(300); end=e("PLAY.P.plan.end"); e(f"__v50.fill({{total:{end*.6}}})"); p.wait_for_timeout(1600)
        e("document.querySelector('#moment')&&document.querySelector('#moment').click()"); p.wait_for_timeout(300)
        T(f'{w} 세 문파 통과: 사부의 마지막 이야기',p.locator('.vstory').count()==1)
        e("TRAINUI.open()"); p.wait_for_timeout(400)
        T(f'{w} 사부 화면: 통과한 시험에 낙관',p.locator('[data-mexam].done').count()==3)
        T(f'{w} 가로 넘침 없음',e('document.documentElement.scrollWidth')<=w+1)
        T(f'{w} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
