# 심화 비무 화면 검사: python3 tests/deep.py  (qa.html 필요)
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, json, math
ROOT=Path(__file__).resolve().parent.parent
K='sdk3-naru-preview54'
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
BEAT="(()=>{const S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'kwae',ng:30});S.sch.kwae.dan=1;S.master.met=1;S.foes.oneArm={met:1,tries:1,wins:1,hist:[{t:1,win:true,score:80,grade:'A',key:''}],firstWin:1,firstS:null,perfect:null,best:80};return S})()"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for w,h in [(390,844),(1280,800)]:
        p=b.new_page(viewport=dict(width=w,height=h)); err=[]; p.on('pageerror',lambda x:err.append(str(x))); e=p.evaluate
        p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(300)
        e(f"localStorage.clear();localStorage.setItem('{K}',JSON.stringify({BEAT}))"); p.reload(); p.wait_for_timeout(1200)
        e("PLACE.prep('oneArm')"); p.wait_for_selector('[data-start]:not([disabled])')
        T(f'{w} 심화 단계 줄: 기본·1단 열림, 2·3단 잠김',p.locator('.tiers [data-tier]').count()==4 and p.locator('[data-tier="1"]').is_enabled() and not p.locator('[data-tier="2"]').is_enabled())
        p.locator('[data-tier="1"]').click(); p.wait_for_selector('[data-start]:not([disabled])'); p.wait_for_timeout(300)
        T(f'{w} 1단 준비: 이기는 법·성향 설명',"3분의 1" in p.inner_text('.key3') and p.locator('.tabout').is_visible() and '심화 1단' in p.inner_text('.vs .nm'))
        T(f'{w} 1단: 처음 겨룰 때보다 늦게 끝낸다는 시간 문구(절대 배율)','보통 풀이' in p.inner_text('[data-par]'))
        T(f'{w} 시작 버튼이 화면 안',p.locator('[data-start]').bounding_box()['y']+p.locator('[data-start]').bounding_box()['height']<=h+1)
        p.locator('[data-start]').click(); p.wait_for_timeout(400)
        T(f'{w} 판: 3분의 1 지점 표시',e("[...document.querySelectorAll('.midl')].some(x=>x.offsetParent)"))
        emp=e("PLAY.P.puz.filter(v=>!v).length"); par=e("PLAY.P.par"); his=e("(()=>{const P=PLAY.P,k=Math.ceil(P.plan.ticks.length/3);return P.plan.ticks[k-1].t})()")
        km=math.ceil(emp/3)
        e(f"__v50.fill({{count:{km},total:{his*0.6}}})"); p.wait_for_timeout(300)
        T(f'{w} 먼저 3분의 1에 닿으면 표시','먼저 닿았다' in e("[...document.querySelectorAll('.midl')].map(x=>x.textContent).join()"))
        end=e("PLAY.P.plan.end"); e(f"__v50.fill({{total:{end*0.5}}})"); p.wait_for_timeout(1500)
        e("document.querySelector('#moment')&&document.querySelector('#moment').click()"); p.wait_for_timeout(300)
        T(f'{w} 결과: 심화 1단 승리',"심화 1단 승리" in p.inner_text('.vtag'),p.inner_text('.vtag'))
        T(f'{w} 결과: 낙관 받음 줄 + 한자 없는 붓 문양',p.locator('.glines .inkseal svg').count()>=1 and '낙관' in p.inner_text('.glines'))
        T(f'{w} 결과: 공식 기록 아님 표시','공식 기록 아님' in p.inner_text('details.more summary'))
        T(f'{w} 다음 행동: 심화 2단으로',p.locator('[data-n1][data-deep]').count()==1 and '2단' in p.inner_text('[data-n1]'))
        T(f'{w} 저장: 심화 1단 깸, 기본 상대 기록 그대로',e("UI.st.S.deep.oneArm.tier")==1 and e("UI.st.S.foes.oneArm.tries")==1)
        T(f'{w} 판 저장 키에 이번 판',e(f"JSON.parse(localStorage.getItem('{K}-replays')||'[]').some(r=>r.kind==='deep'&&r.tier===1)"))
        # 2단: 메모 막힘
        p.locator('[data-n1]').click(); p.wait_for_selector('[data-start]:not([disabled])'); p.wait_for_timeout(200)
        T(f'{w} 2단 준비 화면',"메모 없이" in p.inner_text('.key3'))
        p.locator('[data-start]').click(); p.wait_for_timeout(300)
        p.locator('[data-t="memo"]').click(); p.wait_for_timeout(200)
        T(f'{w} 2단: 메모 버튼 눌러도 메모 모드가 안 켜짐',e("PLAY.P.memo")==False and p.locator('[data-t="memo"].off').count()==1)
        T(f'{w} 2단: 조건 상태 줄','메모 없이' in e("[...document.querySelectorAll('.cst')].map(x=>x.textContent).join()"))
        e("PLAY.quit(true)"); p.wait_for_timeout(300)
        # 1단 패배: 초반을 늦게
        e("PLACE.prep('oneArm',1)"); p.wait_for_selector('[data-start]:not([disabled])'); p.locator('[data-start]').click(); p.wait_for_timeout(200)
        his=e("(()=>{const P=PLAY.P,k=Math.ceil(P.plan.ticks.length/3);return P.plan.ticks[k-1].t})()"); emp=e("PLAY.P.puz.filter(v=>!v).length")
        e(f"__v50.fill({{count:{math.ceil(emp/3)},total:{his*1.4}}})"); p.wait_for_timeout(300)
        T(f'{w} 늦게 닿으면 그 자리에서 짐',e("PLAY.P.lost")=='mid' and '그가 먼저' in e("[...document.querySelectorAll('.midl')].map(x=>x.textContent).join()"))
        e("__v50.fill({total:20})"); p.wait_for_timeout(1500)
        T(f'{w} 결과: 3분의 1을 내줬다는 이유',"3분의 1을 내줬다" in p.inner_text('.res h1'))
        # 고치기 제한 (검은 삿갓 1단을 직접 연다: 화면에는 v52-b에서 열림)
        e("(()=>{const b=BOUT.pick({kind:'deep',id:'blackHat',tier:1},()=>PLAY.pickPuzzle(2));PLAY.bout(b);})()"); p.wait_for_timeout(400)
        i0,i1=e("(()=>{const P=PLAY.P;const em=[];for(let i=0;i<81;i++)if(!P.puz[i])em.push(i);return [em[0],em[1]]})()")
        def put(i,d): e(f"PLAY.select({i})"); e(f"PLAY.press({d})")
        s0=e(f"PLAY.P.sol[{i0}]"); s1=e(f"PLAY.P.sol[{i1}]")
        put(i0,s0%9+1); e("PLAY.erase()")                  # 고치기 1
        put(i1,s1%9+1)
        e("PLAY.erase()"); T(f'{w} 고치기 다 쓰면 지우기 막힘',e(f"PLAY.P.g[{i1}]")==s1%9+1)
        put(i1,s1); T(f'{w} 덮어쓰기도 막힘',e(f"PLAY.P.g[{i1}]")==s1%9+1)
        e("PLAY.undo()"); T(f'{w} 되돌리기로 지우기도 막힘',e(f"PLAY.P.g[{i1}]")==s1%9+1)
        T(f'{w} 막힐 때 이유 알림','고치기' in p.inner_text('#toast') if p.locator('#toast').count() else False)
        T(f'{w} 상태 줄: 고치기 0번 남음','고치기 0번 남음' in e("[...document.querySelectorAll('.cst')].map(x=>x.textContent).join()"))
        e("PLAY.quit(true)")
        T(f'{w} 가로 넘침 없음',e('document.documentElement.scrollWidth')<=w+1)
        T(f'{w} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
