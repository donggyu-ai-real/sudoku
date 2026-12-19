# v54 이식 기능 검사: python3 tests/v54.py  (qa.html 필요)
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, json
ROOT=Path(__file__).resolve().parent.parent
K='sdk3-naru-preview54'
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
ST="""(()=>{const S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'kwae',ng:20});S.sch.kwae.dan=1;S.master.met=1;S.foes.oneArm={met:1,tries:1,wins:1,hist:[],firstWin:1,firstS:null,perfect:null,best:70};
const d=VISIT.dayNum(new Date());S.visit.day=d;const i=DAILY_BANK.ok.v_tea[0],s=DAILY_BANK.p[i];S.visit.wait=[{id:'v_tea',day:d,pi:i,puz:s.slice(0,81),sol:s.slice(81),seen:1}];return S})()"""
# v41 에서 쓰던 기록(이식 대상)과 이식하지 않는 데이터(무협 진행·잉크 친구)
OLD={"sdk2-rec":json.dumps({"lv5":1,"1":{"n":2,"best":290,"sum":640,"top":90,"clean":1,"pts":1800},"3":{"n":1,"best":0,"sum":700,"top":71,"clean":0,"pts":1065},
      "hist":[{"d":"11/30 21:00","l":3,"t":700,"m":2,"h":1,"s":71,"g":"B","p":1065,"ts":1764500000000},{"d":"11/29 20:00","l":1,"t":290,"m":0,"h":0,"s":90,"g":"A","p":900,"ts":1764400000000},{"d":"11/28 20:00","l":1,"t":350,"m":1,"h":0,"s":84,"g":"B","p":840,"ts":1764300000000,"daily":1}],
      "drill":{"box":{"best":17,"plays":3,"hist":[{"s":17,"a":2.9,"w":1,"c":9}]}}}),
     "sdk2-mr":json.dumps({"v":2,"ng":95,"rank":3,"f":{"f1":{"s":2}}}),"sdk2-pet":json.dumps({"xp":420}),"sdk2-learned":json.dumps(["box"]),
     "sdk2-opts":json.dumps({"skin":"murim","sound":False,"coach":True,"one":True,"office":False}),"sdk2-fresh31":"1"}
with sync_playwright() as pw:
  b=pw.chromium.launch(args=['--no-sandbox'])
  for w,h in [(390,844),(1280,800)]:
    tag=str(w)
    p=b.new_page(viewport=dict(width=w,height=h)); err=[]; p.on('pageerror',lambda x:err.append(str(x))); e=p.evaluate
    p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(200)
    e("(o)=>{localStorage.clear();for(const k in o) localStorage.setItem(k,o[k]);}",OLD)
    e(f"localStorage.setItem('{K}',JSON.stringify({ST}))"); p.reload(); p.wait_for_timeout(1500)
    keep=lambda: e("['sdk2-mr','sdk2-pet'].map(k=>localStorage.getItem(k))")
    k0=keep()
    # ── 메뉴
    T(f'{tag} 첫 화면: 하단 메뉴 네 칸 · 오른쪽 위 설정',e("!document.getElementById('tabs').hidden&&document.querySelectorAll('#tabs [data-tab]').length===4&&!document.getElementById('setbtn').hidden"))
    T(f'{tag} 지도 화면에 예전 아래 줄(행장·방문록·기록·설정) 없음',e("!document.querySelector('.reg .bar')"))
    names=[]
    for t in ['su','hang','rec','kang']:
        p.click(f'#tabs [data-tab="{t}"]'); p.wait_for_timeout(350); names.append(e("UI.cur"))
    T(f'{tag} 메뉴: 강호 · 수련 · 행장 · 기록',names==['hub-su hub','hub-hang hub','hub-rec hub','reg'],names)
    p.click('#tabs [data-tab="su"]'); p.wait_for_timeout(300)
    T(f'{tag} 수련: 자유 스도쿠·가르침·드릴·약점 복습·사부 수련',e("[...document.querySelectorAll('[data-r]')].map(b=>b.dataset.r).join()")=="free,learn,drill,weak,master")
    p.click('#tabs [data-tab="hang"]'); p.wait_for_timeout(300)
    T(f'{tag} 행장: 차림·경지와 내공·문파·방문록',e("[...document.querySelectorAll('[data-r]')].map(b=>b.dataset.r).join()")=="gear,rank,school,book")
    p.click('[data-r="gear"]'); p.wait_for_timeout(500)
    T(f'{tag} 하위 화면: 메뉴 숨김 · 돌아가기는 그 탭으로',e("document.getElementById('tabs').hidden") and e("document.querySelector('button.back').textContent")=="행장")
    p.click('button.back'); p.wait_for_timeout(300); T(f'{tag} 돌아가기 → 행장',e("UI.cur")=="hub-hang hub")
    # ── 자유 스도쿠: 메뉴
    e("NAV.go('su')"); p.click('[data-r="free"]'); p.wait_for_timeout(300)
    T(f'{tag} 자유 스도쿠 다섯 단계',e("document.querySelectorAll('[data-l]').length")==5)
    T(f'{tag} 예전 기록(쉬움 2판)이 난이도 칸에 보인다',"2판" in e("document.querySelector('[data-l=\"1\"]').innerText"))
    # 실전: 판을 열고 틀린 숫자를 넣어도 표시가 없다
    p.click('[data-l="2"]'); p.wait_for_timeout(600)
    T(f'{tag} 실전 판: 메뉴 숨김',e("document.getElementById('tabs').hidden"))
    i0=e("__v50.F.puz.findIndex(v=>!v)"); s0=e(f"__v50.F.sol[{i0}]")
    e(f"FREE.select({i0})"); p.locator(f'.free [data-d="{s0%9+1}"]').click(); p.wait_for_timeout(2400)
    T(f'{tag} 실전: 틀린 숫자를 넣어도 표시·남은 개수 없음 (정답 비노출)',e(f"!document.querySelectorAll('#board .c')[{i0}].classList.contains('bad')") and e("[...document.querySelectorAll('.free [data-d] small')].every(s=>!s.textContent)"))
    T(f'{tag} 실전: 오답은 속으로만 센다 (2초 유예 뒤)',e("__v50.F.mis")==1)
    e(f"FREE.select({i0})"); e(f"FREE.press({s0})")
    # 점검 · 힌트 · 칸 후보 → 감점
    e("FREE.doCheck('chk')"); T(f'{tag} 점검(있는지만): 혼자 힘 −2',e("__v50.F.used.chk")==1)
    e("FREE.hint()"); p.wait_for_timeout(300); T(f'{tag} 힌트: 설명 창 + 넣기',e("!!document.querySelector('#sheet [data-apply]')"))
    p.locator('#sheet [data-apply]').click(); p.wait_for_timeout(200); T(f'{tag} 힌트로 넣은 수는 기록에 힌트로',e("__v50.F.log.some(x=>x.a==='hplace')") and e("__v50.F.hints")==1)
    # 새로고침 → 이어 풀기
    p.reload(); p.wait_for_timeout(1400)
    T(f'{tag} 새로고침: 풀던 판 이어 풀기 안내',"자유 스도쿠" in e("document.getElementById('veil').innerText"))
    p.locator('#veil button').first.click(); p.wait_for_timeout(500)
    T(f'{tag} 이어 풀기: 같은 판·같은 힌트 수',e("__v50.F.hints")==1 and e("__v50.F.level")==2)
    # 회사 모드 전환: 시계 멈춤, 입력 상태 그대로
    e("FREE.select(10)"); sel=e("__v50.F.sel"); n0=e("JSON.stringify(__v50.F.notes)")
    p.keyboard.press('Backquote'); p.wait_for_timeout(300)
    T(f'{tag} ` 키: 업무 화면이 덮고 시계가 멈춘다',e("!document.getElementById('boss').hidden") and e("__v50.F.run")==False and e("document.title").startswith("주간 채널"))
    ms0=e("__v50.F.ms"); e("__v50.adv(30)"); p.keyboard.press('Backquote'); p.wait_for_timeout(200)
    T(f'{tag} 다시 `: 판으로, 시간·고른 칸·메모 그대로',e("document.getElementById('boss').hidden") and e("__v50.F.run")==True and e("__v50.F.sel")==sel and e("JSON.stringify(__v50.F.notes)")==n0 and abs(e("__v50.F.ms")-ms0)<50)
    # 끝내기 → 기록 · 레이팅 · 내공 · 코치 분석
    ng0=e("UI.st.S.ng"); e("__v50.ffill({total:420})"); p.wait_for_timeout(1500)
    T(f'{tag} 실전 끝: 결과 화면',e("UI.cur")=="fres")
    hist=e("JSON.parse(localStorage.getItem('sdk2-rec')).hist")
    T(f'{tag} 풀이 기록: 새 판이 맨 앞(자유 스도쿠), 예전 3판 그대로',len(hist)==4 and hist[0]['k']=='free' and hist[0]['h']==1 and hist[1]['t']==700)
    T(f'{tag} 레이팅이 예전 기록에 이어진다',e("JSON.parse(localStorage.getItem('sdk2-rec')).rating.hist.length")==4)
    T(f'{tag} 내공 받음(혼자 풀기 규칙)',e("UI.st.S.ng")>ng0)
    T(f'{tag} 코치 기록(sdk2-reps)에 남음',e("JSON.parse(localStorage.getItem('sdk2-reps')).length")==1)
    p.click('[data-rep]'); p.wait_for_timeout(1200)
    T(f'{tag} 코치 분석: 총평·풀이 진행·처방·다시 보기·복사',e("!!document.querySelector('.coachbox')&&!!document.querySelector('.chart svg')&&!!document.querySelector('.rx li')&&!!document.querySelector('[data-rpb] .c')&&!!document.querySelector('[data-copy]')"))
    p.click('[data-rp="next"]'); T(f'{tag} 풀이 다시 보기 한 수 앞으로',e("document.querySelector('[data-rpr]').value")=="1")
    # 자유 연습: 기록·내공 없음, 도움 표시
    e("LEG.setOpt('casual',true)"); e("FREE.menu()"); p.click('[data-l="1"]'); p.wait_for_timeout(500)
    i1=e("__v50.F.puz.findIndex(v=>!v)"); s1=e(f"__v50.F.sol[{i1}]")
    e(f"FREE.select({i1})"); e(f"FREE.press({s1%9+1})"); p.wait_for_timeout(2300)
    T(f'{tag} 자유 연습: 틀린 숫자 바로 표시 · 남은 개수',e(f"document.querySelectorAll('#board .c')[{i1}].classList.contains('bad')") and any(e("[...document.querySelectorAll('.free [data-d] small')].map(s=>s.textContent)")))
    e(f"FREE.press({s1})"); ng1=e("UI.st.S.ng"); h1=len(e("JSON.parse(localStorage.getItem('sdk2-rec')).hist"))
    e("__v50.ffill({total:300})"); p.wait_for_timeout(1400)
    T(f'{tag} 자유 연습 끝: 기록·레이팅·내공 그대로',len(e("JSON.parse(localStorage.getItem('sdk2-rec')).hist"))==h1 and e("UI.st.S.ng")==ng1 and "자유 연습이라" in e("document.querySelector('.fres').innerText"))
    e("LEG.setOpt('casual',false)")
    # 전문가(X-Wing) 판 만들기
    e("FREE.start(5,false)"); p.wait_for_timeout(400)
    T(f'{tag} 전문가 판: 해가 있고 X-Wing 판',e("__v50.F.sol.every(v=>v>0)") and e("SV.rateDetail(__v50.F.puz).cnt.xwing>0"))
    e("FREE.quit(true)")
    # ── 사부의 가르침
    e("LEARN.open(1)"); p.wait_for_timeout(300)
    T(f'{tag} 가르침: 초식 이름과 실제 기법 병기',"일자베기" in e("document.querySelector('.learn h1').innerText") and "행·열 찾기" in e("document.querySelector('.learn h1').innerText"))
    cell=e("LESSON_DATA.line[0].cell"); e(f"document.querySelectorAll('#board .c')[{cell}].dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))"); p.wait_for_timeout(200)
    T(f'{tag} 가르침: 맞히면 익힘으로 남는다 (예전에 익힌 것 유지)',e("JSON.parse(localStorage.getItem('sdk2-learned')).join()")=="box,line")
    # ── 60초 드릴
    e("DRILL.open('box')"); p.wait_for_timeout(300); e("DRILL.startRun()"); p.wait_for_timeout(200)
    for _ in range(3): e("DRILL.click(DRILL.D.q.cell)"); p.wait_for_timeout(320)
    e("__v50.adv(61)"); p.wait_for_timeout(400)
    dr=e("JSON.parse(localStorage.getItem('sdk2-rec')).drill.box")
    T(f'{tag} 드릴: 기록이 예전 드릴 기록에 이어진다',dr['plays']==4 and dr['hist'][0]['s']==3 and dr['best']==17,dr)
    # ── 사부 수련: 드릴·가르침·약점 복습 연결, 복기 목록은 약점 복습으로 옮김
    e("TRAINUI.open()"); p.wait_for_timeout(400)
    T(f'{tag} 사부 수련 화면에 드릴·가르침·약점 복습 연결',e("!!document.querySelector('[data-drill]')&&!!document.querySelector('[data-learn]')&&!!document.querySelector('[data-weak]')"))
    T(f'{tag} 사부 수련 화면에 복기 목록 중복 없음',e("!document.querySelector('[data-rv]')"))
    e("WEAK.open()"); p.wait_for_timeout(500)
    T(f'{tag} 약점 복습: 반복 기준 안내 + 복기 비무 칸',"3판" in e("document.querySelector('.weak').innerText") and "복기 비무" in e("document.querySelector('.weak').innerText"))
    # ── 공식 비무 → 풀이 기록·레이팅에도 남고, 결과에서 코치 분석
    e("PLACE.prep('oneArm',0)"); p.wait_for_selector('[data-start]:not([disabled])'); p.click('[data-start]'); p.wait_for_timeout(300)
    end=e("__v50.P.plan.end"); e(f"__v50.fill({{total:{end*.5}}})"); p.wait_for_timeout(2600); e("document.querySelector('#moment')&&document.querySelector('#moment').click()")
    hist=e("JSON.parse(localStorage.getItem('sdk2-rec')).hist")
    T(f'{tag} 공식 비무: 풀이 기록에 공식 비무로',hist[0]['k']=='duel' and hist[0]['foe']=='외팔 검객')
    T(f'{tag} 비무 결과: 레이팅 한 줄',e("!!document.querySelector('.res .ratel')"))
    e("document.querySelector('details.more').open=true"); p.click('[data-coach]'); p.wait_for_timeout(1200)
    T(f'{tag} 비무 결과 → 코치 분석',e("UI.cur")=="rep" and "비무" in e("document.querySelector('.rep .k').innerText"))
    p.click('button.back'); p.wait_for_timeout(500); T(f'{tag} 코치 분석에서 결과로 돌아온다',e("UI.cur")=="res")
    # 방문객 판은 풀이 기록에 넣지 않는다(공식 아님)
    e("PLACE.visit('v_tea')"); p.wait_for_selector('[data-start]:not([disabled])'); p.click('[data-start]'); p.wait_for_timeout(300)
    n0=len(e("JSON.parse(localStorage.getItem('sdk2-rec')).hist")); end=e("__v50.P.plan.end"); e(f"__v50.fill({{total:{end*.5}}})"); p.wait_for_timeout(2600); e("document.querySelector('#moment')&&document.querySelector('#moment').click()")
    T(f'{tag} 방문객 판: 풀이 기록·레이팅에 넣지 않는다',len(e("JSON.parse(localStorage.getItem('sdk2-rec')).hist"))==n0)
    e("document.querySelector('details.more').open=true"); T(f'{tag} 방문객 판도 코치 분석은 볼 수 있다',e("!!document.querySelector('[data-coach]')"))
    # ── 기록 탭
    e("STATS.duels()"); p.wait_for_timeout(300); txt=e("document.querySelector('.duels').innerText")
    T(f'{tag} 비무 전적: 공식·방문객 구분 표시',"공식" in txt and "방문객" in txt)
    e("(()=>{const S=UI.st.S;S.games.push({t:Date.now(),kind:'visit',vid:'v_tea',mode:'race',sec:200,score:80,grade:'B',win:true,same:1,official:false},{t:Date.now(),kind:'deep',tier:1,mode:'race',foe:'oneArm',sec:200,score:80,grade:'B',win:false,official:false});UI.st.set(S)})()")
    e("STATS.duels()"); p.click('[data-df] [data-v="re"]'); p.wait_for_timeout(200)
    T(f'{tag} 비무 전적: 재대결만 걸러 보기',e("document.querySelectorAll('.duels .gl').length")==1 and "재대결" in e("document.querySelector('.duels .gl').innerText"))
    e("STATS.history()"); p.click('[data-hf] [data-v="old"]'); p.wait_for_timeout(200)
    T(f'{tag} 풀이 기록 조회: 예전 기록 3판(오늘의 퍼즐 표시 포함)',e("document.querySelectorAll('.tt.hist tbody tr').length")==3 and "오늘의 퍼즐" in e("document.querySelector('.tt.hist').innerText"))
    e("STATS.skill()"); p.wait_for_timeout(300); sk=e("document.querySelector('.skill').innerText")
    T(f'{tag} 실력 통계: 레이팅·등급 분포·난이도별·오답',all(x in sk for x in ["레이팅","등급 분포","난이도별","오답"]))
    # ── 설정
    p.click('#setbtn') if e("!document.getElementById('setbtn').hidden") else e("SETTINGS.open()"); p.wait_for_timeout(300)
    T(f'{tag} 설정: 예전 설정값 그대로 (소리 꺼짐)',e("document.querySelector('[data-o=\"sound\"]').checked")==False)
    p.click('[data-o="hideTime"]'); p.click('[data-o="fxlite"]')
    T(f'{tag} 설정 저장(sdk2-opts) · 예전 항목(skin) 보존',e("JSON.parse(localStorage.getItem('sdk2-opts')).hideTime")==True and e("JSON.parse(localStorage.getItem('sdk2-opts')).skin")=="murim")
    T(f'{tag} 시간 숨김·움직임 줄이기 적용',e("document.documentElement.classList.contains('hidetime')&&document.documentElement.classList.contains('fxlite')"))
    p.click('[data-o="office"]'); p.wait_for_timeout(100)
    T(f'{tag} 회사 모드: 제목·밝은 화면',e("document.title").startswith("주간 채널") and e("document.documentElement.classList.contains('office')"))
    e("PLACE.prep('oneArm',0)"); p.wait_for_selector('[data-start]:not([disabled])'); p.click('[data-start]'); p.wait_for_timeout(300)
    T(f'{tag} 회사 모드: 비무 판 위 업무 버튼',e("!!document.querySelector('.play [data-boss]')"))
    p.click('.play [data-boss]'); p.wait_for_timeout(200)
    T(f'{tag} 비무 중 업무 화면: 시계 멈춤',e("!document.getElementById('boss').hidden") and e("__v50.P.run")==False)
    p.keyboard.press('Backquote'); p.wait_for_timeout(200); T(f'{tag} 비무로 돌아오면 시계 다시',e("__v50.P.run")==True)
    e("PLAY.quit(true)"); e("LEG.setOpt('office',false);LEG.setOpt('hideTime',false);LEG.setOpt('fxlite',false);SETTINGS.applyAll()")
    # ── 이식하지 않는 v41 데이터는 그대로
    T(f'{tag} v41 무협 진행·잉크 친구 데이터 한 글자도 안 바뀜',keep()==k0)
    T(f'{tag} v41 첫 실행 정리 표시 유지(되돌려도 기록 안 지워짐)',e("localStorage.getItem('sdk2-fresh31')")=="1")
    T(f'{tag} 가로 넘침 없음',e('document.documentElement.scrollWidth')<=w+1)
    T(f'{tag} 페이지 오류 없음',not err,err[:3])
    p.close()
  b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
