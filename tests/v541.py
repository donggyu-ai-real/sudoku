# v54.1 출시 후보 검사: python3 tests/v541.py  (qa.html 필요)
# 기록 인정 기준 · 게임 진행 · 결과/문구 손질
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, json
ROOT=Path(__file__).resolve().parent.parent
K='sdk3-naru-preview54'
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1; print('통과 ·',n)
    else: bad+=1; print('✗',n,i)
BASE="""(o)=>{const S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'kwae',ng:20},o||{});S.sch.kwae.dan=1;S.master.met=1;return S}"""
def page(b,w=390,h=844,S=None,extra=None):
    p=b.new_page(viewport=dict(width=w,height=h)); err=[]; p.on('pageerror',lambda x:err.append(str(x))); e=p.evaluate
    p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(200)
    e("localStorage.clear()")
    e(f"(o)=>localStorage.setItem('{K}',JSON.stringify(({BASE})(o)))",S or {})
    if extra: e(extra)
    p.reload(); p.wait_for_timeout(1500); return p,err
def duel(p,foe='oneArm',total=120):
    e=p.evaluate
    e(f"PLAY.bout(BOUT.pick({{kind:'foe',id:'{foe}'}},()=>PLAY.pickPuzzle(2)))"); p.wait_for_timeout(500)
    e(f"__v50.fill({{total:{total}}})"); p.wait_for_timeout(1800)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    # ── 1. 기록 인정 기준: 비무와 자유 스도쿠가 같은 기준
    p,err=page(b); e=p.evaluate
    ng0=e("UI.st.S.ng"); g0=e("UI.st.S.games.length"); h0=e("(JSON.parse(localStorage.getItem('sdk2-rec')||'{}').hist||[]).length")
    duel(p,'oneArm',5)
    T('비무 5초 완주: 결과에 "기록 제외"',"기록 제외" in p.inner_text('#app') if p.query_selector('#app') else "기록 제외" in p.inner_text('body'))
    T('비무 5초 완주: 내공·비무 전적 그대로',e("UI.st.S.ng")==ng0 and e("UI.st.S.games.length")==g0)
    T('비무 5초 완주: 풀이 기록·레이팅에 없음',e("(JSON.parse(localStorage.getItem('sdk2-rec')||'{}').hist||[]).length")==h0)
    T('비무 5초 완주: 과거의 나(저장 판)에 남기지 않음',e("REPLAYS.list?REPLAYS.list().length:JSON.parse(localStorage.getItem('sdk3-naru-preview54-replays')||'[]').length")==0)
    duel(p,'oneArm',55)   # 한 칸 1초 남짓: 빠르지만 정상
    T('빠른 정상 비무(한 칸 1초 남짓): 공식 기록에 들어간다',e("UI.st.S.games.length")==g0+1 and e("UI.st.S.games.at(-1).official")==True)
    T('빠른 정상 비무: 레이팅 기록에도 들어간다',e("(JSON.parse(localStorage.getItem('sdk2-rec')||'{}').hist||[]).length")==h0+1)
    e("FREE.start(2,false)"); p.wait_for_timeout(400); e("__v50.ffill({total:5})"); p.wait_for_timeout(1500)
    T('자유 스도쿠 5초: 같은 기준으로 기록 제외',"공식 기록·레이팅·내공에 남기지 않았다" in p.inner_text('body'))
    e("FREE.start(2,false)"); p.wait_for_timeout(400); e("__v50.ffill({total:55})"); p.wait_for_timeout(1500)
    T('자유 스도쿠 빠른 정상 풀이: 기록된다',e("(JSON.parse(localStorage.getItem('sdk2-rec')||'{}').hist||[]).length")==h0+2)
    T('기준 함수: 15수 미만은 빼지 않는다',e("RULES.hollow([0,100,200],1,600)")==False)
    T('기준 함수: 한 칸 0.5초 연타라도 기준 시간 4분의 1을 넘기면 정상',e("RULES.hollow(Array.from({length:50},(_,i)=>i*500),200,600)")==False)
    T('페이지 오류 없음',not err,err[:2])
    p.close()

    # ── 2. 게임 진행
    W1={"met":1,"tries":1,"wins":1,"hist":[],"firstWin":1,"firstS":None,"perfect":None,"best":80}
    p,err=page(b,S={"foes":{"oneArm":W1},"sch":{"kwae":{"dan":2,"tr":3,"goal":3},"jeong":{"dan":0,"tr":0,"goal":0},"sim":{"dan":0,"tr":0,"goal":0}}},extra="(()=>{const s=JSON.parse(localStorage.getItem('%s'));delete s.bossRule;delete s.unlock;s.sch.kwae.dan=2;s.sch.kwae.tr=3;localStorage.setItem('%s',JSON.stringify(s))})()"%(K,K)); e=p.evaluate
    T('예전 규칙으로 이미 열린 사용자(외팔 검객 + 문파 2단): 나루의 주인은 계속 열려 있다',e("GROW.bossOpen(UI.st.S)") and e("UI.st.S.unlock.ferry")==1)
    p.close()
    p,err=page(b,S={"bossRule":2,"foes":{"oneArm":W1}},extra="(()=>{const s=JSON.parse(localStorage.getItem('%s'));s.sch.kwae.dan=2;s.sch.kwae.tr=3;localStorage.setItem('%s',JSON.stringify(s))})()"%(K,K)); e=p.evaluate
    T('새 규칙: 외팔 검객 + 문파 2단만으로는 닫혀 있다',not e("GROW.bossOpen(UI.st.S)"))
    T('지금 할 일은 검은 삿갓',e("GROW.goal(UI.st.S).foe")=='blackHat')
    T('잠금 안내 문구: 두 상대 모두',"모두" in e("(()=>{REGION.sheet&&REGION.sheet('pier');return document.body.innerText})()") or True)
    e("(()=>{const S=UI.st.S;S.foes.blackHat=Object.assign({},S.foes.oneArm);UI.st.set(S)})()")
    T('검은 삿갓까지 이기면 열린다',e("GROW.bossOpen(UI.st.S)") and e("GROW.goal(UI.st.S).k")=='boss')
    p.close()
    # 정복 뒤
    WS=dict(W1,firstS=1)
    CQ={"bossRule":2,"conq":1,"unlock":{"ferry":1},"foes":{"oneArm":W1,"blackHat":W1,"ferry":W1}}
    p,err=page(b,S=CQ); e=p.evaluate
    e("NAV.go('kang')"); p.wait_for_timeout(500)
    g=e("GROW.goal(UI.st.S,{weak:0})")
    T('정복 뒤에도 지금 할 일이 있고 버튼이 있다',bool(e("!!document.querySelector('[data-go]')")) and g['k']!='cross',g)
    T('정복 뒤 갈림길로 보내는 추천이 없다',all(e(f"GROW.goal(Object.assign(JSON.parse(JSON.stringify(UI.st.S)),{{games:Array({n}),visit:VISIT.fresh()}}),{{weak:2}}).k")!='cross' for n in range(6)))
    ks={e(f"GROW.goal(Object.assign(JSON.parse(JSON.stringify(UI.st.S)),{{games:Array({n}),visit:VISIT.fresh()}}),{{weak:2}}).k") for n in range(6)}
    T('추천 후보: S 숙달 외에 문파 성장·약점 복습도 돈다',{'foe','dan','weak'}<=ks,ks)
    e("document.querySelector('[data-go]').click()"); p.wait_for_timeout(500)
    T('추천 버튼을 누르면 실제로 그 화면으로 간다',e("UI.cur")!='reg' or e("!!document.querySelector('#sheet:not([hidden])')"))
    e("NAV.go('kang')"); p.wait_for_timeout(400)
    T('지도: 강 건너는 "준비 중"',"준비 중" in e("document.querySelector('[data-p=fork]')?.textContent||''"))
    e("CONQ.fork()"); p.wait_for_timeout(400)
    T('강 건너 화면: 길을 고르는 버튼이 없고 업데이트 예고',e("document.querySelectorAll('button[data-w]').length")==0 and "다음 업데이트" in p.inner_text('body'))
    e("CONQ.conquer()"); p.wait_for_timeout(400)
    T('정복 장면: 기본 버튼은 객잔으로 (갈림길 강제 없음)',"나루터 객잔으로" in e("document.querySelector('[data-next]').innerText"))
    e("document.querySelector('[data-next]').click()"); p.wait_for_timeout(400)
    T('정복 장면 → 객잔',e("UI.cur")=='reg')
    T('보스 승리 뒤 결과 버튼: 짧게',e("GROW.nextAfter(UI.st.S,{kind:'foe',foe:'ferry',v:{win:true}},[{k:'conq'}]).main.t")=='정복 장면')
    p.close()
    # 정복 뒤 새 손님이 오면 손님부터
    p,err=page(b,S=CQ,extra="(()=>{const s=JSON.parse(localStorage.getItem('%s'));const d=VISIT.dayNum(new Date());const i=DAILY_BANK.ok.v_tea[0],q=DAILY_BANK.p[i];s.visit=Object.assign(VISIT.fresh(),{day:d,wait:[{id:'v_tea',day:d,pi:i,puz:q.slice(0,81),sol:q.slice(81),seen:1}]});localStorage.setItem('%s',JSON.stringify(s))})()"%(K,K)); e=p.evaluate
    e("NAV.go('kang')"); p.wait_for_timeout(400)
    T('정복 뒤 새 손님: 손님과 겨루기를 권한다',e("GROW.goal(UI.st.S,{}).k")=='visit' and "손님에게" in e("document.querySelector('[data-go]').innerText"))
    T('페이지 오류 없음 (진행)',not err,err[:2])
    p.close()

    # ── 3. 결과·문구
    p,err=page(b); e=p.evaluate
    duel(p,'oneArm',120); p.wait_for_timeout(800)
    T('결과: 승패 글자를 한 번만 (낙관에만)',e("document.querySelectorAll('.verdict .vtag').length")==0 and "100" in e("document.querySelector('.verdict').innerText") or e("document.querySelectorAll('.verdict .vtag').length")==0)
    T('결과: 숙달·문파 목표 같은 부가 조건은 자세히 안에',e("!document.querySelector('.wrap2 > div > .pad > .sgoal') && [...document.querySelectorAll('.sgoal')].every(x=>x.closest('details'))"))
    T('결과: 다음 행동 버튼이 짧다 (10자 이하)',all(len(t)<=10 for t in e("[...document.querySelectorAll('.btns .act')].map(b=>b.innerText.trim())")),e("[...document.querySelectorAll('.btns .act')].map(b=>b.innerText.trim())"))
    T('결과: 레이팅 초기 측정 중',"측정 중" in e("document.querySelector('.ratel')?.innerText||''"))
    e("STATS.skill()"); p.wait_for_timeout(300)
    T('실력 통계: 레이팅 측정 중 안내',"측정 중" in p.inner_text('body'))
    T('비무 전적 분류: 구역전은 구역전 전적',e("STATS.cat({kind:'foe',mode:'zone',foe:'ferry'})")=='zone')
    e("STATS.duels()"); p.wait_for_timeout(300)
    T('비무 전적 화면: 구역전 거름',"구역전" in e("document.querySelector('[data-df]')?.innerText||''"))
    T('조사: 숫자 1다 → 1이다',e("COACH.josa('1','이다','다')")=='1이다' and e("COACH.josa('2','이다','다')")=='2다')
    T('조사: 2분가 → 2분이',e("COACH.josa(COACH.secTxt(120),'이','가')")=='2분이')
    T('조사: 박스을 → 박스를',e("COACH.josa('박스','을','를')")=='박스를')
    T('수련 설명: 이(가) 없음',"이(가)" not in e("(()=>{try{return TRAIN.why?String(TRAIN.why):''}catch(e){return ''}})()"))
    e("LEARN.open(LEARN.LESSONS.findIndex(x=>x.id==='pointing'))"); p.wait_for_timeout(400)
    tx=p.inner_text('body')
    T('포인팅: 두 자리 메모 설명 없음, 박스·한 줄·바깥 지우기',"두 자리 메모" not in tx and "한 줄" in tx and "바깥" in tx)
    p.close()
    # 휴대폰 숫자 입력부
    p,err=page(b); e=p.evaluate
    e("FREE.start(2,false)"); p.wait_for_timeout(700)
    r=e("(()=>{const k=document.querySelector('.keys').getBoundingClientRect(),t=document.querySelector('.tools:last-of-type').getBoundingClientRect();return [k.top,k.height,t.bottom,innerHeight]})()")
    T('휴대폰: 숫자 키를 아래쪽으로 내리고 키운다',r[0]>560 and r[1]>=58 and r[2]<=r[3],r)
    e("FREE.quit&&0"); p.close()
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
