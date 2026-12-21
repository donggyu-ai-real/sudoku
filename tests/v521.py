# v52.1 화면 검사: python3 tests/v521.py  (qa.html 필요)
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, math
ROOT=Path(__file__).resolve().parent.parent
K='sdk3-naru-preview54'
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
ST="""(()=>{const S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'kwae',ng:20});S.sch.kwae.dan=1;S.master.met=1;S.day='x';
S.foes.oneArm={met:1,tries:1,wins:1,hist:[],firstWin:1,firstS:null,perfect:null,best:70};const d=VISIT.dayNum(new Date());S.visit.day=d;
const s=DAILY_BANK.p[DAILY_BANK.ok.v_tea[0]];S.visit.book.v_tea={met:1,tries:1,wins:1,best:90,bestSec:300,perfect:0,first:1,last:d,puz:s.slice(0,81),sol:s.slice(81),pmiss:{slips:2,when:1}};
const m=DAILY_BANK.p[DAILY_BANK.ok.v_monk[0]];S.visit.wait=[{id:'v_monk',day:d,pi:DAILY_BANK.ok.v_monk[0],puz:m.slice(0,81),sol:m.slice(81),seen:1,plays:1}];return S})()"""
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for w,h in [(390,844),(1280,800)]:
        p=b.new_page(viewport=dict(width=w,height=h)); err=[]; p.on('pageerror',lambda x:err.append(str(x))); e=p.evaluate
        p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(300)
        e(f"localStorage.clear();localStorage.setItem('{K}',JSON.stringify({ST}))"); p.reload(); p.wait_for_timeout(1200)
        clr=lambda: e("document.querySelector('#moment')&&document.querySelector('#moment').click()")
        # 방문록 재대결: 화면 설명 = 실제 지급
        e("BOOK.open()"); p.wait_for_timeout(700); e("BOOK.detail('v_tea')"); p.wait_for_timeout(500)
        T(f'{w} 방문록: 완승에 모자란 점',"틀린 숫자 2번" in p.inner_text('#sheet .brec'))
        p.locator('#sheet [data-re]').click(); p.wait_for_selector('[data-start]:not([disabled])')
        T(f'{w} 재대결 준비: 내공 없음 명시','내공 없음' in p.inner_text('.key3'))
        T(f'{w} 준비: 승리와 완승 조건을 나눠 표시',p.locator('.key3 .perf').count()==1 and '틀린 숫자를 한 번도' in p.inner_text('.key3 .perf'))
        ng0=e("UI.st.S.ng"); day0=e("UI.st.S.day")
        p.locator('[data-start]').click(); p.wait_for_timeout(200); e("__v50.fill({count:6,total:30})")
        p.reload(); p.wait_for_timeout(1300); p.locator('#veil button').first.click(); p.wait_for_timeout(400)
        T(f'{w} 재대결 도중 새로고침: 재대결 표시 유지',e("PLAY.P.rematch")==1)
        end=e("PLAY.P.plan.end"); e(f"__v50.fill({{total:{end*.5}}})"); p.wait_for_timeout(2600); clr()
        T(f'{w} 재대결 승리: 내공 0년·오늘 첫 판 소비 없음',e("UI.st.S.ng")==ng0 and e("UI.st.S.day")==day0,[e("UI.st.S.ng"),ng0])
        T(f'{w} 재대결 결과: 문파 목표는 미달이 아니라 "세지 않음"으로 안내',p.locator('.sgoal').count()==0 or '세지 않는다' in p.locator('.sgoal').text_content())
        T(f'{w} 재대결 결과: 내공 없음 안내','내공은 없다' in p.locator('details.more').text_content() and '내공 없음' in p.inner_text('details.more summary'))
        # 진 손님 같은 판 두 번째: 화면 설명과 지급
        e("PLACE.visit('v_monk')"); p.wait_for_selector('[data-start]:not([disabled])')
        T(f'{w} 같은 대기 판 다시: 완주·점수 내공 없음 명시','같은 판이라' in p.inner_text('.key3'))
        ng1=e("UI.st.S.ng"); p.locator('[data-start]').click(); p.wait_for_timeout(200)
        e("__v50.fill({count:8,total:40})")
        p.reload(); p.wait_for_timeout(1300)
        T(f'{w} 같은 판 도중 새로고침: 이어 풀기',not e("document.getElementById('veil').hidden"))
        p.locator('#veil button').first.click(); p.wait_for_timeout(400)
        end=e("PLAY.P.plan.end"); e(f"__v50.fill({{total:{end*.6}}})"); p.wait_for_timeout(2600); clr()
        T(f'{w} 새로고침 뒤 끝내도 판정 그대로: 첫 승리 3년만',e("UI.st.S.ng")-ng1==3,e("UI.st.S.ng")-ng1)
        # 추월승: 결정적 사건이 실제 흐름과 맞음
        e("window.__ev=[];document.addEventListener('naru:duel',x=>__ev.push(x.detail))")
        e("PLACE.prep('oneArm',0)"); p.wait_for_selector('[data-start]:not([disabled])'); p.locator('[data-start]').click(); p.wait_for_timeout(200)
        emp=e("PLAY.P.puz.filter(v=>!v).length"); end=e("PLAY.P.plan.end")
        e(f"__v50.fill({{count:{emp//3},total:{end*.6}}})"); e(f"__v50.fill({{total:{end*.25}}})"); p.wait_for_timeout(2600); clr()
        txt=p.inner_text('.res')
        ks=e("__ev.map(x=>x.k)")
        T(f'{w} 사건 알림: 시작·선두 변화·마지막 10칸·결정 순서',ks[0]=='start' and 'lead' in ks and 'last10' in ks and ks[-1]=='decided',ks)
        T(f'{w} 사건 알림: 결정 정보가 결과와 같음',e("(()=>{const d=__ev[__ev.length-1],g=UI.st.S.games.slice(-1)[0];return d.win===g.win&&d.key===(g.m&&g.m.k)})()"))
        T(f'{w} 사건 알림에 정답 여부 없음',e("__ev.every(x=>!('ok' in x)&&!('correct' in x)&&!('slips' in x))"))
        T(f'{w} 추월승: 결정적 사건 표시',p.locator('.keyev').count()==1)
        T(f'{w} 추월승: "처음부터 앞서 나갔다"·근거 없는 원인 문장 없음','처음부터 앞서' not in txt and '느려지는 후반' not in txt and '내주지 않았다' not in p.inner_text('.keyev'),p.inner_text('.keyev'))
        T(f'{w} 추월승: 사건이 실제 분석 값과 같음',e("UI.st.S.games.slice(-1)[0].m.fl")=='him' and e("UI.st.S.games.slice(-1)[0].m.mb")>0)
        # 완승 미달 사유: 한 번 틀렸다 고치고 이김
        e("PLACE.prep('oneArm',0)"); p.wait_for_selector('[data-start]:not([disabled])'); p.locator('[data-start]').click(); p.wait_for_timeout(200)
        i0=e("PLAY.P.puz.findIndex(v=>!v)"); s0=e(f"PLAY.P.sol[{i0}]")
        e(f"PLAY.select({i0})"); e(f"PLAY.press({s0%9+1})"); e(f"PLAY.press({s0})")
        mid=p.inner_text('#app')
        T(f'{w} 판 도중엔 완승 가능 여부·틀린 수를 보여 주지 않음','완승이 아닌' not in mid and '틀린 숫자를 1번' not in mid and p.locator('.pmiss').count()==0)
        end=e("PLAY.P.plan.end"); e(f"__v50.fill({{total:{end*.5}}})"); p.wait_for_timeout(2600); clr()
        T(f'{w} 이겼지만 완승 아님: 사유 표시',p.locator('.vs.win').count()==1 and "완승" not in p.inner_text('.vs .st') and p.locator('.pmiss').count()==1 and '1번' in p.inner_text('.pmiss'))
        T(f'{w} 가로 넘침 없음',e('document.documentElement.scrollWidth')<=w+1)
        T(f'{w} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
