# 이전 판(v50.3)과 이번 판(v50.4) 사이 저장본 왕복 검사.
# 사용: python3 tests/compat.py OLD_DIR NEW_DIR   (각 폴더에 index.html 과 assets/)
from playwright.sync_api import sync_playwright
import subprocess,sys,time,re,json,shutil,tempfile,os
old,new=sys.argv[1],sys.argv[2]
d=tempfile.mkdtemp(); shutil.copytree(old,d+'/old'); shutil.copytree(new,d+'/new')
srv=subprocess.Popen([sys.executable,'-m','http.server','8781','--bind','127.0.0.1'],cwd=d,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    ok+=bool(c); bad+=(not c); print(('통과' if c else '실패')+' · '+n,'' if c else i)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox']); ctx=b.new_context(viewport=dict(width=390,height=844)); p=ctx.new_page()  # 빈 프로필
    p.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.abort())
    O='http://127.0.0.1:8781/old/index.html'; N='http://127.0.0.1:8781/new/index.html'
    p.goto(O); p.wait_for_timeout(400)
    # 본편 기록 흉내 (건드리면 안 됨)
    p.evaluate("localStorage.setItem('sdk2-mr',JSON.stringify({v:2,ng:180,mark:'v41'}));localStorage.setItem('sdk2-rec','x')")
    # 이전 판에서 진행: 외팔 승리(곧은 장검), 정검 2단(흰 매듭), 혼자 풀기 S(넓은 삿갓), 장착은 장검+흰 매듭+넓은 삿갓
    p.evaluate("""(()=>{let S=Object.assign(GROW.fresh(),{seen:{intro:1},school:'jeong',ng:35});S.sch.jeong.dan=2;S.master.met=1;
      S.inv.push('s_long','b_knot','h_black');S.eq={hat:'h_black',robe:'r_short',sword:'s_long',belt:'b_knot'};S.solo={n:1,best:96,firstS:1};
      S.foes.oneArm={met:1,tries:3,wins:1,hist:[{t:5,win:true,score:96,grade:'S',key:{sec:300,him:350}}],firstWin:5,firstS:5,perfect:null,best:96};
      S.games=[{t:5,mode:'race',foe:'oneArm',sec:300,score:96,grade:'S',time:36,acc:30,ind:30,win:true,cause:null,key:{},official:true}];
      localStorage.setItem('sdk3-naru',JSON.stringify(S));
      localStorage.setItem('sdk3-naru-game',JSON.stringify({puz:Array(81).fill(1),over:false,ms:1000,foe:null,mode:'solo'}));})()""")
    before=p.evaluate("localStorage.getItem('sdk3-naru')")
    p.goto(N); p.wait_for_timeout(1500)
    S=p.evaluate("JSON.parse(localStorage.getItem('sdk3-naru'))")
    T('새 판에서 열어도 진행 값 그대로(내공·문파·기록·장비 목록·장착)',S['ng']==35 and S['sch']['jeong']['dan']==2 and len(S['games'])==1 and set(['s_long','b_knot','h_black'])<=set(S['inv']) and S['eq']['sword']=='s_long')
    T('풀던 판 키 유지(이어 풀기 제안)',p.evaluate("!!localStorage.getItem('sdk3-naru-game')") and '풀던 판' in p.inner_text('#veil'))
    p.evaluate("document.getElementById('veil').hidden=true; STORE.clearGame(); REGION.render()"); p.wait_for_timeout(1200)
    T('소급 해금: 보유 장비로 차림이 열림(떠돌이·나루의 검객·달빛 나그네·먼 길의 검객)',p.evaluate("ROBES.list.filter(r=>ROBES.has(UI.st.S,r.id)).map(r=>r.id).join()")=='base,s_long,h_black,rank2')
    T('outfit 기록이 없으면 장착 장비에서 차림을 고름(검 → 나루의 검객... 단 옷·삿갓 우선)',p.evaluate("ROBES.current(UI.st.S)")=='h_black')
    T('지도 주인공이 그 차림',p.evaluate("document.querySelector('.who-me')&&document.querySelector('.who-me').dataset.skinId")=='h_black')
    T('명패: 흰 매듭',p.evaluate("!!document.querySelector('.me .badge.b_knot')"))
    T('얻지 않은 차림은 입을 수 없음(ROBES.wear)',p.evaluate("ROBES.wear(UI.st.S,'r_red').outfit")!='r_red' and p.evaluate("ROBES.wear(UI.st.S,'rank5').outfit")!='rank5')
    p.evaluate("localStorage.setItem('sdk3-naru',JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('sdk3-naru')),{outfit:'rank6'})))"); p.reload(); p.wait_for_timeout(1200)
    T('저장본을 고쳐 얻지 않은 차림을 넣어도 표시 안 됨',p.evaluate("ROBES.current(UI.st.S)")!='rank6')
    # 행장에서 실제로 갈아입기
    if p.locator('#tabs [data-tab="hang"]').count(): p.locator('#tabs [data-tab="hang"]').click(); p.wait_for_timeout(300); p.locator('[data-r="gear"]').click()   # v54 메뉴
    else: p.locator('[data-b="gear"]').click()
    p.wait_for_timeout(800)
    p.locator('.fits [data-id="r_red"]').click(); p.wait_for_timeout(300)
    T('행장: 잠긴 차림은 입지 않고 얻는 곳만 보여 줌',p.evaluate('ROBES.current(UI.st.S)')!='r_red' and '나루의 주인' in p.inner_text('[data-sub]'))
    p.locator('.fits [data-id="s_long"]').click(); p.wait_for_timeout(500)
    T('행장에서 나루의 검객 착용',p.evaluate("JSON.parse(localStorage.getItem('sdk3-naru')).outfit")=='s_long')
    p.reload(); p.wait_for_timeout(1200)
    T('새로고침 뒤 착용 유지',p.evaluate("document.querySelector('.who-me').dataset.skinId")=='s_long')
    p.locator('.scene .spot[data-p="hall"]').click(force=True); p.locator('#sheet [data-foe="oneArm"]').click(); p.wait_for_selector('[data-start]:not([disabled])'); p.wait_for_timeout(900)
    T('대치 화면도 같은 차림',p.evaluate("document.querySelector('.prep canvas.l').dataset.skinId")=='s_long')
    # 이전 판으로 되돌아가도 열림
    p.goto(O); p.wait_for_timeout(1500)
    S2=p.evaluate("JSON.parse(localStorage.getItem('sdk3-naru'))")
    T('이전 판으로 돌아가도 정상(장비·진행 보존, 오류 없음)',S2['ng']==35 and S2['eq']['sword']=='s_long' and set(['s_long','b_knot','h_black'])<=set(S2['inv']) and p.evaluate("UI.cur")=='reg')
    p.goto(N); p.wait_for_timeout(1200)
    T('다시 새 판: 차림 유지',p.evaluate("ROBES.current(UI.st.S)")=='s_long')
    T('본편 sdk2 키는 그대로',p.evaluate("localStorage.getItem('sdk2-mr')")=='{"v":2,"ng":180,"mark":"v41"}' and p.evaluate("localStorage.getItem('sdk2-rec')")=='x')
    T('정해진 키만 씀 (sdk3-naru, sdk3-naru-game, v52 판 저장 sdk3-naru-replays, v54 동기화 상태 sdk3-sync)',p.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('sdk3-')).every(k=>k==='sdk3-naru'||k==='sdk3-naru-game'||k==='sdk3-naru-replays'||k==='sdk3-sync'||k==='sdk3-free-game')"))
    # v52 → 이전 판 → v52: 새 필드와 판 저장 키가 살아남는지 (이전 판이 저장을 다시 써도)
    p.evaluate("""(()=>{const S=JSON.parse(localStorage.getItem('sdk3-naru'));S.deep={oneArm:{tier:2,tries:[0,3,1,0],wins:[0,1,1,0],best:[null,80,77,null],first:[null,1,2,null],title:0}};
      S.visit={q:3,day:20000,wait:[{id:'v_tea',day:20000,puz:'0'.repeat(81),sol:'1'.repeat(81),pi:5}],book:{v_tea:{met:1,wins:0,tries:1}},used:{}};S.exam={kwae:{tries:1,pass:0}};
      localStorage.setItem('sdk3-naru',JSON.stringify(S));localStorage.setItem('sdk3-naru-replays','[{"id":"rk","when":5,"kind":"foe","mode":"race","foe":"oneArm","tier":0,"vid":null,"puz":"'+'0'.repeat(81)+'","log":"p0a001","sec":10,"score":50,"win":true}]');})()""")
    p.goto(O); p.wait_for_timeout(1500)
    p.evaluate("UI.st.set(JSON.parse(JSON.stringify(UI.st.S)))"); p.wait_for_timeout(200)
    raw=p.evaluate("JSON.parse(localStorage.getItem('sdk3-naru'))")
    oldKnowsVisit=p.evaluate("typeof VISIT!=='undefined'")
    V=raw.get('visit',{}); W=V.get('wait',[])
    keep=raw.get('deep',{}).get('oneArm',{}).get('tier')==2 and raw.get('exam',{}).get('kwae',{}).get('tries')==1 and V.get('book',{}).get('v_tea',{}).get('tries')==1 \
         and any(w.get('id')=='v_tea' and w.get('pi')==5 and w.get('puz')=='0'*81 for w in W)
    if oldKnowsVisit:
        # 이전 판도 v52 이상이면 손님 규칙을 안다: 지난 날짜(day 20000)라 오늘 손님이 한 명 도착하며 순서(q)가 한 칸 나아가는 것이 정상 동작.
        # 데이터 손실 여부는 '기존 값이 그대로 있고, 늘어난 것은 도착 규칙만큼'으로 본다.
        T('이전 판(v52+)이 저장을 다시 써도 기존 필드 보존, 바뀐 것은 손님 도착 규칙만큼',keep and V.get('q')==3+(len(W)-1) and len(W)<=3 and V.get('day',0)>20000,{'q':V.get('q'),'wait':[w.get('id') for w in W],'day':V.get('day')})
    else:
        T('이전 판이 저장을 다시 써도 v52 필드(deep·visit·exam) 보존',keep and V.get('q')==3)
    T('이전 판은 판 저장 키를 건드리지 않음',p.evaluate("(JSON.parse(localStorage.getItem('sdk3-naru-replays'))||[]).length")==1)
    p.goto(N); p.wait_for_timeout(1500)
    T('다시 새 판: 심화 단계·손님 대기 그대로',p.evaluate("UI.st.S.deep&&UI.st.S.deep.oneArm.tier")==2 and p.evaluate("UI.st.S.visit&&UI.st.S.visit.wait.some(w=>w.id==='v_tea'&&w.pi===5)")==True)
    T('공개 빌드에 자동 입력 장치 없음',p.evaluate("typeof window.__v50")=='undefined')
    b.close()
finally:
  srv.terminate(); shutil.rmtree(d,ignore_errors=True)
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
