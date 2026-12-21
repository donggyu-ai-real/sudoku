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
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
