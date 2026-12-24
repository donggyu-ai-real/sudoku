# 검증 도구(묶은 파일)를 실제 브라우저에서 조작한다: python3 tower/tests/harness.py
import os,subprocess,sys,json,threading,http.server,functools
from playwright.sync_api import sync_playwright
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'..')); subprocess.run(['node','tools/bundle.mjs'],cwd=root,check=True,stdout=subprocess.DEVNULL)
ok=bad=0
def t(name,cond,info=''):
    global ok,bad
    if cond: ok+=1; print('  통과 ',name)
    else: bad+=1; print('  실패 ',name,info)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1200,'height':900}); g=c.new_page(); errs=[]; reqs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None); g.on('request',lambda r:reqs.append(r.url))
    g.goto('file://'+root+'/dist/tower-dev.html'); 
    # 기존 게임의 기록이 있는 브라우저를 흉내 낸다
    old={'sdk2-rec':'{"1":{"n":1}}','sdk3-naru':'{"v":1}','ink-auth':'{"x":1}'}; g.evaluate('o=>{for(const k in o)localStorage.setItem(k,o[k])}',old); g.reload(); g.select_option('#speed','0')
    msg=lambda:g.inner_text('#msg'); btn=lambda a:(g.click(f'[data-a="{a}"]'),g.wait_for_timeout(30)); ev=g.evaluate
    def enter(f,practice=False): g.select_option('#floor',f); g.set_checked('#practice',practice); btn('enter'); g.wait_for_function('window.__tower.duel&&window.__tower.duel.status==="running"',timeout=8000)
    def auto(rate='0.5'): g.fill('#rate',rate); btn('auto-all'); btn('t600'); btn('t600'); g.wait_for_timeout(60)
    t('독립 실행: 파일로 열리고 바깥 요청이 없다',not errs and all(u.startswith('file://') for u in reqs),(errs,reqs))
    t('층 10개, 1층만 열림',g.locator('#floors tr').count()==11 and ev('__tower.tower.floors().filter(f=>f.unlocked).length')==1)
    enter('f001'); t('층 입장 → 경기 시작','running' in g.inner_text('#head'),g.inner_text('#head'))
    i=ev('__tower.duel.view().board.indexOf(0)'); g.locator('#board button').nth(i).click(); g.click('#pad [data-d="7"]'); t('칸을 눌러 숫자 넣기',ev(f'__tower.duel.view().board[{i}]')==7)
    btn('undo'); t('되돌리기',ev(f'__tower.duel.view().board[{i}]')==0); g.check('#note'); g.keyboard.press('Escape'); g.locator('#board button').nth(i).click(); g.keyboard.press('3'); t('키보드로 메모','3' in g.locator('#board button').nth(i).inner_text()); g.uncheck('#note')
    btn('t60'); a=g.inner_text('#head'); t('시간 흐름: 상대가 진행한다','상대 0/' not in a and '60.' in a,a)
    btn('auto-one'); btn('restart'); t('껐다 켜기: 진행 중이던 도전이 남아 있다','진행 중이던' in msg(),msg()); btn('next'); v=ev('__tower.duel.view()'); t('저장 복구: 판과 시간이 이어진다',v['filled']==1 and 59<v['sec']<62,v['sec'])
    auto(); t('자동 진행으로 돌파','"승":true' in g.inner_text('#result') and ev('__tower.tower.floor("f002").unlocked'),g.inner_text('#result')); n=ev('__tower.tower.summary().wallet')
    enter('f001'); auto(); w=ev('__tower.tower.summary().wallet'); t('재도전은 반복 보상만',w['item/dev.key']==1 and w['coin/dev']==n['coin/dev']+1,w)
    enter('f001'); btn('t600'); btn('t600'); g.wait_for_timeout(60); t('상대가 먼저 끝나면 진다','slow' in msg(),msg())
    enter('f004')
    for k in range(2): 
        auto(); 
        if k==0: t('다전제: 한 판 이기고 1:0','1:0' in g.inner_text('#attempt'),g.inner_text('#attempt')); btn('next'); g.wait_for_function('__tower.duel.status==="running"'); t('다전제: 둘째 판은 구역전','zone' in g.inner_text('#head'),g.inner_text('#head'))
    t('다전제: 2:0 으로 끝',ev('__tower.tower.active()')==None and ev('__tower.tower.floor("f004").cleared'))
    enter('f006'); t('구역을 고르는 층(임의 층 입장)','running' in g.inner_text('#head')); btn('abandon'); t('그만두기는 도전 횟수에 남는다',ev('__tower.tower.floor("f006").quits')==1)
    g.select_option('#mode','race'); g.select_option('#rival','dev.surge'); g.fill('#pace','2'); g.fill('#cons','[{"k":"maxFixes","n":0}]'); btn('free'); g.wait_for_function('__tower.duel&&__tower.duel.status==="running"'); btn('auto-wrong'); btn('auto-one'); t('자유 경기: 상대·속도·조건 고르기',ev('__tower.duel.snapshot().spec.rival.id')=='dev.surge' and 'maxFixes' in g.inner_text('#head'))
    auto(); t('틀린 채 제출하면 진다','"승":false' in g.inner_text('#result'),g.inner_text('#result')); t('진행 중 노출 없음',ev('__tower.leaks.length')==0 and ev('__tower.checked')>200,ev('[...new Set(__tower.leaks)]'))
    btn('replay'); g.check('#reveal'); g.evaluate('()=>{const s=document.getElementById("scrub");s.value=500;s.oninput()}'); t('다시 보기: 상대가 둔 자리까지','상대' in g.inner_text('#rinfo') and '상' in g.inner_text('#board'),g.inner_text('#rinfo'))
    g.fill('#puzzle','123'); btn('check'); t('문제 검사: 잘못된 문제','오류' in msg(),msg()); g.fill('#puzzle','530070000600195000098000060800060003400803001700020006060000280000419005000080079'); btn('check'); t('문제 검사: 정상 문제','정상' in msg(),msg())
    g.select_option('#rival','dev.sweep'); g.fill('#pace',''); g.fill('#cons',''); btn('free'); g.wait_for_timeout(100); t('붙여 넣은 문제로 시작',ev('__tower.duel.view().puzzle.slice(0,2).join("")')=='53'); btn('forfeit')
    g.check('#fail'); enter('f002'); btn('abandon'); t('저장 실패: 진행은 남고 밀린 저장으로 표시','progress' in g.inner_text('#save') and '밀린 저장: 없음' not in g.inner_text('#save')); g.uncheck('#fail'); btn('flush'); t('풀리면 저장된다','밀린 저장: 없음' in g.inner_text('#save'))
    btn('corrupt'); btn('restart'); t('깨진 저장본: 바로 앞 내용으로 연다',ev('__tower.tower.floor("f001").cleared') and '깨진' in msg(),msg())
    btn('export'); f=g.input_value('#file'); btn('reset'); t('초기화',ev('__tower.tower.summary().highest')==0); btn('restore'); t('백업으로 되돌리기',ev('__tower.tower.floor("f004").cleared')); btn('reset'); g.fill('#file',f); btn('import'); t('파일 가져오기',ev('__tower.tower.floor("f004").cleared'))
    btn('sync'); btn('other'); g.wait_for_timeout(400); btn('sync'); t('동기화: 다른 기기의 돌파를 받는다',ev('__tower.tower.floor("f002").cleared'),g.inner_text('#syncinfo')); g.select_option('#srv','no-table'); btn('sync'); t('표가 없으면 이 기기에만 저장','local-only' in g.inner_text('#syncinfo'))
    keys=ev('Object.fromEntries(Object.entries(localStorage))'); t('기존 기록은 그대로, 새 키는 twr1. 만',all(keys[k]==v for k,v in old.items()) and all(k in old or k.startswith('twr1.') for k in keys),list(keys))
    g.select_option('#speed','300'); enter('f003'); g.wait_for_function('__tower.duel.status==="ended"',timeout=20000); t('배속으로 끝까지 흐른다','slow' in msg(),msg())
    g.set_viewport_size({'width':390,'height':844}); t('390px 에서 가로로 넘치지 않는다',ev('document.documentElement.scrollWidth<=innerWidth'),ev('document.documentElement.scrollWidth')); t('오류 없음',not errs,errs)
    if len(sys.argv)>1: g.set_viewport_size({'width':1200,'height':1500}); g.screenshot(path=sys.argv[1])
    # 묶지 않은 원본도 같은 모습으로 열리는지
    Q=type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}); H=functools.partial(Q,directory=root)
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=s.serve_forever,daemon=True).start(); q=b.new_page(); e2=[]; q.on('pageerror',lambda e:e2.append(str(e))); q.goto(f'http://127.0.0.1:{s.server_address[1]}/dev/harness.html'); q.wait_for_timeout(500); t('원본 모듈로도 열린다',not e2 and q.locator('#floors tr').count()==11,e2); s.shutdown(); b.close()
print(f'통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
